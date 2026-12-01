<?php

namespace App\Services\Ai;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * Thin wrapper over the OpenAI REST API (moderation + chat completions).
 * The API key never leaves this class: it is not logged nor returned.
 */
class OpenAiClient
{
    /** Structured output: the model can only answer in this shape. */
    private const RESPONSE_FORMAT = [
        'type' => 'json_schema',
        'json_schema' => [
            'name' => 'advisor_reply',
            'strict' => true,
            'schema' => [
                'type' => 'object',
                'properties' => [
                    'topic' => ['type' => 'string', 'enum' => AdvisorReply::TOPICS],
                    'reply' => ['type' => 'string'],
                    'car_ids' => ['type' => 'array', 'items' => ['type' => 'integer']],
                ],
                'required' => ['topic', 'reply', 'car_ids'],
                'additionalProperties' => false,
            ],
        ],
    ];

    /**
     * True when OpenAI Moderation flags the text.
     */
    public function moderate(string $text): bool
    {
        $response = $this->send('moderations', [
            'model' => 'omni-moderation-latest',
            'input' => $text,
        ]);

        return (bool) data_get($response, 'results.0.flagged', false);
    }

    /**
     * @param  list<array{role: string, content: string}>  $messages
     * @return array{content: string, prompt_tokens: int, completion_tokens: int}
     */
    public function chat(array $messages, int $maxTokens): array
    {
        $response = $this->send('chat/completions', [
            'model' => config('services.openai.model'),
            'messages' => $messages,
            'max_tokens' => $maxTokens,
            'temperature' => 0.4,
            'response_format' => self::RESPONSE_FORMAT,
        ]);

        $content = data_get($response, 'choices.0.message.content');

        if (! is_string($content)) {
            throw new AdvisorUnavailableException('Empty completion.');
        }

        return [
            'content' => $content,
            'prompt_tokens' => (int) data_get($response, 'usage.prompt_tokens', 0),
            'completion_tokens' => (int) data_get($response, 'usage.completion_tokens', 0),
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function send(string $path, array $payload): array
    {
        try {
            return $this->http()->post($path, $payload)->throw()->json() ?? [];
        } catch (ConnectionException|RequestException $e) {
            throw new AdvisorUnavailableException('OpenAI request failed: '.$e::class);
        } catch (Throwable $e) {
            throw new AdvisorUnavailableException('OpenAI request failed: '.$e::class);
        }
    }

    private function http(): PendingRequest
    {
        $key = config('services.openai.key');

        if (! is_string($key) || $key === '') {
            throw new AdvisorUnavailableException('OPENAI_API_KEY is not set.');
        }

        return Http::baseUrl((string) config('services.openai.base_url'))
            ->withToken($key)
            ->acceptJson()
            ->timeout((int) config('services.openai.timeout', 20))
            // One retry, only for rate limits, server errors and dropped connections.
            ->retry(2, 500, fn (Throwable $e) => $e instanceof ConnectionException
                || ($e instanceof RequestException && ($e->response->status() === 429 || $e->response->serverError())));
    }
}
