import { useEffect, useState } from 'react'
import { createTraffic } from '../sim/traffic'
import { chapters } from './chapters'
import type { Store } from './state'

export function useStore(reducedMotion: boolean): Store {
  const [store] = useState<Store>(() => ({
    traffic: createTraffic(),
    drone: { ...chapters[0].drone },
    progress: 0,
    explore: false,
    // with reduced motion the traffic waits for the play button
    speed: reducedMotion ? 0 : 1,
    layers: { boxes: true, trails: true, rules: true },
    selection: null,
    hover: null,
    follow: false,
  }))
  return store
}

export function useReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)'
  const [reduced, setReduced] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const media = matchMedia(query)
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return reduced
}
