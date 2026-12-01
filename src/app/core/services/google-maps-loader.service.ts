import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface GoogleMapsNamespace {
  Map: new (element: HTMLElement, options?: Record<string, unknown>) => unknown;
  importLibrary?: (libraryName: string) => Promise<unknown>;
}

declare global {
  interface Window {
    google?: {
      maps?: GoogleMapsNamespace;
    };
  }
}

/**
 * Dynamically injects and caches the Google Maps JavaScript API script
 * using the key configured in `environment.googleMapsApiKey`.
 */
@Injectable({ providedIn: 'root' })
export class GoogleMapsLoaderService {
  private readonly document = inject(DOCUMENT);
  private loadPromise: Promise<void> | null = null;

  load(apiKey: string = environment.googleMapsApiKey): Promise<void> {
    if (this.isLoaded()) {
      return Promise.resolve();
    }

    if (this.loadPromise) {
      return this.loadPromise;
    }

    const trimmedKey = apiKey.trim();
    if (!trimmedKey) {
      return Promise.reject(
        new Error(
          'Google Maps API key is not configured. Set googleMapsApiKey in src/environments/environment.development.ts.'
        )
      );
    }

    this.loadPromise = new Promise<void>((resolve, reject) => {
      const handleScriptLoad = async () => {
        try {
          const maps = window.google?.maps;
          if (maps?.importLibrary && !maps.Map) {
            await maps.importLibrary('maps');
          }
          resolve();
        } catch (error) {
          this.loadPromise = null;
          reject(error);
        }
      };

      const existingScript = this.document.querySelector<HTMLScriptElement>(
        'script[data-google-maps-sdk="true"]'
      );

      if (existingScript) {
        existingScript.addEventListener('load', () => void handleScriptLoad(), { once: true });
        existingScript.addEventListener(
          'error',
          () => {
            this.loadPromise = null;
            reject(new Error('Failed to load Google Maps JavaScript API.'));
          },
          { once: true }
        );
        return;
      }

      const script = this.document.createElement('script');
      script.type = 'text/javascript';
      script.async = true;
      script.defer = true;
      script.dataset['googleMapsSdk'] = 'true';
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(trimmedKey)}&loading=async`;

      script.onload = () => void handleScriptLoad();
      script.onerror = () => {
        this.loadPromise = null;
        reject(new Error('Failed to load Google Maps JavaScript API.'));
      };

      this.document.head.appendChild(script);
    });

    return this.loadPromise;
  }

  isLoaded(): boolean {
    return typeof window !== 'undefined' && Boolean(window.google?.maps?.Map);
  }
}
