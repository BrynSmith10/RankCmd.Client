/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Rank Command API base URL, no trailing slash. Defaults to https://api.rankcmd.com/v1. */
  readonly VITE_API_BASE?: string;
  /** "true" answers "Check player" with src/lib/api.mock.ts instead of the real API. */
  readonly VITE_USE_MOCK_API?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
