import { useEffect, useState, type RefObject } from 'react'
import { pageZoom } from './hooks'

/**
 * Flying inward through the homepage.
 *
 * Every [data-layer] inside the stage is stacked in depth instead of down the page. A spacer gives the
 * page its scroll length; scrolling moves a camera forward through the layers. A layer taller than the
 * screen is read first (it slides up inside its slot), then the camera flies to the next one, which
 * grows out of the centre of the screen while the current one rushes past and fades.
 *
 * `depth` is shared with the 3D background, which moves its own camera by the same smoothed `travel`,
 * so the content and the terrain always move together at the same speed.
 */
export const depth = {
  active: false,
  /** 0 at the first layer, 1 at the second, ... ; fractional while flying between them */
  travel: 0,
  count: 1,
  /** 0..1, how fast the camera is flying right now */
  speed: 0,
}

const GAP = 1600 // px of depth between two layers
const PERSPECTIVE = 1000

export function useDepthStage(
  stageRef: RefObject<HTMLElement | null>,
  spacerRef: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  const [active, setActive] = useState('')

  useEffect(() => {
    const stage = stageRef.current
    const spacer = spacerRef.current
    if (!enabled || !stage || !spacer) {
      depth.active = false
      return
    }
    const layers = Array.from(stage.querySelectorAll<HTMLElement>('[data-layer]'))
    const n = layers.length
    depth.active = true
    depth.count = n

    // all distances here are in the page's own (zoomed) CSS pixels; scroll arrives in screen pixels
    let zoom = pageZoom()
    let vh = window.innerHeight / zoom
    let flight = vh // scroll distance for one flight between layers
    const heights: number[] = []
    const reads: number[] = [] // scroll distance spent on a layer: reading what overflows the screen, plus its hold
    const overflow: number[] = [] // how far a layer taller than the screen slides up while being read
    // scroll that keeps a layer still, in screen heights: data-hold on arrival, data-hold-end after its end is reached
    const holdBefore: number[] = []
    const starts: number[] = [] // scroll position where a layer is reached

    const measure = () => {
      zoom = pageZoom()
      vh = window.innerHeight / zoom
      flight = vh * 1.1
      let acc = 0
      layers.forEach((el, i) => {
        heights[i] = el.offsetHeight
        overflow[i] = Math.max(0, heights[i] - vh)
        holdBefore[i] = (Number(el.dataset.hold) || 0) * vh
        const holdEnd = (Number(el.dataset.holdEnd) || 0) * vh
        reads[i] = holdBefore[i] + overflow[i] + holdEnd
        starts[i] = acc
        acc += reads[i] + (i < n - 1 ? flight : 0)
      })
      spacer.style.height = `${Math.round(acc + vh)}px`
    }

    const travelAt = (s: number) => {
      for (let i = 0; i < n; i++) {
        const done = starts[i] + reads[i]
        if (s <= done) return i
        if (i < n - 1 && s < starts[i + 1]) return i + (s - done) / flight
      }
      return n - 1
    }

    const revealed = new Set<HTMLElement>()
    let current = -1
    const apply = (s: number, dt: number) => {
      const travel = travelAt(s)
      if (dt > 0) {
        const v = Math.min(1, Math.abs(travel - depth.travel) / dt / 1.6)
        depth.speed += (v - depth.speed) * Math.min(1, dt * (v > depth.speed ? 8 : 3))
      }
      depth.travel = travel

      for (let i = 0; i < n; i++) {
        const el = layers[i]
        const d = i - travel // > 0: still ahead in the distance, < 0: flying past
        if (d >= 1 || d < -0.45) {
          if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'
          continue
        }
        el.style.visibility = ''
        const centre = heights[i] < vh ? (vh - heights[i]) / 2 : 0
        const y = centre - Math.min(overflow[i], Math.max(0, s - starts[i] - holdBefore[i]))
        const z = -d * GAP
        // every layer's top sits at the top of the screen, so an origin of half the screen height puts
        // all vanishing points at the screen centre, where the terrain's horizon recedes too
        el.style.transformOrigin = `50% ${(vh / 2).toFixed(0)}px`
        el.style.transform =
          Math.abs(z) < 0.5
            ? `translateY(${y.toFixed(1)}px)`
            : `perspective(${PERSPECTIVE}px) translate3d(0, ${y.toFixed(1)}px, ${z.toFixed(1)}px)`
        // the next layer only appears once the flight to it has begun
        const fade = d >= 0 ? (1 - d) ** 1.6 : Math.max(0, 1 + d * 2.3)
        el.style.opacity = fade.toFixed(3)
        el.style.zIndex = String(100 - Math.round(d * 20)) // nearer layers paint on top
        el.style.pointerEvents = Math.abs(d) < 0.25 ? '' : 'none'
        if (d < 1.2 && !revealed.has(el)) {
          revealed.add(el)
          el.querySelectorAll('[data-reveal]').forEach((r) => r.classList.add('is-in'))
        }
      }
      const near = Math.min(n - 1, Math.max(0, Math.round(travel)))
      if (near !== current) {
        current = near
        setActive(layers[near].dataset.layer ?? '')
      }
    }

    const scrollToLayer = (i: number, behavior: ScrollBehavior) =>
      window.scrollTo({ top: starts[Math.max(0, Math.min(n - 1, i))] * zoom, behavior })
    const layerOf = (el: Element | null) => {
      if (!el) return -1
      const l = (el.closest('[data-layer]') ?? el.querySelector('[data-layer]')) as HTMLElement | null
      return l ? layers.indexOf(l) : -1
    }

    // in-page links (#about, #projects, ...) go to the layer that holds the target
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href^="#"]') as HTMLAnchorElement | null
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return
      const id = a.getAttribute('href')!.slice(1)
      const i = id === 'top' ? 0 : layerOf(document.getElementById(id))
      if (i < 0) return
      e.preventDefault()
      history.replaceState(null, '', id === 'top' ? window.location.pathname : `#${id}`)
      scrollToLayer(i, 'smooth')
    }
    // keyboard users tabbing into the next layer are flown to it
    const onFocus = (e: FocusEvent) => {
      const i = layerOf(e.target as Element)
      if (i >= 0 && Math.abs(i - depth.travel) > 0.25) scrollToLayer(i, 'smooth')
    }

    let sm = window.scrollY / zoom
    let last = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const target = window.scrollY / zoom
      sm += (target - sm) * Math.min(1, dt * 7)
      if (Math.abs(target - sm) < 0.25) sm = target
      apply(sm, dt)
      frame = requestAnimationFrame(tick)
    }
    const onResize = () => {
      measure()
      sm = window.scrollY / zoom
    }

    measure()
    // deep links such as /#projects
    const hashLayer = window.location.hash ? layerOf(document.getElementById(window.location.hash.slice(1))) : -1
    if (hashLayer > 0) scrollToLayer(hashLayer, 'instant')
    sm = window.scrollY / zoom
    apply(sm, 0)
    frame = requestAnimationFrame(tick)

    // an experience entry opening, fonts or videos loading change a layer's height
    const ro = new ResizeObserver(measure)
    layers.forEach((l) => ro.observe(l))
    window.addEventListener('resize', onResize)
    document.addEventListener('click', onClick)
    stage.addEventListener('focusin', onFocus)
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      window.removeEventListener('resize', onResize)
      document.removeEventListener('click', onClick)
      stage.removeEventListener('focusin', onFocus)
      depth.active = false
      depth.speed = 0
      spacer.style.height = ''
      for (const el of layers) {
        for (const k of ['transform', 'transformOrigin', 'opacity', 'visibility', 'zIndex', 'pointerEvents'] as const) el.style[k] = ''
      }
    }
  }, [stageRef, spacerRef, enabled])

  return enabled ? active : null
}
