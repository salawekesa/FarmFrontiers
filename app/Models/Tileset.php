<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Tileset extends Model
{
    protected $fillable = [
        'user_id',
        'land_parcel_id',
        'name',
        'description',
        'mapbox_tileset_id',
        'mapbox_dataset_id',
        'status',
        'visibility',
        'style_config',
        'is_public',
        'is_active'
    ];

    protected $casts = [
        'style_config' => 'array',
        'is_public' => 'boolean',
        'is_active' => 'boolean'
    ];

    const STATUS_PENDING = 'pending';
    const STATUS_PROCESSING = 'processing';
    const STATUS_COMPLETED = 'completed';
    const STATUS_FAILED = 'failed';

    const VISIBILITY_PRIVATE = 'private';
    const VISIBILITY_PUBLIC = 'public';
    const VISIBILITY_SHARED = 'shared';

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function landParcel(): BelongsTo
    {
        return $this->belongsTo(LandParcel::class);
    }

    /**
     * Get default style configuration
     */
    public function getDefaultStyleConfig(): array
    {
        return [
            'fill_color' => $this->landParcel->color ?? '#3B82F6',
            'fill_opacity' => 0.6,
            'stroke_color' => $this->landParcel->color ?? '#3B82F6',
            'stroke_width' => 2,
            'stroke_opacity' => 0.8
        ];
    }
}
