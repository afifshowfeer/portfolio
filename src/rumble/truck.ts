// An illustrative heavy truck: just enough drivetrain, road and suspension to produce the
// telemetry the rumble model reads (rpm, throttle, brake, speed, gear, wheel deflection).
// It is not a model of a real vehicle.

export const IDLE_RPM = 600
export const RPM_LIMIT = 2400
/** overall gear ratios (gearbox x axle) for gears 1..8 */
export const RATIOS = [0, 40, 28, 20, 14.5, 10.5, 7.6, 5.6, 4.2]
export const TOP_GEAR = RATIOS.length - 1
const WHEEL_RADIUS = 0.5
const MASS = 40000
const G = 9.81
/** wheel positions along the truck, front first (steer, drive x2, trailer x2) */
export const AXLES = [2.9, 0, -1.3, -6.9, -8.2]

export interface Bump {
  /** road position of the middle, metres */
  at: number
  height: number
  length: number
}

export interface Controls {
  throttle: number
  brake: number
  /** wanted gear, or 'auto' */
  gear: number | 'auto'
  engineOn: boolean
  motorBrake: boolean
  retarder: number
  /** hill steepness to use instead of the rolling road, or null */
  grade: number | null
}

const torqueCurve = (rpm: number) => {
  // peak torque at 1100–1500 rpm, falling to about 60% at the governor
  if (rpm < 600) return 0.55
  if (rpm < 1100) return 0.55 + 0.45 * ((rpm - 600) / 500)
  if (rpm < 1500) return 1
  return Math.max(0.3, 1 - 0.4 * ((rpm - 1500) / 900))
}

export function createTruck() {
  const s = {
    /** distance along the road */
    s: 0,
    speed: 0,
    rpm: 0,
    gear: 0,
    engineOn: false,
    startT: -1,
    shiftLock: 0,
    grade: 0,
    deflection: new Array<number>(AXLES.length).fill(0),
    bumps: [] as Bump[],
    /** visual */
    wheelAngle: 0,
    pitch: 0,
    controls: { throttle: 0, brake: 0, gear: 'auto', engineOn: false, motorBrake: false, retarder: 0, grade: null } as Controls,
    step,
    addBump,
    reset,
  }

  /** park the truck, with the engine running or not */
  function reset(engineOn: boolean) {
    s.speed = 0
    s.gear = 0
    s.engineOn = engineOn
    s.rpm = engineOn ? IDLE_RPM : 0
    s.startT = -1
    s.shiftLock = 0
    s.bumps = []
    s.deflection.fill(0)
    s.controls = { throttle: 0, brake: 0, gear: 'auto', engineOn, motorBrake: false, retarder: 0, grade: null }
  }

  /** the rolling road, as a slope */
  const rolling = (at: number) => 0.012 * Math.sin(at / 260) + 0.008 * Math.sin(at / 97)

  function addBump(ahead = 70, height = 0.06, length = 1.4) {
    s.bumps.push({ at: s.s + ahead, height, length })
  }

  function step(dt: number) {
    const c = s.controls

    // engine on / off and cranking
    if (c.engineOn && !s.engineOn) {
      s.engineOn = true
      s.startT = 0
    } else if (!c.engineOn && s.engineOn) {
      s.engineOn = false
      s.startT = -1
    }

    // the road under the truck
    const wantedGrade = c.grade ?? rolling(s.s)
    s.grade += (wantedGrade - s.grade) * Math.min(1, dt / 1.2)

    // gear
    if (s.gear !== 0 && !s.engineOn && s.speed < 0.2) s.gear = 0
    if (c.gear === 'auto') {
      if (s.engineOn && s.gear === 0 && (c.throttle > 0.05 || s.speed > 0.4)) s.gear = 1
      if (s.shiftLock <= 0 && s.gear > 0) {
        const up = s.rpm > (c.throttle > 0.3 ? 1850 : 1500) && s.gear < TOP_GEAR
        const down = s.rpm < 800 && s.gear > 1
        if (up) shift(s.gear + 1)
        else if (down) shift(s.gear - 1)
      }
    } else if (c.gear !== s.gear && s.shiftLock <= 0) {
      shift(c.gear)
    }
    s.shiftLock = Math.max(0, s.shiftLock - dt)

    // engine speed
    const ratio = RATIOS[s.gear]
    const wheelRpm = ratio * s.speed * (60 / (2 * Math.PI * WHEEL_RADIUS)) / 1
    let rpm = s.rpm
    if (!s.engineOn) {
      rpm += (0 - rpm) * Math.min(1, dt / 0.5)
    } else if (s.startT >= 0 && s.startT < 0.75) {
      s.startT += dt
      rpm += (200 - rpm) * Math.min(1, dt / 0.1)
    } else {
      if (s.startT >= 0) s.startT = -1
      // clutch slips below idle; in neutral the engine revs freely
      const free = IDLE_RPM + c.throttle * (RPM_LIMIT - IDLE_RPM)
      const target = s.gear === 0 ? free : Math.max(wheelRpm, IDLE_RPM + 250 * c.throttle)
      rpm += (target - rpm) * Math.min(1, dt / (s.gear === 0 ? 0.35 : 0.08))
      rpm = Math.max(rpm, s.engineOn ? IDLE_RPM * 0.9 : 0)
    }
    s.rpm = rpm

    // forces on the truck
    let force = 0
    const governed = rpm >= RPM_LIMIT * 0.99
    if (s.engineOn && s.startT < 0 && s.gear > 0 && s.shiftLock <= 0.0 && !governed) {
      const torque = c.throttle * 2200 * torqueCurve(rpm)
      force += (torque * ratio * 0.9) / WHEEL_RADIUS
    }
    // engine friction slows the truck when the throttle is closed
    if (s.gear > 0 && s.engineOn && c.throttle < 0.03) force -= 1500 * (rpm / 2000)
    if (s.gear > 0 && s.engineOn && c.throttle < 0.03 && c.motorBrake) force -= 7000 * (rpm / 2000)
    if (c.retarder > 0) force -= 4000 * c.retarder
    force -= c.brake * 80000
    const drag = 0.5 * 1.2 * 6 * s.speed * s.speed + 0.007 * MASS * G
    force -= s.speed > 0.01 ? drag : 0
    force -= MASS * G * s.grade
    if (s.speed < 0.05 && force < 0) force = 0
    s.speed = Math.max(0, s.speed + (force / MASS) * dt)
    s.s += s.speed * dt

    // suspension: each wheel rides up over a bump as it passes
    s.bumps = s.bumps.filter((b) => b.at > s.s + AXLES[AXLES.length - 1] - 5)
    AXLES.forEach((offset, i) => {
      let rise = 0
      for (const b of s.bumps) {
        const d = s.s + offset - b.at
        if (Math.abs(d) < b.length / 2) rise += b.height * (0.5 + 0.5 * Math.cos((2 * Math.PI * d) / b.length))
      }
      s.deflection[i] = rise * 0.6
    })

    s.wheelAngle += (s.speed / WHEEL_RADIUS) * dt
    s.pitch += (Math.atan(s.grade) - s.pitch) * Math.min(1, dt / 0.4)
  }

  function shift(to: number) {
    s.gear = to
    s.shiftLock = 0.45
  }

  return s
}

export type Truck = ReturnType<typeof createTruck>
