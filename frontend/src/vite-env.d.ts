/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BACKEND_URL: string;
  readonly VITE_DEMO?: string; // "off" esconde a demonstração
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
