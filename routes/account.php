<?php

use App\Http\Controllers\Account\CheckoutController;
use App\Http\Controllers\Account\OrderController;
use App\Http\Controllers\Account\PaymentController;
use App\Http\Controllers\Account\TestDriveController;
use App\Http\Controllers\Account\WishlistController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'role:customer'])->group(function () {
    Route::get('/checkout', [CheckoutController::class, 'show'])->name('checkout.show');
    Route::post('/checkout', [CheckoutController::class, 'store'])->name('checkout.store');

    Route::get('/account/wishlist', [WishlistController::class, 'index'])->name('account.wishlist');
    Route::post('/wishlist/{car:slug}', [WishlistController::class, 'toggle'])->name('wishlist.toggle');

    Route::get('/account/orders', [OrderController::class, 'index'])->name('account.orders.index');
    Route::get('/account/orders/{order:code}', [OrderController::class, 'show'])->name('account.orders.show');
    Route::post('/account/orders/{order:code}/cancel', [OrderController::class, 'cancel'])->name('account.orders.cancel');
    Route::post('/account/orders/{order:code}/payments', [PaymentController::class, 'store'])
        ->middleware('throttle:payment-proofs')
        ->name('account.orders.payments.store');

    Route::get('/account/test-drives', [TestDriveController::class, 'index'])->name('account.test-drives');
    Route::post('/account/test-drives/{testDrive}/cancel', [TestDriveController::class, 'cancel'])->name('account.test-drives.cancel');
    Route::get('/cars/{car:slug}/test-drive', [TestDriveController::class, 'prompt'])->name('cars.test-drive');
    Route::post('/cars/{car:slug}/test-drive', [TestDriveController::class, 'store'])
        ->middleware('throttle:test-drives')
        ->name('cars.test-drive.store');
});
