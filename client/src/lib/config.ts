// Vite bakes this in at build time. A trailing slash makes requests hit
// `//api/...`, which Express treats as a different path and 404s.
export const SERVER_URL = String(import.meta.env.VITE_SERVER_URL ?? "").replace(/\/+$/, "");
