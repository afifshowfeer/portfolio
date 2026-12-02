import type { Drone, Traffic } from '../sim/traffic'

export type Selection = { type: 'vehicle'; id: number } | { type: 'part'; id: string } | null

/** Mutable state shared by the render loop and the interface (not React state, it changes every frame). */
export interface Store {
  traffic: Traffic
  drone: Drone
  /** fractional chapter position from scrolling */
  progress: number
  explore: boolean
  speed: number
  layers: { boxes: boolean; trails: boolean; rules: boolean }
  selection: Selection
  /** vehicle under the pointer */
  hover: number | null
  follow: boolean
}
