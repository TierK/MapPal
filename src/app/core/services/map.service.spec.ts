import { TestBed } from '@angular/core/testing';
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  MAX_MAP_ZOOM,
  MIN_MAP_ZOOM,
  USER_LOCATION_ZOOM,
} from '../models/location.model';
import { MapService } from './map.service';

describe('MapService', () => {
  let service: MapService;
  let mockMap: jasmine.SpyObj<google.maps.Map>;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MapService);

    mockMap = jasmine.createSpyObj<google.maps.Map>('Map', [
      'setZoom',
      'setMapTypeId',
      'panTo',
      'getCenter',
      'getZoom',
    ]);
  });

  it('should initialize with Haifa default center, zoom and roadmap type', () => {
    expect(service.center()).toEqual(DEFAULT_MAP_CENTER);
    expect(service.zoom()).toBe(DEFAULT_MAP_ZOOM);
    expect(service.mapTypeId()).toBe('roadmap');
    expect(service.isMapReady()).toBeFalse();
  });

  it('should attach map and forward zoom and mapType changes', () => {
    service.attachMap(mockMap);
    expect(service.isMapReady()).toBeTrue();
    expect(mockMap.setMapTypeId).toHaveBeenCalledWith('roadmap');

    service.zoomIn();
    expect(service.zoom()).toBe(DEFAULT_MAP_ZOOM + 1);
    expect(mockMap.setZoom).toHaveBeenCalledWith(DEFAULT_MAP_ZOOM + 1);

    service.zoomOut();
    expect(service.zoom()).toBe(DEFAULT_MAP_ZOOM);

    service.setMapType('hybrid');
    expect(service.mapTypeId()).toBe('hybrid');
    expect(mockMap.setMapTypeId).toHaveBeenCalledWith('hybrid');
  });

  it('should clamp zoom between MIN_MAP_ZOOM and MAX_MAP_ZOOM', () => {
    service.setZoom(99);
    expect(service.zoom()).toBe(MAX_MAP_ZOOM);
    expect(service.canZoomIn()).toBeFalse();

    service.setZoom(-5);
    expect(service.zoom()).toBe(MIN_MAP_ZOOM);
    expect(service.canZoomOut()).toBeFalse();
  });

  it('should sync viewport state from attached map', () => {
    mockMap.getCenter.and.returnValue({
      lat: () => 32.0853,
      lng: () => 34.7818,
    } as google.maps.LatLng);
    mockMap.getZoom.and.returnValue(14);

    service.attachMap(mockMap);
    service.syncViewportFromMap();

    expect(service.center()).toEqual({ lat: 32.0853, lng: 34.7818 });
    expect(service.zoom()).toBe(14);
  });

  it('should locate user and pan map on geolocation success', async () => {
    service.attachMap(mockMap);

    spyOn(navigator.geolocation, 'getCurrentPosition').and.callFake((success) => {
      success({
        coords: {
          latitude: 32.8156,
          longitude: 34.9892,
          accuracy: 10,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
          toJSON: () => ({}),
        },
        timestamp: Date.now(),
        toJSON: () => ({}),
      });
    });

    const result = await service.locateUser();
    expect(result).toEqual({ lat: 32.8156, lng: 34.9892 });
    expect(service.userLocation()).toEqual({ lat: 32.8156, lng: 34.9892 });
    expect(service.geolocationStatus()).toBe('located');
    expect(service.zoom()).toBe(USER_LOCATION_ZOOM);
    expect(mockMap.panTo).toHaveBeenCalledWith({ lat: 32.8156, lng: 34.9892 });
  });

  it('should record user-friendly error when geolocation is denied', async () => {
    spyOn(navigator.geolocation, 'getCurrentPosition').and.callFake((_success, error) => {
      error?.({
        code: 1,
        message: 'User denied Geolocation',
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      });
    });

    const result = await service.locateUser();
    expect(result).toBeNull();
    expect(service.geolocationStatus()).toBe('error');
    expect(service.geolocationError()).toContain('Location access was denied');
  });
});
