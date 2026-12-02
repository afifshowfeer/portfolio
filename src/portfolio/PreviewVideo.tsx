import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from './hooks'

/**
 * A looping, muted recording of a simulation. It downloads only once it nears the viewport,
 * plays only while visible, and has a pause control. With reduced motion it starts paused.
 */
export function PreviewVideo({ src, poster, label }: { src: string; poster: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const inView = useInView(ref, '200px')
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState(reduced)
  const [armed, setArmed] = useState(false)

  useEffect(() => setPaused(reduced), [reduced])
  useEffect(() => {
    if (inView) setArmed(true)
  }, [inView])
  useEffect(() => {
    const v = ref.current
    if (!v || !armed) return
    if (inView && !paused) v.play().catch(() => {})
    else v.pause()
  }, [inView, paused, armed])

  return (
    <>
      <video
        ref={ref}
        className="pv"
        src={armed ? src : undefined}
        poster={poster}
        muted
        loop
        playsInline
        preload="none"
        aria-label={label}
      />
      <PlayToggle paused={paused} onToggle={() => setPaused((p) => !p)} />
    </>
  )
}

function PlayToggle({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="pv__toggle glass"
      aria-label={paused ? 'Play preview' : 'Pause preview'}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onToggle()
      }}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        {paused ? <path d="M5 3.5v9l7.5-4.5z" fill="currentColor" /> : <path d="M4.5 3.5h2.5v9H4.5zM9 3.5h2.5v9H9z" fill="currentColor" />}
      </svg>
    </button>
  )
}
