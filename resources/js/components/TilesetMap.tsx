import { useRef, useEffect, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

interface Tileset {
    id: number;
    name: string;
    mapbox_tileset_id?: string;
    style_config?: {
        fill_color: string;
        fill_opacity: number;
        stroke_color: string;
        stroke_width: number;
        stroke_opacity: number;
    };
}

interface TilesetMapProps {
    tilesets: Tileset[];
    selectedTilesetId?: number;
    onTilesetClick?: (tileset: Tileset) => void;
    className?: string;
}

export default function TilesetMap({ tilesets, selectedTilesetId, onTilesetClick, className = '' }: TilesetMapProps) {
    const mapRef = useRef<mapboxgl.Map | null>(null);
    const mapContainerRef = useRef<HTMLDivElement | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    // Initialize map
    useEffect(() => {
        const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

        if (!mapboxToken) {
            setError('Mapbox access token is not defined');
            setIsLoading(false);
            return;
        }

        mapboxgl.accessToken = mapboxToken;

        if (mapContainerRef.current) {
            mapRef.current = new mapboxgl.Map({
                container: mapContainerRef.current,
                center: [37.9062, 0.0236], // Kenya coordinates
                zoom: 10,
                style: 'mapbox://styles/mapbox/satellite-v9',
                antialias: true,
                attributionControl: true,
                logoPosition: 'bottom-right'
            });

            mapRef.current.on('load', () => {
                setIsLoading(false);
                loadTilesets();
            });

            mapRef.current.on('error', (e) => {
                console.error('Map error:', e);
                setError('Failed to load map');
                setIsLoading(false);
            });
        }

        return () => {
            if (mapRef.current) {
                mapRef.current.remove();
            }
        };
    }, []);

    // Load tilesets when they change
    useEffect(() => {
        if (mapRef.current && mapRef.current.isStyleLoaded()) {
            loadTilesets();
        }
    }, [tilesets, selectedTilesetId]);

    // Load tilesets onto map
    const loadTilesets = () => {
        if (!mapRef.current || !mapRef.current.isStyleLoaded()) return;

        // Remove existing tileset layers
        const existingLayers = mapRef.current.getStyle().layers?.filter(layer =>
            layer.id.startsWith('tileset-')
        ) || [];

        existingLayers.forEach(layer => {
            if (mapRef.current?.getLayer(layer.id)) {
                mapRef.current.removeLayer(layer.id);
            }
        });

        // Remove existing tileset sources
        const existingSources = Object.keys(mapRef.current.getStyle().sources).filter(source =>
            source.startsWith('tileset-')
        );

        existingSources.forEach(source => {
            if (mapRef.current?.getSource(source)) {
                mapRef.current.removeSource(source);
            }
        });

        // Add new tilesets
        tilesets.forEach((tileset, index) => {
            if (!tileset.mapbox_tileset_id) return;

            const sourceId = `tileset-${tileset.id}`;
            const layerId = `tileset-${tileset.id}`;

            // Add source
            mapRef.current?.addSource(sourceId, {
                type: 'vector',
                url: `mapbox://${import.meta.env.VITE_MAPBOX_USERNAME}.${tileset.mapbox_tileset_id}`
            });

            // Add fill layer
            mapRef.current?.addLayer({
                id: layerId,
                type: 'fill',
                source: sourceId,
                'source-layer': 'default',
                paint: {
                    'fill-color': tileset.style_config?.fill_color || '#3B82F6',
                    'fill-opacity': tileset.style_config?.fill_opacity || 0.6
                }
            });

            // Add stroke layer
            mapRef.current?.addLayer({
                id: `${layerId}-stroke`,
                type: 'line',
                source: sourceId,
                'source-layer': 'default',
                paint: {
                    'line-color': tileset.style_config?.stroke_color || '#3B82F6',
                    'line-width': tileset.style_config?.stroke_width || 2,
                    'line-opacity': tileset.style_config?.stroke_opacity || 0.8
                }
            });

            // Add click handler
            mapRef.current?.on('click', layerId, (e) => {
                onTilesetClick?.(tileset);
            });

            // Add hover effect
            mapRef.current?.on('mouseenter', layerId, () => {
                if (mapRef.current) {
                    mapRef.current.getCanvas().style.cursor = 'pointer';
                }
            });

            mapRef.current?.on('mouseleave', layerId, () => {
                if (mapRef.current) {
                    mapRef.current.getCanvas().style.cursor = '';
                }
            });
        });
    };

    return (
        <div className={`map-container ${className}`} ref={mapContainerRef}>
            {isLoading && (
                <div className="loading-overlay">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Loading map...</p>
                </div>
            )}
            {error && (
                <div className="error-overlay">
                    <div className="text-red-600 text-sm">{error}</div>
                    <button
                        onClick={() => {
                            setError(null);
                            setIsLoading(true);
                            // fetchTilesets(); // TODO: Implement tileset fetching
                        }}
                        className="mt-2 text-xs bg-red-600 text-white px-2 py-1 rounded hover:bg-red-700"
                    >
                        Retry
                    </button>
                </div>
            )}
        </div>
    );
}
