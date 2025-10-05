import { useState, useEffect } from 'react';
import AppLayout from '@/layouts/app-layout';
import { dashboard, farm } from '@/routes';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, usePage } from '@inertiajs/react';
import axios from 'axios';
import { Download, FileText, BarChart3, MapPin, Calendar, Thermometer, Droplets, Sun, Leaf, TrendingUp, AlertTriangle, CheckCircle, Info, Grid3X3, Activity, Zap, User, Plus } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: dashboard().url,
    },
    {
        title: 'Farm Analysis',
        href: farm().url,
    },
];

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
    color: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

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

export default function Farm() {
    const { auth } = usePage<SharedData>().props;
    
    // Agricultural data state
    const [selectedLocation, setSelectedLocation] = useState<{lat: number, lng: number} | null>(null);
    const [agriculturalData, setAgriculturalData] = useState<AgriculturalData | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<string>('Farm 1');
    
    // Land parcels state
    const [landParcels, setLandParcels] = useState<LandParcel[]>([]);
    const [selectedFarm, setSelectedFarm] = useState<LandParcel | null>(null);
    const [isLoadingParcels, setIsLoadingParcels] = useState<boolean>(true);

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
                // Select the first farm by default
                if (response.data.data.length > 0) {
                    setSelectedFarm(response.data.data[0]);
                    setActiveTab(response.data.data[0].name);
                }
            }
        } catch (err: any) {
            console.error('❌ Error fetching land parcels:', err);
        } finally {
            setIsLoadingParcels(false);
        }
    };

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

    // Fetch agricultural data for selected farm
    const fetchFarmAnalysis = async (farm: LandParcel) => {
        const center = calculateCenter(farm.geometry.coordinates);
        setSelectedLocation(center);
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

    useEffect(() => {
        fetchLandParcels();
    }, []);

    useEffect(() => {
        if (selectedFarm) {
            fetchFarmAnalysis(selectedFarm);
        }
    }, [selectedFarm]);

    // Sample farm data for tabs
    const farmData = [
        {
            id: 'farm1',
            name: 'Farm 1',
            location: 'Nairobi, Kenya',
            coordinates: { lat: -1.286389, lng: 36.817223 },
            score: 85,
            status: 'Excellent',
            lastUpdated: '2024-01-15',
            crops: ['Maize', 'Beans', 'Tomatoes'],
            area: '2.5 acres',
            description: 'Primary agricultural site with mixed crop cultivation',
            manager: 'John Mwangi',
            established: '2020',
            soilType: 'Volcanic',
            irrigation: 'Sprinkler System',
            yield: 'High'
        },
        {
            id: 'farm2',
            name: 'Farm 2',
            location: 'Kisumu, Kenya',
            coordinates: { lat: -0.091702, lng: 34.767956 },
            score: 72,
            status: 'Good',
            lastUpdated: '2024-01-14',
            crops: ['Rice', 'Sugarcane'],
            area: '5.0 acres',
            description: 'Rice and sugarcane plantation with irrigation system',
            manager: 'Sarah Ochieng',
            established: '2019',
            soilType: 'Clay',
            irrigation: 'Flood Irrigation',
            yield: 'Medium'
        },
        {
            id: 'farm3',
            name: 'Farm 3',
            location: 'Mombasa, Kenya',
            coordinates: { lat: -4.043740, lng: 39.668206 },
            score: 68,
            status: 'Moderate',
            lastUpdated: '2024-01-13',
            crops: ['Coconut', 'Cashew'],
            area: '3.2 acres',
            description: 'Coastal farm specializing in tropical crops',
            manager: 'Ahmed Hassan',
            established: '2021',
            soilType: 'Sandy',
            irrigation: 'Drip System',
            yield: 'Medium'
        },
        {
            id: 'farm4',
            name: 'Farm 4',
            location: 'Nakuru, Kenya',
            coordinates: { lat: -0.303099, lng: 36.080026 },
            score: 91,
            status: 'Excellent',
            lastUpdated: '2024-01-16',
            crops: ['Wheat', 'Barley', 'Potatoes'],
            area: '8.0 acres',
            description: 'High-altitude farm with cereal and tuber cultivation',
            manager: 'Mary Wanjiku',
            established: '2018',
            soilType: 'Loamy',
            irrigation: 'Center Pivot',
            yield: 'Very High'
        }
    ];

    // Get current farm data
    const currentFarm = farmData.find(farm => farm.name === activeTab) || farmData[0];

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

    // Fetch agricultural data from Laravel API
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

    // Handle tab change
    const handleTabChange = (farmName: string) => {
        setActiveTab(farmName);
        const farm = farmData.find(f => f.name === farmName);
        if (farm) {
            setSelectedLocation({ lat: farm.coordinates.lat, lng: farm.coordinates.lng });
            fetchAgriculturalData(farm.coordinates.lat, farm.coordinates.lng);
        }
    };

    // Get score color based on agricultural score
    const getScoreColor = (score: number) => {
        if (score >= 80) return 'text-green-600 bg-green-100 border-green-200';
        if (score >= 60) return 'text-blue-600 bg-blue-100 border-blue-200';
        if (score >= 40) return 'text-yellow-600 bg-yellow-100 border-yellow-200';
        if (score >= 20) return 'text-orange-600 bg-orange-100 border-orange-200';
        return 'text-red-600 bg-red-100 border-red-200';
    };

    // Get status color for metrics
    const getStatusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case 'excellent':
            case 'optimal':
            case 'high':
                return 'text-green-600';
            case 'good':
            case 'moderate':
                return 'text-blue-600';
            case 'poor':
            case 'low':
                return 'text-yellow-600';
            case 'very poor':
            case 'very low':
            case 'dry':
                return 'text-red-600';
            default:
                return 'text-gray-600';
        }
    };

    // Download report function
    const downloadReport = () => {
        if (!agriculturalData) return;

        const reportData = {
            farm: activeTab,
            location: agriculturalData.location,
            score: agriculturalData.agricultural_score,
            suitability: agriculturalData.suitability_level,
            factors: agriculturalData.factors,
            nasa_metrics: agriculturalData.nasa_metrics,
            recommendations: agriculturalData.recommendations,
            generated_at: new Date().toISOString()
        };

        const dataStr = JSON.stringify(reportData, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);

        const exportFileDefaultName = `${activeTab}_agricultural_report_${new Date().toISOString().split('T')[0]}.json`;

        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Farm Navigators - Farm Analysis" />
            <div className="flex h-full flex-1 flex-col gap-4 overflow-x-auto rounded-xl p-4">
                {/* Farm Management Header */}
                <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <Grid3X3 className="h-6 w-6 text-green-600" />
                            <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
                                Farm Management System
                            </h2>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-600 dark:text-gray-400">
                                Total Farms: {farmData.length}
                            </span>
                        <button
                                onClick={downloadReport}
                                className="flex items-center gap-2 px-3 py-1 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
                        >
                                <Download className="h-4 w-4" />
                                Export Report
                        </button>
                        </div>
                    </div>
                    </div>

                {/* Farm Tabs */}
                <div className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                    {/* Tab Headers */}
                    <div className="border-b border-gray-200 dark:border-gray-600">
                        <div className="flex overflow-x-auto">
                            {farmData.map((farm) => (
                                <button
                                    key={farm.id}
                                    onClick={() => handleTabChange(farm.name)}
                                    className={`flex items-center gap-3 px-6 py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                                        activeTab === farm.name
                                            ? 'border-blue-500 text-blue-600 bg-blue-50 dark:bg-blue-900/20'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                                    }`}
                                >
                                    <div className="flex items-center gap-2">
                                        <div className={`w-3 h-3 rounded-full ${
                                            farm.score >= 80 ? 'bg-green-500' :
                                            farm.score >= 60 ? 'bg-blue-500' :
                                            farm.score >= 40 ? 'bg-yellow-500' : 'bg-red-500'
                                        }`}></div>
                                        <span>{farm.name}</span>
                                    </div>
                                    <div className={`px-2 py-1 rounded-full text-xs font-medium ${getScoreColor(farm.score)}`}>
                                        {farm.score}/100
                                    </div>
                                </button>
                            ))}
                            <button className="flex items-center gap-2 px-6 py-4 text-sm font-medium text-gray-500 hover:text-gray-700 border-b-2 border-transparent hover:border-gray-300 transition-colors">
                                <Plus className="h-4 w-4" />
                                Add Farm
                            </button>
                        </div>
                    </div>

                    {/* Tab Content */}
                    <div className="p-6">
                        {/* Farm Overview */}
                        <div className="mb-6">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-200">
                                        {currentFarm.name}
                                    </h3>
                                    <p className="text-gray-600 dark:text-gray-400">
                                        {currentFarm.location} • {currentFarm.area}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <div className={`inline-block px-4 py-2 rounded-lg text-lg font-bold ${getScoreColor(currentFarm.score)}`}>
                                        {currentFarm.score}/100
                                    </div>
                                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                        {currentFarm.status} Suitability
                                    </p>
                                </div>
                            </div>

                            {/* Farm Details Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                                <div className="bg-gray-50 dark:bg-gray-600 p-4 rounded-lg">
                                    <div className="flex items-center gap-2 mb-2">
                                        <User className="h-5 w-5 text-gray-500" />
                                        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Manager</span>
                                    </div>
                                    <div className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                                        {currentFarm.manager}
                                    </div>
                                </div>

                                <div className="bg-gray-50 dark:bg-gray-600 p-4 rounded-lg">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Calendar className="h-5 w-5 text-gray-500" />
                                        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Established</span>
                                    </div>
                                    <div className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                                        {currentFarm.established}
                                    </div>
                                </div>

                                <div className="bg-gray-50 dark:bg-gray-600 p-4 rounded-lg">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Activity className="h-5 w-5 text-gray-500" />
                                        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Soil Type</span>
                                    </div>
                                    <div className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                                        {currentFarm.soilType}
                                    </div>
                                </div>

                                <div className="bg-gray-50 dark:bg-gray-600 p-4 rounded-lg">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Droplets className="h-5 w-5 text-gray-500" />
                                        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Irrigation</span>
                                    </div>
                                    <div className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                                        {currentFarm.irrigation}
                                    </div>
                                </div>
                            </div>

                            {/* Farm Description */}
                            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg mb-6">
                                <p className="text-gray-700 dark:text-gray-300">
                                    <strong>Description:</strong> {currentFarm.description}
                                </p>
                            </div>

                            {/* Crops and Actions */}
                            <div className="flex flex-col lg:flex-row gap-6">
                                <div className="flex-1">
                                    <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">Crops Cultivated</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {currentFarm.crops.map((crop, index) => (
                                            <span
                                                key={index}
                                                className="px-4 py-2 bg-green-100 text-green-700 text-sm rounded-full font-medium"
                                            >
                                                {crop}
                                            </span>
                                        ))}
                                    </div>
                        </div>

                                <div className="flex flex-col lg:flex-row gap-3">
                                    <button
                                        onClick={() => {
                                            setSelectedLocation({ lat: currentFarm.coordinates.lat, lng: currentFarm.coordinates.lng });
                                            fetchAgriculturalData(currentFarm.coordinates.lat, currentFarm.coordinates.lng);
                                        }}
                                        className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                                    >
                                        <BarChart3 className="h-5 w-5" />
                                        Analyze Farm
                                    </button>

                                    <button className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors">
                                        <FileText className="h-5 w-5" />
                                        View Details
                                    </button>

                                    <button className="flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors">
                                        <Download className="h-5 w-5" />
                                        Export Data
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Agricultural Suitability Analysis - Only show when a farm is selected */}
                {selectedLocation && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                        <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-200 mb-3">
                            Agricultural Suitability Analysis - {activeTab}
                        </h3>

                        {isLoading ? (
                            <div className="text-center py-4">
                                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                                <p className="mt-2 text-sm text-blue-600">Analyzing location...</p>
                            </div>
                        ) : error ? (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                                <div className="flex items-center">
                                    <div className="text-red-600 text-sm">
                                        <strong>Error:</strong> {error}
                                    </div>
                                    <button
                                        onClick={() => selectedLocation && fetchAgriculturalData(selectedLocation.lat, selectedLocation.lng)}
                                        className="ml-3 text-xs bg-red-600 text-white px-2 py-1 rounded hover:bg-red-700"
                                    >
                                        Retry
                                    </button>
                                </div>
                            </div>
                        ) : agriculturalData ? (
                            <div className="space-y-4">
                                {/* Score Display */}
                                <div className="text-center">
                                    <div className={`inline-block px-4 py-2 rounded-lg text-2xl font-bold ${getScoreColor(agriculturalData.agricultural_score)}`}>
                                        {agriculturalData.agricultural_score}/100
                                    </div>
                                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                        {agriculturalData.suitability_level} Suitability
                                    </p>
                                </div>

                                {/* Location Info */}
                                <div className="text-sm">
                                    <p><strong>Location:</strong> {formatNumber(agriculturalData.location?.latitude, 4)}, {formatNumber(agriculturalData.location?.longitude, 4)}</p>
                                    <p><strong>Analysis Radius:</strong> {formatNumber(agriculturalData.location?.radius, 0)}km</p>
                                </div>

                                {/* Factors Breakdown */}
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                    <div className="bg-white dark:bg-gray-700 p-2 rounded">
                                        <strong>Soil Quality:</strong> {formatNumber(agriculturalData.factors?.soil_quality, 0)}/100
                                    </div>
                                    <div className="bg-white dark:bg-gray-700 p-2 rounded">
                                        <strong>Climate:</strong> {formatNumber(agriculturalData.factors?.climate_suitability, 0)}/100
                                    </div>
                                    <div className="bg-white dark:bg-gray-700 p-2 rounded">
                                        <strong>Water:</strong> {formatNumber(agriculturalData.factors?.water_availability, 0)}/100
                                    </div>
                                    <div className="bg-white dark:bg-gray-700 p-2 rounded">
                                        <strong>Topography:</strong> {formatNumber(agriculturalData.factors?.topography, 0)}/100
                                    </div>
                                    <div className="bg-white dark:bg-gray-700 p-2 rounded">
                                        <strong>Infrastructure:</strong> {formatNumber(agriculturalData.factors?.infrastructure, 0)}/100
                                    </div>
                                    <div className="bg-white dark:bg-gray-700 p-2 rounded">
                                        <strong>NDVI:</strong> {formatNumber(agriculturalData.factors?.ndvi_index, 2)}
                                    </div>
                                </div>

                                {/* Recommendations */}
                                <div>
                                    <h4 className="font-semibold text-sm mb-2">Recommendations:</h4>
                                    <ul className="text-xs space-y-1">
                                        {agriculturalData.recommendations?.map((rec, index) => (
                                            <li key={index} className="flex items-start">
                                                <span className="mr-2">•</span>
                                                <span>{rec}</span>
                                            </li>
                                        )) || <li>No recommendations available</li>}
                                    </ul>
                                </div>
                            </div>
                        ) : null}
                    </div>
                )}

                {/* Farm Navigators Simulation - NASA Metrics */}
                {agriculturalData && (
                    <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
                        <h3 className="text-lg font-semibold text-green-800 dark:text-green-200 mb-3">
                            🌱 Farm Navigators Simulation
                        </h3>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                            {/* NDVI - Vegetation Health */}
                            <div className="bg-white dark:bg-gray-700 p-3 rounded-lg">
                                <div className="flex justify-between items-center mb-1">
                                    <strong className="text-green-700">Crop Health (NDVI)</strong>
                                    <span className={`text-xs font-medium ${getStatusColor(agriculturalData.nasa_metrics?.ndvi?.status || '')}`}>
                                        {agriculturalData.nasa_metrics?.ndvi?.status || 'Unknown'}
                                    </span>
                                </div>
                                <div className="text-lg font-bold text-green-600">
                                    {formatNumber(agriculturalData.nasa_metrics?.ndvi?.value, 2)} {agriculturalData.nasa_metrics?.ndvi?.unit || ''}
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                    {agriculturalData.nasa_metrics?.ndvi?.description || 'No description available'}
                                </div>
                            </div>

                            {/* Evapotranspiration - Water Usage */}
                            <div className="bg-white dark:bg-gray-700 p-3 rounded-lg">
                                <div className="flex justify-between items-center mb-1">
                                    <strong className="text-blue-700">Water Usage (ET)</strong>
                                    <span className={`text-xs font-medium ${getStatusColor(agriculturalData.nasa_metrics?.evapotranspiration?.status || '')}`}>
                                        {agriculturalData.nasa_metrics?.evapotranspiration?.status || 'Unknown'}
                                    </span>
                                </div>
                                <div className="text-lg font-bold text-blue-600">
                                    {formatNumber(agriculturalData.nasa_metrics?.evapotranspiration?.value, 1)} {agriculturalData.nasa_metrics?.evapotranspiration?.unit || ''}
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                    {agriculturalData.nasa_metrics?.evapotranspiration?.description || 'No description available'}
                                </div>
                            </div>

                            {/* Temperature */}
                            <div className="bg-white dark:bg-gray-700 p-3 rounded-lg">
                                <div className="flex justify-between items-center mb-1">
                                    <strong className="text-orange-700">Temperature</strong>
                                    <span className={`text-xs font-medium ${getStatusColor(agriculturalData.nasa_metrics?.temperature?.status || '')}`}>
                                        {agriculturalData.nasa_metrics?.temperature?.status || 'Unknown'}
                                    </span>
                                </div>
                                <div className="text-lg font-bold text-orange-600">
                                    {formatNumber(agriculturalData.nasa_metrics?.temperature?.value, 1)} {agriculturalData.nasa_metrics?.temperature?.unit || ''}
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                    {agriculturalData.nasa_metrics?.temperature?.description || 'No description available'}
                                </div>
                            </div>

                            {/* Precipitation */}
                            <div className="bg-white dark:bg-gray-700 p-3 rounded-lg">
                                <div className="flex justify-between items-center mb-1">
                                    <strong className="text-cyan-700">Precipitation</strong>
                                    <span className={`text-xs font-medium ${getStatusColor(agriculturalData.nasa_metrics?.precipitation?.status || '')}`}>
                                        {agriculturalData.nasa_metrics?.precipitation?.status || 'Unknown'}
                                    </span>
                                </div>
                                <div className="text-lg font-bold text-cyan-600">
                                    {formatNumber(agriculturalData.nasa_metrics?.precipitation?.value, 1)} {agriculturalData.nasa_metrics?.precipitation?.unit || ''}
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                    {agriculturalData.nasa_metrics?.precipitation?.description || 'No description available'}
                                </div>
                            </div>

                            {/* Soil Moisture */}
                            <div className="bg-white dark:bg-gray-700 p-3 rounded-lg col-span-2">
                                <div className="flex justify-between items-center mb-1">
                                    <strong className="text-purple-700">Soil Moisture</strong>
                                    <span className={`text-xs font-medium ${getStatusColor(agriculturalData.nasa_metrics?.soil_moisture?.status || '')}`}>
                                        {agriculturalData.nasa_metrics?.soil_moisture?.status || 'Unknown'}
                                    </span>
                                </div>
                                <div className="text-lg font-bold text-purple-600">
                                    {formatNumber(agriculturalData.nasa_metrics?.soil_moisture?.value, 2)} {agriculturalData.nasa_metrics?.soil_moisture?.unit || ''}
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                    {agriculturalData.nasa_metrics?.soil_moisture?.description || 'No description available'}
                                </div>
                            </div>
                        </div>
                </div>
                )}
            </div>
        </AppLayout>
    );
}