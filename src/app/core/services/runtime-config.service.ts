import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AppRuntimeConfig {
  googleMapsApiKey: string;
  geminiApiKey: string;
}

/**
 * Resolves API keys from `environment` and optional gitignored `/config.local.json`.
 */
@Injectable({ providedIn: 'root' })
export class RuntimeConfigService {
  private readonly http = inject(HttpClient);
  private configPromise: Promise<AppRuntimeConfig> | null = null;

  getConfig(): Promise<AppRuntimeConfig> {
    if (this.configPromise) {
      return this.configPromise;
    }

    this.configPromise = this.loadConfig();
    return this.configPromise;
  }

  private async loadConfig(): Promise<AppRuntimeConfig> {
    const fallback: AppRuntimeConfig = {
      googleMapsApiKey: environment.googleMapsApiKey,
      geminiApiKey: environment.geminiApiKey,
    };

    try {
      const local = await firstValueFrom(
        this.http.get<Partial<AppRuntimeConfig>>('/config.local.json')
      );
      return {
        googleMapsApiKey: local.googleMapsApiKey?.trim() || fallback.googleMapsApiKey,
        geminiApiKey: local.geminiApiKey?.trim() || fallback.geminiApiKey,
      };
    } catch {
      return fallback;
    }
  }
}
