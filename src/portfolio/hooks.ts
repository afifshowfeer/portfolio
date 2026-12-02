import { useEffect, useRef, useState, type RefObject } from 'react'

function useMedia(query: string) {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')
/** mouse or trackpad, not touch */
export const useFinePointer = () => useMedia('(hover: hover) and (pointer: fine)')

/** Adds .is-in to every [data-reveal] inside root once it scrolls into view. */
export function useReveal(root: RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    const el = root.current
    if (!el || !enabled) return
    const targets = el.querySelectorAll<HTMLElement>('[data-reveal]')
    if (!('IntersectionObserver' in window)) {
      targets.forEach((t) => t.classList.add('is-in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.08 },
    )
    targets.forEach((t) => io.observe(t))
    return () => io.disconnect()
  }, [root, enabled])
}

/** Which section id is in the middle band of the viewport. */
export function useActiveSection(ids: string[]) {
  const [active, setActive] = useState('')
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id)
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    const top = document.getElementById('top')
    if (top) io.observe(top)
    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [ids])
  return active === 'top' ? '' : active
}

/**
 * One rAF-throttled scroll listener. Writes CSS variables on root:
 * --page (0..1 of the whole page) and --hero (0..1 while the hero scrolls away).
 * Returns whether the page has left the very top, for the condensed nav.
 */
export function useScrollVars(root: RefObject<HTMLElement | null>) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const el = root.current
      if (!el) return
      const y = window.scrollY
      const max = document.documentElement.scrollHeight - window.innerHeight
      el.style.setProperty('--page', String(max > 0 ? Math.min(1, y / max) : 0))
      el.style.setProperty('--hero', String(Math.min(1, y / (window.innerHeight * 0.9))))
      setScrolled(y > 24)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [root])
  return scrolled
}

/**
 * The homepage is drawn at a smaller scale on wide screens (CSS zoom on .pf, see portfolio.css).
 * Pointer and scroll positions arrive in screen pixels, but pixel values written into the page are
 * zoomed, so they are divided by this first.
 */
export function pageZoom() {
  const root = document.querySelector('.pf')
  return root ? parseFloat(getComputedStyle(root).zoom) || 1 : 1
}

/** Nudges an element toward the pointer while hovered. Mouse only; no-op on touch or reduced motion. */
export function useMagnetic<T extends HTMLElement>(strength = 0.3) {
  const ref = useRef<T>(null)
  const fine = useFinePointer()
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el || !fine || reduced) return
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const z = pageZoom()
      const x = ((e.clientX - (r.left + r.width / 2)) * strength) / z
      const y = ((e.clientY - (r.top + r.height / 2)) * strength) / z
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
    }
    const leave = () => {
      el.style.transform = ''
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      el.style.transform = ''
    }
  }, [fine, reduced, strength])
  return ref
}

/** Tilts an element toward the pointer by writing --rx / --ry / --px / --py. */
export function useTilt<T extends HTMLElement>(max = 6) {
  const ref = useRef<T>(null)
  const fine = useFinePointer()
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el || !fine || reduced) return
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width - 0.5
      const py = (e.clientY - r.top) / r.height - 0.5
      el.style.setProperty('--rx', `${(-py * max).toFixed(2)}deg`)
      el.style.setProperty('--ry', `${(px * max).toFixed(2)}deg`)
      el.style.setProperty('--px', px.toFixed(3))
      el.style.setProperty('--py', py.toFixed(3))
    }
    const leave = () => {
      for (const k of ['--rx', '--ry', '--px', '--py']) el.style.removeProperty(k)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [fine, reduced, max])
  return ref
}

/** True while the element is on screen. Used to pause decorative animation. */
export function useInView<T extends Element>(ref: RefObject<T | null>, margin = '0px') {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, margin])
  return inView
}

