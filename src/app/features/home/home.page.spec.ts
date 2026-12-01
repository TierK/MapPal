import { TestBed } from '@angular/core/testing';
import { GoogleMapsLoaderService } from '../../core/services/google-maps-loader.service';
import { HomePageComponent } from './home.page';

describe('HomePageComponent', () => {
  it('should display configuration error when Google Maps fails to load', async () => {
    const loaderSpy = jasmine.createSpyObj<GoogleMapsLoaderService>('GoogleMapsLoaderService', [
      'load',
    ]);
    loaderSpy.load.and.rejectWith(new Error('Google Maps API key is not configured.'));

    await TestBed.configureTestingModule({
      imports: [HomePageComponent],
      providers: [{ provide: GoogleMapsLoaderService, useValue: loaderSpy }],
    }).compileComponents();

    const fixture = TestBed.createComponent(HomePageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Map unavailable');
    expect(compiled.textContent).toContain('Google Maps API key is not configured.');
  });
});
