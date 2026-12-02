import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { setSceneCursor, type StoryChapter } from './shared'

export interface ExplorerApi {
  step: number
  explore: boolean
  exit: () => void
  go: (index: number) => void
}

interface Props {
  chapters: StoryChapter[]
  /** shown on the first step: what a visitor can do here */
  tryList: string[]
  stage: ReactNode
  /** panels shown top right of the scene (inspector, gauges) */
  hud?: (api: ExplorerApi) => ReactNode
  /** a live line inside the explanation panel, for what the simulation is doing right now */
  live?: (api: ExplorerApi) => ReactNode
  /** bar shown while the visitor explores freely; omit for a steps-only page */
  controls?: (api: ExplorerApi) => ReactNode
  /** extra buttons beside "Explore freely" */
  actions?: ReactNode
  /** shown beside the step summary below the scene */
  aside?: ReactNode
  onStep: (index: number) => void
  onProgress: (progress: number) => void
  onExplore?: (on: boolean) => void
}

const REDUCED = '(prefers-reduced-motion: reduce)'
/** scroll given to each step, in viewport heights */
const PER_STEP = 1.6
/** share of a step's scroll spent parked at its checkpoint; the rest glides to the next one */
const HOLD = 0.6

/** autoplay time for a step: the move plus a comfortable reading time */
function readTime(c: StoryChapter) {
  const words = `${c.title} ${c.text} ${c.look ?? ''}`.split(/\s+/).length
  return Math.min(14000, Math.max(6000, 3000 + words * 180))
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** scroll position (in steps) to story position: flat at each checkpoint, then an eased glide */
function progressAt(s: number) {
  const i = Math.floor(s)
  const f = s - i
  return i + (f <= HOLD ? 0 : ease((f - HOLD) / (1 - HOLD)))
}

/**
 * The scroll-driven simulation shell. The scene is pinned while the page scrolls past it; at each
 * checkpoint the story holds still for a stretch of scrolling, so the explanation can be read,
 * then glides to the next. The visitor can also jump with the rail, the panel buttons or the
 * arrow keys, drag the scene at any checkpoint, and "Explore freely" for full control.
 */
export default function Explorer({ chapters, tryList, stage, hud, live, controls, actions, aside, onStep, onProgress, onExplore }: Props) {
  const track = useRef<HTMLDivElement>(null)
  const rail = useRef<HTMLOListElement>(null)
  const [step, setStep] = useState(0)
  const [explore, setExplore] = useState(false)
  const [tour, setTour] = useState(false)
  const [inView, setInView] = useState(true)
  const [, setTick] = useState(0)
  const last = chapters.length - 1
  const chapter = chapters[step]

  const progressRef = useRef(onProgress)
  progressRef.current = onProgress
  const stepRef = useRef(onStep)
  stepRef.current = onStep

  // live values in the panels
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 250)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
    observer.observe(track.current!)
    return () => observer.disconnect()
  }, [])

  // scrolling drives the story
  useEffect(() => {
    let current = -1
    const scroll = () => {
      const top = track.current!.getBoundingClientRect().top
      const s = Math.max(0, Math.min(last, -top / (innerHeight * PER_STEP)))
      const progress = progressAt(s)
      progressRef.current(progress)
      const next = Math.round(progress)
      if (next !== current) {
        current = next
        setStep(next)
        stepRef.current(next)
      }
    }
    scroll()
    addEventListener('scroll', scroll, { passive: true })
    addEventListener('resize', scroll)
    return () => {
      removeEventListener('scroll', scroll)
      removeEventListener('resize', scroll)
    }
  }, [last])

  // keep the current chip visible on a narrow rail, without scrolling the page
  useEffect(() => {
    const list = rail.current
    const chip = list?.querySelector<HTMLElement>('[aria-current="step"]')
    if (!list || !chip) return
    const left = chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2
    list.scrollTo({ left, behavior: matchMedia(REDUCED).matches ? 'auto' : 'smooth' })
  }, [step])

  /** scroll to early in a step's checkpoint */
  const go = useCallback(
    (index: number) => {
      const i = Math.max(0, Math.min(last, index))
      const s = i === 0 ? 0 : i + HOLD * 0.25
      const top = track.current!.getBoundingClientRect().top + scrollY + s * PER_STEP * innerHeight
      scrollTo({ top, behavior: matchMedia(REDUCED).matches ? 'auto' : 'smooth' })
    },
    [last],
  )

  // autoplay stops as soon as the visitor scrolls or presses a key themselves
  useEffect(() => {
    if (!tour) return
    const stop = () => setTour(false)
    const events = ['wheel', 'touchmove', 'keydown'] as const
    events.forEach((e) => addEventListener(e, stop, { passive: true }))
    return () => events.forEach((e) => removeEventListener(e, stop))
  }, [tour])

  const enter = (on: boolean) => {
    if (on) setTour(false)
    document.body.style.overflow = on ? 'hidden' : ''
    onExplore?.(on)
    setExplore(on)
  }
  useEffect(
    () => () => {
      document.body.style.overflow = ''
      setSceneCursor('')
    },
    [],
  )

  const api: ExplorerApi = { step, explore, exit: () => enter(false), go }

  // left and right arrows jump between checkpoints; Escape leaves free exploring
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (explore) {
        if (e.key === 'Escape') enter(false)
        return
      }
      if (!inView || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'ArrowRight') go(step + 1)
      else if (e.key === 'ArrowLeft') go(step - 1)
      else return
      e.preventDefault()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })

  const startTour = () => {
    if (step === 0 || step === last) go(1)
    setTour(true)
  }
  const advance = () => (step < last ? go(step + 1) : setTour(false))

  const exploreButton = controls && (
    <button type="button" className="btn btn--accent" onClick={() => enter(true)}>
      Explore freely
    </button>
  )

  return (
    <>
      <div ref={track} className="xp" style={{ height: `calc(100svh + ${((last + HOLD) * PER_STEP * 100).toFixed(1)}svh)` }}>
        <div className={explore ? 'xp-full fixed inset-0 z-50 bg-sheet' : 'xp-stage'}>
          {stage}
          <div className="xp-hud pointer-events-none absolute inset-0 flex flex-col justify-between gap-2 p-3 [&_.hud]:pointer-events-auto [&_button]:pointer-events-auto">
            <div className="flex min-w-0 flex-col items-end gap-2 self-end">
              {!explore && (actions || exploreButton) && (
                <div className="flex flex-wrap justify-end gap-1">
                  {actions}
                  {exploreButton}
                </div>
              )}
              {explore && <p className="hud text-dim">Drag to orbit · right-drag to move · scroll to zoom · Esc to go back</p>}
              {hud?.(api)}
            </div>
            <div className="flex flex-col items-center gap-2">{explore && controls?.(api)}</div>
          </div>

          {!explore && (
            <>
              <nav aria-label="Steps" className="xp-rail glass-panel">
                <ol ref={rail}>
                  {chapters.map((c, i) => (
                    <Fragment key={c.id}>
                      {c.group && c.group !== chapters[i - 1]?.group && <li className="xp-rail__group" aria-hidden="true">{c.group}</li>}
                      <li>
                        <button
                          type="button"
                          className={`xp-chip ${c.planned ? 'xp-chip--planned' : ''}`}
                          aria-current={i === step ? 'step' : undefined}
                          onClick={() => go(i)}
                        >
                          <span className="xp-chip__n">{i === 0 ? '○' : i}</span>
                          {c.short ?? c.title}
                        </button>
                      </li>
                    </Fragment>
                  ))}
                </ol>
              </nav>

              <section className="xp-panel glass-panel" aria-label="Explanation">
                {tour && (
                  <div className="xp-timer" aria-hidden="true">
                    <span
                      key={step}
                      style={{ animationDuration: `${readTime(chapter)}ms`, animationPlayState: inView ? 'running' : 'paused' }}
                      onAnimationEnd={advance}
                    />
                  </div>
                )}
                <div key={step} className="xp-fade" aria-live="polite">
                  <p className="xp-eyebrow">
                    {step === 0 ? 'Illustrative simulation' : `Step ${step} of ${last}`}
                    {chapter.planned && <span className="text-amber"> · planned, not built</span>}
                  </p>
                  <h2 className="xp-title">{chapter.title}</h2>
                  <p className="xp-text">{chapter.text}</p>
                  {step === 0 && (
                    <ul className="xp-try" aria-label="What you can do">
                      {tryList.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  )}
                  {chapter.look && (
                    <p className="xp-look">
                      <span className="xp-look__label">Look for</span>
                      {chapter.look}
                    </p>
                  )}
                  {chapter.hint && <p className="xp-hint">{chapter.hint}</p>}
                </div>
                {live && <div className="xp-live">{live(api)}</div>}

                <div className="xp-actions">
                  {step === 0 ? (
                    <>
                      <button type="button" className="pill-primary" onClick={startTour}>
                        ▶ Play the tour
                      </button>
                      <span className="xp-scroll-cue">or scroll ↓</span>
                    </>
                  ) : (
                    <>
                      <button type="button" className="btn" aria-label="Previous step" onClick={() => go(step - 1)}>
                        ←
                      </button>
                      <button type="button" className="btn" aria-pressed={tour} onClick={() => (tour ? setTour(false) : startTour())}>
                        {tour ? '❚❚ Pause' : '▶ Autoplay'}
                      </button>
                      {step < last ? (
                        <button type="button" className="btn btn--next" onClick={() => go(step + 1)}>
                          Next: {chapters[step + 1].short ?? chapters[step + 1].title} →
                        </button>
                      ) : controls ? (
                        <button type="button" className="btn btn--accent" onClick={() => enter(true)}>
                          Now explore freely
                        </button>
                      ) : (
                        <button type="button" className="btn" onClick={() => go(0)}>
                          ↺ Start again
                        </button>
                      )}
                    </>
                  )}
                </div>
                <p className="xp-drag">Drag the scene to look around · right-drag to move it</p>
              </section>
            </>
          )}
        </div>
      </div>

      <section className="mt-16 grid gap-12 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <h2 className="eyebrow">How it works, in short</h2>
          <ol className="xp-overview mt-5">
            {chapters.slice(1).map((c, k) => (
              <li key={c.id}>
                <button type="button" onClick={() => go(k + 1)} aria-label={`Show step ${k + 1}, ${c.title}, in the simulation`}>
                  <span className="xp-overview__n">{k + 1}</span>
                  <span>
                    <span className="xp-overview__title">
                      {c.title}
                      {c.planned && <span className="text-amber"> · planned</span>}
                    </span>
                    <span className="xp-overview__text">{c.text}</span>
                  </span>
                  <span className="xp-overview__go" aria-hidden="true">Show ↑</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        {aside}
      </section>
    </>
  )
}
