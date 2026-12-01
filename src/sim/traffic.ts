// A small, self-contained traffic simulation. Viewer coordinates: x east, z south, metres.
// Left-hand traffic. The road layout must match blender/city.py.

export type Kind = 'car' | 'van' | 'truck' | 'bus'
export type Violation = 'parking' | 'wrong-way'

export const SIZE: Record<Kind, { len: number; wid: number; hei: number }> = {
  car: { len: 4.4, wid: 1.85, hei: 1.7 },
  van: { len: 4.9, wid: 2.0, hei: 2.25 },
  truck: { len: 7.2, wid: 2.4, hei: 3.25 },
  bus: { len: 9.3, wid: 2.5, hei: 3.25 },
}

interface Lane {
  x: number
  z: number
  dx: number
  dz: number
  length: number
  /** distance along the lane of the stop line */
  stop?: number
  signal?: 'main' | 'cross'
  role?: 'parker' | 'wrong-way'
}

export const LANES: Lane[] = [
  { x: -45, z: -1.75, dx: 1, dz: 0, length: 90, stop: 37.8, signal: 'main' },
  { x: -45, z: -5.25, dx: 1, dz: 0, length: 90, stop: 37.8, signal: 'main' },
  { x: 45, z: 1.75, dx: -1, dz: 0, length: 90, stop: 37.8, signal: 'main' },
  { x: 45, z: 5.25, dx: -1, dz: 0, length: 90, stop: 37.8, signal: 'main' },
  { x: -1.75, z: 32, dx: 0, dz: -1, length: 64, stop: 20.8, signal: 'cross' },
  { x: 1.75, z: -32, dx: 0, dz: 1, length: 64, stop: 17.8, signal: 'cross' },
  // pulls into the no-parking zone and stays
  { x: 45, z: 8.7, dx: -1, dz: 0, length: 27, role: 'parker' },
  // drives west on the eastbound-only service lane
  { x: 45, z: -11, dx: -1, dz: 0, length: 38, role: 'wrong-way' },
]

export interface Vehicle {
  id: number
  kind: Kind
  colour: string
  lane: number
  /** distance travelled along the lane */
  s: number
  speed: number
  x: number
  z: number
  /** base detector confidence; illustrative */
  confidence: number
  waited: number
  /** set while the drone can see it */
  seen: boolean
  trackedFor: number
  trail: [number, number][]
  trailClock: number
  dwell: number
  observed: number
  violation?: Violation
}

export interface Drone {
  x: number
  z: number
  alt: number
}

export interface Event {
  id: number
  kind: Kind
  type: Violation
  at: number
}

export type Light = 'green' | 'yellow' | 'red'

// main green, main yellow, clear, cross green, cross yellow, clear
const PHASES = [14, 2.5, 2, 8, 2.5, 3]
export const FLAG_AFTER = 6
/** how long the parked car stays before it is removed */
export const PARK_FOR = 75
const COLOURS = ['#c8463d', '#2f6fb0', '#e8e6e0', '#2f3338', '#e0a63a', '#4d8a6a', '#8d939c']

/** camera footprint on the ground, half extents */
export const footprint = (drone: Drone) => ({ hw: drone.alt * 0.75, hh: drone.alt * 0.5 })

export function createTraffic(seed = 11) {
  let state = seed
  const random = () => ((state = (state * 16807) % 2147483647) / 2147483647)
  const between = (a: number, b: number) => a + random() * (b - a)

  const vehicles: Vehicle[] = []
  const events: Event[] = []
  const timers = LANES.map(() => between(0, 3))
  let nextId = 1
  let time = 0
  let phase = 0
  let phaseClock = 0

  const light = (signal: 'main' | 'cross'): Light => {
    const first = signal === 'main' ? 0 : 3
    return phase === first ? 'green' : phase === first + 1 ? 'yellow' : 'red'
  }

  function spawn(index: number) {
    const lane = LANES[index]
    const roll = random()
    // the near lanes of the cross road and the two special lanes carry only small vehicles
    const small = lane.role || lane.signal === 'cross'
    const kind: Kind = roll < 0.62 ? 'car' : roll < 0.8 ? 'van' : small ? 'car' : roll < 0.91 ? 'truck' : 'bus'
    const last = vehicles.filter((v) => v.lane === index).at(-1)
    if (last && (lane.role || last.s - SIZE[last.kind].len / 2 < SIZE[kind].len / 2 + 5)) return false
    vehicles.push({
      id: nextId++,
      kind,
      colour: COLOURS[Math.floor(random() * COLOURS.length)],
      lane: index,
      s: 0,
      speed: lane.role === 'wrong-way' ? 6 : 8,
      x: lane.x,
      z: lane.z,
      confidence: between(0.84, 0.97),
      waited: 0,
      seen: false,
      trackedFor: 0,
      trail: [],
      trailClock: 0,
      dwell: 0,
      observed: 0,
    })
    return true
  }

  function step(dt: number, drone: Drone) {
    time += dt
    phaseClock += dt
    if (phaseClock >= PHASES[phase]) {
      phaseClock = 0
      phase = (phase + 1) % PHASES.length
    }

    LANES.forEach((lane, i) => {
      timers[i] -= dt
      if (timers[i] <= 0 && spawn(i)) timers[i] = lane.role ? 4 : between(2.5, lane.signal === 'cross' ? 8 : 6)
    })

    const { hw, hh } = footprint(drone)
    const leaders = new Map<number, Vehicle>()
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i]
      const lane = LANES[v.lane]
      const half = SIZE[v.kind].len / 2
      const cruise = lane.role === 'wrong-way' ? 6 : lane.role ? 7 : 9

      // distance we may still travel before something requires us to stop
      let room = Infinity
      const leader = leaders.get(v.lane)
      if (leader) room = leader.s - SIZE[leader.kind].len / 2 - (v.s + half) - 1.8
      if (lane.stop !== undefined && lane.signal) {
        const toLine = lane.stop - (v.s + half)
        const colour = light(lane.signal)
        const canStop = toLine > (v.speed * v.speed) / 12
        if (toLine > -0.3 && (colour === 'red' || (colour === 'yellow' && canStop))) {
          room = Math.min(room, toLine)
        }
      }
      if (lane.role === 'parker') room = lane.length - v.s
      leaders.set(v.lane, v)

      const safe = Math.sqrt(2 * 3.5 * Math.max(0, room))
      v.speed = Math.min(v.speed + 3 * dt, cruise, safe)
      v.s += Math.min(v.speed * dt, Math.max(0, room))
      if (safe < 0.4) v.speed = 0
      v.x = lane.x + lane.dx * v.s
      v.z = lane.z + lane.dz * v.s

      const parked = lane.role === 'parker' && lane.length - v.s < 0.6
      if (parked) v.waited += dt

      v.seen = Math.abs(v.x - drone.x) < hw && Math.abs(v.z - drone.z) < hh
      if (!v.seen) {
        // out of frame: the track is lost
        v.trail.length = 0
        v.trackedFor = 0
        v.dwell = 0
        v.observed = 0
        v.violation = undefined
        continue
      }
      v.trackedFor += dt
      v.trailClock += dt
      if (v.trailClock > 0.2 && v.speed > 0) {
        v.trailClock = 0
        v.trail.push([v.x, v.z])
        if (v.trail.length > 24) v.trail.shift()
      }
      if (parked) v.dwell += dt
      if (lane.role === 'wrong-way') v.observed += v.speed * dt
      const type: Violation | undefined =
        v.dwell > FLAG_AFTER ? 'parking' : v.observed > 5 ? 'wrong-way' : undefined
      if (type && !v.violation) {
        v.violation = type
        if (!events.some((e) => e.id === v.id)) events.unshift({ id: v.id, kind: v.kind, type, at: time })
        if (events.length > 8) events.pop()
      }
    }

    for (let i = vehicles.length - 1; i >= 0; i--) {
      const v = vehicles[i]
      const lane = LANES[v.lane]
      const done = lane.role === 'parker' ? v.waited > PARK_FOR : v.s >= lane.length
      if (done) {
        vehicles.splice(i, 1)
        timers[v.lane] = lane.role ? 4 : timers[v.lane]
      }
    }
  }

  // warm up so the junction is already busy on first view
  for (let i = 0; i < 1100; i++) step(0.05, { x: 0, z: 0, alt: 0 })

  return {
    vehicles,
    events,
    step,
    light,
    get time() {
      return time
    },
  }
}

export type Traffic = ReturnType<typeof createTraffic>
