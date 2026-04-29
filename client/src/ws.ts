import type { TelegramApi } from './telegram'

type Handlers = {
  onLine: (s: string) => void
}

const reconnectStub: { fn: (() => void) | null } = { fn: null }

/**
 * Open WebSocket to VITE_WS_URL, send hello with init_data, log to handlers.
 * When URL is missing, no-op (local UI still works without a server).
 */
export function openGameSocket(
  tg: TelegramApi,
  { onLine }: Handlers
): (() => void) | void {
  const url = import.meta.env.VITE_WS_URL
  if (!url) {
    onLine('(no VITE_WS_URL; set in .env.local)')
    return
  }
  const ws = new WebSocket(url)

  const sendHello = () => {
    const init = tg.initData()
    ws.send(
      JSON.stringify({ type: 'hello', init_data: init } satisfies {
        type: 'hello'
        init_data: string
      })
    )
  }

  ws.onopen = () => {
    onLine('ws: open, sending hello…')
    sendHello()
  }
  ws.onmessage = (ev) => onLine(`ws: ${String(ev.data)}`)
  ws.onerror = () => onLine('ws: error')
  ws.onclose = (ev) => {
    if (ev.code === 4401) onLine('ws: closed 4401 (initData rejected)')
    else onLine(`ws: closed code=${ev.code}`)
    reconnectStub.fn = () => {
      openGameSocket(tg, { onLine })
    }
  }

  return () => {
    ws.close(1000, 'cleanup')
  }
}

/** For future: trigger reconnect (e.g. after devtools tamper in T9). */
export function reconnectGameSocket() {
  reconnectStub.fn?.()
}
