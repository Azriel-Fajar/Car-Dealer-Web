<?php

namespace App\Http\Requests\Dashboard;

use App\Models\Order;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SettlementRequest extends FormRequest
{
    /** Settlement paid in cash at the showroom or by a leasing company. */
    public const EXTRA_DESTINATIONS = ['Tunai', 'Leasing'];

    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Order $order */
        $order = $this->route('order');

        return [
            'amount' => ['required', 'integer', 'min:1', 'max:10000000000'],
            'bank_destination' => ['required', 'string', Rule::in(self::destinations())],
            'sender_name' => ['required', 'string', 'min:2', 'max:100'],
            'sender_bank' => ['required', 'string', 'min:2', 'max:50'],
            'transfer_date' => ['required', 'date', 'after_or_equal:'.$order->created_at?->toDateString(), 'before_or_equal:today'],
        ];
    }

    /**
     * @return list<string>
     */
    public static function destinations(): array
    {
        return [...array_column((array) config('dealer.bank_accounts'), 'bank'), ...self::EXTRA_DESTINATIONS];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'amount.required' => 'Nominal pelunasan wajib diisi.',
            'amount.integer' => 'Nominal pelunasan harus angka.',
            'amount.min' => 'Nominal pelunasan harus lebih dari 0.',
            'amount.max' => 'Nominal pelunasan terlalu besar.',
            'bank_destination.required' => 'Pilih tujuan pembayaran.',
            'bank_destination.in' => 'Tujuan pembayaran tidak dikenal.',
            'sender_name.required' => 'Nama pembayar wajib diisi.',
            'sender_name.min' => 'Nama pembayar minimal 2 karakter.',
            'sender_name.max' => 'Nama pembayar maksimal 100 karakter.',
            'sender_bank.required' => 'Bank / metode pembayar wajib diisi.',
            'sender_bank.min' => 'Bank / metode pembayar minimal 2 karakter.',
            'sender_bank.max' => 'Bank / metode pembayar maksimal 50 karakter.',
            'transfer_date.required' => 'Tanggal pembayaran wajib diisi.',
            'transfer_date.date' => 'Tanggal pembayaran tidak valid.',
            'transfer_date.after_or_equal' => 'Tanggal pembayaran tidak boleh sebelum pesanan dibuat.',
            'transfer_date.before_or_equal' => 'Tanggal pembayaran tidak boleh di masa depan.',
        ];
    }
}
