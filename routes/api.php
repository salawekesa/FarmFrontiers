<?php

use App\Http\Controllers\AgriculturalDataController;
use App\Http\Controllers\LandParcelController;
use App\Http\Controllers\TilesetController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// Agricultural Data API Routes
Route::prefix('agricultural')->group(function () {
    Route::get('/data', [AgriculturalDataController::class, 'getAgriculturalData']);
});

// Land Parcel API Routes (Protected with web auth)
Route::middleware(['web', 'auth'])->prefix('land-parcels')->group(function () {
    Route::get('/', [LandParcelController::class, 'index']);
    Route::post('/', [LandParcelController::class, 'store']);
    Route::get('/{landParcel}', [LandParcelController::class, 'show']);
    Route::put('/{landParcel}', [LandParcelController::class, 'update']);
    Route::delete('/{landParcel}', [LandParcelController::class, 'destroy']);
});

// Tileset API Routes (Protected with web auth)
Route::middleware(['web', 'auth'])->prefix('tilesets')->group(function () {
    Route::get('/', [TilesetController::class, 'index']);
    Route::post('/', [TilesetController::class, 'store']);
    Route::get('/{tileset}', [TilesetController::class, 'show']);
    Route::put('/{tileset}', [TilesetController::class, 'update']);
    Route::delete('/{tileset}', [TilesetController::class, 'destroy']);
});
