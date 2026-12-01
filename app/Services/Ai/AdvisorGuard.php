<?php

namespace App\Services\Ai;

use App\Enums\AiChatStatus;
use App\Models\AiChatLog;
use App\Models\Setting;
use Illuminate\Support\Facades\Cache;

/**
 * Admin switches (kill switch, daily token budget), abuse lockout and the audit log.
 */
class AdvisorGuard
{
    public const ENABLED_KEY = 'ai_advisor_enabled';

    public const BUDGET_KEY = 'ai_daily_token_budget';

    /** Block reasons that count as an abuse flag, next to moderation hits. */
    public const FLAG_REASONS = [AdvisorInputFilter::PROMPT_INJECTION, 'prompt_leak'];

    public function enabled(): bool
    {
        return Setting::get(self::ENABLED_KEY, config('dealer.ai_advisor.enabled') ? '1' : '0') === '1';
    }

    public function dailyBudget(): int
    {
        return (int) Setting::get(self::BUDGET_KEY, (string) config('dealer.ai_advisor.daily_token_budget'));
    }

    public function tokensUsedToday(): int
    {
        return (int) AiChatLog::query()
            ->where('created_at', '>=', now()->startOfDay())
            ->sum(AiChatLog::query()->raw('prompt_tokens + completion_tokens'));
    }

    public function budgetExhausted(): bool
    {
        return $this->tokensUsedToday() >= $this->dailyBudget();
    }

    public function lockedOut(AdvisorIdentity $identity): bool
    {
        return Cache::has($this->lockKey('ip', $identity->ipHash))
            || Cache::has($this->lockKey('session', $identity->sessionHash));
    }

    /**
     * Call after logging a flagged message: N flags within the window lock the
     * IP and session out for the configured hours.
     */
    public function recordFlag(AdvisorIdentity $identity): void
    {
        $config = config('dealer.ai_advisor.lockout');

        $flags = AiChatLog::query()
            ->where('created_at', '>=', now()->subMinutes((int) $config['window_minutes']))
            ->where(fn ($query) => $query->where('ip_hash', $identity->ipHash)->orWhere('session_id_hash', $identity->sessionHash))
            ->where(fn ($query) => $query->where('status', AiChatStatus::Flagged)->orWhereIn('block_reason', self::FLAG_REASONS))
            ->count();

        if ($flags >= (int) $config['flags']) {
            $until = now()->addHours((int) $config['hours']);
            Cache::put($this->lockKey('ip', $identity->ipHash), true, $until);
            Cache::put($this->lockKey('session', $identity->sessionHash), true, $until);
        }
    }

    public function log(AdvisorIdentity $identity, string $question, AdvisorResult $result): AiChatLog
    {
        return AiChatLog::create([
            'user_id' => $identity->userId,
            'ip_hash' => $identity->ipHash,
            'session_id_hash' => $identity->sessionHash,
            'question' => mb_substr($question, 0, 500),
            'reply_excerpt' => $result->text === '' ? null : mb_substr($result->text, 0, 500),
            'recommended_car_ids' => $result->carIds === [] ? null : $result->carIds,
            'prompt_tokens' => $result->promptTokens,
            'completion_tokens' => $result->completionTokens,
            'status' => $result->status,
            'block_reason' => $result->reason,
        ]);
    }

    private function lockKey(string $kind, string $hash): string
    {
        return "ai-advisor:lockout:{$kind}:{$hash}";
    }
}
