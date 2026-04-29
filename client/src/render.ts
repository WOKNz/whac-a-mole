import { Application, Text } from 'pixi.js'

/**
 * Mount Pixi into `host`, size the canvas to the host element, one bobbing label.
 */
export async function startRender(host: HTMLElement): Promise<() => void> {
  const app = new Application()
  await app.init({
    resizeTo: host,
    autoDensity: true,
    resolution: window.devicePixelRatio,
    antialias: true,
    background: 0x1a1a2e,
  })

  host.appendChild(app.canvas as HTMLCanvasElement)

  const label = new Text({
    text: '🐹',
    style: {
      fontSize: 96,
      lineHeight: 100,
    },
  })
  label.anchor.set(0.5)
  const center = () => {
    label.x = app.screen.width / 2
    label.y = app.screen.height / 2
  }
  center()
  app.stage.addChild(label)

  const onResize = () => {
    center()
  }
  window.addEventListener('resize', onResize)

  const start = performance.now()
  const bob = () => {
    const t = (performance.now() - start) * 0.006
    label.y = app.screen.height / 2 + Math.sin(t) * 12
  }
  app.ticker.add(bob)

  return () => {
    app.ticker.remove(bob)
    window.removeEventListener('resize', onResize)
    app.destroy(true, { children: true, texture: true, textureSource: true })
  }
}
