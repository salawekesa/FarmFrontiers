import { useState, useEffect } from 'react';
import { Link } from '@inertiajs/react';
import { type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { Leaf, MapPin, BarChart3, ExternalLink } from 'lucide-react';
import axios from 'axios';
import { farm } from '@/routes';
import { route } from 'ziggy-js';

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

interface DynamicFarmSelectorProps {
    onFarmSelect?: (parcel: LandParcel) => void;
    selectedFarmId?: number;
}

export function DynamicFarmSelector({ onFarmSelect, selectedFarmId }: DynamicFarmSelectorProps) {
    const { auth } = usePage<SharedData>().props;
    const [landParcels, setLandParcels] = useState<LandParcel[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);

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
            }
        } catch (err: any) {
            console.error('❌ Error fetching land parcels:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchLandParcels();
    }, []);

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

    if (isLoading) {
        return (
            <div className="flex items-center gap-2 p-2 text-sm text-gray-500">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                Loading farms...
            </div>
        );
    }

    if (landParcels.length === 0) {
        return (
            <div className="p-2 text-sm text-gray-500">
                <div className="flex items-center gap-2 mb-2">
                    <MapPin className="h-4 w-4" />
                    <span>No farms created yet</span>
                </div>
                <Link 
                    href="/dashboard" 
                    className="text-blue-600 hover:text-blue-800 text-xs underline"
                >
                    Create your first farm
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-1">
            {landParcels.map((parcel) => {
                const center = calculateCenter(parcel.geometry.coordinates);
                const isSelected = selectedFarmId === parcel.id;
                
                return (
                    <div key={parcel.id}>
                        <Link
                            href={`/farm-detail?farm=${parcel.id}`}
                            className={`w-full flex items-center gap-2 p-2 rounded-lg text-left transition-colors ${
                                isSelected
                                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-700'
                                    : 'hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
                            }`}
                        >
                            <div 
                                className="w-3 h-3 rounded-full flex-shrink-0" 
                                style={{ backgroundColor: parcel.color }}
                            />
                            <Leaf className="h-4 w-4 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                                <div className="font-medium text-sm truncate">
                                    {parcel.name}
                                </div>
                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                    {parcel.area} {parcel.area_unit}
                                </div>
                            </div>
                            {isSelected && (
                                <BarChart3 className="h-4 w-4 text-blue-600" />
                            )}
                            <ExternalLink className="h-3 w-3 text-gray-400" />
                        </Link>
                    </div>
                );
            })}
        </div>
    );
}
