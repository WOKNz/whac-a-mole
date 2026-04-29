/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_WS_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

interface Window {
  /** Sprint T9: after mutating `Telegram.WebApp.initData`, run `whacReconnect()`. */
  whacReconnect?: () => void
}
