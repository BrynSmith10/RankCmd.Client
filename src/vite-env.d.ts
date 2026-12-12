/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Rank Command API base URL, no trailing slash. Defaults to https://api.rankcmd.com/v1. */
  readonly VITE_API_BASE?: string;
  /** "true" answers "Check player" with src/lib/api.mock.ts instead of the real API. */
  readonly VITE_USE_MOCK_API?: string;
  /** The address "Contact the developer" opens a new email to. The email button is off while it's unset. */
  readonly VITE_CONTACT_EMAIL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
