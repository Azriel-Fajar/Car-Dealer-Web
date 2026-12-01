<?php

namespace App\Models;

use App\Enums\AiChatStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $user_id
 * @property string $ip_hash
 * @property string $session_id_hash
 * @property string $question
 * @property string|null $reply_excerpt
 * @property list<int>|null $recommended_car_ids
 * @property int $prompt_tokens
 * @property int $completion_tokens
 * @property AiChatStatus $status
 * @property string|null $block_reason
 * @property Carbon|null $created_at
 * @property-read User|null $user
 */
#[Fillable([
    'user_id', 'ip_hash', 'session_id_hash', 'question', 'reply_excerpt',
    'recommended_car_ids', 'prompt_tokens', 'completion_tokens', 'status', 'block_reason',
])]
class AiChatLog extends Model
{
    public const UPDATED_AT = null;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'recommended_car_ids' => 'array',
            'status' => AiChatStatus::class,
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
