import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { RuntimeConfigService } from './runtime-config.service';

declare global {
  interface Window {
    [key: `__mapPalMapsInit_${string}`]: (() => void) | undefined;
  }
}

/**
 * Dynamically injects and caches the Google Maps JavaScript API script
 * using the configured API key (from `environment` or `/config.local.json`),
 * and ensures both `maps` and `marker` libraries are loaded for `@angular/google-maps`.
 */
@Injectable({ providedIn: 'root' })
export class GoogleMapsLoaderService {
  private readonly document = inject(DOCUMENT);
  private readonly runtimeConfig = inject(RuntimeConfigService);

  private loadPromise: Promise<typeof google.maps.Map> | null = null;
  private cachedMapConstructor: typeof google.maps.Map | null = null;

  async load(explicitApiKey?: string): Promise<typeof google.maps.Map> {
    if (this.cachedMapConstructor && this.hasMarkerLibrary()) {
      return this.cachedMapConstructor;
    }

    if (this.loadPromise) {
      return this.loadPromise;
    }

    const existingGlobalMap = window.google?.maps?.Map;
    if (existingGlobalMap && this.hasMarkerLibrary()) {
      this.cachedMapConstructor = existingGlobalMap;
      return existingGlobalMap;
    }

    const apiKey =
      explicitApiKey !== undefined
        ? explicitApiKey.trim()
        : (await this.runtimeConfig.getConfig()).googleMapsApiKey.trim();

    if (!apiKey && !window.google?.maps) {
      throw new Error(
        'Google Maps API key is not configured. Copy public/config.local.example.json to public/config.local.json and set googleMapsApiKey.'
      );
    }

    this.loadPromise = this.injectAndLoadLibraries(apiKey);
    return this.loadPromise;
  }

  isLoaded(): boolean {
    return (
      typeof window !== 'undefined' &&
      Boolean(this.cachedMapConstructor ?? window.google?.maps?.Map)
    );
  }

  private hasMarkerLibrary(): boolean {
    return typeof window !== 'undefined' && Boolean(window.google?.maps?.marker?.AdvancedMarkerElement);
  }

  private injectAndLoadLibraries(apiKey: string): Promise<typeof google.maps.Map> {
    return new Promise<typeof google.maps.Map>((resolve, reject) => {
      const callbackName =
        `__mapPalMapsInit_${Date.now()}_${Math.random().toString(36).slice(2)}` as const;

      const cleanupCallback = () => {
        delete window[callbackName];
      };

      const resolveFromMapsNamespace = async () => {
        cleanupCallback();
        try {
          const maps = window.google?.maps as
            | (typeof google.maps & {
                Map?: typeof google.maps.Map;
                marker?: typeof google.maps.marker;
              })
            | undefined;

          if (!maps) {
            throw new Error('Google Maps namespace did not initialize.');
          }

          let mapCtor = maps.Map;

          if (typeof maps.importLibrary === 'function') {
            const [mapsLib, markerLib] = await Promise.all([
              maps.importLibrary('maps') as Promise<Partial<google.maps.MapsLibrary>>,
              maps.importLibrary('marker') as Promise<Partial<google.maps.MarkerLibrary>>,
            ]);

            if (!mapCtor && mapsLib?.Map) {
              mapCtor = mapsLib.Map;
              try {
                maps.Map = mapsLib.Map;
              } catch {
                // Ignore if Google Maps namespace seals properties.
              }
            }

            if (!maps.marker && markerLib) {
              try {
                maps.marker = markerLib as typeof google.maps.marker;
              } catch {
                // Ignore if Google Maps namespace seals properties.
              }
            }
          }

          if (!mapCtor) {
            throw new Error('Google Maps constructor is unavailable.');
          }

          this.cachedMapConstructor = mapCtor;
          resolve(mapCtor);
        } catch (error) {
          this.loadPromise = null;
          reject(error);
        }
      };

      if (window.google?.maps?.Map || typeof window.google?.maps?.importLibrary === 'function') {
        void resolveFromMapsNamespace();
        return;
      }

      const existingScript = this.document.querySelector<HTMLScriptElement>(
        'script[data-google-maps-sdk="true"]'
      );

      if (existingScript) {
        existingScript.addEventListener('load', () => void resolveFromMapsNamespace(), {
          once: true,
        });
        existingScript.addEventListener(
          'error',
          () => {
            cleanupCallback();
            this.loadPromise = null;
            reject(new Error('Failed to load Google Maps JavaScript API.'));
          },
          { once: true }
        );
        return;
      }

      window[callbackName] = () => {
        void resolveFromMapsNamespace();
      };

      const script = this.document.createElement('script');
      script.type = 'text/javascript';
      script.async = true;
      script.defer = true;
      script.dataset['googleMapsSdk'] = 'true';
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&loading=async&callback=${encodeURIComponent(callbackName)}`;

      script.onerror = () => {
        cleanupCallback();
        this.loadPromise = null;
        reject(new Error('Failed to load Google Maps JavaScript API.'));
      };

      this.document.head.appendChild(script);
    });
  }
}
