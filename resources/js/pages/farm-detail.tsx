import { useRef, useEffect, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import AppLayout from '@/layouts/app-layout';
import { dashboard, farm } from '@/routes';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import axios from 'axios';
import {
    CheckCircle,
    ArrowRight,
    MapPin,
    BarChart3,
    Calendar,
    Thermometer,
    Droplets,
    Sun,
    Leaf,
    TrendingUp,
    AlertTriangle,
    Info,
    Grid3X3,
    Activity,
    Zap,
    User,
    ArrowLeft,
    Navigation,
    RotateCcw,
    Maximize2,
    Minimize2,
    Plus,
    Globe,
    Satellite,
    Mountain,
    Sun as SunIcon,
    Moon,
    Palette,
    Settings,
    Play,
    Pause,
    X
} from 'lucide-react';
import SimulationManager, { handleStartSimulation, handlePauseSimulation, handleResetSimulation, handleOpenSimulationSettings } from '@/components/SimulationManager';


const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: dashboard().url,
    },
    {
        title: 'My Farms',
        href: farm().url,
    },
    {
        title: 'Farm Details',
        href: '#',
    },
];

// Types for agricultural data
interface AgriculturalData {
    location: {
        latitude: number;
        longitude: number;
        radius: number;
    };
    agricultural_score: number;
    suitability_level: string;
    factors: {
        soil_quality: number;
        climate_suitability: number;
        water_availability: number;
        topography: number;
        infrastructure: number;
        ndvi_index: number;
        temperature: number;
        precipitation: number;
        soil_moisture: number;
    };
    nasa_metrics: {
        ndvi: {
            value: number;
            unit: string;
            status: string;
            description: string;
        };
        evapotranspiration: {
            value: number;
            unit: string;
            status: string;
            description: string;
        };
        temperature: {
            value: number;
            unit: string;
            status: string;
            description: string;
        };
        precipitation: {
            value: number;
            unit: string;
            status: string;
            description: string;
        };
        soil_moisture: {
            value: number;
            unit: string;
            status: string;
            description: string;
        };
    };
    recommendations: string[];
    timestamp: string;
}

// Types for land parcels
interface LandParcel {
    id: number;
    user_id: number;
    name: string;
    description?: string;
    geometry: {
        type: 'Polygon';
        coordinates: number[][][];
    };
    area: number;
    area_unit: string;
    perimeter?: number;
    color: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

// Map style options
const MAP_STYLES = {
    satellite: {
        name: 'Satellite',
        style: 'mapbox://styles/mapbox/satellite-v9',
        icon: Satellite
    },
    streets: {
        name: 'Streets',
        style: 'mapbox://styles/mapbox/streets-v12',
        icon: Globe
    },
    outdoors: {
        name: 'Topographic',
        style: 'mapbox://styles/mapbox/outdoors-v12',
        icon: Mountain
    },
    light: {
        name: 'Light',
        style: 'mapbox://styles/mapbox/light-v11',
        icon: SunIcon
    },
    dark: {
        name: 'Dark',
        style: 'mapbox://styles/mapbox/dark-v11',
        icon: Moon
    }
};

export default function FarmDetail() {
    const { auth } = usePage<SharedData>().props;
    const mapRef = useRef<mapboxgl.Map | null>(null);
    const mapContainerRef = useRef<HTMLDivElement | null>(null);

    // State for the selected farm
    const [selectedFarm, setSelectedFarm] = useState<LandParcel | null>(null);
    const [agriculturalData, setAgriculturalData] = useState<AgriculturalData | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [isLoadingFarm, setIsLoadingFarm] = useState<boolean>(true);

    // Map state
    const [selectedStyle, setSelectedStyle] = useState<string>('satellite');
    const [mapCenter, setMapCenter] = useState<[number, number]>([37.9062, 0.0236]);
    const [mapZoom, setMapZoom] = useState<number>(10);

    // Plant state
    const [plantedCrops, setPlantedCrops] = useState<Array<{
        id: string;
        type: string;
        name: string;
        position: [number, number];
        plantedAt: Date;
        icon: string;
    }>>([]);
    const [isDragging, setIsDragging] = useState<boolean>(false);

    // Get farm ID from URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const farmId = urlParams.get('farm');

    // Calculate center coordinates of a polygon
    const calculateCenter = (coordinates: number[][][]): { lat: number, lng: number } => {
        if (!coordinates || !coordinates[0] || coordinates[0].length === 0) {
            return { lat: 0, lng: 0 };
        }

        const coords = coordinates[0];
        let latSum = 0;
        let lngSum = 0;

        for (const coord of coords) {
            lngSum += coord[0];
            latSum += coord[1];
        }

        return {
            lat: latSum / coords.length,
            lng: lngSum / coords.length
        };
    };

    // Fetch specific farm data
    const fetchFarmData = async (farmId: string) => {
        if (!auth.user) return;

        setIsLoadingFarm(true);
        try {
            const response = await axios.get(`/api/land-parcels/${farmId}`, {
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${auth.user.token || ''}`,
                }
            });

            if (response.data && response.data.success) {
                const farm = response.data.data;
                setSelectedFarm(farm);

                // Calculate center and update map
                const center = calculateCenter(farm.geometry.coordinates);
                setMapCenter([center.lng, center.lat]);
                setMapZoom(15);

                // Fetch agricultural analysis for this farm
                await fetchFarmAnalysis(center);
            }
        } catch (err: any) {
            console.error('❌ Error fetching farm data:', err);
            setError('Failed to load farm data');
        } finally {
            setIsLoadingFarm(false);
        }
    };

    // Fetch agricultural analysis for the farm
    const fetchFarmAnalysis = async (center: { lat: number, lng: number }) => {
        setIsLoading(true);
        setError(null);

        try {
            const response = await axios.get('/api/agricultural/data', {
                params: {
                    latitude: center.lat,
                    longitude: center.lng,
                    radius: 5
                },
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                }
            });

            if (response.data && response.data.success) {
                setAgriculturalData(response.data.data);
            } else {
                throw new Error('Invalid response format');
            }
        } catch (err: any) {
            console.error('❌ Error fetching agricultural data:', err);
            setError('Failed to fetch analysis data');
        } finally {
            setIsLoading(false);
        }
    };

    // Initialize map
    useEffect(() => {
        const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

        if (!mapboxToken) {
            console.error('Mapbox access token is not defined');
            return;
        }

        mapboxgl.accessToken = mapboxToken;

        if (mapContainerRef.current) {
            mapRef.current = new mapboxgl.Map({
                container: mapContainerRef.current,
                center: mapCenter,
                zoom: mapZoom,
                style: MAP_STYLES[selectedStyle as keyof typeof MAP_STYLES].style,
                antialias: true,
                attributionControl: true,
                logoPosition: 'bottom-right'
            });

            mapRef.current.on('load', () => {
                if (selectedFarm) {
                    loadFarmPolygon();
                }
            });
        }

        return () => {
            if (mapRef.current) {
                mapRef.current.remove();
            }
        };
    }, [selectedStyle]);

    // Handle drag and drop on map
    const handleMapDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);

        if (!mapRef.current) return;

        const cropType = e.dataTransfer.getData('cropType');
        if (!cropType) return;

        // Get mouse position relative to map container
        const rect = mapContainerRef.current?.getBoundingClientRect();
        if (!rect) return;

        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Convert screen coordinates to map coordinates
        const lngLat = mapRef.current.unproject([x, y]);

        // Add new plant
        const newPlant = {
            id: `${cropType}-${Date.now()}`,
            type: cropType,
            name: cropType.charAt(0).toUpperCase() + cropType.slice(1),
            position: [lngLat.lng, lngLat.lat] as [number, number],
            plantedAt: new Date(),
            icon: `/icons/${cropType}.svg`
        };

        setPlantedCrops(prev => [...prev, newPlant]);
    };

    const handleMapDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleMapDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    };

    // Load farm polygon on map
    const loadFarmPolygon = () => {
        if (!mapRef.current || !selectedFarm) return;

        // Remove existing layers and sources
        if (mapRef.current.getLayer('farm-polygon-fill')) {
            mapRef.current.removeLayer('farm-polygon-fill');
        }
        if (mapRef.current.getLayer('farm-polygon-line')) {
            mapRef.current.removeLayer('farm-polygon-line');
        }
        if (mapRef.current.getSource('farm-polygon')) {
            mapRef.current.removeSource('farm-polygon');
        }

        // Create GeoJSON for the farm polygon
        const geojson = {
            type: 'FeatureCollection' as const,
            features: [{
                type: 'Feature' as const,
                properties: {
                    id: selectedFarm.id,
                    name: selectedFarm.name,
                    color: selectedFarm.color,
                    area: selectedFarm.area
                },
                geometry: selectedFarm.geometry
            }]
        };

        // Add source and layers
        mapRef.current.addSource('farm-polygon', {
            type: 'geojson',
            data: geojson
        });

        mapRef.current.addLayer({
            id: 'farm-polygon-fill',
            type: 'fill',
            source: 'farm-polygon',
            paint: {
                'fill-color': selectedFarm.color,
                'fill-opacity': 0.3
            }
        });

        mapRef.current.addLayer({
            id: 'farm-polygon-line',
            type: 'line',
            source: 'farm-polygon',
            paint: {
                'line-color': selectedFarm.color,
                'line-width': 3
            }
        });

        // Add popup on click
        mapRef.current.on('click', 'farm-polygon-fill', (e) => {
            if (e.features && e.features[0]) {
                const properties = e.features[0].properties;
                if (properties) {
                    new mapboxgl.Popup()
                        .setLngLat(e.lngLat)
                        .setHTML(`
                            <div class="p-3">
                                <h3 class="font-bold text-lg">${properties.name}</h3>
                                <p class="text-sm text-gray-600">Area: ${properties.area} hectares</p>
                            </div>
                        `)
                        .addTo(mapRef.current!);
                }
            }
        });

        // Change cursor on hover
        mapRef.current.on('mouseenter', 'farm-polygon-fill', () => {
            mapRef.current!.getCanvas().style.cursor = 'pointer';
        });

        mapRef.current.on('mouseleave', 'farm-polygon-fill', () => {
            mapRef.current!.getCanvas().style.cursor = '';
        });
    };

    // Load plant markers on map
    const loadPlantMarkers = () => {
        if (!mapRef.current) return;

        // Remove existing plant markers
        if (mapRef.current.getLayer('plant-markers')) {
            mapRef.current.removeLayer('plant-markers');
        }
        if (mapRef.current.getSource('plant-markers')) {
            mapRef.current.removeSource('plant-markers');
        }

        if (plantedCrops.length === 0) return;

        // Create GeoJSON for plant markers
        const plantGeoJSON = {
            type: 'FeatureCollection' as const,
            features: plantedCrops.map(crop => ({
                type: 'Feature' as const,
                properties: {
                    id: crop.id,
                    type: crop.type,
                    name: crop.name,
                    plantedAt: crop.plantedAt.toISOString(),
                    icon: crop.icon
                },
                geometry: {
                    type: 'Point' as const,
                    coordinates: crop.position
                }
            }))
        };

        // Add source
        mapRef.current.addSource('plant-markers', {
            type: 'geojson',
            data: plantGeoJSON
        });

        // Add layer for plant markers using circles instead of symbols
        mapRef.current.addLayer({
            id: 'plant-markers',
            type: 'circle',
            source: 'plant-markers',
            paint: {
                'circle-color': '#10A950',
                'circle-radius': 8,
                'circle-stroke-width': 2,
                'circle-stroke-color': '#ffffff'
            }
        });

        // Add click handler for plant markers
        mapRef.current.on('click', 'plant-markers', (e) => {
            if (e.features && e.features[0]) {
                const properties = e.features[0].properties;
                if (properties) {
                    new mapboxgl.Popup()
                        .setLngLat(e.lngLat)
                        .setHTML(`
                            <div class="p-2">
                                <h3 class="font-bold text-green-600">${properties.name}</h3>
                                <p class="text-sm text-gray-600">Planted: ${new Date(properties.plantedAt).toLocaleDateString()}</p>
                            </div>
                        `)
                        .addTo(mapRef.current!);
                }
            }
        });

        // Change cursor on hover
        mapRef.current.on('mouseenter', 'plant-markers', () => {
            mapRef.current!.getCanvas().style.cursor = 'pointer';
        });

        mapRef.current.on('mouseleave', 'plant-markers', () => {
            mapRef.current!.getCanvas().style.cursor = '';
        });
    };

    // Load farm data when component mounts
    useEffect(() => {
        if (farmId) {
            fetchFarmData(farmId);
        }
    }, [farmId]);

    // Update map when farm data changes
    useEffect(() => {
        if (mapRef.current && selectedFarm && mapRef.current.isStyleLoaded()) {
            loadFarmPolygon();
        }
    }, [selectedFarm]);

    // Update plant markers when planted crops change
    useEffect(() => {
        if (mapRef.current && mapRef.current.isStyleLoaded()) {
            loadPlantMarkers();
        }
    }, [plantedCrops]);

    // Handle style change
    const handleStyleChange = (newStyle: string) => {
        setSelectedStyle(newStyle);
        if (mapRef.current) {
            mapRef.current.setStyle(MAP_STYLES[newStyle as keyof typeof MAP_STYLES].style);
        }
    };

    if (isLoadingFarm) {
        return (
            <AppLayout breadcrumbs={breadcrumbs}>
                <Head title="Loading Farm Details..." />
                <div className="flex items-center justify-center h-96">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                        <p className="text-gray-600">Loading farm details...</p>
                    </div>
                </div>
            </AppLayout>
        );
    }

    if (error || !selectedFarm) {
        return (
            <AppLayout breadcrumbs={breadcrumbs}>
                <Head title="Farm Not Found" />
                <div className="flex items-center justify-center h-96">
                    <div className="text-center">
                        <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                        <h2 className="text-xl font-semibold text-gray-800 mb-2">Farm Not Found</h2>
                        <p className="text-gray-600 mb-4">{error || 'The requested farm could not be found.'}</p>
                        <Link
                            href={farm()}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Back to My Farms
                        </Link>
                    </div>
                </div>
            </AppLayout>
        );
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${selectedFarm.name} - Farm Details`} />
            <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
                {/* Main Content Area */}
                <div className="flex-1 flex flex-col">
                    {/* Farm Header */}
                    <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div
                                    className="w-4 h-4 rounded-full"
                                    style={{ backgroundColor: selectedFarm.color }}
                                />
                                <div>
                                    <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-200">
                                        {selectedFarm.name}
                                    </h1>
                                    <p className="text-gray-600 dark:text-gray-400">
                                        {selectedFarm.description || 'Agricultural land parcel'}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <Link
                                    href={farm()}
                                    className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    Back to Farms
                                </Link>
                                <Link
                                    href={dashboard()}
                                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                                >
                                    <MapPin className="h-4 w-4" />
                                    View on Map
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Game Simulation Controls Bar */}
                    <div className="sticky top-0 z-30 w-full bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-3 flex items-center gap-4 shadow-sm">
                        {/* Crop Draggable Icons */}
                        <div className="flex items-center gap-3">
                            {/* Example crops, replace/add as needed */}
                            {[
                                { name: 'Maize', icon: <img src="/icons/maize.svg" alt="Maize" className="h-6 w-6" />, id: 'maize' },
                                { name: 'Wheat', icon: <img src="/icons/wheat.svg" alt="Wheat" className="h-6 w-6" />, id: 'wheat' },
                                { name: 'Rice', icon: <img src="/icons/rice.svg" alt="Rice" className="h-6 w-6" />, id: 'rice' },
                                { name: 'Beans', icon: <img src="/icons/beans.svg" alt="Beans" className="h-6 w-6" />, id: 'beans' },
                            ].map(crop => (
                                <div
                                    key={crop.id}
                                    className="relative group cursor-grab active:cursor-grabbing"
                                    draggable
                                    onDragStart={e => {
                                        e.dataTransfer.setData('cropType', crop.id);
                                    }}
                                >
                                    <div className="flex items-center justify-center bg-gray-100 dark:bg-gray-700 rounded-full p-2 hover:bg-blue-100 dark:hover:bg-blue-900 transition">
                                        {crop.icon}
                                    </div>
                                    <div className="absolute left-1/2 -translate-x-1/2 mt-2 opacity-0 group-hover:opacity-100 pointer-events-none transition bg-gray-900 text-white text-xs rounded px-2 py-1 z-50 whitespace-nowrap">
                                        {crop.name}
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="h-6 border-l border-gray-300 dark:border-gray-600 mx-4" />
                        {/* Simulation Controls */}
                        <div className="flex items-center gap-2">
                            {/* Start Simulation */}
                            <button
                                type="button"
                                className="relative group p-2 rounded-lg bg-green-100 dark:bg-green-900/30 hover:bg-green-200 dark:hover:bg-green-900 text-green-700 dark:text-green-300 transition"
                                onClick={handleStartSimulation}
                            >
                                <Play className="h-5 w-5" />
                                <span className="absolute left-1/2 -translate-x-1/2 mt-2 opacity-0 group-hover:opacity-100 pointer-events-none transition bg-gray-900 text-white text-xs rounded px-2 py-1 z-50 whitespace-nowrap">
                                    Start Simulation
                                </span>
                            </button>
                            {/* Pause Simulation */}
                            <button
                                type="button"
                                className="relative group p-2 rounded-lg bg-yellow-100 dark:bg-yellow-900/30 hover:bg-yellow-200 dark:hover:bg-yellow-900 text-yellow-700 dark:text-yellow-300 transition"
                                onClick={handlePauseSimulation}
                            >
                                <Pause className="h-5 w-5" />
                                <span className="absolute left-1/2 -translate-x-1/2 mt-2 opacity-0 group-hover:opacity-100 pointer-events-none transition bg-gray-900 text-white text-xs rounded px-2 py-1 z-50 whitespace-nowrap">
                                    Pause Simulation
                                </span>
                            </button>
                            {/* Reset Simulation */}
                            <button
                                type="button"
                                className="relative group p-2 rounded-lg bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-900 text-red-700 dark:text-red-300 transition"
                                onClick={handleResetSimulation}
                            >
                                <RotateCcw className="h-5 w-5" />
                                <span className="absolute left-1/2 -translate-x-1/2 mt-2 opacity-0 group-hover:opacity-100 pointer-events-none transition bg-gray-900 text-white text-xs rounded px-2 py-1 z-50 whitespace-nowrap">
                                    Reset Simulation
                                </span>
                            </button>
                            {/* Simulation Settings */}
                            <button
                                type="button"
                                className="relative group p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 transition"
                                onClick={handleOpenSimulationSettings}
                            >
                                <Settings className="h-5 w-5" />
                                <span className="absolute left-1/2 -translate-x-1/2 mt-2 opacity-0 group-hover:opacity-100 pointer-events-none transition bg-gray-900 text-white text-xs rounded px-2 py-1 z-50 whitespace-nowrap">
                                    Simulation Settings
                                </span>
                            </button>
                        </div>
                        <div className="flex-1" />
                        {/* Simulation Status/Info */}
                        <SimulationManager className="flex items-center gap-2" />
                    </div>

                    {/* Content Grid */}
                    <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 p-6">
                        {/* Map Section */}
                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
                            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                                        <MapPin className="h-5 w-5" />
                                        Farm Location
                                    </h2>
                                    <div className="flex gap-2">
                                        {Object.entries(MAP_STYLES).map(([key, style]) => {
                                            const IconComponent = style.icon;
                                            return (
                                                <button
                                                    key={key}
                                                    onClick={() => handleStyleChange(key)}
                                                    className={`p-2 rounded-lg border transition-colors ${
                                                        selectedStyle === key
                                                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                                                            : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                                                    }`}
                                                >
                                                    <IconComponent className="h-4 w-4" />
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                            <div
                                ref={mapContainerRef}
                                className={`h-96 w-full relative ${isDragging ? 'bg-green-50 dark:bg-green-900/20 border-2 border-green-400 border-dashed' : ''}`}
                                onDrop={handleMapDrop}
                                onDragOver={handleMapDragOver}
                                onDragLeave={handleMapDragLeave}
                            >
                                {isDragging && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-green-50/80 dark:bg-green-900/20 z-10">
                                        <div className="text-green-600 dark:text-green-400 text-lg font-semibold">
                                            Drop plant here
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Farm Details Section */}
                        <div className="space-y-6">
                            {/* Basic Information */}
                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
                                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4 flex items-center gap-2">
                                    <Info className="h-5 w-5" />
                                    Farm Information
                                </h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Area</label>
                                        <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                                            {selectedFarm.area} {selectedFarm.area_unit}
                                        </p>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Created</label>
                                        <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                                            {new Date(selectedFarm.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Status</label>
                                        <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                                            {selectedFarm.is_active ? 'Active' : 'Inactive'}
                                        </p>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Last Updated</label>
                                        <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                                            {new Date(selectedFarm.updated_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Planted Crops */}
                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
                                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4 flex items-center gap-2">
                                    <Leaf className="h-5 w-5" />
                                    Planted Crops ({plantedCrops.length})
                                </h3>
                                {plantedCrops.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {plantedCrops.map((crop) => (
                                            <div key={crop.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                                                <img
                                                    src={crop.icon}
                                                    alt={crop.name}
                                                    className="h-8 w-8 object-contain"
                                                    onError={(e) => {
                                                        // Fallback to a default icon if the image fails to load
                                                        e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTE2IDI4QzIyLjYyNzQgMjggMjggMjIuNjI3NCAyOCAxNkMyOCA5LjM3MjU4IDIyLjYyNzQgNCAxNiA0QzkuMzcyNTggNCA0IDkuMzcyNTggNCAxNkM0IDIyLjYyNzQgOS4zNzI1OCAyOCAxNiAyOFoiIGZpbGw9IiMxMEE5NTAiLz4KPHBhdGggZD0iTTE2IDEwQzE4LjIwOTEgMTAgMjAgMTEuNzkwOSAyMCAxNEMyMCAxNi4yMDkxIDE4LjIwOTEgMTggMTYgMThDMTMuNzkwOSAxOCAxMiAxNi4yMDkxIDEyIDE0QzEyIDExLjc5MDkgMTMuNzkwOSAxMCAxNiAxMFoiIGZpbGw9IndoaXRlIi8+Cjwvc3ZnPgo=';
                                                    }}
                                                />
                                                <div className="flex-1">
                                                    <h4 className="font-medium text-gray-800 dark:text-gray-200">{crop.name}</h4>
                                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                                        Planted: {crop.plantedAt.toLocaleDateString()}
                                                    </p>
                                                </div>
                                                <button
                                                    onClick={() => setPlantedCrops(prev => prev.filter(p => p.id !== crop.id))}
                                                    className="text-red-500 hover:text-red-700 p-1"
                                                    title="Remove plant"
                                                >
                                                    <X className="h-4 w-4" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                                        <Leaf className="h-12 w-12 mx-auto mb-3 opacity-50" />
                                        <p>No crops planted yet. Drag and drop plants from the toolbar above onto the map.</p>
                                    </div>
                                )}
                            </div>

                            {/* Agricultural Analysis */}
                            {agriculturalData && (
                                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
                                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4 flex items-center gap-2">
                                        <BarChart3 className="h-5 w-5" />
                                        Agricultural Analysis
                                    </h3>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Agricultural Score</label>
                                            <p className="text-2xl font-bold text-green-600">
                                                {agriculturalData.agricultural_score}/100
                                            </p>
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Suitability Level</label>
                                            <p className="text-lg font-semibold text-blue-600">
                                                {agriculturalData.suitability_level}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Loading Analysis */}
                            {isLoading && (
                                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
                                    <div className="flex items-center gap-3">
                                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                                        <span className="text-gray-600 dark:text-gray-400">Loading agricultural analysis...</span>
                                    </div>
                                </div>
                            )}

                            {/* Error State */}
                            {error && (
                                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
                                    <div className="flex items-center gap-2">
                                        <AlertTriangle className="h-5 w-5 text-red-500" />
                                        <span className="text-red-700 dark:text-red-400">{error}</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
