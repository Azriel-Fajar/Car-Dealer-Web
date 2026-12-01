<?php

use App\Http\Controllers\Account\AccountController;
use App\Http\Controllers\Dashboard\DashboardController;
use App\Http\Controllers\PaymentProofController;
use App\Http\Controllers\Public\AiAdvisorController;
use App\Http\Controllers\Public\CarCatalogController;
use App\Http\Controllers\Public\CarDetailController;
use App\Http\Controllers\Public\CompareController;
use App\Http\Controllers\Public\ConfiguratorController;
use App\Http\Controllers\Public\ContactController;
use App\Http\Controllers\Public\HomeController;
use App\Http\Controllers\RoleHomeController;
use Illuminate\Support\Facades\Route;

Route::get('/', HomeController::class)->name('home');

Route::get('/cars', [CarCatalogController::class, 'index'])->name('cars.index');
Route::get('/cars/{car:slug}', [CarDetailController::class, 'show'])->name('cars.show');
Route::get('/cars/{car:slug}/configure', [ConfiguratorController::class, 'show'])->name('cars.configure');
Route::post('/cars/{car:slug}/configure', [ConfiguratorController::class, 'store'])->middleware('throttle:configurations')->name('cars.configure.store');

Route::get('/compare', CompareController::class)->name('compare');

Route::get('/contact', [ContactController::class, 'show'])->name('contact');
Route::post('/contact', [ContactController::class, 'store'])->middleware('throttle:inquiries')->name('contact.store');

Route::post('/ai-advisor/messages', [AiAdvisorController::class, 'store'])->middleware('throttle:ai-advisor')->name('ai-advisor.store');
Route::delete('/ai-advisor/messages', [AiAdvisorController::class, 'destroy'])->name('ai-advisor.destroy');

Route::get('/home', RoleHomeController::class)->middleware('auth')->name('role-home');

Route::get('/account', [AccountController::class, 'index'])->middleware(['auth', 'role:customer'])->name('account');

Route::get('/payments/{payment}/proof', PaymentProofController::class)->middleware('auth')->name('payments.proof');

Route::get('/dashboard', DashboardController::class)->middleware(['auth', 'role:admin,sales'])->name('dashboard');

require __DIR__.'/account.php';
require __DIR__.'/dashboard.php';
require __DIR__.'/settings.php';
