<?php

namespace App\Http\Requests\Public;

use App\Enums\CarStatus;
use App\Enums\OptionGroup;
use App\Models\Car;
use App\Models\CarOption;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class ConfigurationRequest extends FormRequest
{
    /**
     * Only published cars can be configured; anything else is "not found", not "forbidden".
     */
    public function authorize(): bool
    {
        abort_unless($this->car()->status === CarStatus::Published, 404);

        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $car = $this->car();

        return [
            'color_id' => [
                Rule::requiredIf(fn () => $car->colors()->exists()),
                'nullable',
                'integer',
                Rule::exists('car_colors', 'id')->where('car_id', $car->id),
            ],
            'option_ids' => ['nullable', 'array'],
            'option_ids.*' => [
                'integer',
                'distinct',
                Rule::exists('car_options', 'id')->where('car_id', $car->id),
            ],
        ];
    }

    /**
     * Velg and interior are single-choice; paket may be several.
     *
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $groups = CarOption::whereIn('id', $this->optionIds())->pluck('group');

                foreach ([[OptionGroup::Wheels, 'velg'], [OptionGroup::Interior, 'interior']] as [$group, $label]) {
                    if ($groups->filter(fn (OptionGroup $g) => $g === $group)->count() > 1) {
                        $validator->errors()->add('option_ids', "Pilih paling banyak satu {$label}.");
                    }
                }
            },
        ];
    }

    /**
     * Option ids as integers (read from input: also used inside the after hook).
     *
     * @return list<int>
     */
    public function optionIds(): array
    {
        $ids = $this->input('option_ids');

        return is_array($ids) ? array_values(array_map('intval', $ids)) : [];
    }

    public function car(): Car
    {
        /** @var Car $car */
        $car = $this->route('car');

        return $car;
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'color_id.required' => 'Pilih warna mobil.',
            'color_id.integer' => 'Warna tidak valid.',
            'color_id.exists' => 'Warna tidak tersedia untuk mobil ini.',
            'option_ids.array' => 'Pilihan opsi tidak valid.',
            'option_ids.*.integer' => 'Opsi tidak valid.',
            'option_ids.*.distinct' => 'Opsi tidak boleh dipilih dua kali.',
            'option_ids.*.exists' => 'Opsi tidak tersedia untuk mobil ini.',
        ];
    }
}
