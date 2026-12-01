import { TestBed } from '@angular/core/testing';
import { MapService } from '../../../../core/services/map.service';
import { MapViewComponent } from './map-view';

describe('MapViewComponent', () => {
  let originalGoogle: typeof window.google;
  let mapService: MapService;

  beforeEach(async () => {
    originalGoogle = window.google;

    class FakeMap {
      setOptions = jasmine.createSpy('setOptions');
      setCenter = jasmine.createSpy('setCenter');
      setZoom = jasmine.createSpy('setZoom');
      setMapTypeId = jasmine.createSpy('setMapTypeId');
      panTo = jasmine.createSpy('panTo');
      getCenter = jasmine.createSpy('getCenter').and.returnValue({
        lat: () => 32.794,
        lng: () => 34.9896,
      });
      getZoom = jasmine.createSpy('getZoom').and.returnValue(12);
      addListener = jasmine.createSpy('addListener').and.returnValue({ remove: () => {} });
    }

    class FakeAdvancedMarkerElement {
      addListener = jasmine.createSpy('addListener').and.returnValue({ remove: () => {} });
    }

    window.google = {
      maps: {
        Map: FakeMap,
        event: {
          addListener: () => ({ remove: () => {} }),
          removeListener: () => {},
        },
        marker: {
          AdvancedMarkerElement: FakeAdvancedMarkerElement,
        },
      },
    } as unknown as typeof google;

    await TestBed.configureTestingModule({
      imports: [MapViewComponent],
    }).compileComponents();

    mapService = TestBed.inject(MapService);
  });

  afterEach(() => {
    window.google = originalGoogle;
  });

  it('should render map controls and update zoom when zoom buttons are clicked', () => {
    const fixture = TestBed.createComponent(MapViewComponent);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const zoomInBtn = compiled.querySelector<HTMLButtonElement>('button[aria-label="Zoom in"]');
    const zoomOutBtn = compiled.querySelector<HTMLButtonElement>('button[aria-label="Zoom out"]');

    expect(zoomInBtn).toBeTruthy();
    expect(zoomOutBtn).toBeTruthy();

    const initialZoom = mapService.zoom();
    zoomInBtn?.click();
    fixture.detectChanges();
    expect(mapService.zoom()).toBe(initialZoom + 1);

    zoomOutBtn?.click();
    fixture.detectChanges();
    expect(mapService.zoom()).toBe(initialZoom);
  });

  it('should call locateUser when locate button is clicked', () => {
    const locateSpy = spyOn(mapService, 'locateUser').and.resolveTo(null);

    const fixture = TestBed.createComponent(MapViewComponent);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const locateBtn = compiled.querySelector<HTMLButtonElement>(
      'button[aria-label="Center on my location"]'
    );

    locateBtn?.click();
    expect(locateSpy).toHaveBeenCalled();
  });
});
