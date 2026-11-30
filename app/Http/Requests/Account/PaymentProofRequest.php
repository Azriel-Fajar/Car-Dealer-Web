<?php

namespace App\Http\Requests\Account;

use App\Models\Order;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PaymentProofRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Order $order */
        $order = $this->route('order');

        return $this->user()?->can('view', $order) ?? false;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Order $order */
        $order = $this->route('order');
        $banks = array_column((array) config('dealer.bank_accounts'), 'bank');

        return [
            'bank_destination' => ['required', 'string', Rule::in($banks)],
            'sender_name' => ['required', 'string', 'min:2', 'max:100'],
            'sender_bank' => ['required', 'string', 'min:2', 'max:50'],
            'transfer_date' => ['required', 'date', 'after_or_equal:'.$order->created_at?->toDateString(), 'before_or_equal:today'],
            'proof' => ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:2048'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'bank_destination.required' => 'Pilih bank tujuan transfer.',
            'bank_destination.in' => 'Bank tujuan tidak dikenal.',
            'sender_name.required' => 'Nama pengirim wajib diisi.',
            'sender_name.min' => 'Nama pengirim minimal 2 karakter.',
            'sender_name.max' => 'Nama pengirim maksimal 100 karakter.',
            'sender_bank.required' => 'Bank pengirim wajib diisi.',
            'sender_bank.min' => 'Bank pengirim minimal 2 karakter.',
            'sender_bank.max' => 'Bank pengirim maksimal 50 karakter.',
            'transfer_date.required' => 'Tanggal transfer wajib diisi.',
            'transfer_date.date' => 'Tanggal transfer tidak valid.',
            'transfer_date.after_or_equal' => 'Tanggal transfer tidak boleh sebelum pesanan dibuat.',
            'transfer_date.before_or_equal' => 'Tanggal transfer tidak boleh di masa depan.',
            'proof.required' => 'Bukti transfer wajib diunggah.',
            'proof.file' => 'Bukti transfer harus berupa berkas.',
            'proof.mimes' => 'Bukti transfer harus berformat JPG, PNG, atau PDF.',
            'proof.max' => 'Ukuran bukti transfer maksimal 2 MB.',
            'proof.uploaded' => 'Bukti transfer gagal diunggah. Pastikan ukurannya maksimal 2 MB.',
        ];
    }
}
