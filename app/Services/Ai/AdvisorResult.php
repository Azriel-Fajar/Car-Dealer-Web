<?php

namespace App\Services\Ai;

use App\Enums\AiChatStatus;

/**
 * Outcome of one CarAdvisor::reply() call, ready to log and return.
 */
final readonly class AdvisorResult
{
    /**
     * @param  list<int>  $carIds
     * @param  list<array<string, mixed>>  $cards
     */
    public function __construct(
        public AiChatStatus $status,
        public string $text,
        public array $carIds = [],
        public array $cards = [],
        public int $promptTokens = 0,
        public int $completionTokens = 0,
        public ?string $reason = null,
    ) {}
}
