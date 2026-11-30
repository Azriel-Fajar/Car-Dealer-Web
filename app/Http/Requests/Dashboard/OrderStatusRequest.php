<?php

namespace App\Http\Requests\Dashboard;

use App\Enums\OrderStatus;
use App\Services\OrderFulfillmentService;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class OrderStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'status' => ['required', 'string', Rule::in(array_map(fn (OrderStatus $s) => $s->value, OrderFulfillmentService::STAFF_TARGETS))],
            'note' => ['nullable', 'required_if:status,cancelled', 'string', 'min:3', 'max:200'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'status.required' => 'Pilih status tujuan.',
            'status.in' => 'Status ini tidak bisa diubah manual.',
            'note.required_if' => 'Alasan pembatalan wajib diisi.',
            'note.min' => 'Catatan minimal 3 karakter.',
            'note.max' => 'Catatan maksimal 200 karakter.',
        ];
    }
}
