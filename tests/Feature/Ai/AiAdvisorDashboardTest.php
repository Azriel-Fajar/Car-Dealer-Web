<?php

namespace Tests\Feature\Ai;

use App\Enums\AiChatStatus;
use App\Models\AiChatLog;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AiAdvisorDashboardTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function log(AiChatStatus $status = AiChatStatus::Ok, array $attributes = []): AiChatLog
    {
        return AiChatLog::create(array_merge([
            'ip_hash' => 'ip', 'session_id_hash' => 'sid', 'question' => 'Mobil apa?', 'status' => $status,
            'prompt_tokens' => 100, 'completion_tokens' => 20,
        ], $attributes));
    }

    private function admin(): User
    {
        return User::factory()->admin()->create();
    }

    public function test_admin_sees_the_page_with_settings_stats_chart_and_logs(): void
    {
        config(['services.openai.key' => 'sk-test', 'services.turnstile.secret_key' => null]);
        $this->log(AiChatStatus::Ok);
        $this->log(AiChatStatus::Blocked, ['block_reason' => 'html', 'prompt_tokens' => 0, 'completion_tokens' => 0]);
        $this->log(AiChatStatus::Flagged, ['prompt_tokens' => 0, 'completion_tokens' => 0]);

        $this->actingAs($this->admin())->get(route('dashboard.ai-advisor.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard/ai-advisor/index')
                ->where('settings.enabled', true)
                ->where('settings.daily_token_budget', 200_000)
                ->where('settings.api_key_configured', true)
                ->where('settings.turnstile_configured', false)
                ->where('today.requests', 3)
                ->where('today.tokens', 120)
                ->where('today.blocked', 2)
                ->has('daily', 14)
                ->where('daily.13.date', now()->toDateString())
                ->where('daily.13.requests', 3)
                ->where('daily.13.tokens', 120)
                ->where('daily.0.requests', 0)
                ->has('logs.data', 3)
                ->where('logs.data.0.status.value', 'flagged')
                ->where('logs.data.2.tokens', 120)
                ->where('logs.data.1.block_reason', 'html')
                ->where('filters.status', null)
                ->has('statuses', 5));
    }

    public function test_api_key_flag_reflects_a_missing_key(): void
    {
        config(['services.openai.key' => null]);

        $this->actingAs($this->admin())->get(route('dashboard.ai-advisor.index'))
            ->assertInertia(fn (Assert $page) => $page->where('settings.api_key_configured', false));
    }

    public function test_settings_reflect_values_saved_in_the_database(): void
    {
        Setting::put('ai_advisor_enabled', '0');
        Setting::put('ai_daily_token_budget', '5000');

        $this->actingAs($this->admin())->get(route('dashboard.ai-advisor.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('settings.enabled', false)
                ->where('settings.daily_token_budget', 5000));
    }

    public function test_logs_are_paginated_and_filterable_by_status(): void
    {
        foreach (range(1, 17) as $i) {
            $this->log(AiChatStatus::Ok, ['question' => "ok {$i}"]);
        }
        $this->log(AiChatStatus::Blocked, ['block_reason' => 'sql']);
        $this->log(AiChatStatus::Blocked, ['block_reason' => 'url']);
        $admin = $this->admin();

        $this->actingAs($admin)->get(route('dashboard.ai-advisor.index'))
            ->assertInertia(fn (Assert $page) => $page->has('logs.data', 15)->where('logs.total', 19)->where('logs.last_page', 2));

        $this->actingAs($admin)->get(route('dashboard.ai-advisor.index', ['status' => 'blocked']))
            ->assertInertia(fn (Assert $page) => $page
                ->has('logs.data', 2)
                ->where('filters.status', 'blocked')
                ->where('logs.data.0.block_reason', 'url'));

        $this->actingAs($admin)->get(route('dashboard.ai-advisor.index', ['status' => 'nonsense']))
            ->assertInertia(fn (Assert $page) => $page->where('filters.status', null)->has('logs.data', 15));
    }

    public function test_logs_show_the_user_name_for_logged_in_askers(): void
    {
        $customer = User::factory()->customer()->create(['name' => 'Siti Aminah']);
        $this->log(AiChatStatus::Ok, ['user_id' => $customer->id]);

        $this->actingAs($this->admin())->get(route('dashboard.ai-advisor.index'))
            ->assertInertia(fn (Assert $page) => $page->where('logs.data.0.user', 'Siti Aminah'));
    }

    /**
     * @return array<string, array{string, string}>
     */
    public static function routesProvider(): array
    {
        return [
            'index' => ['get', 'dashboard.ai-advisor.index'],
            'settings' => ['put', 'dashboard.ai-advisor.settings'],
            'logs' => ['delete', 'dashboard.ai-advisor.logs.destroy'],
        ];
    }

    #[DataProvider('routesProvider')]
    public function test_sales_and_customers_get_403(string $method, string $route): void
    {
        $payload = ['enabled' => true, 'daily_token_budget' => 5000];

        $this->actingAs(User::factory()->sales()->create())->{$method}(route($route), $payload)->assertForbidden();
        $this->actingAs(User::factory()->customer()->create())->{$method}(route($route), $payload)->assertForbidden();
    }

    #[DataProvider('routesProvider')]
    public function test_guests_are_redirected_to_login(string $method, string $route): void
    {
        $this->{$method}(route($route), ['enabled' => true, 'daily_token_budget' => 5000])->assertRedirect(route('login'));
    }

    public function test_sales_cannot_wipe_logs_or_change_settings(): void
    {
        $this->log();
        $sales = User::factory()->sales()->create();

        $this->actingAs($sales)->put(route('dashboard.ai-advisor.settings'), ['enabled' => false, 'daily_token_budget' => 5000]);
        $this->actingAs($sales)->delete(route('dashboard.ai-advisor.logs.destroy'));

        $this->assertSame(1, AiChatLog::count());
        $this->assertNull(Setting::get('ai_advisor_enabled'));
    }

    public function test_updating_settings_persists_them(): void
    {
        $this->actingAs($this->admin())
            ->put(route('dashboard.ai-advisor.settings'), ['enabled' => false, 'daily_token_budget' => 123_456])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertSame('0', Setting::get('ai_advisor_enabled'));
        $this->assertSame('123456', Setting::get('ai_daily_token_budget'));

        $this->actingAs($this->admin())
            ->put(route('dashboard.ai-advisor.settings'), ['enabled' => true, 'daily_token_budget' => 2000]);

        $this->assertSame('1', Setting::get('ai_advisor_enabled'));
        $this->assertSame('2000', Setting::get('ai_daily_token_budget'));
        $this->assertSame(2, Setting::count());
    }

    /**
     * @return array<string, array{array<string, mixed>, string}>
     */
    public static function invalidSettingsProvider(): array
    {
        return [
            'budget below minimum' => [['enabled' => true, 'daily_token_budget' => 999], 'daily_token_budget'],
            'budget above maximum' => [['enabled' => true, 'daily_token_budget' => 10_000_001], 'daily_token_budget'],
            'budget not a number' => [['enabled' => true, 'daily_token_budget' => 'banyak'], 'daily_token_budget'],
            'budget missing' => [['enabled' => true], 'daily_token_budget'],
            'enabled missing' => [['daily_token_budget' => 5000], 'enabled'],
            'enabled not boolean' => [['enabled' => 'maybe', 'daily_token_budget' => 5000], 'enabled'],
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    #[DataProvider('invalidSettingsProvider')]
    public function test_invalid_settings_are_rejected(array $payload, string $field): void
    {
        $this->actingAs($this->admin())
            ->from(route('dashboard.ai-advisor.index'))
            ->put(route('dashboard.ai-advisor.settings'), $payload)
            ->assertRedirect(route('dashboard.ai-advisor.index'))
            ->assertSessionHasErrors($field);

        $this->assertSame(0, Setting::count());
    }

    public function test_deleting_logs_empties_the_table(): void
    {
        $this->log();
        $this->log(AiChatStatus::Blocked);

        $this->actingAs($this->admin())->delete(route('dashboard.ai-advisor.logs.destroy'))->assertRedirect();

        $this->assertSame(0, AiChatLog::count());
    }

    public function test_kill_switch_toggled_from_the_dashboard_controls_the_public_endpoint(): void
    {
        config(['services.openai.key' => 'sk-test']);
        Http::fake([
            '*/moderations' => Http::response(['results' => [['flagged' => false]]]),
            '*/chat/completions' => Http::response([
                'choices' => [['message' => ['content' => json_encode(['topic' => 'car', 'reply' => 'Halo!', 'car_ids' => []])]]],
                'usage' => ['prompt_tokens' => 10, 'completion_tokens' => 5],
            ]),
        ]);
        $admin = $this->admin();

        $this->actingAs($admin)->put(route('dashboard.ai-advisor.settings'), ['enabled' => false, 'daily_token_budget' => 200_000]);
        $this->postJson(route('ai-advisor.store'), ['message' => 'Ada mobil apa?'])->assertStatus(503);
        Http::assertNothingSent();

        $this->actingAs($admin)->put(route('dashboard.ai-advisor.settings'), ['enabled' => true, 'daily_token_budget' => 200_000]);
        $this->postJson(route('ai-advisor.store'), ['message' => 'Ada mobil apa?'])->assertOk()->assertJsonPath('reply', 'Halo!');
        Http::assertSent(fn (Request $request) => str_ends_with($request->url(), '/chat/completions'));
    }

    public function test_lowering_the_budget_from_the_dashboard_stops_the_endpoint(): void
    {
        config(['services.openai.key' => 'sk-test']);
        Http::fake();
        $this->log(AiChatStatus::Ok, ['prompt_tokens' => 1500, 'completion_tokens' => 0]);

        $this->actingAs($this->admin())->put(route('dashboard.ai-advisor.settings'), ['enabled' => true, 'daily_token_budget' => 1000]);

        $this->postJson(route('ai-advisor.store'), ['message' => 'Ada mobil apa?'])->assertStatus(503);
        Http::assertNothingSent();
    }
}
