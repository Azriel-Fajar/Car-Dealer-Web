<?php

namespace App\Policies;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\User;

class OrderPolicy
{
    public function view(User $user, Order $order): bool
    {
        return $order->user_id === $user->id;
    }

    /**
     * Transfer proofs are accepted only while the order awaits (re)payment.
     */
    public function uploadPayment(User $user, Order $order): bool
    {
        return $this->view($user, $order) && $order->status === OrderStatus::PendingPayment;
    }

    /**
     * Customers may cancel only before any transfer proof is submitted.
     */
    public function cancel(User $user, Order $order): bool
    {
        return $this->view($user, $order) && $order->status === OrderStatus::PendingPayment;
    }
}
