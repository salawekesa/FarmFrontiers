import { useState, useEffect } from 'react';
import { MapPin, Eye, Edit3, Trash2, Upload, Layers, CheckCircle, Clock, AlertCircle, Plus } from 'lucide-react';
import axios from 'axios';

interface Tileset {
    id: number;
    name: string;
    description?: string;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    visibility: 'private' | 'public' | 'shared';
    is_public: boolean;
    is_active: boolean;
    mapbox_tileset_id?: string;
    style_config?: any;
    created_at: string;
    updated_at: string;
    land_parcel: {
        id: number;
        name: string;
        area: number;
        area_unit: string;
        color: string;
    };
}

interface TilesetManagerProps {
    onTilesetSelect?: (tileset: Tileset) => void;
    selectedTilesetId?: number;
    landParcels: any[];
}

export default function TilesetManager({ onTilesetSelect, selectedTilesetId, landParcels }: TilesetManagerProps) {
    const [tilesets, setTilesets] = useState<Tileset[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [showCreateDialog, setShowCreateDialog] = useState<boolean>(false);
    const [editingTileset, setEditingTileset] = useState<Tileset | null>(null);

    // Form state
    const [formData, setFormData] = useState({
        land_parcel_id: '',
        name: '',
        description: '',
        visibility: 'private' as const,
        is_public: false
    });

    // Fetch tilesets
    const fetchTilesets = async () => {
        setIsLoading(true);
        setError(null);

        try {
            const response = await axios.get('/api/tilesets', {
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                }
            });

            if (response.data && response.data.success) {
                setTilesets(response.data.data);
            } else {
                throw new Error('Failed to fetch tilesets');
            }
        } catch (err: any) {
            console.error('Error fetching tilesets:', err);
            setError('Failed to load tilesets. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    // Create tileset
    const createTileset = async () => {
        if (!formData.name.trim() || !formData.land_parcel_id) return;

        try {
            const response = await axios.post('/api/tilesets', formData, {
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                }
            });

            if (response.data && response.data.success) {
                setTilesets(prev => [response.data.data, ...prev]);
                setShowCreateDialog(false);
                resetForm();
            }
        } catch (err: any) {
            console.error('Error creating tileset:', err);
            setError('Failed to create tileset. Please try again.');
        }
    };

    // Delete tileset
    const deleteTileset = async (tilesetId: number) => {
        if (!confirm('Are you sure you want to delete this tileset?')) return;

        try {
            const response = await axios.delete(`/api/tilesets/${tilesetId}`, {
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                }
            });

            if (response.data && response.data.success) {
                setTilesets(prev => prev.filter(t => t.id !== tilesetId));
            }
        } catch (err: any) {
            console.error('Error deleting tileset:', err);
            setError('Failed to delete tileset. Please try again.');
        }
    };

    // Reset form
    const resetForm = () => {
        setFormData({
            land_parcel_id: '',
            name: '',
            description: '',
            visibility: 'private',
            is_public: false
        });
    };

    // Get status icon and color
    const getStatusInfo = (status: string) => {
        switch (status) {
            case 'completed':
                return { icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' };
            case 'processing':
                return { icon: Clock, color: 'text-blue-600', bg: 'bg-blue-100' };
            case 'failed':
                return { icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-100' };
            default:
                return { icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-100' };
        }
    };

    useEffect(() => {
        fetchTilesets();
    }, []);

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600">
            {/* Header */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-600">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Layers className="h-5 w-5 text-blue-600" />
                        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                            Tileset Management
                        </h3>
                    </div>
                    <button
                        onClick={() => setShowCreateDialog(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        <Plus className="h-4 w-4" />
                        Create Tileset
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="p-4">
                {isLoading ? (
                    <div className="text-center py-8">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Loading tilesets...</p>
                    </div>
                ) : error ? (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                        <div className="text-red-600 text-sm">{error}</div>
                        <button
                            onClick={fetchTilesets}
                            className="mt-2 text-xs bg-red-600 text-white px-2 py-1 rounded hover:bg-red-700"
                        >
                            Retry
                        </button>
                    </div>
                ) : tilesets.length === 0 ? (
                    <div className="text-center py-8">
                        <Layers className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-600 dark:text-gray-400">No tilesets found</p>
                        <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                            Create your first tileset from a land parcel
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {tilesets.map((tileset) => {
                            const StatusIcon = getStatusInfo(tileset.status).icon;
                            const statusColor = getStatusInfo(tileset.status).color;
                            const statusBg = getStatusInfo(tileset.status).bg;

                            return (
                                <div
                                    key={tileset.id}
                                    className={`p-4 border rounded-lg transition-colors ${
                                        selectedTilesetId === tileset.id
                                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                            : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                                    }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3 mb-2">
                                                <h4 className="font-semibold text-gray-800 dark:text-gray-200">
                                                    {tileset.name}
                                                </h4>
                                                <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs ${statusBg}`}>
                                                    <StatusIcon className={`h-3 w-3 ${statusColor}`} />
                                                    <span className={statusColor}>{tileset.status}</span>
                                                </div>
                                            </div>

                                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                                                {tileset.description || 'No description'}
                                            </p>

                                            <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                                                <div className="flex items-center gap-1">
                                                    <MapPin className="h-3 w-3" />
                                                    <span>{tileset.land_parcel.name}</span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <span>{tileset.land_parcel.area} {tileset.land_parcel.area_unit}</span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <div
                                                        className="w-3 h-3 rounded-full"
                                                        style={{ backgroundColor: tileset.land_parcel.color }}
                                                    ></div>
                                                    <span>{tileset.visibility}</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            {tileset.status === 'completed' && (
                                                <button
                                                    onClick={() => onTilesetSelect?.(tileset)}
                                                    className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                                                    title="View on map"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </button>
                                            )}

                                            <button
                                                onClick={() => deleteTileset(tileset.id)}
                                                className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                                title="Delete tileset"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Create Dialog */}
            {showCreateDialog && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md mx-4">
                        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
                            Create New Tileset
                        </h3>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Land Parcel *
                                </label>
                                <select
                                    value={formData.land_parcel_id}
                                    onChange={(e) => setFormData(prev => ({ ...prev, land_parcel_id: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                                >
                                    <option value="">Select a land parcel</option>
                                    {landParcels.map((parcel) => (
                                        <option key={parcel.id} value={parcel.id}>
                                            {parcel.name} ({parcel.area} {parcel.area_unit})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Name *
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                                    placeholder="Enter tileset name"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Description
                                </label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                                    rows={3}
                                    placeholder="Enter tileset description"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Visibility
                                </label>
                                <select
                                    value={formData.visibility}
                                    onChange={(e) => setFormData(prev => ({ ...prev, visibility: e.target.value as any }))}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                                >
                                    <option value="private">Private</option>
                                    <option value="shared">Shared</option>
                                    <option value="public">Public</option>
                                </select>
                            </div>

                            <div className="flex items-center">
                                <input
                                    type="checkbox"
                                    id="is_public"
                                    checked={formData.is_public}
                                    onChange={(e) => setFormData(prev => ({ ...prev, is_public: e.target.checked }))}
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                />
                                <label htmlFor="is_public" className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                                    Make publicly accessible
                                </label>
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 mt-6">
                            <button
                                onClick={() => {
                                    setShowCreateDialog(false);
                                    resetForm();
                                }}
                                className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={createTileset}
                                disabled={!formData.name.trim() || !formData.land_parcel_id}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                Create Tileset
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
