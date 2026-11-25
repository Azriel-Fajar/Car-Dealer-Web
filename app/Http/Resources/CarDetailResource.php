<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/**
 * Card fields plus detail. Also eager-load images and colors.
 */
class CarDetailResource extends CarCardResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'description' => $this->description,
            'torque_nm' => $this->torque_nm,
            'top_speed' => $this->top_speed,
            'seats' => $this->seats,
            'condition' => self::option($this->condition),
            'stock' => $this->stock,
            'images' => $this->images->map(fn ($image) => ['id' => $image->id, 'url' => $image->url])->all(),
            'colors' => $this->colors->map(fn ($color) => [
                'id' => $color->id,
                'name' => $color->name,
                'hex' => $color->hex,
                'image_url' => $color->image_url,
                'price_delta' => $color->price_delta,
            ])->all(),
            'hotspots' => $this->hotspots ?? [],
            'showroom' => $this->showroom ? [
                'name' => $this->showroom->name,
                'city' => $this->showroom->city,
                'address' => $this->showroom->address,
                'phone' => $this->showroom->phone,
            ] : null,
        ];
    }
}
