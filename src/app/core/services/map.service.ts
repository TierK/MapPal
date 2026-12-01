import { Injectable, computed, signal } from '@angular/core';
import {
  Coordinates,
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  GeolocationStatus,
  MAX_MAP_ZOOM,
  MIN_MAP_ZOOM,
  MapTypeValue,
  USER_LOCATION_ZOOM,
} from '../models/location.model';

/**
 * Central state and control service for the interactive Google Map instance.
 */
@Injectable({ providedIn: 'root' })
export class MapService {
  private mapInstance: google.maps.Map | null = null;

  private readonly _center = signal<Coordinates>(DEFAULT_MAP_CENTER);
  private readonly _zoom = signal<number>(DEFAULT_MAP_ZOOM);
  private readonly _mapTypeId = signal<MapTypeValue>('roadmap');
  private readonly _userLocation = signal<Coordinates | null>(null);
  private readonly _geolocationStatus = signal<GeolocationStatus>('idle');
  private readonly _geolocationError = signal<string | null>(null);
  private readonly _isMapReady = signal<boolean>(false);

  readonly center = this._center.asReadonly();
  readonly zoom = this._zoom.asReadonly();
  readonly mapTypeId = this._mapTypeId.asReadonly();
  readonly userLocation = this._userLocation.asReadonly();
  readonly geolocationStatus = this._geolocationStatus.asReadonly();
  readonly geolocationError = this._geolocationError.asReadonly();
  readonly isMapReady = this._isMapReady.asReadonly();

  readonly canZoomIn = computed(() => this._zoom() < MAX_MAP_ZOOM);
  readonly canZoomOut = computed(() => this._zoom() > MIN_MAP_ZOOM);

  attachMap(map: google.maps.Map): void {
    this.mapInstance = map;
    this._isMapReady.set(true);
    map.setMapTypeId(this._mapTypeId() as google.maps.MapTypeId);
  }

  detachMap(): void {
    this.mapInstance = null;
    this._isMapReady.set(false);
  }

  getMapInstance(): google.maps.Map | null {
    return this.mapInstance;
  }

  syncViewportFromMap(): void {
    if (!this.mapInstance) {
      return;
    }

    const currentCenter = this.mapInstance.getCenter();
    if (currentCenter) {
      const lat = currentCenter.lat();
      const lng = currentCenter.lng();
      const prev = this._center();
      if (Math.abs(prev.lat - lat) > 1e-6 || Math.abs(prev.lng - lng) > 1e-6) {
        this._center.set({ lat, lng });
      }
    }

    const currentZoom = this.mapInstance.getZoom();
    if (typeof currentZoom === 'number' && currentZoom !== this._zoom()) {
      this._zoom.set(this.clampZoom(currentZoom));
    }
  }

  zoomIn(): void {
    this.setZoom(this._zoom() + 1);
  }

  zoomOut(): void {
    this.setZoom(this._zoom() - 1);
  }

  setZoom(zoom: number): void {
    const nextZoom = this.clampZoom(zoom);
    this._zoom.set(nextZoom);
    this.mapInstance?.setZoom(nextZoom);
  }

  setMapType(mapTypeId: MapTypeValue): void {
    this._mapTypeId.set(mapTypeId);
    this.mapInstance?.setMapTypeId(mapTypeId as google.maps.MapTypeId);
  }

  panTo(coordinates: Coordinates, zoom?: number): void {
    this._center.set(coordinates);
    this.mapInstance?.panTo(coordinates);

    if (zoom !== undefined) {
      this.setZoom(zoom);
    }
  }

  clearGeolocationError(): void {
    this._geolocationError.set(null);
    if (this._geolocationStatus() === 'error') {
      this._geolocationStatus.set(this._userLocation() ? 'located' : 'idle');
    }
  }

  locateUser(): Promise<Coordinates | null> {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this._geolocationStatus.set('error');
      this._geolocationError.set('Geolocation is not supported by your browser.');
      return Promise.resolve(null);
    }

    this._geolocationStatus.set('locating');
    this._geolocationError.set(null);

    return new Promise<Coordinates | null>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords: Coordinates = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          this._userLocation.set(coords);
          this._geolocationStatus.set('located');
          this.panTo(coords, USER_LOCATION_ZOOM);
          resolve(coords);
        },
        (error) => {
          this._geolocationStatus.set('error');
          this._geolocationError.set(this.describeGeolocationError(error));
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 30000,
        }
      );
    });
  }

  private clampZoom(zoom: number): number {
    return Math.min(MAX_MAP_ZOOM, Math.max(MIN_MAP_ZOOM, Math.round(zoom)));
  }

  private describeGeolocationError(error: GeolocationPositionError): string {
    switch (error.code) {
      case error.PERMISSION_DENIED:
        return 'Location access was denied. Enable browser location permission to center on your position.';
      case error.POSITION_UNAVAILABLE:
        return 'Your current location is currently unavailable.';
      case error.TIMEOUT:
        return 'Location request timed out. Please try again.';
      default:
        return 'Unable to determine your current location.';
    }
  }
}
