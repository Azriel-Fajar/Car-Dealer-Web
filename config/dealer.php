<?php

return [
    'brand_name' => 'Pemecut Motors',
    'media_disk' => env('MEDIA_DISK', 'public'),
    'trusted_proxies' => env('TRUSTED_PROXIES'),
    'booking_fee' => 5_000_000,
    'payment_due_hours' => 24,
    'bank_accounts' => [
        ['bank' => 'BCA', 'account_number' => '8730123456', 'account_name' => 'PT Pemecut Motors Indonesia'],
        ['bank' => 'Mandiri', 'account_number' => '1370012345678', 'account_name' => 'PT Pemecut Motors Indonesia'],
        ['bank' => 'BNI', 'account_number' => '0912345678', 'account_name' => 'PT Pemecut Motors Indonesia'],
    ],
    'test_drive' => [
        'slots' => ['09:00', '11:00', '13:00', '15:00'],
        'max_days_ahead' => 30,
    ],
    'credit' => [
        'flat_interest_rate' => 0.05,
        'down_payment_percents' => [20, 25, 30, 40, 50],
        'tenor_months' => [12, 24, 36, 48, 60],
    ],
    'ai_advisor' => [
        // Defaults; the kill switch and daily budget can be changed from the dashboard.
        'enabled' => true,
        'daily_token_budget' => 200_000,
        'max_input_chars' => 500,
        'max_output_tokens' => 400,
        'max_reply_chars' => 1200,
        'history_messages' => 6,
        'max_turns' => 20,
        'max_cards' => 3,
        'answer_cache_minutes' => 10,
        'limits' => [
            'guest_per_minute' => 5,
            'guest_per_day' => 20,
            'user_per_minute' => 10,
            'user_per_day' => 60,
            'global_per_day' => 1000,
        ],
        'lockout' => [
            'flags' => 3,
            'window_minutes' => 60,
            'hours' => 24,
        ],
    ],
];
