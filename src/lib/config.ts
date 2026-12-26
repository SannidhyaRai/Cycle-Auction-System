const explicitApiUrl = import.meta.env.VITE_API_URL?.trim();

// In local development, Vite proxies `/api` to the Express backend.
// In production, set `VITE_API_URL` to the deployed backend origin.
//
// Pages rendered on the server cannot use a relative URL, because there is no
// browser origin or Vite proxy there, so they call the local backend directly.
export const API_URL = explicitApiUrl || (import.meta.env.SSR ? "http://localhost:4000" : "");
