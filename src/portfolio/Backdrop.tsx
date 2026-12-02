import { useEffect, useRef, useState } from 'react'
import { useFinePointer, useReducedMotion } from './hooks'
import type { Backdrop as BackdropApi } from './field3d'

function hasWebGL() {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

/** Fixed 3D background. three.js is fetched after the page has painted, so it never delays the content. */
export default function Backdrop() {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const fine = useFinePointer()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!hasWebGL()) return
    let api: BackdropApi | undefined
    let cancelled = false
    const start = () =>
      import('./field3d').then(({ createBackdrop }) => {
        if (cancelled || !ref.current) return
        api = createBackdrop(ref.current, { reduced, fine })
        setReady(true)
      })
    // wait until the browser is idle (Safari lacks requestIdleCallback, so fall back to a timer)
    const hasIdle = typeof window.requestIdleCallback === 'function'
    const idle = hasIdle ? window.requestIdleCallback(start, { timeout: 900 }) : setTimeout(start, 300)
    return () => {
      cancelled = true
      if (hasIdle) window.cancelIdleCallback(idle)
      else clearTimeout(idle)
      api?.dispose()
    }
  }, [reduced, fine])

  return <canvas ref={ref} className={`backdrop ${ready ? 'is-ready' : ''}`} aria-hidden="true" />
}
