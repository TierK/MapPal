import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  inject,
  signal,
} from '@angular/core';
import { GoogleMap, MapAdvancedMarker } from '@angular/google-maps';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  MAP_TYPE_OPTIONS,
  MapTypeValue,
} from '../../../../core/models/location.model';
import { MapService } from '../../../../core/services/map.service';

@Component({
  selector: 'app-map-view',
  standalone: true,
  imports: [
    GoogleMap,
    MapAdvancedMarker,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
  ],
  templateUrl: './map-view.html',
  styleUrl: './map-view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapViewComponent implements OnDestroy {
  private readonly document = inject(DOCUMENT);
  protected readonly mapService = inject(MapService);

  protected readonly mapTypeOptions = MAP_TYPE_OPTIONS;
  protected readonly mapAuthFailed = signal(false);
  protected readonly currentMapTypeId = computed(
    () => this.mapService.mapTypeId() as google.maps.MapTypeId
  );

  protected readonly mapOptions: google.maps.MapOptions = {
    disableDefaultUI: false,
    zoomControl: false,
    mapTypeControl: false,
    streetViewControl: true,
    fullscreenControl: true,
    gestureHandling: 'greedy',
    internalUsageAttributionIds: ['gmp_git_agentskills_v1'],
  };

  protected readonly userLocationMarkerContent: HTMLElement =
    this.createUserLocationDotElement();

  ngOnDestroy(): void {
    this.mapService.detachMap();
  }

  protected onMapInitialized(map: google.maps.Map): void {
    this.mapAuthFailed.set(false);
    this.mapService.attachMap(map);
  }

  protected onMapIdle(): void {
    this.mapService.syncViewportFromMap();
  }

  protected onAuthFailure(): void {
    this.mapAuthFailed.set(true);
  }

  protected onMapTypeChange(mapType: MapTypeValue): void {
    this.mapService.setMapType(mapType);
  }

  protected onLocateMe(): void {
    void this.mapService.locateUser();
  }

  private createUserLocationDotElement(): HTMLElement {
    const dot = this.document.createElement('div');
    dot.className = 'mappal-user-location-dot';
    dot.setAttribute('aria-label', 'Your current location');
    return dot;
  }
}
