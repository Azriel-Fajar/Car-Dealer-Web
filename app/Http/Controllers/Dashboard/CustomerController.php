<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class CustomerController extends Controller
{
    public function index(Request $request): Response
    {
        $q = $request->string('q')->trim()->toString();

        $items = User::query()
            ->where('role', Role::Customer)
            ->withCount(['orders', 'testDrives'])
            ->withMax('orders', 'created_at')
            ->when($q !== '', fn ($query) => $query->where(fn ($match) => $match
                ->where('name', 'like', "%{$q}%")
                ->orWhere('email', 'like', "%{$q}%")
                ->orWhere('phone', 'like', "%{$q}%")))
            ->latest('id')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'is_active' => $user->is_active,
                'orders_count' => (int) $user->getAttribute('orders_count'),
                'test_drives_count' => (int) $user->getAttribute('test_drives_count'),
                'last_order_at' => $user->getAttribute('orders_max_created_at') === null
                    ? null
                    : Carbon::parse($user->getAttribute('orders_max_created_at'))->toIso8601String(),
                'created_at' => $user->created_at?->toIso8601String(),
            ]);

        return Inertia::render('dashboard/customers/index', [
            'items' => $items,
            'filters' => ['q' => $q === '' ? null : $q],
        ]);
    }
}
