<?php

namespace App\Http\Controllers;

use App\Models\LandParcel;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class LandParcelController extends Controller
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

        $parcels = LandParcel::where("user_id", $user->id)
            ->where("is_active", true)
            ->orderBy("created_at", "desc")
            ->get();

        return response()->json([
            "success" => true,
            "data" => $parcels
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
                "name" => "required|string|max:255",
                "description" => "nullable|string|max:1000",
                "geometry" => "required|array",
                "geometry.type" => "required|string|in:Polygon",
                "geometry.coordinates" => "required|array",
                "color" => "nullable|string|regex:/^#[0-9A-Fa-f]{6}$/",
            ]);

            $parcel = new LandParcel();
            $parcel->user_id = $user->id;
            $parcel->name = $validated["name"];
            $parcel->description = $validated["description"] ?? null;
            $parcel->geometry = $validated["geometry"];
            $parcel->color = $validated["color"] ?? "#3B82F6";
            $parcel->area = $parcel->calculateArea();
            $parcel->save();

            return response()->json([
                "success" => true,
                "message" => "Land parcel saved successfully",
                "data" => $parcel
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
                "message" => "Failed to save land parcel",
                "error" => $e->getMessage()
            ], 500);
        }
    }

    public function show(LandParcel $landParcel): JsonResponse
    {
        $user = Auth::user();
        
        if (!$user || $landParcel->user_id !== $user->id) {
            return response()->json([
                "success" => false,
                "message" => "Unauthorized"
            ], 403);
        }

        return response()->json([
            "success" => true,
            "data" => $landParcel
        ]);
    }

    public function update(Request $request, LandParcel $landParcel): JsonResponse
    {
        $user = Auth::user();
        
        if (!$user || $landParcel->user_id !== $user->id) {
            return response()->json([
                "success" => false,
                "message" => "Unauthorized"
            ], 403);
        }

        try {
            $validated = $request->validate([
                "name" => "sometimes|required|string|max:255",
                "description" => "nullable|string|max:1000",
                "geometry" => "sometimes|required|array",
                "geometry.type" => "sometimes|required|string|in:Polygon",
                "geometry.coordinates" => "sometimes|required|array",
                "color" => "nullable|string|regex:/^#[0-9A-Fa-f]{6}$/",
                "is_active" => "sometimes|boolean",
            ]);

            $landParcel->fill($validated);
            
            if (isset($validated["geometry"])) {
                $landParcel->area = $landParcel->calculateArea();
            }
            
            $landParcel->save();

            return response()->json([
                "success" => true,
                "message" => "Land parcel updated successfully",
                "data" => $landParcel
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
                "message" => "Failed to update land parcel",
                "error" => $e->getMessage()
            ], 500);
        }
    }

    public function destroy(LandParcel $landParcel): JsonResponse
    {
        $user = Auth::user();
        
        if (!$user || $landParcel->user_id !== $user->id) {
            return response()->json([
                "success" => false,
                "message" => "Unauthorized"
            ], 403);
        }

        try {
            $landParcel->delete();

            return response()->json([
                "success" => true,
                "message" => "Land parcel deleted successfully"
            ]);
        } catch (\Exception $e) {
            return response()->json([
                "success" => false,
                "message" => "Failed to delete land parcel",
                "error" => $e->getMessage()
            ], 500);
        }
    }
}
