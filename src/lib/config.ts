const explicitApiUrl = import.meta.env.VITE_API_URL?.trim();

// In local development, Vite proxies `/api` to the Express backend.
// In production, set `VITE_API_URL` to the deployed backend origin.
export const API_URL = explicitApiUrl || "";
