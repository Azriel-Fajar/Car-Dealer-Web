<?php

namespace App\Models;

use App\Enums\DeliveryMethod;
use App\Enums\OrderStatus;
use App\Enums\PaymentScheme;
use App\Enums\PaymentStatus;
use Carbon\CarbonInterface;
use Database\Factories\OrderFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $code
 * @property int $user_id
 * @property int $configuration_id
 * @property string $car_name
 * @property string|null $color_name
 * @property int $subtotal
 * @property int $booking_fee
 * @property PaymentScheme $payment_scheme
 * @property int|null $dp_amount
 * @property int|null $tenor_months
 * @property int|null $monthly_installment
 * @property DeliveryMethod $delivery_method
 * @property int|null $showroom_id
 * @property string|null $delivery_address
 * @property OrderStatus $status
 * @property CarbonInterface|null $payment_due_at
 * @property int|null $sales_id
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 * @property-read Configuration $configuration
 * @property-read Showroom|null $showroom
 * @property-read User|null $sales
 * @property-read Payment|null $latestRejectedPayment
 */
#[Fillable(['payment_scheme', 'delivery_method', 'showroom_id', 'delivery_address', 'notes'])]
class Order extends Model
{
    /** @use HasFactory<OrderFactory> */
    use HasFactory;

    /**
     * @return array<string, mixed>
     */
    protected function casts(): array
    {
        return [
            'payment_scheme' => PaymentScheme::class,
            'delivery_method' => DeliveryMethod::class,
            'status' => OrderStatus::class,
            'payment_due_at' => 'datetime',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'code';
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Configuration, $this>
     */
    public function configuration(): BelongsTo
    {
        return $this->belongsTo(Configuration::class);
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
     * @return HasMany<OrderStatusHistory, $this>
     */
    public function histories(): HasMany
    {
        return $this->hasMany(OrderStatusHistory::class)->orderBy('id');
    }

    /**
     * @return HasMany<Payment, $this>
     */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class)->latest('id');
    }

    /**
     * @return HasOne<Payment, $this>
     */
    public function latestRejectedPayment(): HasOne
    {
        return $this->hasOne(Payment::class)->ofMany(['id' => 'max'], fn ($query) => $query->where('status', PaymentStatus::Rejected));
    }
}
