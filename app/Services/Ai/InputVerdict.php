<?php

namespace App\Services\Ai;

/**
 * Result of AdvisorInputFilter: the normalized text, or why it was rejected.
 */
final readonly class InputVerdict
{
    public function __construct(
        public string $text,
        public ?string $reason = null,
    ) {}

    public function passed(): bool
    {
        return $this->reason === null;
    }

    /** Injection attempts count toward the abuse lockout. */
    public function isInjection(): bool
    {
        return $this->reason === AdvisorInputFilter::PROMPT_INJECTION;
    }
}
