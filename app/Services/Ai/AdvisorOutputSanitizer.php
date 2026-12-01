<?php

namespace App\Services\Ai;

/**
 * Last gate between the model and the browser: validates the structured JSON
 * and strips anything that is not plain text (HTML, code, links, control chars).
 */
class AdvisorOutputSanitizer
{
    public function __construct(
        private readonly int $maxChars = 1200,
        private readonly int $maxCards = 3,
    ) {}

    /**
     * Returns null when the output does not match the schema.
     */
    public function parse(string $raw, string $canary): ?AdvisorReply
    {
        $data = json_decode($raw, true);

        if (! is_array($data)
            || ! is_string($data['topic'] ?? null)
            || ! in_array($data['topic'], AdvisorReply::TOPICS, true)
            || ! is_string($data['reply'] ?? null)
            || ! is_array($data['car_ids'] ?? null)) {
            return null;
        }

        return new AdvisorReply(
            topic: $data['topic'],
            text: $this->clean($data['reply']),
            carIds: $this->carIds($data['car_ids']),
            leaked: $canary !== '' && str_contains($raw, $canary),
        );
    }

    public function clean(string $text): string
    {
        $text = (string) preg_replace('/```.*?(```|$)/s', ' ', $text);
        $text = strip_tags($text);
        $text = str_replace(['`', '**', '__'], '', $text);
        $text = (string) preg_replace('/^\s*#{1,6}\s+/m', '', $text);
        $text = (string) preg_replace('/\b(https?|ftp):\/\/\S+|\bwww\.\S+/i', '', $text);
        $text = (string) preg_replace('/\b(javascript|vbscript|data)\s*:/i', '', $text);
        $text = (string) preg_replace('/[^\P{C}\n]+/u', '', $text);
        $text = (string) preg_replace('/[ \t]+/', ' ', $text);
        $text = (string) preg_replace('/ *\n */', "\n", $text);
        $text = (string) preg_replace('/\n{3,}/', "\n\n", $text);
        $text = trim($text);

        if (mb_strlen($text) > $this->maxChars) {
            $text = rtrim(mb_substr($text, 0, $this->maxChars - 1)).'…';
        }

        return $text;
    }

    /**
     * @param  array<mixed>  $ids
     * @return list<int>
     */
    private function carIds(array $ids): array
    {
        $ints = array_filter($ids, fn ($id) => is_int($id) || (is_string($id) && ctype_digit($id)));
        $ints = array_values(array_unique(array_map('intval', $ints)));

        return array_slice(array_values(array_filter($ints, fn (int $id) => $id > 0)), 0, $this->maxCards);
    }
}
