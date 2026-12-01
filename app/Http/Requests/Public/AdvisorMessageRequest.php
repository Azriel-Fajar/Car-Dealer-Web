<?php

namespace App\Http\Requests\Public;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class AdvisorMessageRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'message' => ['required', 'string', 'max:'.config('dealer.ai_advisor.max_input_chars')],
            'turnstile_token' => ['nullable', 'string', 'max:2048'],
            'website' => ['nullable', 'string', 'max:200'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'message.required' => 'Tulis pertanyaanmu dulu.',
            'message.string' => 'Pesan tidak valid.',
            'message.max' => 'Pesan maksimal :max karakter.',
        ];
    }
}
