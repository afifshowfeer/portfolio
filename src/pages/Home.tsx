import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { projects } from '../data/projects'
import { chapters as parkingSteps } from '../parking/chapters'
import { chapters as uavSteps } from '../story/chapters'
import type { StoryChapter } from '../story/shared'
import { useReducedMotion } from '../story/useStore'
import { chapters as truckSteps } from '../truck/chapters'

const STEPS: Record<string, StoryChapter[]> = { uav: uavSteps, parking: parkingSteps, 'truck-rumble': truckSteps }

/** a muted loop recorded from the simulation; plays only on screen, and not at all with reduced motion */
function Preview({ id, label }: { id: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const reduced = useReducedMotion()
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const video = ref.current!
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setSeen(true)
        if (entry.isIntersecting && !reduced) video.play().catch(() => {})
        else video.pause()
      },
      { rootMargin: '200px' },
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [reduced])
  return (
    <video
      ref={ref}
      src={seen ? `/media/previews/${id}.mp4` : undefined}
      poster={`/media/previews/${id}.jpg`}
      aria-label={label}
      muted
      loop
      playsInline
      preload="none"
    />
  )
}

export default function Home() {
  return (
    <main className="py-12 sm:py-16">
      <header className="max-w-3xl">
        <p className="eyebrow">Illustrative simulations</p>
        <h1 className="mt-5 font-display text-4xl leading-[1.05] font-semibold tracking-tight sm:text-6xl">
          See how each project works, <span className="text-dim">not just what it is.</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-dim">
          Three of my projects, rebuilt as small interactive 3D models. Each one walks you through the system a step at a
          time, then lets you try it yourself.
        </p>
      </header>

      <ol className="mt-16 grid gap-20 sm:mt-20">
        {projects.map((p) => {
          const steps = STEPS[p.id]?.slice(1) ?? []
          return (
            <li key={p.id} className="sim-row">
              <Link to={`/projects/${p.id}`} viewTransition className="sim-row__media" tabIndex={-1} aria-hidden="true">
                <Preview id={p.id} label={`Preview of the ${p.title} simulation`} />
              </Link>
              <div>
                <p className="font-mono text-xs tracking-wide text-dim">{p.figure}</p>
                <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight">{p.title}</h2>
                <p className="mt-3 text-lg leading-relaxed text-ink/85">{p.shows}</p>
                {steps.length > 0 && (
                  <p className="mt-5 font-mono text-xs leading-6 text-dim">
                    <span className="tracking-wide text-ink uppercase">{steps.length} steps</span>
                    {'  '}
                    {steps.map((s) => s.short ?? s.title).join(' → ')}
                  </p>
                )}
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="What you can do">
                  {p.actions.map((a) => (
                    <li key={a} className="rounded-full border border-line px-3 py-1 text-sm text-dim">
                      {a}
                    </li>
                  ))}
                </ul>
                <Link to={`/projects/${p.id}`} viewTransition className="pill-primary mt-7">
                  Open the simulation <span aria-hidden="true">→</span>
                </Link>
              </div>
            </li>
          )
        })}
      </ol>
    </main>
  )
}
