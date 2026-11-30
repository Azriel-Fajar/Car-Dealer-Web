<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function show(Order $order): Response
    {
        Gate::authorize('view', $order);

        return Inertia::render('account/orders/show', [
            'order' => [
                'code' => $order->code,
                'status' => ['value' => $order->status->value, 'label' => $order->status->label()],
                'car_name' => $order->car_name,
            ],
        ]);
    }
}
