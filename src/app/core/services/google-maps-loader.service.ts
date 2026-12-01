import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { RuntimeConfigService } from './runtime-config.service';

export type GoogleMapConstructor = new (
  element: HTMLElement,
  options?: Record<string, unknown>
) => unknown;

export interface GoogleMapsLibrary {
  Map: GoogleMapConstructor;
}

export interface GoogleMapsNamespace {
  Map?: GoogleMapConstructor;
  importLibrary?: (libraryName: string) => Promise<unknown>;
}

declare global {
  interface Window {
    google?: {
      maps?: GoogleMapsNamespace;
    };
    [key: `__mapPalMapsInit_${string}`]: (() => void) | undefined;
  }
}

/**
 * Dynamically injects and caches the Google Maps JavaScript API script
 * using the configured API key (from `environment` or `/config.local.json`).
 */
@Injectable({ providedIn: 'root' })
export class GoogleMapsLoaderService {
  private readonly document = inject(DOCUMENT);
  private readonly runtimeConfig = inject(RuntimeConfigService);

  private loadPromise: Promise<GoogleMapConstructor> | null = null;
  private cachedMapConstructor: GoogleMapConstructor | null = null;

  async load(explicitApiKey?: string): Promise<GoogleMapConstructor> {
    if (this.cachedMapConstructor) {
      return this.cachedMapConstructor;
    }

    const existingGlobalMap = window.google?.maps?.Map;
    if (existingGlobalMap) {
      this.cachedMapConstructor = existingGlobalMap;
      return existingGlobalMap;
    }

    if (this.loadPromise) {
      return this.loadPromise;
    }

    const apiKey =
      explicitApiKey !== undefined
        ? explicitApiKey.trim()
        : (await this.runtimeConfig.getConfig()).googleMapsApiKey.trim();

    if (!apiKey) {
      throw new Error(
        'Google Maps API key is not configured. Copy public/config.local.example.json to public/config.local.json and set googleMapsApiKey.'
      );
    }

    this.loadPromise = this.injectAndLoadMapsLibrary(apiKey);
    return this.loadPromise;
  }

  isLoaded(): boolean {
    return (
      typeof window !== 'undefined' &&
      Boolean(this.cachedMapConstructor ?? window.google?.maps?.Map)
    );
  }

  private injectAndLoadMapsLibrary(apiKey: string): Promise<GoogleMapConstructor> {
    return new Promise<GoogleMapConstructor>((resolve, reject) => {
      const callbackName = `__mapPalMapsInit_${Date.now()}_${Math.random().toString(36).slice(2)}` as const;

      const cleanupCallback = () => {
        delete window[callbackName];
      };

      const resolveFromMapsNamespace = async () => {
        cleanupCallback();
        try {
          const maps = window.google?.maps;
          if (!maps) {
            throw new Error('Google Maps namespace did not initialize.');
          }

          if (maps.Map) {
            this.cachedMapConstructor = maps.Map;
            resolve(maps.Map);
            return;
          }

          if (typeof maps.importLibrary === 'function') {
            const library = (await maps.importLibrary('maps')) as Partial<GoogleMapsLibrary>;
            if (library?.Map) {
              try {
                // Populate window.google.maps.Map when extensible for wrappers such as @angular/google-maps.
                maps.Map = library.Map;
              } catch {
                // Ignore if Google Maps namespace freezes properties.
              }
              this.cachedMapConstructor = library.Map;
              resolve(library.Map);
              return;
            }
          }

          throw new Error('Google Maps constructor is unavailable.');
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
