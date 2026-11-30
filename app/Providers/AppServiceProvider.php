<?php

namespace App\Providers;

use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureRateLimiting();
    }

    /**
     * Public form limits: redirect back with a toast instead of a 429 page.
     */
    protected function configureRateLimiting(): void
    {
        $tooMany = fn (string $message) => function () use ($message) {
            Inertia::flash('toast', ['type' => 'error', 'message' => $message]);

            return back();
        };

        $tooManyInquiries = $tooMany('Terlalu banyak pesan terkirim. Coba lagi nanti.');

        RateLimiter::for('inquiries', fn (Request $request) => [
            Limit::perMinute(3)->by($request->ip())->response($tooManyInquiries),
            Limit::perDay(20)->by($request->ip())->response($tooManyInquiries),
        ]);

        RateLimiter::for('configurations', fn (Request $request) => Limit::perMinute(20)
            ->by($request->ip())
            ->response($tooMany('Terlalu banyak percobaan. Coba lagi nanti.')));

        RateLimiter::for('test-drives', fn (Request $request) => Limit::perMinute(5)
            ->by((string) $request->user()->id)
            ->response($tooMany('Terlalu banyak permintaan test drive. Coba lagi sebentar lagi.')));

        RateLimiter::for('payment-proofs', fn (Request $request) => Limit::perMinute(5)
            ->by((string) $request->user()->id)
            ->response($tooMany('Terlalu banyak unggahan. Coba lagi sebentar lagi.')));
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
