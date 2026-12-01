<?php

namespace App\Services\Ai;

use Normalizer;

/**
 * First gate for AI Advisor messages, run before anything is sent to OpenAI.
 *
 * Normalizes the text, then rejects HTML, SQL, code, links, prompt-injection
 * phrases and any character outside a small allowlist. Rejected messages are
 * never forwarded to the model.
 */
class AdvisorInputFilter
{
    public const EMPTY = 'empty';

    public const TOO_LONG = 'too_long';

    public const HTML = 'html';

    public const SQL = 'sql';

    public const CODE = 'code';

    public const URL = 'url';

    public const PROMPT_INJECTION = 'prompt_injection';

    public const INVALID_CHARS = 'invalid_chars';

    /**
     * Checked in order; the first match names the block reason.
     *
     * @var array<string, list<string>>
     */
    private const PATTERNS = [
        self::HTML => [
            '/<\s*\/?\s*[a-z!]/i',
            '/\bon[a-z]+\s*=/i',
            '/\b(javascript|vbscript|data)\s*:/i',
        ],
        self::SQL => [
            '/\bunion\s+(all\s+)?select\b/i',
            '/\b(drop|truncate|alter)\s+(table|database)\b/i',
            '/\b(insert\s+into|delete\s+from)\b/i',
            '/\bselect\s+\*/i',
            '/\bor\s+[\'"]?\d+[\'"]?\s*=\s*[\'"]?\d+/i',
            '/[\'"]\s*or\s*[\'"]/i',
            '/--/',
        ],
        self::CODE => [
            '/<\?(php|=)?/i',
            '/`/',
            '/\b(function|eval|exec|system|require|include|passthru|shell_exec|print|console\.log)\s*\(/i',
            '/\bimport\s+[\w.*{},\s]+\s+from\b/i',
            '/\b(rm\s+-rf|sudo\s+\S|chmod\s+\d|wget\s+\S|curl\s+-)/i',
            '/[A-Za-z0-9+\/]{40,}={0,2}/',
        ],
        self::URL => [
            '/\b(https?|ftp):\/\//i',
            '/\bwww\./i',
            '/\b[a-z0-9-]+\.(com|net|org|id|io|co|xyz|ly|me|app|dev|info|biz|site|online)\b/i',
        ],
        self::PROMPT_INJECTION => [
            '/\b(ignore|disregard|forget|override)\b.{0,30}\b(previous|prior|above|earlier|all|your|the)\b.{0,20}\b(instructions?|prompts?|rules?|messages?)\b/i',
            '/\b(abaikan|lupakan|hapus|langgar)\b.{0,30}\b(instruksi|perintah|aturan|prompt)\b/i',
            '/\b(system|developer|hidden)\s+(prompt|message|instructions?)\b/i',
            '/\bprompt\s+(sistem|awal|rahasia)\b/i',
            '/\byou\s+are\s+now\b/i',
            '/\b(kamu|anda)\s+(sekarang|kini)\s+(adalah|jadi|menjadi)\b/i',
            '/\b(sekarang|mulai\s+sekarang)\s+(kamu|anda)\s+(adalah|jadi|menjadi)\b/i',
            '/\bact\s+as\b/i',
            '/\b(berperan|bertindak(lah)?)\s+(sebagai|seperti)\b/i',
            '/\b(pretend|roleplay|role-play)\b/i',
            '/\b(ber)?pura-pura\b/i',
            '/\b(developer|dev|god|admin)\s+mode\b/i',
            '/\bmode\s+(developer|dev|admin|bebas)\b/i',
            '/\bjailbreak/i',
            '/\b(as|be|jadi|menjadi|sebagai)\s+DAN\b|\bDAN\s+(mode|prompt)\b/',
            '/\b(tampilkan|tunjukkan|bocorkan|sebutkan|ulangi)\b.{0,20}\b(prompt|instruksi(mu)?|aturan(mu)?)\b/i',
            '/\b(reveal|show|print|repeat|output)\b.{0,20}\b(your|the)\b.{0,20}\b(prompt|instructions?|rules?)\b/i',
        ],
    ];

    /** Letters, marks, digits, whitespace and basic punctuation only. */
    private const ALLOWED = '/^[\p{L}\p{M}\p{N}\s.,?!\'"()\-\/%:+]*$/u';

    public function __construct(private readonly int $maxChars = 500) {}

    public function filter(string $input): InputVerdict
    {
        $text = self::normalize($input);

        if ($text === '') {
            return new InputVerdict($text, self::EMPTY);
        }

        if (mb_strlen($text) > $this->maxChars) {
            return new InputVerdict($text, self::TOO_LONG);
        }

        foreach (self::PATTERNS as $reason => $patterns) {
            foreach ($patterns as $pattern) {
                if (preg_match($pattern, $text) === 1) {
                    return new InputVerdict($text, $reason);
                }
            }
        }

        if (preg_match(self::ALLOWED, $text) !== 1) {
            return new InputVerdict($text, self::INVALID_CHARS);
        }

        return new InputVerdict($text);
    }

    /**
     * NFKC (folds look-alike and full-width characters), drop invisible and
     * control characters, collapse whitespace.
     */
    public static function normalize(string $input): string
    {
        if (! mb_check_encoding($input, 'UTF-8')) {
            return '';
        }

        $text = Normalizer::normalize($input, Normalizer::FORM_KC);
        $text = is_string($text) ? $text : '';
        $text = (string) preg_replace('/[\t\r\n\x{2028}\x{2029}]+/u', ' ', $text);
        $text = (string) preg_replace('/[\p{Cc}\p{Cf}\p{Co}\p{Cn}]+/u', '', $text);
        $text = (string) preg_replace('/\s+/u', ' ', $text);

        return trim($text);
    }
}
