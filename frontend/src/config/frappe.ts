/**
 * Frappe / ERPNext Backend Configuration
 * ──────────────────────────────────────
 * Central configuration for the Frappe REST API connection.
 *
 * Environment Variables (create a `.env.local` at the project root):
 *
 *   # Next.js (current project)
 *   NEXT_PUBLIC_FRAPPE_URL=http://localhost:8000
 *   NEXT_PUBLIC_FRAPPE_API_KEY=your_api_key_here
 *   NEXT_PUBLIC_FRAPPE_API_SECRET=your_api_secret_here
 *
 *   # If you migrate to Vite later, use:
 *   VITE_FRAPPE_URL=http://localhost:8000
 *   VITE_FRAPPE_API_KEY=your_api_key_here
 *   VITE_FRAPPE_API_SECRET=your_api_secret_here
 */

// ── Resolve env vars for both Next.js and Vite ──────────────────────────────

const resolveEnv = (nextKey: string, viteKey: string, fallback: string = ''): string => {
  // Next.js exposes vars via process.env
  if (typeof process !== 'undefined' && process.env?.[nextKey]) {
    return process.env[nextKey] as string;
  }
  return fallback;
};

// ── Exported Configuration ──────────────────────────────────────────────────

/** Base URL of your Frappe / ERPNext instance (no trailing slash) */
const ENV_FRAPPE_URL: string = resolveEnv(
  'NEXT_PUBLIC_FRAPPE_URL',
  'VITE_FRAPPE_URL',
  'http://localhost:8000',
);

// If rendering in browser, route requests through the Next.js proxy to avoid CORS
export const FRAPPE_BASE_URL: string = 
  typeof window !== 'undefined' ? '/frappe' : ENV_FRAPPE_URL;

/** API Key generated from Frappe (User → API Access) */
const FRAPPE_API_KEY: string = resolveEnv(
  'NEXT_PUBLIC_FRAPPE_API_KEY',
  'VITE_FRAPPE_API_KEY',
);

/** API Secret generated from Frappe (User → API Access) */
const FRAPPE_API_SECRET: string = resolveEnv(
  'NEXT_PUBLIC_FRAPPE_API_SECRET',
  'VITE_FRAPPE_API_SECRET',
);

/**
 * Frappe token-based auth header value.
 * Format: `token <api_key>:<api_secret>`
 */
export const FRAPPE_AUTH_TOKEN: string =
  FRAPPE_API_KEY && FRAPPE_API_SECRET
    ? `token ${FRAPPE_API_KEY}:${FRAPPE_API_SECRET}`
    : '';

/** Common Frappe API path prefixes */
export const FRAPPE_API = {
  /** REST resource endpoint: /api/resource/{DocType} */
  RESOURCE: '/api/resource',
  /** RPC method endpoint: /api/method/{dotted.path} */
  METHOD: '/api/method',
} as const;

/** Warn at startup if credentials are missing (dev helper) */
if (!FRAPPE_AUTH_TOKEN && typeof window !== 'undefined') {
  console.warn(
    '[frappe-config] ⚠ FRAPPE_API_KEY / FRAPPE_API_SECRET are not set.\n' +
    'API requests will be sent without authentication.\n' +
    'Create a .env.local file with NEXT_PUBLIC_FRAPPE_API_KEY and NEXT_PUBLIC_FRAPPE_API_SECRET.',
  );
}
