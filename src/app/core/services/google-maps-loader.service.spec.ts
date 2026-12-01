import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { GoogleMapsLoaderService } from './google-maps-loader.service';

describe('GoogleMapsLoaderService', () => {
  let service: GoogleMapsLoaderService;
  let originalGoogle: typeof window.google;

  beforeEach(() => {
    originalGoogle = window.google;
    Reflect.deleteProperty(window, 'google');

    TestBed.configureTestingModule({
      providers: [provideHttpClient()],
    });
    service = TestBed.inject(GoogleMapsLoaderService);
  });

  afterEach(() => {
    window.google = originalGoogle;
  });

  it('should reject when API key is missing', async () => {
    await expectAsync(service.load('')).toBeRejectedWithError(
      /Google Maps API key is not configured/
    );
  });

  it('should resolve Map and marker libraries via importLibrary when Map is not globally attached', async () => {
    const MockMap = class {};
    const MockAdvancedMarker = class {};
    const importLibrarySpy = jasmine.createSpy('importLibrary').and.callFake((lib: string) => {
      if (lib === 'maps') {
        return Promise.resolve({ Map: MockMap });
      }
      if (lib === 'marker') {
        return Promise.resolve({ AdvancedMarkerElement: MockAdvancedMarker });
      }
      return Promise.resolve({});
    });

    window.google = {
      maps: {
        importLibrary: importLibrarySpy,
      } as unknown as typeof google.maps,
    };

    const result = await service.load('test-key');
    expect(result).toBe(MockMap as unknown as typeof google.maps.Map);
    expect(importLibrarySpy).toHaveBeenCalledWith('maps');
    expect(importLibrarySpy).toHaveBeenCalledWith('marker');
    expect(window.google.maps.Map).toBe(MockMap as unknown as typeof google.maps.Map);
    expect(window.google.maps.marker?.AdvancedMarkerElement).toBe(
      MockAdvancedMarker as unknown as typeof google.maps.marker.AdvancedMarkerElement
    );
  });
});
