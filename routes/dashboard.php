<?php

use App\Http\Controllers\Dashboard\AiAdvisorController;
use App\Http\Controllers\Dashboard\BrandController;
use App\Http\Controllers\Dashboard\CarColorController;
use App\Http\Controllers\Dashboard\CarController;
use App\Http\Controllers\Dashboard\CarHotspotController;
use App\Http\Controllers\Dashboard\CarImageController;
use App\Http\Controllers\Dashboard\CarOptionController;
use App\Http\Controllers\Dashboard\CategoryController;
use App\Http\Controllers\Dashboard\CustomerController;
use App\Http\Controllers\Dashboard\InquiryController;
use App\Http\Controllers\Dashboard\OrderController;
use App\Http\Controllers\Dashboard\PaymentVerificationController;
use App\Http\Controllers\Dashboard\ReportController;
use App\Http\Controllers\Dashboard\ReportExportController;
use App\Http\Controllers\Dashboard\ShowroomController;
use App\Http\Controllers\Dashboard\TestDriveController;
use App\Http\Controllers\Dashboard\UserController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'role:admin,sales'])->prefix('dashboard')->name('dashboard.')->group(function () {
    Route::get('payments', [PaymentVerificationController::class, 'index'])->name('payments.index');
    Route::post('payments/{payment}/approve', [PaymentVerificationController::class, 'approve'])->name('payments.approve');
    Route::post('payments/{payment}/reject', [PaymentVerificationController::class, 'reject'])->name('payments.reject');

    Route::get('orders', [OrderController::class, 'index'])->name('orders.index');
    Route::get('orders/{order:code}', [OrderController::class, 'show'])->name('orders.show');
    Route::post('orders/{order:code}/assign', [OrderController::class, 'assign'])->name('orders.assign');
    Route::post('orders/{order:code}/status', [OrderController::class, 'status'])->name('orders.status');
    Route::post('orders/{order:code}/settlement', [OrderController::class, 'settle'])->name('orders.settle');

    Route::get('test-drives', [TestDriveController::class, 'index'])->name('test-drives.index');
    Route::post('test-drives/{testDrive}/confirm', [TestDriveController::class, 'confirm'])->name('test-drives.confirm');
    Route::post('test-drives/{testDrive}/complete', [TestDriveController::class, 'complete'])->name('test-drives.complete');
    Route::post('test-drives/{testDrive}/cancel', [TestDriveController::class, 'cancel'])->name('test-drives.cancel');
    Route::put('test-drives/{testDrive}/schedule', [TestDriveController::class, 'reschedule'])->name('test-drives.reschedule');

    Route::get('inquiries', [InquiryController::class, 'index'])->name('inquiries.index');
    Route::post('inquiries/{inquiry}/reply', [InquiryController::class, 'reply'])->name('inquiries.reply');
    Route::delete('inquiries/{inquiry}', [InquiryController::class, 'destroy'])->name('inquiries.destroy');

    Route::get('customers', [CustomerController::class, 'index'])->name('customers.index');
});

Route::middleware(['auth', 'role:admin'])->prefix('dashboard')->name('dashboard.')->group(function () {
    Route::resource('brands', BrandController::class)->except(['create', 'show', 'edit']);
    Route::resource('categories', CategoryController::class)->except(['create', 'show', 'edit']);
    Route::resource('showrooms', ShowroomController::class)->except(['create', 'show', 'edit']);
    Route::resource('cars', CarController::class)->except('show');
    Route::patch('cars/{car}/restore', [CarController::class, 'restore'])->withTrashed()->name('cars.restore');

    // Child records of a car: a child id from another car resolves to 404.
    Route::scopeBindings()->prefix('cars/{car}')->name('cars.')->group(function () {
        Route::post('colors', [CarColorController::class, 'store'])->name('colors.store');
        Route::put('colors/{color}', [CarColorController::class, 'update'])->name('colors.update');
        Route::delete('colors/{color}', [CarColorController::class, 'destroy'])->name('colors.destroy');

        Route::post('options', [CarOptionController::class, 'store'])->name('options.store');
        Route::put('options/{option}', [CarOptionController::class, 'update'])->name('options.update');
        Route::delete('options/{option}', [CarOptionController::class, 'destroy'])->name('options.destroy');

        Route::post('images', [CarImageController::class, 'store'])->name('images.store');
        Route::patch('images/order', [CarImageController::class, 'order'])->name('images.order');
        Route::patch('images/{image}/cover', [CarImageController::class, 'cover'])->name('images.cover');
        Route::delete('images/{image}', [CarImageController::class, 'destroy'])->name('images.destroy');

        Route::put('hotspots', [CarHotspotController::class, 'update'])->name('hotspots.update');
    });

    Route::resource('users', UserController::class)->except(['create', 'show', 'edit']);

    Route::get('reports', ReportController::class)->name('reports.index');
    Route::get('reports/export', ReportExportController::class)->name('reports.export');

    Route::get('ai-advisor', [AiAdvisorController::class, 'index'])->name('ai-advisor.index');
    Route::put('ai-advisor/settings', [AiAdvisorController::class, 'updateSettings'])->name('ai-advisor.settings');
    Route::delete('ai-advisor/logs', [AiAdvisorController::class, 'destroyLogs'])->name('ai-advisor.logs.destroy');
});
