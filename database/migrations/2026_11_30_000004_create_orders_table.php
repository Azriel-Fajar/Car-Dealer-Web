<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->unique();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('configuration_id')->unique()->constrained()->restrictOnDelete();
            $table->string('car_name');
            $table->string('color_name')->nullable();
            $table->unsignedBigInteger('subtotal');
            $table->unsignedBigInteger('booking_fee');
            $table->string('payment_scheme', 20);
            $table->unsignedBigInteger('dp_amount')->nullable();
            $table->unsignedSmallInteger('tenor_months')->nullable();
            $table->unsignedBigInteger('monthly_installment')->nullable();
            $table->string('delivery_method', 20);
            $table->foreignId('showroom_id')->nullable()->constrained()->nullOnDelete();
            $table->text('delivery_address')->nullable();
            $table->string('status', 30)->default('pending_payment')->index();
            $table->timestamp('payment_due_at')->nullable();
            $table->foreignId('sales_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
