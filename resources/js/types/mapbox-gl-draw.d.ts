declare module '@mapbox/mapbox-gl-draw' {
  import { Map } from 'mapbox-gl';

  export interface DrawCreateEvent {
    features: GeoJSON.Feature[];
  }

  export interface DrawUpdateEvent {
    features: GeoJSON.Feature[];
  }

  export interface DrawDeleteEvent {
    features: GeoJSON.Feature[];
  }

  export interface DrawMode {
    onSetup(): void;
    onStop(): void;
    toDisplayFeatures(context: any,geojson: GeoJSON.FeatureCollection, display: any): void;
  }

  export interface DrawOptions {
    displayControlsDefault?: boolean;
    controls?: {
      polygon?: boolean;
      trash?: boolean;
      point?: boolean;
      line_string?: boolean;
    };
    defaultMode?: string;
    styles?: any[];
    modes?: Record<string, DrawMode>;
  }

  export default class MapboxDraw {
    constructor(options?: DrawOptions);
    
    add(geojson: GeoJSON.Feature | GeoJSON.FeatureCollection): string[];
    delete(ids: string[]): void;
    deleteAll(): void;
    get(id: string): GeoJSON.Feature | undefined;
    getAll(): GeoJSON.FeatureCollection;
    getSelected(): GeoJSON.FeatureCollection;
    getSelectedIds(): string[];
    getMode(): string;
    changeMode(mode: string, options?: any): void;
    setFeatureProperty(id: string, property: string, value: any): void;
    addControl(map: Map, position?: string): void;
    removeControl(): void;
    on(event: 'draw.create', callback: (e: DrawCreateEvent) => void): void;
    on(event: 'draw.update', callback: (e: DrawUpdateEvent) => void): void;
    on(event: 'draw.delete', callback: (e: DrawDeleteEvent) => void): void;
    on(event: 'draw.modechange', callback: (e: { mode: string }) => void): void;
    on(event: 'draw.selectionchange', callback: (e: { features: GeoJSON.Feature[] }) => void): void;
    off(event: string, callback?: Function): void;
  }
}
