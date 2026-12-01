import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { GoogleMapsLoaderService } from './google-maps-loader.service';

describe('GoogleMapsLoaderService', () => {
  let service: GoogleMapsLoaderService;
  let originalGoogle: typeof window.google;

  beforeEach(() => {
    originalGoogle = window.google;
    delete window.google;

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

  it('should resolve Map constructor via importLibrary when Map is not globally attached', async () => {
    const MockMap = class {};
    window.google = {
      maps: {
        importLibrary: jasmine.createSpy('importLibrary').and.resolveTo({ Map: MockMap }),
      },
    };

    const result = await service.load('test-key');
    expect(result).toBe(MockMap as never);
    expect(window.google.maps?.Map).toBe(MockMap as never);
  });
});
