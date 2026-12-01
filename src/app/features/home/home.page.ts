import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { GoogleMapsLoaderService } from '../../core/services/google-maps-loader.service';
import { MapViewComponent } from '../map/components/map-view/map-view';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [
    MapViewComponent,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePageComponent implements OnInit {
  private readonly mapsLoader = inject(GoogleMapsLoaderService);

  protected readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly errorMessage = signal<string>('');

  async ngOnInit(): Promise<void> {
    try {
      await this.mapsLoader.load();
      this.status.set('ready');
    } catch (error) {
      this.status.set('error');
      this.errorMessage.set(
        error instanceof Error ? error.message : 'Unable to initialize Google Maps.'
      );
    }
  }
}
