import { useRef, useEffect, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';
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
    Edit3,
    Save,
    X,
    Trash2,
    Eye,
    EyeOff,
    Layers,
    Settings,
    Navigation,
    RotateCcw,
    Maximize2,
    Minimize2,
    Plus,
    Grid3X3,
    Map,
    Globe,
    Satellite,
    Mountain,
    Sun,
    Moon,
    Palette
    , Wallet
} from 'lucide-react';
import TilesetManager from '@/components/TilesetManager';
import Swal from 'sweetalert2';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: dashboard().url,
    },
];

// Initial map configuration
const INITIAL_CENTER: [number, number] = [37.9062, 0.0236]; // Kenya coordinates
const INITIAL_ZOOM = 10.12;

// Map style options with icons
const MAP_STYLES = {
    satellite: {
        name: 'Satellite',
        style: 'mapbox://styles/mapbox/satellite-v9',
        icon: Satellite
    },
    streets: {
        name: 'Streets',
        style: 'mapbox://styles/mapbox/streets-v12',
        icon: Map
    },
    outdoors: {
        name: 'Topographic',
        style: 'mapbox://styles/mapbox/outdoors-v12',
        icon: Mountain
    },
    light: {
        name: 'Light',
        style: 'mapbox://styles/mapbox/light-v11',
        icon: Sun
    },
    dark: {
        name: 'Dark',
        style: 'mapbox://styles/mapbox/dark-v11',
        icon: Moon
    },
    emerald: {
        name: 'Emerald',
        style: 'mapbox://styles/mapbox/emerald-v8',
        icon: Globe
    }
};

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

export default function Dashboard() {
    const { auth } = usePage<SharedData>().props;
    const mapRef = useRef<mapboxgl.Map | null>(null);
    const mapContainerRef = useRef<HTMLDivElement | null>(null);
    const searchBoxRef = useRef<any>(null);
    const drawRef = useRef<MapboxDraw | null>(null);

    // State for map center and zoom
    const [center, setCenter] = useState<[number, number]>(INITIAL_CENTER);
    const [zoom, setZoom] = useState<number>(INITIAL_ZOOM);
    const [hasMoved, setHasMoved] = useState<boolean>(false);
    const [selectedStyle, setSelectedStyle] = useState<string>('satellite');
    const [pitch, setPitch] = useState<number>(0);
    const [bearing, setBearing] = useState<number>(0);

    // Agricultural data state
    const [selectedLocation, setSelectedLocation] = useState<{lat: number, lng: number} | null>(null);
    const [agriculturalData, setAgriculturalData] = useState<AgriculturalData | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [analysisComplete, setAnalysisComplete] = useState<boolean>(false);

    // Drawing and land parcel state
    const [isDrawingMode, setIsDrawingMode] = useState<boolean>(false);
    const [landParcels, setLandParcels] = useState<LandParcel[]>([]);
    const [showSaveDialog, setShowSaveDialog] = useState<boolean>(false);
    const [currentDrawing, setCurrentDrawing] = useState<any>(null);
    const [parcelName, setParcelName] = useState<string>('');
    const [parcelDescription, setParcelDescription] = useState<string>('');
    const [isSaving, setIsSaving] = useState<boolean>(false);
    const [parcelsVisible, setParcelsVisible] = useState<boolean>(true);

    // Tileset state
    const [showTilesetManager, setShowTilesetManager] = useState<boolean>(false);
    const [selectedTileset, setSelectedTileset] = useState<any>(null);

    // Sidebar state
    const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);

    // Mouse coordinates state
    const [mouseCoordinates, setMouseCoordinates] = useState<{lat: number, lng: number} | null>(null);

    // Analysis mode state
    const [isAnalysisMode, setIsAnalysisMode] = useState<boolean>(false);

    // Wallet / Onchain state
    const [showWalletModal, setShowWalletModal] = useState<boolean>(false);
    const [selectedParcelForOnchain, setSelectedParcelForOnchain] = useState<LandParcel | null>(null);
    const [isWalletConnecting, setIsWalletConnecting] = useState<boolean>(false);
    const [walletAccount, setWalletAccount] = useState<string | null>(null);
    const [walletError, setWalletError] = useState<string | null>(null);
    const [walletChainId, setWalletChainId] = useState<string | null>(null);

    // Helper function to safely format numbers
    const formatNumber = (value: any, decimals: number = 4): string => {
        if (typeof value === 'number') {
            return value.toFixed(decimals);
        }
        if (typeof value === 'string' && !isNaN(parseFloat(value))) {
            return parseFloat(value).toFixed(decimals);
        }
        return 'N/A';
    };

    // Fetch agricultural data from Laravel API with proper error handling
    const fetchAgriculturalData = async (latitude: number, longitude: number) => {
        console.log(`Fetching agricultural data for location: ${latitude}, ${longitude}`);
        setIsLoading(true);
        setError(null);

        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000);

            const response = await axios.get('/api/agricultural/data', {
                params: {
                    latitude,
                    longitude,
                    radius: 5
                },
                signal: controller.signal,
                timeout: 10000,
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                }
            });

            clearTimeout(timeoutId);

            if (response.data && response.data.success) {
                console.log('📊 Agricultural Data:', response.data);
                setAgriculturalData(response.data.data);
                setAnalysisComplete(true);
            } else {
                throw new Error('Invalid response format');
            }
        } catch (err: any) {
            console.error('❌ Error fetching agricultural data:', err);

            if (err.name === 'AbortError') {
                setError('Request timed out. Please try again.');
            } else if (err.response) {
                setError(`Server error: ${err.response.status} - ${err.response.data?.message || 'Unknown error'}`);
            } else if (err.request) {
                setError('Network error. Please check your connection.');
            } else {
                setError('An unexpected error occurred. Please try again.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    // Fetch user's land parcels
    const fetchLandParcels = async () => {
        if (!auth.user) return;

        try {
            const response = await axios.get('/api/land-parcels', {
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${auth.user.token || ''}`,
                }
            });

            if (response.data && response.data.success) {
                setLandParcels(response.data.data);
                console.log('📍 Land Parcels loaded:', response.data.data);
            }
        } catch (err: any) {
            console.error('❌ Error fetching land parcels:', err);
        }
    };

    // Save land parcel with SweetAlert2
    const saveLandParcel = async () => {
        if (!currentDrawing || !auth.user || !parcelName.trim()) return;

        setIsSaving(true);
        try {
            const response = await axios.post('/api/land-parcels', {
                name: parcelName.trim(),
                description: parcelDescription.trim() || null,
                geometry: currentDrawing.geometry,
                color: '#3B82F6'
            }, {
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${auth.user.token || ''}`,
                }
            });

            if (response.data && response.data.success) {
                console.log('✅ Land parcel saved:', response.data.data);

                // Add to local state
                setLandParcels(prev => [response.data.data, ...prev]);

                // Clear form
                setParcelName('');
                setParcelDescription('');
                setShowSaveDialog(false);
                setCurrentDrawing(null);

                // Clear drawing
                if (drawRef.current) {
                    drawRef.current.deleteAll();
                }

                // Show success alert
                Swal.fire({
                    title: 'Success!',
                    text: 'Land parcel saved successfully!',
                    icon: 'success',
                    confirmButtonText: 'OK',
                    customClass: {
                        popup: 'rounded-lg',
                        confirmButton: 'bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg'
                    }
                });
            }
        } catch (err: any) {
            console.error('❌ Error saving land parcel:', err);

            Swal.fire({
                title: 'Error!',
                text: 'Failed to save land parcel. Please try again.',
                icon: 'error',
                confirmButtonText: 'OK',
                customClass: {
                    popup: 'rounded-lg',
                    confirmButton: 'bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg'
                }
            });
        } finally {
            setIsSaving(false);
        }
    };

    // Delete land parcel with SweetAlert2
    const deleteLandParcel = async (parcelId: number) => {
        if (!auth.user) return;

        const result = await Swal.fire({
            title: 'Are you sure?',
            text: "You won't be able to revert this!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: 'Yes, delete it!',
            customClass: {
                popup: 'rounded-lg',
                confirmButton: 'bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg',
                cancelButton: 'bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg'
            }
        });

        if (result.isConfirmed) {
            try {
                const response = await axios.delete(`/api/land-parcels/${parcelId}`, {
                    headers: {
                        'Authorization': `Bearer ${auth.user.token || ''}`,
                    }
                });

                if (response.data && response.data.success) {
                    setLandParcels(prev => prev.filter(p => p.id !== parcelId));
                    console.log('🗑️ Land parcel deleted');

                    Swal.fire({
                        title: 'Deleted!',
                        text: 'Land parcel has been deleted.',
                        icon: 'success',
                        confirmButtonText: 'OK',
                        customClass: {
                            popup: 'rounded-lg',
                            confirmButton: 'bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg'
                        }
                    });
                }
            } catch (err: any) {
                console.error('❌ Error deleting land parcel:', err);

                Swal.fire({
                    title: 'Error!',
                    text: 'Failed to delete land parcel. Please try again.',
                    icon: 'error',
                    confirmButtonText: 'OK',
                    customClass: {
                        popup: 'rounded-lg',
                        confirmButton: 'bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg'
                    }
                });
            }
        }
    };

    // Handle map click with debouncing
    const handleMapClick = (e: mapboxgl.MapMouseEvent) => {
        if (isDrawingMode) return;
        if (!isAnalysisMode) return; // Only analyze when analysis mode is enabled

        const { lng, lat } = e.lngLat;

        console.log(`📍 Map clicked at: ${lat}, ${lng}`);
        setSelectedLocation({ lat, lng });
        setAnalysisComplete(false);

        fetchAgriculturalData(lat, lng);
    };

    // Handle mouse move for coordinates tooltip
    const handleMouseMove = (e: mapboxgl.MapMouseEvent) => {
        const { lng, lat } = e.lngLat;
        setMouseCoordinates({ lat, lng });
    };

    // Initialize Mapbox Draw with proper polygon drawing
    const initializeDrawing = () => {
        if (!mapRef.current) return;

        const draw = new MapboxDraw({
            displayControlsDefault: false,
            controls: {
                polygon: true,
                trash: true
            },
            defaultMode: 'simple_select',
            // Custom styles for better visibility
            styles: [
                // Polygon fill
                {
                    'id': 'gl-draw-polygon-fill-inactive',
                    'type': 'fill',
                    'filter': ['all',
                        ['==', 'active', 'false'],
                        ['==', '$type', 'Polygon'],
                        ['!=', 'mode', 'static']
                    ],
                    'paint': {
                        'fill-color': '#3B82F6',
                        'fill-outline-color': '#3B82F6',
                        'fill-opacity': 0.3
                    }
                },
                // Polygon stroke
                {
                    'id': 'gl-draw-polygon-stroke-inactive',
                    'type': 'line',
                    'filter': ['all',
                        ['==', 'active', 'false'],
                        ['==', '$type', 'Polygon'],
                        ['!=', 'mode', 'static']
                    ],
                    'layout': {
                        'line-cap': 'round',
                        'line-join': 'round'
                    },
                    'paint': {
                        'line-color': '#3B82F6',
                        'line-width': 3
                    }
                },
                // Active polygon fill
                {
                    'id': 'gl-draw-polygon-fill-active',
                    'type': 'fill',
                    'filter': ['all',
                        ['==', 'active', 'true'],
                        ['==', '$type', 'Polygon']
                    ],
                    'paint': {
                        'fill-color': '#3B82F6',
                        'fill-outline-color': '#3B82F6',
                        'fill-opacity': 0.5
                    }
                },
                // Active polygon stroke
                {
                    'id': 'gl-draw-polygon-stroke-active',
                    'type': 'line',
                    'filter': ['all',
                        ['==', 'active', 'true'],
                        ['==', '$type', 'Polygon']
                    ],
                    'layout': {
                        'line-cap': 'round',
                        'line-join': 'round'
                    },
                    'paint': {
                        'line-color': '#3B82F6',
                        'line-width': 4
                    }
                },
                // Vertex points
                {
                    'id': 'gl-draw-point-point-stroke-inactive',
                    'type': 'circle',
                    'filter': ['all',
                        ['==', 'active', 'false'],
                        ['==', '$type', 'Point'],
                        ['==', 'meta', 'feature'],
                        ['==', '$type', 'Point']
                    ],
                    'paint': {
                        'circle-radius': 5,
                        'circle-opacity': 1,
                        'circle-color': '#3B82F6'
                    }
                },
                // Active vertex points
                {
                    'id': 'gl-draw-point-point-stroke-active',
                    'type': 'circle',
                    'filter': ['all',
                        ['==', 'active', 'true'],
                        ['==', '$type', 'Point'],
                        ['==', 'meta', 'feature']
                    ],
                    'paint': {
                        'circle-radius': 7,
                        'circle-color': '#3B82F6'
                    }
                }
            ]
        });

        mapRef.current.addControl(draw as any, 'top-left');
        drawRef.current = draw;

        // Handle drawing events
        mapRef.current.on('draw.create', (e: any) => {
            console.log('�� Shape created:', e.features[0]);
            const feature = e.features[0];

            // Validate that it's a polygon with at least 4 points
            if (feature.geometry.type === 'Polygon') {
                const coordinates = feature.geometry.coordinates[0];
                if (coordinates.length >= 4) {
                    setCurrentDrawing(feature);
                    setShowSaveDialog(true);
                } else {
                    // Delete the invalid polygon
                    draw.delete(feature.id);
                    Swal.fire({
                        title: 'Invalid Polygon',
                        text: 'Please draw a polygon with at least 4 points.',
                        icon: 'warning',
                        confirmButtonText: 'OK',
                        customClass: {
                            popup: 'rounded-lg',
                            confirmButton: 'bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg'
                        }
                    });
                }
            }
        });

        mapRef.current.on('draw.update', (e: any) => {
            console.log('✏️ Shape updated:', e.features[0]);
            setCurrentDrawing(e.features[0]);
        });

        mapRef.current.on('draw.delete', (e: any) => {
            console.log('🗑️ Shape deleted');
            setCurrentDrawing(null);
            setShowSaveDialog(false);
        });
    };

    // Load existing land parcels on map
    const loadParcelsOnMap = () => {
        if (!mapRef.current || !parcelsVisible) return;

        if (mapRef.current.getLayer('land-parcels-fill')) {
            mapRef.current.removeLayer('land-parcels-fill');
        }
        if (mapRef.current.getLayer('land-parcels-line')) {
            mapRef.current.removeLayer('land-parcels-line');
        }
        if (mapRef.current.getSource('land-parcels')) {
            mapRef.current.removeSource('land-parcels');
        }

        if (landParcels.length === 0) return;

        const geojson = {
            type: 'FeatureCollection' as const,
            features: landParcels.map(parcel => ({
                type: 'Feature' as const,
                properties: {
                    id: parcel.id,
                    name: parcel.name,
                    color: parcel.color,
                    area: parcel.area
                },
                geometry: parcel.geometry
            }))
        };

        mapRef.current.addSource('land-parcels', {
            type: 'geojson',
            data: geojson
        });

        mapRef.current.addLayer({
            id: 'land-parcels-fill',
            type: 'fill',
            source: 'land-parcels',
            paint: {
                'fill-color': ['get', 'color'],
                'fill-opacity': 0.3
            }
        });

        mapRef.current.addLayer({
            id: 'land-parcels-line',
            type: 'line',
            source: 'land-parcels',
            paint: {
                'line-color': ['get', 'color'],
                'line-width': 2
            }
        });

        mapRef.current.on('click', 'land-parcels-fill', (e) => {
            if (e.features && e.features[0]) {
                const properties = e.features[0].properties;
                if (properties) {
                    new mapboxgl.Popup()
                        .setLngLat(e.lngLat)
                        .setHTML(`
                            <div class="p-2">
                                <h3 class="font-bold">${properties.name}</h3>
                                <p class="text-sm">Area: ${properties.area} hectares</p>
                            </div>
                        `)
                        .addTo(mapRef.current!);
                }
            }
        });

        mapRef.current.on('mouseenter', 'land-parcels-fill', () => {
            mapRef.current!.getCanvas().style.cursor = 'pointer';
        });

        mapRef.current.on('mouseleave', 'land-parcels-fill', () => {
            mapRef.current!.getCanvas().style.cursor = '';
        });
    };

    // Initialize Mapbox Search JS
    const initializeSearchBox = () => {
        if (typeof window !== 'undefined' && (window as any).MapboxSearchBox) {
            const searchBox = new (window as any).MapboxSearchBox();
            searchBox.accessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

            searchBox.options = {
                proximity: [37.9062, 0.0236],
                bbox: [
                    [33.9, -4.7],
                    [41.9, 5.5]
                ],
                country: 'KE',
                types: 'place,locality,neighborhood,address,poi'
            };

            searchBox.placeholder = 'Search for farms, locations in Kenya';
            searchBox.marker = true;
            searchBox.mapboxgl = mapboxgl;
            searchBox.componentOptions = {
                allowReverse: true,
                flipCoordinates: true
            };

            searchBox.addEventListener('retrieve', (event: any) => {
                console.log('🔍 Search result selected:', event.detail);
                const result = event.detail;
                if (result && result.geometry && result.geometry.coordinates) {
                    const [lng, lat] = result.geometry.coordinates;
                    console.log(`📍 Flying to search result: ${lat}, ${lng}`);

                    setSelectedLocation({ lat, lng });
                    setAnalysisComplete(false);
                    fetchAgriculturalData(lat, lng);
                }
            });

            if (mapRef.current) {
                mapRef.current.addControl(searchBox);
                searchBoxRef.current = searchBox;
            }
        }
    };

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
                center: center,
                zoom: zoom,
                style: MAP_STYLES[selectedStyle as keyof typeof MAP_STYLES].style,
                pitch: pitch,
                bearing: bearing,
                antialias: true,
                attributionControl: true,
                logoPosition: 'bottom-right'
            });

            mapRef.current.on('click', handleMapClick);
            mapRef.current.on('mousemove', handleMouseMove);

            mapRef.current.on('move', () => {
                if (mapRef.current) {
                    const mapCenter = mapRef.current.getCenter();
                    const mapZoom = mapRef.current.getZoom();
                    const mapPitch = mapRef.current.getPitch();
                    const mapBearing = mapRef.current.getBearing();

                    setCenter([mapCenter.lng, mapCenter.lat]);
                    setZoom(mapZoom);
                    setPitch(mapPitch);
                    setBearing(mapBearing);

                    const distance = Math.sqrt(
                        Math.pow(mapCenter.lng - INITIAL_CENTER[0], 2) +
                        Math.pow(mapCenter.lat - INITIAL_CENTER[1], 2)
                    );
                    const zoomDiff = Math.abs(mapZoom - INITIAL_ZOOM);

                    setHasMoved(distance > 0.01 || zoomDiff > 0.1);
                }
            });

            mapRef.current.on('load', () => {
                initializeDrawing();

                if (!(window as any).MapboxSearchBox) {
                    const script = document.createElement('script');
                    script.src = 'https://api.mapbox.com/search-js/v1.2.0/web.js';
                    script.defer = true;
                    script.onload = () => {
                        console.log('🔍 Mapbox Search JS loaded');
                        initializeSearchBox();
                    };
                    document.head.appendChild(script);
                } else {
                    initializeSearchBox();
                }

                loadParcelsOnMap();
            });
        }

        fetchLandParcels();

        return () => {
            if (mapRef.current) {
                mapRef.current.remove();
            }
        };
    }, [selectedStyle]);

    useEffect(() => {
        if (mapRef.current && mapRef.current.isStyleLoaded()) {
            loadParcelsOnMap();
        }
    }, [landParcels, parcelsVisible]);

    // Handle reset button click
    const handleResetClick = () => {
        if (mapRef.current) {
            mapRef.current.flyTo({
                center: INITIAL_CENTER,
                zoom: INITIAL_ZOOM,
                pitch: 0,
                bearing: 0,
                duration: 3000,
                essential: true
            });
        }
    };

    // Handle style change
    const handleStyleChange = (newStyle: string) => {
        setSelectedStyle(newStyle);
        if (mapRef.current) {
            mapRef.current.setStyle(MAP_STYLES[newStyle as keyof typeof MAP_STYLES].style);
        }
    };

    // Handle 3D controls
    const handlePitchChange = (newPitch: number) => {
        setPitch(newPitch);
        if (mapRef.current) {
            mapRef.current.easeTo({
                pitch: newPitch,
                duration: 1000
            });
        }
    };

    const handleBearingChange = (newBearing: number) => {
        setBearing(newBearing);
        if (mapRef.current) {
            mapRef.current.easeTo({
                bearing: newBearing,
                duration: 1000
            });
        }
    };

    // Toggle drawing mode
    const toggleDrawingMode = () => {
        setIsDrawingMode(!isDrawingMode);
        if (drawRef.current) {
            if (!isDrawingMode) {
                drawRef.current.changeMode('draw_polygon');
            } else {
                drawRef.current.changeMode('simple_select');
            }
        }
    };

    // Toggle analysis mode
    const toggleAnalysisMode = () => {
        setIsAnalysisMode(!isAnalysisMode);
        // Reset any existing analysis when disabling
        if (isAnalysisMode) {
            setSelectedLocation(null);
            setAgriculturalData(null);
            setAnalysisComplete(false);
            setError(null);
        }
    };

    // Handle tileset selection
    const handleTilesetSelect = (tileset: any) => {
        setSelectedTileset(tileset);
        console.log('Selected tileset:', tileset);
    };

    // Open onchain modal for a specific parcel
    const openOnchainModal = (parcel: LandParcel) => {
        setSelectedParcelForOnchain(parcel);
        setWalletError(null);
        setShowWalletModal(true);
    };

    const closeOnchainModal = () => {
        setShowWalletModal(false);
        setSelectedParcelForOnchain(null);
        setWalletError(null);
    };

    // MetaMask connect and optional contract activation
    const connectMetaMaskAndActivate = async () => {
        try {
            setIsWalletConnecting(true);
            setWalletError(null);

            const { ethereum } = window as any;
            if (!ethereum) {
                setWalletError('MetaMask not detected. Please install MetaMask.');
                return;
            }

            const accounts: string[] = await ethereum.request({ method: 'eth_requestAccounts' });
            const chainId: string = await ethereum.request({ method: 'eth_chainId' });
            setWalletAccount(accounts?.[0] || null);
            setWalletChainId(chainId || null);

            // Optional: guarded contract call
            const onchainEnabled = import.meta.env.VITE_ONCHAIN_ENABLED === 'true';
            const contractAddress = import.meta.env.VITE_CONTRACT_ADDRESS as string | undefined;
            const contractAbi = (window as any).CONTRACT_ABI; // Provide globally or replace with import

            if (onchainEnabled && contractAddress && contractAbi && selectedParcelForOnchain) {
                if (!(window as any).ethers) {
                    await new Promise((resolve, reject) => {
                        const script = document.createElement('script');
                        script.src = 'https://cdn.jsdelivr.net/npm/ethers@6/dist/ethers.min.js';
                        script.async = true;
                        script.onload = () => resolve(true);
                        script.onerror = () => reject(new Error('Failed to load ethers library'));
                        document.head.appendChild(script);
                    });
                }
                const ethersLib: any = (window as any).ethers;
                const provider = new ethersLib.BrowserProvider(ethereum);
                const signer = await provider.getSigner();
                const contract = new ethersLib.Contract(contractAddress, contractAbi, signer);

                try {
                    const tx = await contract.activateParcel(
                        selectedParcelForOnchain.id,
                        // example: pass area as integer units if needed
                        (selectedParcelForOnchain.area ?? 0)
                    );
                    await tx.wait();
                    Swal.fire({
                        title: 'Onchain Success',
                        text: 'Parcel activated onchain successfully.',
                        icon: 'success',
                        confirmButtonText: 'OK',
                        customClass: {
                            popup: 'rounded-lg',
                            confirmButton: 'bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg'
                        }
                    });
                    closeOnchainModal();
                } catch (txErr: any) {
                    console.error('Contract call failed', txErr);
                    setWalletError(txErr?.reason || txErr?.message || 'Contract call failed.');
                }
            } else {
                Swal.fire({
                    title: 'Wallet Connected',
                    text: `Connected account: ${accounts?.[0] || ''}`,
                    icon: 'success',
                    confirmButtonText: 'OK',
                    customClass: {
                        popup: 'rounded-lg',
                        confirmButton: 'bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg'
                    }
                });
            }
        } catch (err: any) {
            console.error('Wallet connect error', err);
            setWalletError(err?.message || 'Failed to connect wallet.');
        } finally {
            setIsWalletConnecting(false);
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Farm Navigators - Agricultural Dashboard" />
            <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
                {/* Main Map Area */}
                <div className="flex-1 relative">
                    {/* Coordinates Tooltip */}
                    {mouseCoordinates && (
                        <div className="absolute top-4 left-4 z-20 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-2">
                            <div className="text-xs font-mono text-gray-600 dark:text-gray-400">
                                <div>Lat: {mouseCoordinates.lat.toFixed(6)}</div>
                                <div>Lng: {mouseCoordinates.lng.toFixed(6)}</div>
                            </div>
                        </div>
                    )}

                    {/* Map Container */}
                    <div
                        ref={mapContainerRef}
                        className="h-full w-full"
                        style={{ minHeight: '100vh' }}
                    />

                    {/* Loading Overlay */}
                    {isLoading && (
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center z-20">
                            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-xl">
                                <div className="flex items-center gap-3">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                                    <span className="text-gray-800 dark:text-gray-200">Analyzing location...</span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Sidebar */}
                {sidebarOpen && (
                    <div className="w-96 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex flex-col">
                        {/* Sidebar Header with Controls */}
                        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                                    <Settings className="h-5 w-5" />
                                    Map Controls
                                </h2>
                                <button
                                    onClick={() => setSidebarOpen(false)}
                                    className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            {/* Quick Controls */}
                            <div className="flex gap-2">
                                {hasMoved && (
                                    <button
                                        onClick={handleResetClick}
                                        className="flex items-center gap-2 px-3 py-2 bg-red-500 hover:bg-red-600 text-white text-sm rounded-lg transition-colors"
                                    >
                                        <RotateCcw className="h-4 w-4" />
                                        Reset
                                    </button>
                                )}

                                <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2">
                                    <span>Lng: {center[0].toFixed(4)}</span>
                                    <span>Lat: {center[1].toFixed(4)}</span>
                                    <span>Zoom: {zoom.toFixed(2)}</span>
                                </div>
                            </div>
                        </div>

                        {/* Sidebar Content */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-6">
                            {/* Map Style Selector */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                                    Map Style
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    {Object.entries(MAP_STYLES).map(([key, style]) => {
                                        const IconComponent = style.icon;
                                        return (
                                            <button
                                                key={key}
                                                onClick={() => handleStyleChange(key)}
                                                className={`flex items-center gap-2 p-3 rounded-lg border transition-colors ${
                                                    selectedStyle === key
                                                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                                                        : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                                                }`}
                                            >
                                                <IconComponent className="h-4 w-4" />
                                                <span className="text-sm font-medium">{style.name}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* 3D Controls */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                                    3D Controls
                                </label>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                                            Pitch: {pitch.toFixed(0)}°
                                        </label>
                                        <input
                                            type="range"
                                            min="0"
                                            max="60"
                                            value={pitch}
                                            onChange={(e) => handlePitchChange(Number(e.target.value))}
                                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                                            Bearing: {bearing.toFixed(0)}°
                                        </label>
                                        <input
                                            type="range"
                                            min="0"
                                            max="360"
                                            value={bearing}
                                            onChange={(e) => handleBearingChange(Number(e.target.value))}
                                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Analysis Controls */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                                    Analysis Tools
                                </label>
                                <div className="space-y-3">
                                    <button
                                        onClick={toggleAnalysisMode}
                                        className={`w-full flex items-center gap-2 p-3 rounded-lg border transition-colors ${
                                            isAnalysisMode
                                                ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300'
                                                : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                                        }`}
                                    >
                                        <BarChart3 className="h-4 w-4" />
                                        <span className="text-sm font-medium">
                                            {isAnalysisMode ? 'Exit Analysis' : 'Quick Analysis'}
                                        </span>
                                    </button>
                                </div>
                            </div>

                            {/* Drawing Controls */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                                    Land Management
                                </label>
                                <div className="space-y-3">
                                    <button
                                        onClick={toggleDrawingMode}
                                        className={`w-full flex items-center gap-2 p-3 rounded-lg border transition-colors ${
                                            isDrawingMode
                                                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                                                : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                                        }`}
                                    >
                                        <Edit3 className="h-4 w-4" />
                                        <span className="text-sm font-medium">
                                            {isDrawingMode ? 'Exit Drawing' : 'Draw Land Parcel'}
                                        </span>
                                    </button>

                                    <button
                                        onClick={() => setParcelsVisible(!parcelsVisible)}
                                        className={`w-full flex items-center gap-2 p-3 rounded-lg border transition-colors ${
                                            parcelsVisible
                                                ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300'
                                                : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                                        }`}
                                    >
                                        {parcelsVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                                        <span className="text-sm font-medium">
                                            {parcelsVisible ? 'Hide Parcels' : 'Show Parcels'}
                                        </span>
                                    </button>

                                    <button
                                        onClick={() => setShowTilesetManager(!showTilesetManager)}
                                        className={`w-full flex items-center gap-2 p-3 rounded-lg border transition-colors ${
                                            showTilesetManager
                                                ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300'
                                                : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                                        }`}
                                    >
                                        <Layers className="h-4 w-4" />
                                        <span className="text-sm font-medium">
                                            {showTilesetManager ? 'Hide Tilesets' : 'Manage Tilesets'}
                                        </span>
                                    </button>
                                </div>
                            </div>

                            {/* Land Parcels List */}
                            {landParcels.length > 0 && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                                        Your Land Parcels ({landParcels.length})
                                    </label>
                                    <div className="space-y-2 max-h-48 overflow-y-auto">
                                        {landParcels.map((parcel) => (
                                            <div key={parcel.id} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3 border border-gray-200 dark:border-gray-600">
                                                <div className="flex items-start justify-between mb-2">
                                                    <h4 className="font-medium text-gray-800 dark:text-gray-200 text-sm">{parcel.name}</h4>
                                                    <button
                                                        onClick={() => deleteLandParcel(parcel.id)}
                                                        className="text-red-500 hover:text-red-700 p-1"
                                                    >
                                                        <Trash2 className="w-3 h-3" />
                                                    </button>
                                                </div>
                                                {parcel.description && (
                                                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">{parcel.description}</p>
                                                )}
                                                <div className="flex items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
                                                    <div className="flex items-center gap-2">
                                                        <span>Area: {parcel.area} ha</span>
                                                        <div className="w-3 h-3 rounded" style={{ backgroundColor: parcel.color }}></div>
                                                    </div>
                                                    <button
                                                        onClick={() => openOnchainModal(parcel)}
                                                        className="inline-flex items-center gap-1 px-2 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded"
                                                    >
                                                        <Wallet className="w-3 h-3" />
                                                        <span>Go Onchain</span>
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Tileset Manager */}
                            {showTilesetManager && (
                                <div>
                                    <TilesetManager
                                        onTilesetSelect={handleTilesetSelect}
                                        selectedTilesetId={selectedTileset?.id}
                                        landParcels={landParcels}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Wallet Connect Modal */}
                {showWalletModal && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 w-full max-w-md mx-4">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                                    <Wallet className="w-5 h-5" />
                                    Connect Wallet
                                </h3>
                                <button onClick={closeOnchainModal} className="text-gray-500 hover:text-gray-700 p-1">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            {selectedParcelForOnchain && (
                                <div className="mb-4 text-sm text-gray-600 dark:text-gray-300">
                                    Activating parcel: <span className="font-medium">{selectedParcelForOnchain.name}</span>
                                </div>
                            )}
                            <div className="space-y-3">
                                <button
                                    onClick={connectMetaMaskAndActivate}
                                    disabled={isWalletConnecting}
                                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg disabled:opacity-50"
                                >
                                    {isWalletConnecting && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>}
                                    <span>Connect with MetaMask</span>
                                </button>
                                <button
                                    disabled
                                    title="WalletConnect coming soon"
                                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gray-200 text-gray-600 rounded-lg cursor-not-allowed"
                                >
                                    WalletConnect (coming soon)
                                </button>
                                {walletAccount && (
                                    <div className="text-xs text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-700 p-2 rounded">
                                        <div>Account: {walletAccount}</div>
                                        {walletChainId && <div>Chain ID: {walletChainId}</div>}
                                    </div>
                                )}
                                {walletError && (
                                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 p-2 rounded">
                                        {walletError}
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center justify-end gap-3 mt-6">
                                <button onClick={closeOnchainModal} className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200">
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Sidebar Toggle Button */}
                {!sidebarOpen && (
                    <button
                        onClick={() => setSidebarOpen(true)}
                        className="fixed top-4 right-4 z-20 flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors shadow-lg"
                    >
                        <Settings className="h-4 w-4" />
                        Show Controls
                    </button>
                )}

                {/* Save Dialog Modal */}
                {showSaveDialog && currentDrawing && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 w-full max-w-md mx-4">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                                    <Save className="w-5 h-5" />
                                    Save Land Parcel
                                </h3>
                                <button
                                    onClick={() => {
                                        setShowSaveDialog(false);
                                        setCurrentDrawing(null);
                                        if (drawRef.current) {
                                            drawRef.current.deleteAll();
                                        }
                                    }}
                                    className="text-gray-500 hover:text-gray-700 p-1"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Parcel Name *
                                    </label>
                                    <input
                                        type="text"
                                        value={parcelName}
                                        onChange={(e) => setParcelName(e.target.value)}
                                        placeholder="e.g., North Field, Main Farm Area"
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Description
                                    </label>
                                    <textarea
                                        value={parcelDescription}
                                        onChange={(e) => setParcelDescription(e.target.value)}
                                        placeholder="Optional description of this land parcel"
                                        rows={3}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                    />
                                </div>

                                <div className="flex items-center justify-end gap-3">
                                    <button
                                        onClick={() => {
                                            setShowSaveDialog(false);
                                            setCurrentDrawing(null);
                                            if (drawRef.current) {
                                                drawRef.current.deleteAll();
                                            }
                                        }}
                                        className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={saveLandParcel}
                                        disabled={!parcelName.trim() || isSaving}
                                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                    >
                                        {isSaving && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>}
                                        Save Parcel
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Success Message */}
                {analysisComplete && agriculturalData && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-8 max-w-2xl mx-4">
                            <div className="text-center">
                                <div className="flex items-center justify-center w-16 h-16 bg-green-100 dark:bg-green-800 rounded-full mx-auto mb-4">
                                    <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
                                </div>

                                <h3 className="text-2xl font-bold text-green-800 dark:text-green-200 mb-2">
                                    🎉 Analysis Complete!
                                </h3>
                                <p className="text-lg text-green-700 dark:text-green-300 mb-6">
                                    Your agricultural analysis has been successfully generated!
                                </p>

                                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-6">
                                    <div className="flex items-center justify-center gap-2 mb-2">
                                        <BarChart3 className="w-5 h-5 text-blue-600" />
                                        <span className="font-semibold text-gray-800 dark:text-gray-200">Analysis Summary</span>
                                    </div>
                                    <div className="text-sm text-gray-600 dark:text-gray-400">
                                        <p>Agricultural Score: <span className="font-bold text-green-600">{agriculturalData.agricultural_score}/100</span></p>
                                        <p>Suitability Level: <span className="font-bold text-blue-600">{agriculturalData.suitability_level}</span></p>
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-4">
                                    <Link
                                        href={farm().url}
                                        className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
                                    >
                                        <MapPin className="w-5 h-5" />
                                        Go to My Farms
                                        <ArrowRight className="w-4 h-4" />
                                    </Link>

                                    <button
                                        onClick={() => {
                                            setAnalysisComplete(false);
                                            setAgriculturalData(null);
                                            setSelectedLocation(null);
                                        }}
                                        className="inline-flex items-center gap-2 px-6 py-3 bg-gray-600 text-white rounded-lg font-medium hover:bg-gray-700 transition-colors"
                                    >
                                        Analyze Another Location
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Error State */}
                {error && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 max-w-md mx-4">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-8 h-8 bg-red-100 dark:bg-red-800 rounded-full flex items-center justify-center">
                                    <span className="text-red-600 dark:text-red-400 text-sm">⚠️</span>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-red-800 dark:text-red-200">Analysis Failed</h3>
                                    <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => {
                                    setError(null);
                                    if (selectedLocation) {
                                        fetchAgriculturalData(selectedLocation.lat, selectedLocation.lng);
                                    }
                                }}
                                className="w-full px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors"
                            >
                                Retry
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
