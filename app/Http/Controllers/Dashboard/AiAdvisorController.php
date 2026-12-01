<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\AiChatStatus;
use App\Http\Controllers\Controller;
use App\Models\AiChatLog;
use App\Models\Setting;
use App\Services\Ai\AdvisorGuard;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Admin view of the AI Car Advisor: usage stats, audit log, kill switch, budget.
 */
class AiAdvisorController extends Controller
{
    private const CHART_DAYS = 14;

    public function index(Request $request, AdvisorGuard $guard): Response
    {
        $status = AiChatStatus::tryFrom($request->string('status')->toString());
        $today = CarbonImmutable::today();
        $from = $today->subDays(self::CHART_DAYS - 1);

        $rows = AiChatLog::query()
            ->where('created_at', '>=', $from)
            ->selectRaw('DATE(created_at) as day, COUNT(*) as requests, SUM(prompt_tokens + completion_tokens) as tokens')
            ->selectRaw('SUM(CASE WHEN status IN (?, ?) THEN 1 ELSE 0 END) as blocked', [AiChatStatus::Blocked->value, AiChatStatus::Flagged->value])
            ->groupBy('day')
            ->toBase()
            ->get()
            ->keyBy('day');

        $daily = [];
        for ($i = 0; $i < self::CHART_DAYS; $i++) {
            $day = $from->addDays($i);
            $row = $rows[$day->toDateString()] ?? null;
            $daily[] = [
                'date' => $day->toDateString(),
                'label' => $day->translatedFormat('d M'),
                'requests' => (int) ($row->requests ?? 0),
                'tokens' => (int) ($row->tokens ?? 0),
                'blocked' => (int) ($row->blocked ?? 0),
            ];
        }

        $logs = AiChatLog::query()
            ->with('user:id,name')
            ->when($status, fn ($query) => $query->where('status', $status))
            ->latest('id')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (AiChatLog $log) => [
                'id' => $log->id,
                'user' => $log->user?->name,
                'question' => $log->question,
                'reply_excerpt' => $log->reply_excerpt,
                'recommended_car_ids' => $log->recommended_car_ids ?? [],
                'tokens' => $log->prompt_tokens + $log->completion_tokens,
                'status' => ['value' => $log->status->value, 'label' => $log->status->label(), 'tone' => $log->status->tone()],
                'block_reason' => $log->block_reason,
                'created_at' => $log->created_at?->toIso8601String(),
            ]);

        $todayRow = end($daily);

        return Inertia::render('dashboard/ai-advisor/index', [
            'settings' => [
                'enabled' => $guard->enabled(),
                'daily_token_budget' => $guard->dailyBudget(),
                'api_key_configured' => filled(config('services.openai.key')),
                'turnstile_configured' => filled(config('services.turnstile.secret_key')),
            ],
            'today' => [
                'requests' => $todayRow['requests'],
                'tokens' => $guard->tokensUsedToday(),
                'blocked' => $todayRow['blocked'],
            ],
            'daily' => $daily,
            'logs' => $logs,
            'filters' => ['status' => $status?->value],
            'statuses' => AiChatStatus::options(),
        ]);
    }

    public function updateSettings(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'enabled' => ['required', 'boolean'],
            'daily_token_budget' => ['required', 'integer', 'min:1000', 'max:10000000'],
        ], [
            'daily_token_budget.required' => 'Budget token wajib diisi.',
            'daily_token_budget.integer' => 'Budget token harus berupa angka.',
            'daily_token_budget.min' => 'Budget token minimal 1.000.',
            'daily_token_budget.max' => 'Budget token maksimal 10.000.000.',
        ]);

        Setting::put(AdvisorGuard::ENABLED_KEY, $data['enabled'] ? '1' : '0');
        Setting::put(AdvisorGuard::BUDGET_KEY, (string) $data['daily_token_budget']);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pengaturan AI Advisor disimpan.']);

        return back();
    }

    public function destroyLogs(): RedirectResponse
    {
        AiChatLog::query()->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Semua log AI Advisor dihapus.']);

        return back();
    }
}
