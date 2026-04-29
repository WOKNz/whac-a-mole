/** Typed wrapper for Telegram WebApp; safe in plain desktop browsers. */

type ThemeParams = {
  readonly link_color?: string
  readonly button_color?: string
  readonly button_text_color?: string
  readonly secondary_bg_color?: string
  readonly hint_color?: string
  readonly text_color?: string
  readonly bg_color?: string
  readonly section_bg_color?: string
  readonly section_header_text_color?: string
  readonly subtitle_text_color?: string
  readonly destructive_text_color?: string
}

type WebAppLike = {
  ready: () => void
  expand: () => void
  initData: string
  themeParams: ThemeParams
  colorScheme: 'light' | 'dark'
  version: string
  isExpanded: boolean
}

const MOCK_INIT_DATA = ''

const mock: WebAppLike = {
  ready: () => {},
  expand: () => {},
  initData: MOCK_INIT_DATA,
  themeParams: {
    bg_color: '#1a1a2e',
    text_color: '#eaeaea',
    button_color: '#0f3460',
  },
  colorScheme: 'dark',
  version: '0.0',
  isExpanded: true,
}

function pickWebApp(): WebAppLike {
  const w = globalThis as unknown as { Telegram?: { WebApp: WebAppLike } }
  return w.Telegram?.WebApp ?? mock
}

function applyThemeParams(web: WebAppLike) {
  const p = web.themeParams
  const r = document.documentElement
  if (p.bg_color) r.style.setProperty('--tg-bg', p.bg_color)
  if (p.text_color) r.style.setProperty('--tg-text', p.text_color)
  if (p.button_color) r.style.setProperty('--tg-button', p.button_color)
  if (p.hint_color) r.style.setProperty('--tg-hint', p.hint_color)
  if (p.section_bg_color) {
    r.style.setProperty('--tg-section-bg', p.section_bg_color)
  }
  document.body.style.background = p.bg_color ?? 'var(--tg-bg)'
  document.body.style.color = p.text_color ?? 'var(--tg-text)'
}

export function createTelegram() {
  const webApp = pickWebApp()

  return {
    webApp,
    initData: () => webApp.initData,
    isTelegram: () => (globalThis as { Telegram?: unknown }).Telegram != null,
    ready() {
      webApp.ready()
    },
    expand() {
      webApp.expand()
    },
    applyTheme() {
      applyThemeParams(webApp)
    },
  }
}

export type TelegramApi = ReturnType<typeof createTelegram>
