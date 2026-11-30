<?php

use App\Http\Controllers\Account\CheckoutController;
use App\Http\Controllers\Account\OrderController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'role:customer'])->group(function () {
    Route::get('/checkout', [CheckoutController::class, 'show'])->name('checkout.show');
    Route::post('/checkout', [CheckoutController::class, 'store'])->name('checkout.store');

    Route::get('/account/orders/{order:code}', [OrderController::class, 'show'])->name('account.orders.show');
});
