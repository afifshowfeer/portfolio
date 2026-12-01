import type { Store } from './state'
import { restartModel } from './state'

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

/** hold a speed with the pedals, as a simple autopilot */
function cruise(store: Store, kmh: number, bumpEvery = 0) {
  const { truck } = store
  const c = truck.controls
  const err = kmh - truck.speed * 3.6
  c.engineOn = true
  c.gear = 'auto'
  c.motorBrake = false
  c.retarder = 0
  c.grade = 0
  c.throttle = clamp01(0.35 + err * 0.06)
  c.brake = err < -8 ? clamp01((-err - 8) * 0.05) : 0
  if (bumpEvery > 0 && (store.nextBump -= 1 / 120) <= 0) {
    store.nextBump = bumpEvery
    truck.addBump(60)
  }
}

const START_LAP = 15
const GEAR_LAP = 34

/** set the truck's controls for this step, according to the page's script */
export function drive(store: Store, _h: number) {
  const { truck } = store
  const c = truck.controls
  switch (store.script) {
    case 'truck':
    case 'controller':
      cruise(store, 45, 7)
      store.caption = ''
      break

    case 'idle':
      // parked, engine running
      c.engineOn = true
      c.gear = 0
      c.throttle = 0
      c.brake = 0
      c.grade = 0
      store.caption = ''
      break

    case 'travel': {
      // speed swells and falls, so the revs rise and fall with it
      const target = 18 + 48 * (0.5 + 0.5 * Math.sin(store.scriptT / 7 - 1.2))
      cruise(store, target)
      store.caption = ''
      break
    }

    case 'start': {
      // off, start, idle for a while, off again, and round
      const t = store.scriptT % START_LAP
      c.gear = 0
      c.throttle = 0
      c.brake = 0
      c.grade = 0
      c.engineOn = t >= 2.5 && t < 10
      const state = store.out.state
      store.caption =
        state === 'cranking'
          ? 'Cranking: a starter whirr and compression pulses'
          : state === 'catch'
            ? 'Catch: a big thump on both motors'
            : state === 'stopping'
              ? 'Engine off: the beats slow and fade'
              : state === 'stop-rock'
                ? 'One last rock'
                : truck.engineOn
                  ? 'Idle chug'
                  : 'Engine off'
      break
    }

    case 'gear': {
      // pull away and climb through the gears
      const lap = Math.floor(store.scriptT / GEAR_LAP)
      if (lap !== store.lap) {
        store.lap = lap
        truck.reset(true)
        restartModel(store)
      }
      c.engineOn = true
      c.throttle = 0.85
      c.brake = 0
      c.grade = 0
      const g = truck.gear || 1
      c.gear = truck.gear === 0 ? 1 : truck.rpm > 1350 && g < 7 ? g + 1 : g
      store.caption = ''
      break
    }
  }
}
