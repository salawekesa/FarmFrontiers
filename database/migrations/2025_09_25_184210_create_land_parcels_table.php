<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('land_parcels', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('name');
            $table->text('description')->nullable();
            $table->json('geometry'); // Store GeoJSON polygon data
            $table->decimal('area', 10, 4)->nullable(); // Area in hectares
            $table->string('area_unit')->default('hectares');
            $table->decimal('perimeter', 10, 4)->nullable(); // Perimeter in meters
            $table->string('color')->default('#3B82F6'); // Hex color for map display
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('land_parcels');
    }
};
