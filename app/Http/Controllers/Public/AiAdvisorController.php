<?php

namespace App\Http\Controllers\Public;

use App\Enums\AiChatStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Public\AdvisorMessageRequest;
use App\Services\Ai\AdvisorGuard;
use App\Services\Ai\AdvisorIdentity;
use App\Services\Ai\AdvisorInputFilter;
use App\Services\Ai\AdvisorResult;
use App\Services\Ai\AdvisorUnavailableException;
use App\Services\Ai\CarAdvisor;
use App\Services\Ai\TurnstileVerifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;

/**
 * AI Car Advisor endpoint. Every gate below runs in order; anything rejected
 * before step 7 never reaches OpenAI. Rate limits run earlier as route middleware.
 */
class AiAdvisorController extends Controller
{
    private const HISTORY_KEY = 'ai_advisor.history';

    private const TURNS_KEY = 'ai_advisor.turns';

    private const VERIFIED_KEY = 'ai_advisor.verified';

    public const BLOCKED_MESSAGE = 'Pesan hanya boleh berisi pertanyaan seputar mobil, tanpa kode atau link.';

    public function __construct(
        private readonly AdvisorGuard $guard,
        private readonly AdvisorInputFilter $filter,
        private readonly CarAdvisor $advisor,
        private readonly TurnstileVerifier $turnstile,
    ) {}

    public function store(AdvisorMessageRequest $request): JsonResponse
    {
        $identity = AdvisorIdentity::fromRequest($request);
        $question = (string) $request->validated('message');

        // 1. Kill switch and daily token budget.
        if (! $this->guard->enabled()) {
            return $this->error('AI Advisor sedang nonaktif. Silakan hubungi tim kami lewat halaman Kontak.', 503);
        }

        if ($this->guard->budgetExhausted()) {
            return $this->error('Kuota AI Advisor hari ini sudah habis. Coba lagi besok ya.', 503);
        }

        // 2. Abuse lockout (repeated flagged / injection messages).
        if ($this->guard->lockedOut($identity)) {
            return $this->error('Akses AI Advisor dikunci sementara karena pelanggaran berulang.', 429);
        }

        // 3. Bots: honeypot field, then Turnstile on a guest's first message.
        if (filled($request->input('website'))) {
            $this->guard->log($identity, $question, new AdvisorResult(AiChatStatus::Blocked, '', reason: 'bot'));

            return $this->error('Permintaan ditolak.', 422);
        }

        if ($request->user() === null && $this->turnstile->enabled() && ! $request->session()->get(self::VERIFIED_KEY)) {
            if (! $this->turnstile->verify($request->validated('turnstile_token'), $request->ip())) {
                return $this->error('Verifikasi anti-bot gagal. Muat ulang halaman lalu coba lagi.', 422, ['turnstile' => true]);
            }

            $request->session()->put(self::VERIFIED_KEY, true);
        }

        // 4. Conversation length cap.
        if ((int) $request->session()->get(self::TURNS_KEY, 0) >= (int) config('dealer.ai_advisor.max_turns')) {
            return $this->error('Percakapan sudah panjang. Mulai ulang percakapan untuk lanjut bertanya.', 422, ['reset' => true]);
        }

        // 5. One request at a time per session.
        $lock = Cache::lock('ai-advisor:lock:'.$identity->sessionHash, 30);

        if (! $lock->get()) {
            return $this->error('Tunggu jawaban sebelumnya selesai dulu ya.', 409);
        }

        try {
            return $this->answer($request, $identity, $question);
        } finally {
            $lock->release();
        }
    }

    public function destroy(Request $request): Response
    {
        $request->session()->forget([self::HISTORY_KEY, self::TURNS_KEY]);

        return response()->noContent();
    }

    private function answer(Request $request, AdvisorIdentity $identity, string $question): JsonResponse
    {
        // 6. Input filter: HTML, SQL, code, links, injection phrases, odd characters.
        $verdict = $this->filter->filter($question);

        if (! $verdict->passed()) {
            $this->guard->log($identity, $verdict->text, new AdvisorResult(AiChatStatus::Blocked, '', reason: $verdict->reason));

            if ($verdict->isInjection()) {
                $this->guard->recordFlag($identity);
            }

            return $this->error(self::BLOCKED_MESSAGE, 422, ['reason' => $verdict->reason]);
        }

        /** @var list<array{role: string, content: string}> $history */
        $history = $request->session()->get(self::HISTORY_KEY, []);

        // 7-11. Moderation, model call, output sanitizer, car ids checked against the DB.
        try {
            $result = $this->advisor->reply($verdict->text, $history, $request);
        } catch (AdvisorUnavailableException) {
            $this->guard->log($identity, $verdict->text, new AdvisorResult(AiChatStatus::Error, '', reason: 'unavailable'));

            return $this->error('Advisor sedang sibuk, coba lagi sebentar lagi.', 503);
        }

        // 12. Audit log.
        $this->guard->log($identity, $verdict->text, $result);

        if ($result->status === AiChatStatus::Flagged || in_array($result->reason, AdvisorGuard::FLAG_REASONS, true)) {
            $this->guard->recordFlag($identity);

            return $this->error($result->text, 422);
        }

        if ($result->status === AiChatStatus::Ok) {
            $this->remember($request, $history, $verdict->text, $result->text);
        }

        // 13. Plain text + cards built from the database.
        return response()->json([
            'reply' => $result->text,
            'cars' => $result->cards,
        ]);
    }

    /**
     * @param  list<array{role: string, content: string}>  $history
     */
    private function remember(Request $request, array $history, string $question, string $reply): void
    {
        $history[] = ['role' => 'user', 'content' => $question];
        $history[] = ['role' => 'assistant', 'content' => $reply];

        $request->session()->put(self::HISTORY_KEY, array_slice($history, -(int) config('dealer.ai_advisor.history_messages')));
        $request->session()->increment(self::TURNS_KEY);
    }

    /**
     * @param  array<string, mixed>  $extra
     */
    private function error(string $message, int $status, array $extra = []): JsonResponse
    {
        return response()->json(['message' => $message, ...$extra], $status);
    }
}
