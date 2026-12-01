export interface Coordinates {
  lat: number;
  lng: number;
}

export type MapTypeValue = 'roadmap' | 'satellite' | 'hybrid' | 'terrain';

export interface MapTypeOption {
  id: MapTypeValue;
  label: string;
  icon: string;
}

export type GeolocationStatus = 'idle' | 'locating' | 'located' | 'error';

export const DEFAULT_MAP_CENTER: Coordinates = {
  lat: 32.794,
  lng: 34.9896,
};

export const DEFAULT_MAP_ZOOM = 12;
export const MIN_MAP_ZOOM = 2;
export const MAX_MAP_ZOOM = 21;
export const USER_LOCATION_ZOOM = 15;

export const MAP_TYPE_OPTIONS: readonly MapTypeOption[] = [
  { id: 'roadmap', label: 'Map', icon: 'map' },
  { id: 'satellite', label: 'Satellite', icon: 'satellite_alt' },
  { id: 'hybrid', label: 'Hybrid', icon: 'layers' },
  { id: 'terrain', label: 'Terrain', icon: 'terrain' },
];
