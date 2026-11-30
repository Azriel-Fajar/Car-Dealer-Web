<?php

namespace App\Http\Resources;

use App\Models\TestDrive;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin TestDrive
 */
class TestDriveResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'car' => [
                'name' => trim(($this->car->brand->name ?? '').' '.$this->car->name),
                'slug' => $this->car->slug,
            ],
            'showroom' => $this->showroom === null ? null : ['name' => $this->showroom->name, 'city' => $this->showroom->city],
            'scheduled_at' => $this->scheduled_at->toIso8601String(),
            'date' => $this->scheduled_at->toDateString(),
            'time' => $this->scheduled_at->format('H:i'),
            'status' => [
                'value' => $this->status->value,
                'label' => $this->status->label(),
                'tone' => $this->status->tone(),
            ],
            'notes' => $this->notes,
            'customer' => ['name' => $this->user->name, 'email' => $this->user->email, 'phone' => $this->user->phone],
            'sales' => $this->sales?->name,
            'is_past' => $this->scheduled_at->isPast(),
        ];
    }
}
