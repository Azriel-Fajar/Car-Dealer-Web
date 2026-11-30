<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('configuration_option', function (Blueprint $table) {
            $table->id();
            $table->foreignId('configuration_id')->constrained()->cascadeOnDelete();
            $table->foreignId('car_option_id')->constrained('car_options')->cascadeOnDelete();
            $table->unsignedBigInteger('price');
            $table->unique(['configuration_id', 'car_option_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('configuration_option');
    }
};
