<?php

namespace App\Http\Requests\Account;

use App\Http\Requests\Dashboard\TestDriveScheduleRequest;
use Illuminate\Contracts\Validation\ValidationRule;

class TestDriveRequest extends TestDriveScheduleRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'showroom_id' => ['required', 'integer', 'exists:showrooms,id'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            ...parent::messages(),
            'showroom_id.required' => 'Pilih showroom.',
            'showroom_id.exists' => 'Showroom tidak ditemukan.',
            'notes.max' => 'Catatan maksimal 500 karakter.',
        ];
    }
}
