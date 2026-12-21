const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

if (!apiBaseUrl || typeof apiBaseUrl !== 'string' || !apiBaseUrl.trim()) {
  throw new Error('Missing required environment variable: VITE_API_BASE_URL');
}

export const clientEnv = Object.freeze({
  API_BASE_URL: apiBaseUrl.trim().replace(/\/+$/, ''),
  STRIPE_PUBLISHABLE_KEY: (import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '').trim()
});
