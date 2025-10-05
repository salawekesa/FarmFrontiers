<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LandParcel extends Model
{
    protected $fillable = [
        'user_id',
        'name',
        'description',
        'geometry',
        'area',
        'area_unit',
        'perimeter',
        'color',
        'is_active'
    ];

    protected $casts = [
        'geometry' => 'array',
        'is_active' => 'boolean',
        'area' => 'decimal:4',
        'perimeter' => 'decimal:4'
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function tilesets(): HasMany
    {
        return $this->hasMany(Tileset::class);
    }

    /**
     * Calculate the area of the polygon in hectares
     */
    public function calculateArea(): float
    {
        if (!$this->geometry || !isset($this->geometry['coordinates'][0])) {
            return 0;
        }

        $coordinates = $this->geometry['coordinates'][0];
        $area = 0;
        $n = count($coordinates);

        for ($i = 0; $i < $n; $i++) {
            $j = ($i + 1) % $n;
            $area += $coordinates[$i][0] * $coordinates[$j][1];
            $area -= $coordinates[$j][0] * $coordinates[$i][1];
        }

        // Convert to hectares (approximate)
        return abs($area) / 2 * 111320 * 111320 / 10000;
    }

    /**
     * Convert to GeoJSON Feature
     */
    public function toGeoJSONFeature(): array
    {
        return [
            'type' => 'Feature',
            'properties' => [
                'id' => $this->id,
                'name' => $this->name,
                'description' => $this->description,
                'area' => $this->area,
                'area_unit' => $this->area_unit,
                'color' => $this->color,
                'created_at' => $this->created_at->toISOString(),
                'updated_at' => $this->updated_at->toISOString()
            ],
            'geometry' => $this->geometry
        ];
    }
}
