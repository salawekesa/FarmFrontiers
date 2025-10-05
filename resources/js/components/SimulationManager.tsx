import { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Settings } from 'lucide-react';

// Simulation status type
export type SimulationStatus = 'idle' | 'running' | 'paused' | 'completed';

// Global simulation state
let currentStatus: SimulationStatus = 'idle';
let statusListeners: Array<(status: SimulationStatus) => void> = [];

// Simulation status getter
export const simulationStatus = {
    get: () => currentStatus,
    subscribe: (callback: (status: SimulationStatus) => void) => {
        statusListeners.push(callback);
        return () => {
            statusListeners = statusListeners.filter(cb => cb !== callback);
        };
    }
};

// Update status and notify listeners
const updateStatus = (newStatus: SimulationStatus) => {
    currentStatus = newStatus;
    statusListeners.forEach(callback => callback(newStatus));
};

// Simulation handlers (regular functions, not hooks)
export const handleStartSimulation = () => {
    console.log('🚀 Starting simulation...');
    updateStatus('running');
};

export const handlePauseSimulation = () => {
    console.log('⏸️ Pausing simulation...');
    updateStatus('paused');
};

export const handleResetSimulation = () => {
    console.log('🔄 Resetting simulation...');
    updateStatus('idle');
};

export const handleOpenSimulationSettings = () => {
    console.log('⚙️ Opening simulation settings...');
    // This would typically open a settings modal or navigate to settings
};

// Simulation Manager Component
interface SimulationManagerProps {
    className?: string;
    onStatusChange?: (status: SimulationStatus) => void;
}

export default function SimulationManager({ className = '', onStatusChange }: SimulationManagerProps) {
    const [status, setStatus] = useState<SimulationStatus>(currentStatus);

    // Subscribe to status changes
    useEffect(() => {
        const unsubscribe = simulationStatus.subscribe((newStatus) => {
            setStatus(newStatus);
            onStatusChange?.(newStatus);
        });
        return unsubscribe;
    }, [onStatusChange]);

    const getStatusColor = (status: SimulationStatus) => {
        switch (status) {
            case 'running':
                return 'text-green-600 bg-green-100 dark:bg-green-900/20';
            case 'paused':
                return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/20';
            case 'completed':
                return 'text-blue-600 bg-blue-100 dark:bg-blue-900/20';
            default:
                return 'text-gray-600 bg-gray-100 dark:bg-gray-900/20';
        }
    };

    const getStatusText = (status: SimulationStatus) => {
        switch (status) {
            case 'running':
                return 'Running';
            case 'paused':
                return 'Paused';
            case 'completed':
                return 'Completed';
            default:
                return 'Idle';
        }
    };

    return (
        <div className={`flex items-center gap-2 ${className}`}>
            {/* Status Indicator */}
            <div className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(status)}`}>
                {getStatusText(status)}
            </div>

            {/* Control Buttons */}
            <div className="flex items-center gap-1">
                {status === 'idle' || status === 'paused' ? (
                    <button
                        onClick={handleStartSimulation}
                        className="p-2 text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors"
                        title="Start Simulation"
                    >
                        <Play className="h-4 w-4" />
                    </button>
                ) : (
                    <button
                        onClick={handlePauseSimulation}
                        className="p-2 text-yellow-600 hover:text-yellow-700 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 rounded-lg transition-colors"
                        title="Pause Simulation"
                    >
                        <Pause className="h-4 w-4" />
                    </button>
                )}

                <button
                    onClick={handleResetSimulation}
                    className="p-2 text-gray-600 hover:text-gray-700 hover:bg-gray-50 dark:hover:bg-gray-900/20 rounded-lg transition-colors"
                    title="Reset Simulation"
                >
                    <RotateCcw className="h-4 w-4" />
                </button>

                <button
                    onClick={handleOpenSimulationSettings}
                    className="p-2 text-gray-600 hover:text-gray-700 hover:bg-gray-50 dark:hover:bg-gray-900/20 rounded-lg transition-colors"
                    title="Simulation Settings"
                >
                    <Settings className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}
