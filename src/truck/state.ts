import { createRumble, type Output, type Rumble } from '../rumble/model'
import { createTruck, RPM_LIMIT, type Truck } from '../rumble/truck'
import { drive } from './script'

export interface Store {
  truck: Truck
  rumble: Rumble
  out: Output
  progress: number
  /** base simulation speed: 0 pauses, used for reduced motion */
  speed: number
  /** the page's own speed, below 1 for slow motion */
  factor: number
  /** the last frame's simulated time, for animations that follow the truck */
  dt: number
  /** chapter id whose script is driving the truck */
  script: string
  scriptT: number
  caption: string
  nextBump: number
  /** how many times the page's loop has restarted */
  lap: number
  /** lamps for the two parts of a gear shift, fading after each */
  lamp: { left: number; right: number }
  acc: number
  rumbleAcc: number
}

export function inputsOf(truck: Truck) {
  const c = truck.controls
  return {
    rpm: truck.rpm,
    throttle: c.throttle,
    brake: c.brake,
    speed: truck.speed,
    gear: truck.gear,
    engineOn: truck.engineOn,
    motorBrake: c.motorBrake,
    retarder: c.retarder,
    rpmLimit: RPM_LIMIT,
    deflection: truck.deflection,
  }
}

export function createStore(reducedMotion: boolean): Store {
  const truck = createTruck()
  truck.reset(true)
  const rumble = createRumble()
  const store: Store = {
    truck,
    rumble,
    out: rumble.frame(inputsOf(truck), 1 / 60),
    progress: 0,
    speed: reducedMotion ? 0 : 1,
    factor: 1,
    dt: 0,
    script: 'truck',
    scriptT: 0,
    caption: '',
    nextBump: 5,
    lap: 0,
    lamp: { left: 0, right: 0 },
    acc: 0,
    rumbleAcc: 0,
  }
  // already rolling when the page opens
  for (let i = 0; i < 120 * 14; i++) tick(store, 1 / 120)
  return store
}

/** a fresh plugin model, so a reset is not mistaken for the engine or gear changing */
export function restartModel(store: Store) {
  store.rumble = createRumble({ ...store.rumble.settings })
  store.out = store.rumble.frame(inputsOf(store.truck), 1 / 60)
}

/** a page's script starts from a known state */
export function startScript(store: Store, id: string) {
  store.script = id
  store.scriptT = 0
  store.lap = 0
  store.caption = ''
  store.nextBump = 4
  if (id === 'idle' || id === 'start' || id === 'gear') {
    store.truck.reset(id !== 'start')
    restartModel(store)
  }
}

/** one fixed step of the truck, and the plugin every second step */
function tick(store: Store, h: number) {
  store.scriptT += h
  drive(store, h)
  store.truck.step(h)
  store.rumbleAcc += h
  if (store.rumbleAcc >= 1 / 60) {
    store.rumbleAcc -= 1 / 60
    store.out = store.rumble.frame(inputsOf(store.truck), 1 / 60)
    const { gearL, gearR } = store.out.layers
    if (gearL > 0) store.lamp.left = 1
    if (gearR > 0) store.lamp.right = 1
  }
  store.lamp.left = Math.max(0, store.lamp.left - h * 1.6)
  store.lamp.right = Math.max(0, store.lamp.right - h * 1.6)
}

export function advance(store: Store, dt: number) {
  store.dt = dt * store.speed * store.factor
  if (store.speed <= 0) return
  store.acc += Math.min(dt, 0.05) * store.speed * store.factor
  const h = 1 / 120
  while (store.acc >= h) {
    store.acc -= h
    tick(store, h)
  }
}
