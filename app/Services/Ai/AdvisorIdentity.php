<?php

namespace App\Services\Ai;

use Illuminate\Http\Request;

/**
 * Who is asking, without storing raw IPs or session ids (HMAC with the app key).
 */
final readonly class AdvisorIdentity
{
    public function __construct(
        public ?int $userId,
        public string $ipHash,
        public string $sessionHash,
    ) {}

    public static function fromRequest(Request $request): self
    {
        return new self(
            userId: $request->user()?->id,
            ipHash: self::hash((string) $request->ip()),
            sessionHash: self::hash($request->hasSession() ? $request->session()->getId() : ''),
        );
    }

    public static function hash(string $value): string
    {
        return hash_hmac('sha256', $value, (string) config('app.key'));
    }
}
