<?php

namespace App\Providers;

use App\Enums\AiChatStatus;
use App\Models\Brand;
use App\Models\Car;
use App\Models\Category;
use App\Models\Showroom;
use App\Services\Ai\AdvisorCatalog;
use App\Services\Ai\AdvisorGuard;
use App\Services\Ai\AdvisorIdentity;
use App\Services\Ai\AdvisorInputFilter;
use App\Services\Ai\AdvisorOutputSanitizer;
use App\Services\Ai\AdvisorResult;
use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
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
        $this->app->bind(AdvisorInputFilter::class, fn () => new AdvisorInputFilter(
            (int) config('dealer.ai_advisor.max_input_chars'),
        ));

        $this->app->bind(AdvisorOutputSanitizer::class, fn () => new AdvisorOutputSanitizer(
            (int) config('dealer.ai_advisor.max_reply_chars'),
            (int) config('dealer.ai_advisor.max_cards'),
        ));
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureRateLimiting();
        $this->configureAiAdvisor();
    }

    /**
     * The advisor's catalog snapshot is rebuilt whenever catalog data changes.
     */
    protected function configureAiAdvisor(): void
    {
        foreach ([Car::class, Brand::class, Category::class, Showroom::class] as $model) {
            $model::saved(fn () => AdvisorCatalog::flush());
            $model::deleted(fn () => AdvisorCatalog::flush());
        }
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

        $this->configureAdvisorRateLimiting();
    }

    /**
     * AI Advisor: JSON 429 with Retry-After, per identity plus a global daily cap.
     */
    protected function configureAdvisorRateLimiting(): void
    {
        $tooMany = fn (Request $request, array $headers) => $this->advisorTooMany($request, $headers);

        RateLimiter::for('ai-advisor', function (Request $request) use ($tooMany) {
            $limits = config('dealer.ai_advisor.limits');
            $user = $request->user();

            $perIdentity = $user === null
                ? [
                    Limit::perMinute($limits['guest_per_minute'])->by('guest-minute:'.$request->ip()),
                    Limit::perDay($limits['guest_per_day'])->by('guest-day:'.$request->ip()),
                ]
                : [
                    Limit::perMinute($limits['user_per_minute'])->by('user-minute:'.$user->id),
                    Limit::perDay($limits['user_per_day'])->by('user-day:'.$user->id),
                ];

            return array_map(fn (Limit $limit) => $limit->response($tooMany), [
                ...$perIdentity,
                Limit::perDay($limits['global_per_day'])->by('ai-advisor-global'),
            ]);
        });
    }

    /**
     * @param  array<string, string|int>  $headers
     */
    protected function advisorTooMany(Request $request, array $headers): JsonResponse
    {
        $identity = AdvisorIdentity::fromRequest($request);

        // One audit row per identity per minute, so a flood cannot flood the log table.
        if (Cache::add('ai-advisor:rate-logged:'.$identity->ipHash, true, 60)) {
            app(AdvisorGuard::class)->log(
                $identity,
                AdvisorInputFilter::normalize((string) $request->input('message', '')),
                new AdvisorResult(AiChatStatus::RateLimited, ''),
            );
        }

        $retryAfter = (int) ($headers['Retry-After'] ?? 60);

        return response()->json([
            'message' => 'Terlalu banyak pertanyaan. Coba lagi dalam '.($retryAfter >= 3600 ? ceil($retryAfter / 3600).' jam' : ($retryAfter >= 60 ? ceil($retryAfter / 60).' menit' : $retryAfter.' detik')).'.',
            'retry_after' => $retryAfter,
        ], 429, $headers);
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
