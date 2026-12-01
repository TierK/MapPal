import { Environment } from './environment.model';

export const environment: Environment = {
  production: false,
  // Keep tracked environment files free of secrets; place local keys in public/config.local.json.
  googleMapsApiKey: '',
  geminiApiKey: '',
};
