import { TestBed } from '@angular/core/testing';
import { GoogleMapsLoaderService } from './google-maps-loader.service';

describe('GoogleMapsLoaderService', () => {
  let service: GoogleMapsLoaderService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(GoogleMapsLoaderService);
  });

  it('should reject when API key is missing', async () => {
    await expectAsync(service.load('')).toBeRejectedWithError(
      /Google Maps API key is not configured/
    );
  });
});
