import { createTelegram } from './telegram'
import { startRender } from './render'
import { openGameSocket, reconnectGameSocket } from './ws'
import './style.css'

function debugEl(): HTMLPreElement | null {
  return document.querySelector<HTMLPreElement>('#debug')
}

function logTo(el: HTMLPreElement, line: string) {
  el.textContent = `${el.textContent ?? ''}${line}\n`
}

async function boot() {
  const pre = debugEl() ?? (() => {
    const p = document.createElement('pre')
    p.id = 'debug'
    p.style.cssText = 'position:fixed;bottom:0;left:0;right:0;max-height:32vh;overflow:auto;background:#000;color:#b0b0b0;padding:0.5rem 0.75rem;font:0.7rem system-ui;white-space:pre-wrap;'
    document.body.appendChild(p)
    return p
  })()

  try {
    // Let layout run so #app has non-zero size before Pixi measures it.
    await new Promise<void>((r) => requestAnimationFrame(() => r()))

    const tg = createTelegram()
    tg.ready()
    tg.expand()
    tg.applyTheme()

    const init = tg.initData()
    logTo(pre, `initData len: ${init.length}`)
    logTo(
      pre,
      `Telegram: ${
        tg.isTelegram() ? 'WebApp' : 'mock (use Mini App for real initData)'
      }`
    )

    const appHost = document.querySelector<HTMLDivElement>('#app')
    if (!appHost) {
      logTo(pre, 'FATAL: missing #app')
      return
    }

    const dispose = await startRender(appHost)
    if (import.meta.hot) {
      import.meta.hot.dispose(() => {
        dispose()
      })
    }

    openGameSocket(tg, { onLine: (s) => logTo(pre, s) })
    window.whacReconnect = reconnectGameSocket
  } catch (e) {
    const err = e instanceof Error ? e : new Error(String(e))
    logTo(
      pre,
      `boot error: ${err.message}\n${
        typeof err.stack === 'string' ? err.stack : ''
      }`
    )
  }
}

void boot()
