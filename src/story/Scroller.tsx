import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { StoryChapter } from './shared'

const TOUR_MS = 10000

export interface ScrollerApi {
  chapter: number
  explore: boolean
  exit: () => void
}

interface Props {
  chapters: StoryChapter[]
  stage: ReactNode
  /** panels shown top right */
  hud: (api: ScrollerApi) => ReactNode
  /** bar shown along the bottom while the visitor has control; omit to make the story scroll-only */
  controls?: (api: ScrollerApi) => ReactNode
  actions?: ReactNode
  onProgress: (progress: number) => void
  onExplore: (on: boolean) => void
}

/** The scroll-driven shell: sticky 3D stage, chapter cards, guided tour and take-control mode. */
export default function Scroller({ chapters, stage, hud, controls, actions, onProgress, onExplore }: Props) {
  const track = useRef<HTMLDivElement>(null)
  const [chapter, setChapter] = useState(0)
  const [explore, setExplore] = useState(false)
  const [tour, setTour] = useState(false)
  const [, setTick] = useState(0)
  const progressRef = useRef(onProgress)
  progressRef.current = onProgress

  // live values in the panels
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 250)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const scroll = () => {
      const top = track.current!.getBoundingClientRect().top
      const progress = Math.max(0, Math.min(chapters.length - 1, -top / innerHeight))
      progressRef.current(progress)
      setChapter(Math.round(progress))
    }
    scroll()
    addEventListener('scroll', scroll, { passive: true })
    return () => removeEventListener('scroll', scroll)
  }, [chapters])

  const goTo = useCallback((index: number) => {
    const top = track.current!.getBoundingClientRect().top + scrollY + index * innerHeight
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' })
  }, [])

  // guided tour: step through the chapters until the visitor takes over
  useEffect(() => {
    if (!tour) return
    let index = 0
    goTo(0)
    const id = setInterval(() => {
      index += 1
      if (index >= chapters.length) return setTour(false)
      goTo(index)
    }, TOUR_MS)
    const stop = () => setTour(false)
    const events = ['wheel', 'touchmove', 'keydown'] as const
    events.forEach((e) => addEventListener(e, stop, { passive: true }))
    return () => {
      clearInterval(id)
      events.forEach((e) => removeEventListener(e, stop))
    }
  }, [tour, goTo, chapters])

  const enter = (on: boolean) => {
    if (on) setTour(false)
    document.body.style.overflow = on ? 'hidden' : ''
    onExplore(on)
    setExplore(on)
  }
  useEffect(() => () => void (document.body.style.overflow = ''), [])

  const api: ScrollerApi = { chapter, explore, exit: () => enter(false) }
  useEffect(() => {
    if (!explore) return
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && enter(false)
    addEventListener('keydown', escape)
    return () => removeEventListener('keydown', escape)
  })

  return (
    <div ref={track} className="bleed relative">
      <div className={explore ? 'fixed inset-0 z-50 bg-sheet' : 'sticky top-0 h-svh'}>
        {stage}
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between gap-2 p-3 [&_.hud]:pointer-events-auto [&_button]:pointer-events-auto">
          <div className="flex items-start justify-between gap-2">
            <span className="hud text-dim">Illustrative simulation</span>
            <div className={`flex min-w-0 flex-col items-end gap-2 ${explore ? '' : 'mr-6'}`}>
              {!explore && (
                <div className="flex flex-wrap justify-end gap-1">
                  <button type="button" className="btn" aria-pressed={tour} onClick={() => setTour(!tour)}>
                    {tour ? '■ Stop tour' : '▶ Guided tour'}
                  </button>
                  {actions}
                  {controls && (
                    <button type="button" className="btn text-amber" onClick={() => enter(true)}>
                      Take control
                    </button>
                  )}
                </div>
              )}
              {hud(api)}
            </div>
          </div>
          <div className="flex flex-col items-center gap-2">{explore && controls?.(api)}</div>
        </div>
        {!explore && (
          <nav aria-label="Story chapters" className="absolute top-1/2 right-3 flex -translate-y-1/2 flex-col gap-2">
            {chapters.map((c, i) => (
              <button
                key={c.id}
                type="button"
                aria-label={c.title}
                aria-current={i === chapter}
                onClick={() => goTo(i)}
                className={`size-3 cursor-pointer rounded-full border border-white/70 ${i === chapter ? 'bg-amber' : 'bg-black/40'}`}
              />
            ))}
          </nav>
        )}
      </div>

      <div className={`pointer-events-none relative -mt-[100svh] ${explore ? 'invisible' : ''}`}>
        {chapters.map((c, i) => (
          <section key={c.id} className="flex h-svh items-end p-3 pb-6 min-[900px]:items-center min-[900px]:pl-10">
            <div className="pointer-events-auto max-w-sm border border-line bg-sheet/90 p-5 shadow-2xl backdrop-blur">
              <h2 className="text-xl font-semibold">{c.title}</h2>
              {c.planned && <p className="mt-1 font-mono text-xs text-amber">PLANNED STAGE</p>}
              <p className="mt-2 text-sm text-dim">{c.text}</p>
              {i === 0 && <p className="mt-3 font-mono text-xs text-cyan">Scroll ↓</p>}
              {controls && i === chapters.length - 1 && (
                <button type="button" className="btn mt-3 text-amber" onClick={() => enter(true)}>
                  Now take control
                </button>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
