/**
 * The version the app was built with: the short commit SHA in production, "dev" locally.
 * It is fixed at build time from the APP_VERSION environment variable (see vite.config.ts).
 */
export const version: string = __APP_VERSION__;
