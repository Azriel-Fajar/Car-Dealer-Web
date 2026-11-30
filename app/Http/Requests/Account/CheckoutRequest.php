<?php

namespace App\Http\Requests\Account;

use App\Enums\DeliveryMethod;
use App\Enums\PaymentScheme;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CheckoutRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $credit = 'required_if:payment_scheme,'.PaymentScheme::Credit->value;

        return [
            'configuration_id' => ['required', 'integer'],
            'phone' => ['required', 'string', 'regex:/^[0-9+\-\s]{8,20}$/'],
            'payment_scheme' => ['required', Rule::enum(PaymentScheme::class)],
            'dp_percent' => [$credit, 'nullable', 'integer', Rule::in(config('dealer.credit.down_payment_percents'))],
            'tenor_months' => [$credit, 'nullable', 'integer', Rule::in(config('dealer.credit.tenor_months'))],
            'delivery_method' => ['required', Rule::enum(DeliveryMethod::class)],
            'showroom_id' => ['required_if:delivery_method,'.DeliveryMethod::Pickup->value, 'nullable', 'integer', Rule::exists('showrooms', 'id')],
            'delivery_address' => ['required_if:delivery_method,'.DeliveryMethod::Delivery->value, 'nullable', 'string', 'min:10', 'max:500'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'configuration_id.required' => 'Konfigurasi tidak ditemukan.',
            'configuration_id.integer' => 'Konfigurasi tidak ditemukan.',
            'phone.required' => 'Nomor telepon wajib diisi.',
            'phone.regex' => 'Nomor telepon tidak valid (8–20 karakter: angka, +, - atau spasi).',
            'payment_scheme.required' => 'Pilih skema pembayaran.',
            'payment_scheme.enum' => 'Skema pembayaran tidak valid.',
            'dp_percent.required_if' => 'Pilih uang muka.',
            'dp_percent.integer' => 'Uang muka tidak valid.',
            'dp_percent.in' => 'Uang muka tidak tersedia.',
            'tenor_months.required_if' => 'Pilih tenor.',
            'tenor_months.integer' => 'Tenor tidak valid.',
            'tenor_months.in' => 'Tenor tidak tersedia.',
            'delivery_method.required' => 'Pilih metode pengiriman.',
            'delivery_method.enum' => 'Metode pengiriman tidak valid.',
            'showroom_id.required_if' => 'Pilih showroom pengambilan.',
            'showroom_id.integer' => 'Showroom tidak valid.',
            'showroom_id.exists' => 'Showroom tidak ditemukan.',
            'delivery_address.required_if' => 'Alamat pengiriman wajib diisi.',
            'delivery_address.min' => 'Alamat pengiriman minimal 10 karakter.',
            'delivery_address.max' => 'Alamat pengiriman maksimal 500 karakter.',
            'notes.max' => 'Catatan maksimal 1000 karakter.',
        ];
    }
}
