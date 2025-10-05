// src/components/MapPreview.tsx
import { useEffect, useRef, useState } from 'react';

export default function MapPreview() {
    const ref = useRef<HTMLDivElement | null>(null);
    const [leafletReady, setLeafletReady] = useState(false);

    useEffect(() => {
        // Try to dynamically load Leaflet only if available (optional)
        // If react-leaflet is installed and you prefer a proper integration,
        // replace this fallback with <MapContainer> from react-leaflet.
        // This demo will create a simple static map using an image + overlay.
        let mounted = true;
        import('leaflet')
            .then((L) => {
                if (!mounted) return;
                // When Leaflet is available, render a simple interactive map.
                // This is a minimal runtime injection (not using react-leaflet) to keep the demo light.
                if (ref.current && !ref.current.innerHTML) {
                    const mapEl = document.createElement('div');
                    mapEl.style.width = '100%';
                    mapEl.style.height = '260px';
                    ref.current.appendChild(mapEl);

                    const map = (L as any).map(mapEl).setView([0.0236, 37.9062], 6); // Kenya center
                    (L as any).tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                        attribution: '&copy; OpenStreetMap contributors',
                    }).addTo(map);

                    // sample polygon (fake example boundary)
                    const polygon = (L as any).polygon(
                        [
                            [0.15, 37.6],
                            [0.18, 37.75],
                            [0.05, 37.8],
                            [0.02, 37.65],
                        ],
                        { color: '#16a34a', fillOpacity: 0.12 }
                    ).addTo(map);

                    setLeafletReady(true);
                }
            })
            .catch(() => {
                // Leaflet not available — keep placeholder
            });

        return () => {
            mounted = false;
        };
    }, []);

    return (
        <div>
            <div
                ref={ref}
                className="h-[260px] w-full rounded-lg bg-[linear-gradient(180deg,#f2fbf7,#eef8f1)] dark:bg-[#032016] flex items-center justify-center"
            >
                {!leafletReady && (
                    <div className="text-center px-6">
                        <svg className="mx-auto mb-3 h-14 w-14 text-emerald-600" viewBox="0 0 24 24" fill="none">
                            <path d="M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8L12 2Z" fill="#16a34a"/>
                        </svg>
                        <div className="text-sm font-medium">Map preview</div>
                        <div className="mt-1 text-xs text-[#4b5563] dark:text-[#9adbb3]">
                            Interactive map loads if Leaflet is installed. Otherwise this is a demo preview.
                        </div>
                    </div>
                )}
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-[#6b7280] dark:text-[#9cd6b3]">
                <span>Boundary preview • GeoJSON</span>
                <span>Zoom / pan demo</span>
            </div>
        </div>
    );
}
