<?php

namespace App\Models;

use App\Enums\TestDriveStatus;
use Carbon\CarbonInterface;
use Database\Factories\TestDriveFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property int $car_id
 * @property int|null $showroom_id
 * @property CarbonInterface $scheduled_at
 * @property TestDriveStatus $status
 * @property int|null $sales_id
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 * @property-read Car $car
 * @property-read Showroom|null $showroom
 * @property-read User|null $sales
 */
#[Fillable(['notes'])]
class TestDrive extends Model
{
    /** @use HasFactory<TestDriveFactory> */
    use HasFactory;

    /**
     * @return array<string, mixed>
     */
    protected function casts(): array
    {
        return [
            'scheduled_at' => 'datetime',
            'status' => TestDriveStatus::class,
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Car, $this>
     */
    public function car(): BelongsTo
    {
        return $this->belongsTo(Car::class)->withTrashed();
    }

    /**
     * @return BelongsTo<Showroom, $this>
     */
    public function showroom(): BelongsTo
    {
        return $this->belongsTo(Showroom::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function sales(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sales_id');
    }

    /**
     * @param  Builder<TestDrive>  $query
     * @return Builder<TestDrive>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->whereIn('status', TestDriveStatus::activeValues());
    }
}
