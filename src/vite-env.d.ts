/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Rank Command API base URL, e.g. https://api.rankcommand.example/v1. Falls back to the placeholder. */
  readonly VITE_API_BASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
