<?php

namespace App\Http\Controllers;

use App\Models\Tileset;
use App\Models\LandParcel;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class TilesetController extends Controller
{
    public function index(): JsonResponse
    {
        $user = Auth::user();

        if (!$user) {
            return response()->json([
                "success" => false,
                "message" => "Unauthorized"
            ], 401);
        }

        $tilesets = Tileset::where("user_id", $user->id)
            ->where("is_active", true)
            ->with(['landParcel'])
            ->orderBy("created_at", "desc")
            ->get();

        return response()->json([
            "success" => true,
            "data" => $tilesets
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = Auth::user();

        if (!$user) {
            return response()->json([
                "success" => false,
                "message" => "Unauthorized"
            ], 401);
        }

        try {
            $validated = $request->validate([
                "land_parcel_id" => "required|exists:land_parcels,id",
                "name" => "required|string|max:255",
                "description" => "nullable|string|max:1000",
                "visibility" => "sometimes|in:private,public,shared",
                "is_public" => "sometimes|boolean",
                "style_config" => "nullable|array"
            ]);

            // Verify land parcel belongs to user
            $landParcel = LandParcel::where('id', $validated['land_parcel_id'])
                ->where('user_id', $user->id)
                ->first();

            if (!$landParcel) {
                return response()->json([
                    "success" => false,
                    "message" => "Land parcel not found or unauthorized"
                ], 404);
            }

            $tileset = new Tileset();
            $tileset->user_id = $user->id;
            $tileset->land_parcel_id = $validated['land_parcel_id'];
            $tileset->name = $validated['name'];
            $tileset->description = $validated['description'] ?? null;
            $tileset->visibility = $validated['visibility'] ?? 'private';
            $tileset->is_public = $validated['is_public'] ?? false;
            $tileset->style_config = $validated['style_config'] ?? [
                'fill_color' => $landParcel->color,
                'fill_opacity' => 0.6,
                'stroke_color' => $landParcel->color,
                'stroke_width' => 2,
                'stroke_opacity' => 0.8
            ];
            $tileset->status = 'pending';
            $tileset->save();

            // Simulate tileset creation (in a real app, this would call Mapbox API)
            $tileset->status = 'completed';
            $tileset->mapbox_tileset_id = 'simulated_' . $tileset->id;
            $tileset->save();

            return response()->json([
                "success" => true,
                "message" => "Tileset created successfully",
                "data" => $tileset->load('landParcel')
            ], 201);

        } catch (ValidationException $e) {
            return response()->json([
                "success" => false,
                "message" => "Validation failed",
                "errors" => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                "success" => false,
                "message" => "Failed to create tileset",
                "error" => $e->getMessage()
            ], 500);
        }
    }

    public function show(Tileset $tileset): JsonResponse
    {
        $user = Auth::user();

        if (!$user || $tileset->user_id !== $user->id) {
            return response()->json([
                "success" => false,
                "message" => "Unauthorized"
            ], 403);
        }

        return response()->json([
            "success" => true,
            "data" => $tileset->load('landParcel')
        ]);
    }

    public function update(Request $request, Tileset $tileset): JsonResponse
    {
        $user = Auth::user();

        if (!$user || $tileset->user_id !== $user->id) {
            return response()->json([
                "success" => false,
                "message" => "Unauthorized"
            ], 403);
        }

        try {
            $validated = $request->validate([
                "name" => "sometimes|required|string|max:255",
                "description" => "nullable|string|max:1000",
                "visibility" => "sometimes|in:private,public,shared",
                "is_public" => "sometimes|boolean",
                "style_config" => "nullable|array",
                "is_active" => "sometimes|boolean"
            ]);

            $tileset->fill($validated);
            $tileset->save();

            return response()->json([
                "success" => true,
                "message" => "Tileset updated successfully",
                "data" => $tileset->load('landParcel')
            ]);

        } catch (ValidationException $e) {
            return response()->json([
                "success" => false,
                "message" => "Validation failed",
                "errors" => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                "success" => false,
                "message" => "Failed to update tileset",
                "error" => $e->getMessage()
            ], 500);
        }
    }

    public function destroy(Tileset $tileset): JsonResponse
    {
        $user = Auth::user();

        if (!$user || $tileset->user_id !== $user->id) {
            return response()->json([
                "success" => false,
                "message" => "Unauthorized"
            ], 403);
        }

        try {
            $tileset->is_active = false;
            $tileset->save();

            return response()->json([
                "success" => true,
                "message" => "Tileset deleted successfully"
            ]);

        } catch (\Exception $e) {
            return response()->json([
                "success" => false,
                "message" => "Failed to delete tileset",
                "error" => $e->getMessage()
            ], 500);
        }
    }
}
