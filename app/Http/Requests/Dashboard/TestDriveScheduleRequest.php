<?php

namespace App\Http\Requests\Dashboard;

use Carbon\CarbonImmutable;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * A date (tomorrow up to `dealer.test_drive.max_days_ahead`) plus one of the configured time slots.
 */
class TestDriveScheduleRequest extends FormRequest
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
        $last = now()->addDays((int) config('dealer.test_drive.max_days_ahead'))->toDateString();

        return [
            'date' => ['required', 'date_format:Y-m-d', 'after:today', 'before_or_equal:'.$last],
            'time' => ['required', 'string', Rule::in((array) config('dealer.test_drive.slots'))],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'date.required' => 'Pilih tanggal test drive.',
            'date.date_format' => 'Tanggal tidak valid.',
            'date.after' => 'Tanggal paling cepat besok.',
            'date.before_or_equal' => 'Tanggal paling lambat '.config('dealer.test_drive.max_days_ahead').' hari dari sekarang.',
            'time.required' => 'Pilih jam test drive.',
            'time.in' => 'Jam test drive tidak tersedia.',
        ];
    }

    public function scheduledAt(): CarbonImmutable
    {
        return CarbonImmutable::createFromFormat('Y-m-d H:i', $this->string('date').' '.$this->string('time'))->startOfMinute();
    }
}
