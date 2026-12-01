import type { Parking } from './sim'

export interface Store {
  parking: Parking
  progress: number
  explore: boolean
  speed: number
  /** selected ESP32 part */
  part: string | null
}
