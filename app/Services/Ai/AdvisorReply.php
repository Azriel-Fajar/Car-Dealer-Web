<?php

namespace App\Services\Ai;

/**
 * Validated model output: topic, plain-text reply and suggested car ids.
 */
final readonly class AdvisorReply
{
    public const TOPICS = ['car', 'dealer_service', 'off_topic'];

    /**
     * @param  list<int>  $carIds
     */
    public function __construct(
        public string $topic,
        public string $text,
        public array $carIds,
        public bool $leaked = false,
    ) {}

    public function isOffTopic(): bool
    {
        return $this->topic === 'off_topic';
    }
}
