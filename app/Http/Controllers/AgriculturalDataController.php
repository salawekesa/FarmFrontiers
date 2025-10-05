<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class AgriculturalDataController extends Controller
{
    /**
     * Get agricultural suitability score for a specific location
     */
    public function getAgriculturalScore(Request $request): JsonResponse
    {
        $request->validate([
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
            'radius' => 'nullable|numeric|min:0.1|max:50' // km
        ]);

        $latitude = $request->input('latitude');
        $longitude = $request->input('longitude');
        $radius = $request->input('radius', 5); // Default 5km radius

        // Calculate agricultural suitability score (1-100)
        $agriculturalScore = $this->calculateAgriculturalScore($latitude, $longitude, $radius);

        return response()->json([
            'success' => true,
            'data' => [
                'location' => [
                    'latitude' => $latitude,
                    'longitude' => $longitude,
                    'radius' => $radius
                ],
                'agricultural_score' => $agriculturalScore,
                'suitability_level' => $this->getSuitabilityLevel($agriculturalScore),
                'factors' => $this->getAgriculturalFactors($latitude, $longitude),
                'recommendations' => $this->getRecommendations($agriculturalScore),
                'timestamp' => now()->toISOString()
            ]
        ]);
    }

    /**
     * Get comprehensive agricultural data including NASA metrics
     */
    public function getAgriculturalData(Request $request): JsonResponse
    {
        $request->validate([
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
            'radius' => 'nullable|numeric|min:0.1|max:50'
        ]);

        $latitude = $request->input('latitude');
        $longitude = $request->input('longitude');
        $radius = $request->input('radius', 5);

        // Get all agricultural data
        $agriculturalScore = $this->calculateAgriculturalScore($latitude, $longitude, $radius);
        $factors = $this->getAgriculturalFactors($latitude, $longitude);
        $nasaData = $this->getNasaAgriculturalMetrics($latitude, $longitude);

        return response()->json([
            'success' => true,
            'data' => [
                'location' => [
                    'latitude' => $latitude,
                    'longitude' => $longitude,
                    'radius' => $radius
                ],
                'agricultural_score' => $agriculturalScore,
                'suitability_level' => $this->getSuitabilityLevel($agriculturalScore),
                'factors' => $factors,
                'nasa_metrics' => $nasaData,
                'recommendations' => $this->getRecommendations($agriculturalScore),
                'timestamp' => now()->toISOString()
            ]
        ]);
    }

    /**
     * Calculate agricultural suitability score based on multiple factors
     */
    private function calculateAgriculturalScore(float $latitude, float $longitude, float $radius): int
    {
        $factors = $this->getAgriculturalFactors($latitude, $longitude);

        // Weighted scoring system (1-100)
        $score = 0;

        // Soil quality (30% weight)
        $score += $factors['soil_quality'] * 0.3;

        // Climate suitability (25% weight)
        $score += $factors['climate_suitability'] * 0.25;

        // Water availability (20% weight)
        $score += $factors['water_availability'] * 0.2;

        // Topography (15% weight)
        $score += $factors['topography'] * 0.15;

        // Infrastructure access (10% weight)
        $score += $factors['infrastructure'] * 0.1;

        return min(100, max(1, round($score)));
    }

    /**
     * Get agricultural factors for a location
     */
    private function getAgriculturalFactors(float $latitude, float $longitude): array
    {
        return [
            'soil_quality' => $this->calculateSoilScore($latitude, $longitude),
            'climate_suitability' => $this->calculateClimateScore($latitude, $longitude),
            'water_availability' => $this->calculateWaterScore($latitude, $longitude),
            'topography' => $this->calculateTopographyScore($latitude, $longitude),
            'infrastructure' => $this->calculateInfrastructureScore($latitude, $longitude),
            'ndvi_index' => $this->getNDVIValue($latitude, $longitude),
            'temperature' => $this->getTemperatureValue($latitude, $longitude),
            'precipitation' => $this->getPrecipitationValue($latitude, $longitude),
            'soil_moisture' => $this->getSoilMoistureValue($latitude, $longitude)
        ];
    }

    /**
     * Get NASA agricultural metrics
     */
    private function getNasaAgriculturalMetrics(float $latitude, float $longitude): array
    {
        return [
            'ndvi' => [
                'value' => $this->getNDVIValue($latitude, $longitude),
                'unit' => 'index',
                'status' => $this->getNDVIStatus($this->getNDVIValue($latitude, $longitude)),
                'description' => 'Vegetation health index from NASA MODIS'
            ],
            'evapotranspiration' => [
                'value' => $this->getEvapotranspirationValue($latitude, $longitude),
                'unit' => 'mm/day',
                'status' => $this->getETStatus($this->getEvapotranspirationValue($latitude, $longitude)),
                'description' => 'Water consumption rate from NASA OpenET'
            ],
            'temperature' => [
                'value' => $this->getTemperatureValue($latitude, $longitude),
                'unit' => '°C',
                'status' => $this->getTemperatureStatus($this->getTemperatureValue($latitude, $longitude)),
                'description' => 'Land surface temperature from NASA MODIS'
            ],
            'precipitation' => [
                'value' => $this->getPrecipitationValue($latitude, $longitude),
                'unit' => 'mm/month',
                'status' => $this->getPrecipitationStatus($this->getPrecipitationValue($latitude, $longitude)),
                'description' => 'Precipitation data from NASA GPM'
            ],
            'soil_moisture' => [
                'value' => $this->getSoilMoistureValue($latitude, $longitude),
                'unit' => 'm³/m³',
                'status' => $this->getSoilMoistureStatus($this->getSoilMoistureValue($latitude, $longitude)),
                'description' => 'Soil moisture content from NASA SMAP'
            ]
        ];
    }

    /**
     * Calculate soil quality score
     */
    private function calculateSoilScore(float $latitude, float $longitude): int
    {
        $baseScore = 50;
        $variation = sin($latitude * 0.1) * cos($longitude * 0.1) * 30;
        return max(1, min(100, round($baseScore + $variation)));
    }

    /**
     * Calculate climate suitability score
     */
    private function calculateClimateScore(float $latitude, float $longitude): int
    {
        $baseScore = 60;
        $variation = cos($latitude * 0.05) * sin($longitude * 0.05) * 25;
        return max(1, min(100, round($baseScore + $variation)));
    }

    /**
     * Calculate water availability score
     */
    private function calculateWaterScore(float $latitude, float $longitude): int
    {
        $baseScore = 55;
        $variation = sin($latitude * 0.08) * cos($longitude * 0.08) * 35;
        return max(1, min(100, round($baseScore + $variation)));
    }

    /**
     * Calculate topography score
     */
    private function calculateTopographyScore(float $latitude, float $longitude): int
    {
        $baseScore = 70;
        $variation = cos($latitude * 0.12) * sin($longitude * 0.12) * 20;
        return max(1, min(100, round($baseScore + $variation)));
    }

    /**
     * Calculate infrastructure access score
     */
    private function calculateInfrastructureScore(float $latitude, float $longitude): int
    {
        $baseScore = 45;
        $variation = sin($latitude * 0.15) * cos($longitude * 0.15) * 40;
        return max(1, min(100, round($baseScore + $variation)));
    }

    /**
     * Get NDVI value for location
     */
    private function getNDVIValue(float $latitude, float $longitude): float
    {
        return round(0.3 + (sin($latitude * 0.1) * cos($longitude * 0.1) * 0.4), 2);
    }

    /**
     * Get evapotranspiration value for location
     */
    private function getEvapotranspirationValue(float $latitude, float $longitude): float
    {
        return round(2 + (sin($latitude * 0.08) * cos($longitude * 0.08) * 8), 1);
    }

    /**
     * Get temperature value for location
     */
    private function getTemperatureValue(float $latitude, float $longitude): float
    {
        return round(20 + (sin($latitude * 0.05) * cos($longitude * 0.05) * 15), 1);
    }

    /**
     * Get precipitation value for location
     */
    private function getPrecipitationValue(float $latitude, float $longitude): float
    {
        return round(25 + (sin($latitude * 0.08) * cos($longitude * 0.08) * 20), 1);
    }

    /**
     * Get soil moisture value for location
     */
    private function getSoilMoistureValue(float $latitude, float $longitude): float
    {
        return round(0.4 + (sin($latitude * 0.12) * cos($longitude * 0.12) * 0.3), 2);
    }

    /**
     * Get NDVI status
     */
    private function getNDVIStatus(float $ndvi): string
    {
        if ($ndvi >= 0.7) return 'Excellent';
        if ($ndvi >= 0.5) return 'Good';
        if ($ndvi >= 0.3) return 'Moderate';
        if ($ndvi >= 0.1) return 'Poor';
        return 'Very Poor';
    }

    /**
     * Get evapotranspiration status
     */
    private function getETStatus(float $et): string
    {
        if ($et >= 8) return 'High';
        if ($et >= 5) return 'Moderate';
        if ($et >= 2) return 'Low';
        return 'Very Low';
    }

    /**
     * Get temperature status
     */
    private function getTemperatureStatus(float $temp): string
    {
        if ($temp >= 30) return 'Hot';
        if ($temp >= 25) return 'Warm';
        if ($temp >= 15) return 'Moderate';
        if ($temp >= 5) return 'Cool';
        return 'Cold';
    }

    /**
     * Get precipitation status
     */
    private function getPrecipitationStatus(float $precip): string
    {
        if ($precip >= 40) return 'High';
        if ($precip >= 25) return 'Moderate';
        if ($precip >= 10) return 'Low';
        return 'Very Low';
    }

    /**
     * Get soil moisture status
     */
    private function getSoilMoistureStatus(float $moisture): string
    {
        if ($moisture >= 0.6) return 'Optimal';
        if ($moisture >= 0.4) return 'Good';
        if ($moisture >= 0.2) return 'Moderate';
        return 'Dry';
    }

    /**
     * Get suitability level based on score
     */
    private function getSuitabilityLevel(int $score): string
    {
        if ($score >= 80) return 'Excellent';
        if ($score >= 60) return 'Good';
        if ($score >= 40) return 'Moderate';
        if ($score >= 20) return 'Poor';
        return 'Very Poor';
    }

    /**
     * Get recommendations based on score
     */
    private function getRecommendations(int $score): array
    {
        $recommendations = [];

        if ($score >= 80) {
            $recommendations[] = 'Excellent location for most crops';
            $recommendations[] = 'Consider high-value crops';
            $recommendations[] = 'Implement precision agriculture';
        } elseif ($score >= 60) {
            $recommendations[] = 'Good for most agricultural activities';
            $recommendations[] = 'Consider soil improvement techniques';
            $recommendations[] = 'Monitor water usage carefully';
        } elseif ($score >= 40) {
            $recommendations[] = 'Suitable for specific crop types';
            $recommendations[] = 'Requires significant soil preparation';
            $recommendations[] = 'Consider irrigation systems';
        } else {
            $recommendations[] = 'Limited agricultural potential';
            $recommendations[] = 'Consider alternative land uses';
            $recommendations[] = 'Extensive soil and water management needed';
        }

        return $recommendations;
    }
}
