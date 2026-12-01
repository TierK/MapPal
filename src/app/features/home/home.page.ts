import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
} from '../../core/models/location.model';
import { GoogleMapsLoaderService } from '../../core/services/google-maps-loader.service';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [MatCardModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePageComponent implements AfterViewInit {
  private readonly mapsLoader = inject(GoogleMapsLoaderService);
  private readonly mapContainer = viewChild<ElementRef<HTMLDivElement>>('mapContainer');

  protected readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly errorMessage = signal<string>('');

  async ngAfterViewInit(): Promise<void> {
    const element = this.mapContainer()?.nativeElement;
    if (!element) {
      this.status.set('error');
      this.errorMessage.set('Map container element not found.');
      return;
    }

    try {
      await this.mapsLoader.load();
      const MapConstructor = window.google?.maps?.Map;
      if (!MapConstructor) {
        throw new Error('Google Maps constructor is unavailable.');
      }

      new MapConstructor(element, {
        center: DEFAULT_MAP_CENTER,
        zoom: DEFAULT_MAP_ZOOM,
      });

      this.status.set('ready');
    } catch (error) {
      this.status.set('error');
      this.errorMessage.set(
        error instanceof Error ? error.message : 'Unable to initialize Google Maps.'
      );
    }
  }
}
