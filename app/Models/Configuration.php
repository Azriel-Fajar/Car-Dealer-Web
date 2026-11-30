<?php

namespace App\Models;

use Database\Factories\ConfigurationFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $user_id
 * @property int $car_id
 * @property int|null $car_color_id
 * @property int $total_price
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User|null $user
 * @property-read Car $car
 * @property-read CarColor|null $color
 * @property-read Order|null $order
 */
#[Fillable(['car_id', 'car_color_id'])]
class Configuration extends Model
{
    /** @use HasFactory<ConfigurationFactory> */
    use HasFactory;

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
        return $this->belongsTo(Car::class);
    }

    /**
     * @return BelongsTo<CarColor, $this>
     */
    public function color(): BelongsTo
    {
        return $this->belongsTo(CarColor::class, 'car_color_id');
    }

    /**
     * @return BelongsToMany<CarOption, $this>
     */
    public function options(): BelongsToMany
    {
        return $this->belongsToMany(CarOption::class, 'configuration_option')->withPivot('price');
    }

    /**
     * @return HasOne<Order, $this>
     */
    public function order(): HasOne
    {
        return $this->hasOne(Order::class);
    }
}
