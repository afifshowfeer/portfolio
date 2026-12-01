// A line-for-line port of the rumble logic in truck_rumble_v3.cpp (TruckSim Realistic Engine
// Rumble V3), so the page produces the same two motor signals the plugin would. The game's
// telemetry is replaced by the `Inputs` the truck simulation supplies each frame.
// Names follow the C++ source; the defaults are the plugin's own.

export interface Settings {
  master: number
  left_floor: number
  right_floor: number
  steady_cap: number
  duck: number
  duck_release_ms: number
  soft_knee: number
  idle_rpm: number
  beat_rate: number
  beat_max_rate: number
  idle_base: number
  idle_beat: number
  high_base: number
  high_beat: number
  smooth_rpm: number
  jitter: number
  load: number
  load_beat: number
  strain: number
  strain_accel: number
  coast: number
  clatter_idle: number
  clatter_max: number
  clatter_curve: number
  clatter_load: number
  clatter_strain: number
  knock: number
  knock_ms: number
  lug_rpm: number
  lug_throttle: number
  lug_beat: number
  lug_knock: number
  lug_slow: number
  limiter_start: number
  limiter_rate: number
  limiter_left_high: number
  limiter_left_low: number
  limiter_right_high: number
  limiter_right_low: number
  jake: boolean
  jake_rate: number
  jake_left: number
  jake_right_high: number
  jake_right_low: number
  retarder: number
  retarder_max: number
  crank_ms: number
  crank_min_ms: number
  crank_rate: number
  crank_left_low: number
  crank_left_high: number
  starter_right: number
  catch_ms: number
  catch_left: number
  catch_right: number
  stop_ms: number
  stop_rate: number
  stop_thump: number
  stop_thump_ms: number
  road_min: number
  road_max: number
  road_full_kmh: number
  road_grain_min_ms: number
  road_grain_max_ms: number
  road_grain_depth: number
  brake_min: number
  brake_max: number
  brake_ramp_ms: number
  brake_full_kmh: number
  brake_duck_engine: number
  stop_rock: number
  stop_rock_ms: number
  gear_left: number
  gear_left_ms: number
  gear_right: number
  gear_right_ms: number
  bumps: boolean
  bump_threshold: number
  bump_full: number
  bump_min: number
  bump_max: number
  bump_ms: number
  bump_cooldown_ms: number
  bump_min_kmh: number
  /** engine, limiter, jake, brake, startstop, gear, road, bumps; '' = everything */
  solo: string
}

export const DEFAULTS: Settings = {
  master: 1,
  left_floor: 0.2,
  right_floor: 0.1,
  steady_cap: 0.95,
  duck: 0.35,
  duck_release_ms: 150,
  soft_knee: 0.85,
  idle_rpm: 0,
  beat_rate: 3,
  beat_max_rate: 9,
  idle_base: 0.25,
  idle_beat: 0.5,
  high_base: 0.45,
  high_beat: 0.12,
  smooth_rpm: 700,
  jitter: 0.06,
  load: 0.15,
  load_beat: 0.15,
  strain: 0.2,
  strain_accel: 0.6,
  coast: 0.55,
  clatter_idle: 0.14,
  clatter_max: 0.65,
  clatter_curve: 1.2,
  clatter_load: 0.15,
  clatter_strain: 0.1,
  knock: 0.18,
  knock_ms: 50,
  lug_rpm: 450,
  lug_throttle: 0.6,
  lug_beat: 0.35,
  lug_knock: 0.35,
  lug_slow: 0.3,
  limiter_start: 0.95,
  limiter_rate: 6,
  limiter_left_high: 0.95,
  limiter_left_low: 0.4,
  limiter_right_high: 1,
  limiter_right_low: 0.1,
  jake: true,
  jake_rate: 10,
  jake_left: 0.35,
  jake_right_high: 0.65,
  jake_right_low: 0.2,
  retarder: 0.06,
  retarder_max: 0.3,
  crank_ms: 800,
  crank_min_ms: 300,
  crank_rate: 4,
  crank_left_low: 0.25,
  crank_left_high: 0.6,
  starter_right: 0.3,
  catch_ms: 200,
  catch_left: 1,
  catch_right: 0.5,
  stop_ms: 1400,
  stop_rate: 1.2,
  stop_thump: 0.6,
  stop_thump_ms: 150,
  road_min: 0.05,
  road_max: 0.15,
  road_full_kmh: 90,
  road_grain_min_ms: 60,
  road_grain_max_ms: 100,
  road_grain_depth: 0.4,
  brake_min: 0.2,
  brake_max: 0.45,
  brake_ramp_ms: 150,
  brake_full_kmh: 10,
  brake_duck_engine: 0.4,
  stop_rock: 0.5,
  stop_rock_ms: 180,
  gear_left: 0.9,
  gear_left_ms: 120,
  gear_right: 0.6,
  gear_right_ms: 60,
  bumps: true,
  bump_threshold: 0.12,
  bump_full: 0.5,
  bump_min: 0.3,
  bump_max: 0.7,
  bump_ms: 80,
  bump_cooldown_ms: 120,
  bump_min_kmh: 3,
  solo: '',
}

/** what the game's telemetry channels would report this frame */
export interface Inputs {
  rpm: number
  throttle: number
  brake: number
  /** m/s, negative when reversing */
  speed: number
  gear: number
  engineOn: boolean
  motorBrake: boolean
  retarder: number
  rpmLimit: number
  /** suspension deflection per wheel, metres */
  deflection: number[]
}

export type EngineMode = 'off' | 'starting' | 'running' | 'stopping'

export interface Output {
  /** the two numbers sent to the pad, 0..1, after the master level and soft top */
  left: number
  right: number
  /** the motor drive strength after the floor mapping (what spins the weights) */
  motorLeft: number
  motorRight: number
  state: string
  layers: {
    engineL: number
    engineR: number
    brake: number
    road: number
    gearL: number
    gearR: number
    rock: number
    bump: number
    duckL: number
    duckR: number
  }
  beatPhase: number
  beatRate: number
  limiterOn: boolean
  lug: number
  strain: number
  coast: number
  idle: number
}

const MAX_WHEELS = 16
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const clampf = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v)
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const smooth01 = (k: number) => {
  k = clamp01(k)
  return k * k * (3 - 2 * k)
}

export function createRumble(overrides: Partial<Settings> = {}) {
  const c: Settings = { ...DEFAULTS, ...overrides }

  // telemetry-derived state
  let throttleF = 0
  let brakeLevel = 0
  let prevSpeed = 0
  let accelF = 0
  let prevRpm = 0
  let rpmRateF = 0
  let lugF = 0
  let strainF = 0
  let coastF = 0
  let idleEst = 600

  // engine state
  let beatPhase = 0
  let beatGain = 1
  let lastBeatRate = 3
  let limiterPhase = 0
  let limiterOn = false
  let jakePhase = 0
  let firstFrame = true
  let engineWasOn = false
  let lastGear = 0
  let mode: EngineMode = 'off'
  let modeT = 0
  let catchT = -1
  let stopRate0 = 3
  let stopLevel0 = 0.5
  let gearT = -1
  let rockT = -1
  let rockArmed = false
  let roadMult = 1
  let roadTimer = 0
  let rng = 0x12345678
  let bumpT = -1
  let bumpLevel = 0
  let duckL = 1
  let duckR = 1

  // suspension history for bump detection
  const deflPrev = new Array<number>(MAX_WHEELS).fill(0)
  const deflPrevOk = new Array<boolean>(MAX_WHEELS).fill(false)
  const deflVelBase = new Array<number>(MAX_WHEELS).fill(0)
  let bumpSampleAcc = 0

  const rand01 = () => {
    rng ^= rng << 13
    rng ^= rng >>> 17
    rng ^= rng << 5
    rng >>>= 0
    return (rng & 0xffffff) / 16777215
  }
  const follow = (v: number, target: number, dt: number, tau: number) => v + (target - v) * clamp01(dt / tau)
  const advance = (phase: number, rate: number, dt: number) => {
    phase += rate * dt
    return phase - Math.floor(phase)
  }
  const soloAllows = (layer: string) => c.solo === '' || c.solo === layer

  const softTop = (x: number) => {
    const knee = c.soft_knee
    if (x <= knee) return x
    if (knee >= 1) return 1
    const room = 1 - knee
    return knee + room * (1 - Math.exp(-(x - knee) / room))
  }
  const toMotor = (v: number, floorV: number) => {
    v = clamp01(v)
    if (v < 0.005) return 0
    return clamp01(floorV + (1 - floorV) * v)
  }

  function detectBumpSpike(dt: number, defl: number[]) {
    bumpSampleAcc += dt
    if (bumpSampleAcc < 1 / 60) return 0
    const step = bumpSampleAcc
    bumpSampleAcc = 0
    let spike = 0
    const k = clamp01(step / 0.25) // slow follower: load transfer, braking, cornering
    for (let i = 0; i < Math.min(defl.length, MAX_WHEELS); i++) {
      const d = defl[i]
      if (!deflPrevOk[i]) {
        deflPrev[i] = d
        deflPrevOk[i] = true
        deflVelBase[i] = 0
        continue
      }
      const vel = (d - deflPrev[i]) / step
      deflPrev[i] = d
      deflVelBase[i] += (vel - deflVelBase[i]) * k
      const s = Math.abs(vel - deflVelBase[i])
      if (s > spike) spike = s
    }
    return spike
  }

  // the running engine: base + beat on the left, clatter + knock on the right
  function engineRunning(inp: Inputs, dt: number, idle: number, kmh: number) {
    const thr = throttleF
    const above = Math.max(0, inp.rpm - idle)
    const span = Math.max(500, inp.rpmLimit - idle)
    const rk = clamp01(above / span) // 0 idle .. 1 limit
    const sk = smooth01(above / c.smooth_rpm) // 0 chug .. 1 smooth
    const lug = lugF
    const strain = strainF
    const coast = coastF

    // rhythm: faster with rpm, slower and uneven when lugging
    let rate = (c.beat_rate * Math.max(inp.rpm, 100)) / Math.max(idle, 100)
    rate = clampf(rate, 1, c.beat_max_rate) * (1 - c.lug_slow * lug)
    lastBeatRate = rate
    const before = beatPhase
    beatPhase = advance(beatPhase, rate, dt)
    if (beatPhase < before) {
      // a new beat starts
      const j = c.jitter * (1 + 3 * lug)
      beatGain = 1 + j * (rand01() * 2 - 1)
    }
    // the heavy motor needs ~100 ms to show a beat
    const onFrac = clampf(0.1 * rate, 0.3, 0.55)
    const onBeat = beatPhase < onFrac

    // LEFT: engine block. Strain (hill / heavy trailer) goes half into the base, half into deeper beats.
    let base = lerp(c.idle_base, c.high_base, rk) + c.load * thr + 0.5 * c.strain * strain
    let beat =
      lerp(c.idle_beat, c.high_beat, sk) + c.load_beat * thr * (1 - rk) + 0.6 * c.strain * strain + c.lug_beat * lug
    base *= lerp(1, c.coast, coast)
    beat *= lerp(1, 0.4, coast)
    let l = base + (onBeat ? beat * beatGain : 0)

    // RIGHT: combustion clatter, knock just after each beat
    let r =
      lerp(c.clatter_idle, c.clatter_max, Math.pow(rk, c.clatter_curve)) + c.clatter_load * thr + c.clatter_strain * strain
    r *= lerp(1, 0.5, coast)
    const knockAt = onFrac * 0.4
    const knockLen = (c.knock_ms / 1000) * rate
    if (beatPhase >= knockAt && beatPhase < knockAt + knockLen) r += c.knock * (1 - sk) + c.lug_knock * lug

    let state = lug > 0.5 ? 'lugging' : strain > 0.5 ? 'strain' : coast > 0.5 ? 'coast' : above < 150 ? 'idle' : 'running'

    // engine brake: staccato bark on the right over a steady left
    if (c.jake && inp.motorBrake && coast > 0.5 && soloAllows('jake')) {
      jakePhase = advance(jakePhase, c.jake_rate, dt)
      const k = lerp(0.6, 1, rk)
      l = Math.max(l, c.jake_left * k)
      r = (jakePhase < 0.5 ? c.jake_right_high : c.jake_right_low) * k
      state = 'jakebrake'
    }
    if (inp.retarder > 0 && kmh > 3) l += Math.min(c.retarder_max, c.retarder * inp.retarder)

    // rev limiter: governor cuts fuel, revs surge; both motors chop together
    if (inp.rpmLimit > 0) {
      const ratio = inp.rpm / inp.rpmLimit
      if (!limiterOn && ratio >= c.limiter_start) {
        limiterOn = true
        limiterPhase = 0
      } else if (limiterOn && ratio < c.limiter_start - 0.02) limiterOn = false
    }
    if (limiterOn && soloAllows('limiter')) {
      limiterPhase = advance(limiterPhase, c.limiter_rate, dt)
      const hi = limiterPhase < 0.5
      l = hi ? c.limiter_left_high : c.limiter_left_low
      r = hi ? c.limiter_right_high : c.limiter_right_low
      state = 'limiter'
    } else if (!soloAllows('engine')) {
      l = 0
      r = 0
    }
    return { l, r, state }
  }

  function frame(inp: Inputs, rawDt: number): Output {
    const dt = clampf(rawDt, 0, 0.1)
    const kmh = Math.abs(inp.speed) * 3.6
    const rpm = inp.rpm

    // engine mode transitions
    if (firstFrame) {
      firstFrame = false
      engineWasOn = inp.engineOn
      mode = inp.engineOn ? 'running' : 'off'
      lastGear = inp.gear
      prevSpeed = inp.speed
      prevRpm = rpm
    }
    if (inp.engineOn !== engineWasOn) {
      engineWasOn = inp.engineOn
      modeT = 0
      if (inp.engineOn) {
        mode = 'starting'
        catchT = -1
      } else {
        mode = 'stopping'
        stopRate0 = lastBeatRate
      }
    }
    modeT += dt

    // smoothed inputs and engine conditions
    throttleF = follow(throttleF, clamp01(inp.throttle), dt, 0.1)
    if (dt > 0) {
      accelF = follow(accelF, (Math.abs(inp.speed) - Math.abs(prevSpeed)) / dt, dt, 0.5)
      rpmRateF = follow(rpmRateF, (rpm - prevRpm) / dt, dt, 0.3)
    }
    prevSpeed = inp.speed
    prevRpm = rpm

    const running = mode === 'running'
    if (running && throttleF < 0.03 && (kmh < 1 || inp.gear === 0) && rpm > 300 && rpm < 1100 && Math.abs(rpmRateF) < 80)
      idleEst = follow(idleEst, rpm, dt, 1.5)
    const idle = c.idle_rpm > 0 ? c.idle_rpm : idleEst
    const inGear = inp.gear !== 0

    let lugT = 0
    let strainT = 0
    let coastT = 0
    if (running && inGear && kmh > 2) {
      const low = clamp01((idle + c.lug_rpm - rpm) / Math.max(1, c.lug_rpm * 0.5))
      const hard = clamp01((throttleF - c.lug_throttle) / 0.3)
      const stuck = clamp01(1 - rpmRateF / 150) // rpm not climbing
      lugT = low * hard * stuck
      if (throttleF > 0.4) strainT = throttleF * clamp01(1 - accelF / c.strain_accel)
    }
    if (running && inGear && kmh > 5 && throttleF < 0.05 && rpm > idle + 150) coastT = 1
    lugF = follow(lugF, lugT, dt, 0.25)
    strainF = follow(strainF, strainT, dt, 0.6)
    coastF = follow(coastF, coastT, dt, 0.25)

    // brake: only while the truck is moving
    const brakeIn = clamp01(inp.brake)
    const moving = clamp01((kmh - 0.5) / (c.brake_full_kmh - 0.5))
    const brakeTarget = brakeIn > 0.05 ? lerp(c.brake_min, c.brake_max, brakeIn) * moving : 0
    brakeLevel = follow(brakeLevel, brakeTarget, dt, c.brake_ramp_ms / 1000)
    const brake = soloAllows('brake') ? brakeLevel : 0

    // ENGINE (both motors)
    let eng = { l: 0, r: 0, state: 'off' }
    if (mode === 'starting') {
      // crank until the engine catches (rpm near idle) or the crank time runs out
      const ms = modeT * 1000
      if (catchT < 0 && ms >= c.crank_min_ms && (rpm >= idle * 0.75 || ms >= c.crank_ms)) catchT = 0
      if (catchT < 0) {
        beatPhase = advance(beatPhase, c.crank_rate, dt)
        eng = {
          l: beatPhase < 0.4 ? c.crank_left_high : c.crank_left_low,
          r: c.starter_right * (0.85 + 0.15 * Math.sin(modeT * 60)),
          state: 'cranking',
        }
      } else {
        catchT += dt
        if (catchT * 1000 < c.catch_ms) eng = { l: c.catch_left, r: c.catch_right, state: 'catch' }
        else {
          mode = 'running'
          beatPhase = 0
        }
      }
      if (mode === 'starting' && !soloAllows('startstop')) eng = { l: 0, r: 0, state: eng.state }
    }
    if (mode === 'running') {
      if (rpm > 100) eng = engineRunning(inp, dt, idle, kmh)
      else eng = { l: 0, r: 0, state: 'stalled' }
      stopLevel0 = Math.max(eng.l, c.idle_base + c.idle_beat * 0.5)
    } else if (mode === 'stopping') {
      // fuel cut: combustion stops at once, the block runs down and rocks to a stop
      const ms = modeT * 1000
      if (ms < c.stop_ms) {
        const k = ms / c.stop_ms
        const rate = lerp(Math.min(stopRate0, c.beat_rate * 1.5), c.stop_rate, k)
        beatPhase = advance(beatPhase, rate, dt)
        const fade = 1 - k
        const onFrac = clampf(0.12 * rate, 0.3, 0.6)
        eng = {
          l: stopLevel0 * fade * (beatPhase < onFrac ? 1 : 0.35),
          r: c.clatter_idle * clamp01(1 - ms / 300),
          state: 'stopping',
        }
      } else if (ms < c.stop_ms + c.stop_thump_ms) {
        eng = { l: c.stop_thump, r: 0, state: 'stop-rock' }
      } else {
        mode = 'off'
        eng = { l: 0, r: 0, state: 'off' }
      }
      if (!soloAllows('startstop')) eng = { l: 0, r: 0, state: eng.state }
    }

    // braking while moving lowers the engine a little so the press stands out
    const engDuck = 1 - c.brake_duck_engine * brakeIn * moving
    if (!limiterOn) {
      eng.l *= engDuck
      eng.r *= engDuck
    }

    // RIGHT: road grain
    let road = 0
    roadTimer -= dt
    if (roadTimer <= 0) {
      roadMult = 1 + c.road_grain_depth * (rand01() * 2 - 1)
      roadTimer = (c.road_grain_min_ms + (c.road_grain_max_ms - c.road_grain_min_ms) * rand01()) / 1000
    }
    if (kmh > 1) road = lerp(c.road_min, c.road_max, clamp01(kmh / c.road_full_kmh)) * roadMult
    if (!soloAllows('road')) road = 0

    // RIGHT: bump ticks
    let bump = 0
    {
      const spike = detectBumpSpike(dt, inp.deflection)
      const mayTrigger = c.bumps && kmh >= c.bump_min_kmh && (bumpT < 0 || bumpT * 1000 >= c.bump_cooldown_ms)
      if (mayTrigger && spike >= c.bump_threshold) {
        const k = clamp01((spike - c.bump_threshold) / (c.bump_full - c.bump_threshold))
        bumpLevel = lerp(c.bump_min, c.bump_max, k)
        bumpT = 0
      }
      if (bumpT >= 0) {
        if (bumpT * 1000 < c.bump_ms) bump = bumpLevel
        bumpT += dt
        if (bumpT > 10) bumpT = -1
      }
    }
    if (!soloAllows('bumps')) bump = 0

    // LEFT: small rock when the truck comes to rest on the brake
    let rock = 0
    if (kmh > 3) rockArmed = true
    if (rockArmed && kmh < 0.8) {
      rockArmed = false
      if (brakeIn > 0.1) rockT = 0
    }
    if (rockT >= 0) {
      if (rockT * 1000 < c.stop_rock_ms) rock = c.stop_rock
      else rockT = -1
      if (rockT >= 0) rockT += dt
    }
    if (!soloAllows('brake')) rock = 0

    // BOTH: gear shift clunk-tick
    let gearL = 0
    let gearR = 0
    if (inp.gear !== lastGear) {
      lastGear = inp.gear
      gearT = 0
    }
    if (gearT >= 0) {
      const ms = gearT * 1000
      if (ms < c.gear_left_ms) gearL = c.gear_left
      else if (ms < c.gear_left_ms + c.gear_right_ms) gearR = c.gear_right
      gearT += dt
      if (ms > c.gear_left_ms + c.gear_right_ms) gearT = -1
    }
    if (!soloAllows('gear')) {
      gearL = 0
      gearR = 0
    }

    // mixer
    const steadyL = Math.min(c.steady_cap, eng.l + brake)
    const steadyR = Math.min(c.steady_cap, eng.r + road)
    const eventL = Math.max(gearL, rock)
    const eventR = Math.max(gearR, bump)
    const release = ((dt * 1000) / c.duck_release_ms) * (1 - c.duck)
    duckL = eventL > 0 ? c.duck : Math.min(1, duckL + release)
    duckR = eventR > 0 ? c.duck : Math.min(1, duckR + release)
    const outL = softTop(c.master * (steadyL * duckL + eventL))
    const outR = softTop(c.master * (steadyR * duckR + eventR))

    return {
      left: outL,
      right: outR,
      motorLeft: toMotor(outL, c.left_floor),
      motorRight: toMotor(outR, c.right_floor),
      state: eng.state,
      layers: { engineL: eng.l, engineR: eng.r, brake, road, gearL, gearR, rock, bump, duckL, duckR },
      beatPhase,
      beatRate: lastBeatRate,
      limiterOn,
      lug: lugF,
      strain: strainF,
      coast: coastF,
      idle,
    }
  }

  return { settings: c, frame, get mode() { return mode } }
}

export type Rumble = ReturnType<typeof createRumble>
