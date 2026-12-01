// The parking firmware and cloud path, mirrored in the browser. Nothing here talks to AWS.
// Units are centimetres. The layout must match blender/parking.py.
//
// A car is either waiting in the driving lane (u = 0) or parked in its slot (u = 1).
// In between it turns into the slot. A sensor only measures a car once the car is
// inside the slot, and otherwise sees nothing within range.

export type SlotId = 'B2' | 'B10' | 'A4' | 'A2'

/** side: which end of the paper the slot is at (-1 left, 1 right); z: the slot's row */
export const SLOTS: { id: SlotId; side: 1 | -1; z: number; car: 'car_a' | 'car_b'; colour: string }[] = [
  { id: 'B2', side: -1, z: -9, car: 'car_a', colour: '#e2562b' },
  { id: 'B10', side: -1, z: 9, car: 'car_b', colour: '#23272e' },
  { id: 'A4', side: 1, z: -9, car: 'car_b', colour: '#2f6fb0' },
  { id: 'A2', side: 1, z: 9, car: 'car_a', colour: '#e0a63a' },
]

/** the face of each sensor, measured from the middle of the lane */
export const SENSOR_X = 26
export const CAR_HALF = 4.5
export const THRESHOLD = 10
/** where a parked car's centre sits: its nose is 4 cm from the sensor */
export const IN_X = SENSOR_X - 4 - CAR_HALF
/** where a car waits in the lane, clear of every sensor's line of sight */
export const WAIT_X = 3
export const WAIT_Z = 16.2
/** nothing within range: what the display shows instead of a distance */
export const CLEAR = 40
const SCAN_EVERY = 0.5
/** a car this far along has turned into the slot and faces the sensor */
const IN_SLOT = 0.4

export const HOPS = ['Wi-Fi + MQTT/TLS', 'IoT Core rule', 'Lambda write', 'Dashboard read'] as const
/** illustrative durations in seconds; together within the 2–3 s the project reports */
export const HOP_TIME = [0.6, 0.4, 0.5, 0.7]

export interface Slot {
  /** 0 = waiting in the lane, 1 = parked in the slot */
  u: number
  goal: number
  dragging: boolean
  /** what getDistanceCM() last returned */
  reading: number
  occupied: boolean
  /** the firmware's lastOccupied[] */
  last: boolean
  /** state shown on the dashboard */
  shown: boolean
  unplugged: boolean
}

export interface Message {
  n: number
  slot: SlotId
  occupied: boolean
  hop: number
  /** 0..1 along the current hop */
  t: number
}

export interface LogLine {
  n: number
  text: string
  tone: 'plain' | 'sent' | 'error'
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** angle blended the short way round */
const lerpAngle = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t

/** where a car is, and which way it faces (three.js yaw), for progress u */
export function carPose(index: number, u: number) {
  const { side, z } = SLOTS[index]
  const row = Math.sign(z)
  const waitHeading = row < 0 ? -Math.PI / 2 : Math.PI / 2
  const slotHeading = side < 0 ? Math.PI : 0
  // the car turns in over the first part of the move
  const turn = Math.min(1, u / 0.6)
  return {
    x: side * lerp(WAIT_X, IN_X, u),
    z: lerp(row * WAIT_Z, z, u),
    heading: lerpAngle(waitHeading, slotHeading, turn),
  }
}

/** the distance the sensor measures, or CLEAR when no car is in its slot */
export function distanceFor(u: number) {
  if (u < IN_SLOT) return CLEAR
  const x = Math.abs(carPose(0, u).x)
  return SENSOR_X - (x + CAR_HALF)
}

export function createParking() {
  const slots: Slot[] = SLOTS.map((_, i) => {
    const u = i === 0 ? 1 : 0
    const occupied = i === 0
    return { u, goal: u, dragging: false, reading: distanceFor(u), occupied, last: occupied, shown: occupied, unplugged: false }
  })
  const messages: Message[] = []
  const log: LogLine[] = []
  let lineNo = 0
  let messageNo = 0
  let clock = 0

  const api = {
    slots,
    messages,
    log,
    wifi: true,
    failNext: false,
    /** false = the firmware as written, true = with the proposed fixes */
    fixed: false,
    scans: 0,
    published: 0,
    lost: 0,
    time: 0,
    park(i: number, inside: boolean) {
      slots[i].goal = inside ? 1 : 0
    },
    update,
  }

  function write(text: string, tone: LogLine['tone'] = 'plain') {
    log.push({ n: ++lineNo, text, tone })
    if (log.length > 40) log.shift()
  }

  /** one pass of loop() */
  function scan() {
    if (!api.wifi) {
      // loop() sits in connectMQTT() until the broker answers, so nothing is read
      write('Connecting to AWS IoT... MQTT state: -2', 'error')
      return
    }
    slots.forEach((slot, i) => {
      const id = SLOTS[i].id
      api.scans++
      // pulseIn() returns 0 when no echo arrives, which makes the distance 0
      slot.reading = slot.unplugged ? 0 : Math.round(distanceFor(slot.u) * 10) / 10
      if (api.fixed && slot.reading === 0) {
        write(`Sensor ${id}: no echo, keeping last state`, 'error')
        return
      }
      slot.occupied = slot.reading <= THRESHOLD
      if (slot.occupied === slot.last) return

      const payload = `{"slotid":"${id}","occupied":${slot.occupied}}`
      write(`MQTT Payload: ${payload}`, 'sent')
      const ok = !api.failNext
      api.failNext = false
      if (ok) {
        api.published++
        messages.push({ n: ++messageNo, slot: id, occupied: slot.occupied, hop: 0, t: 0 })
        write('Message published to AWS IoT!', 'sent')
      } else {
        api.lost++
        write(api.fixed ? 'Publish failed! Will retry.' : 'Publish failed!', 'error')
      }
      // the firmware records the new state even when the publish failed
      if (ok || !api.fixed) slot.last = slot.occupied
    })
  }

  function update(dt: number) {
    api.time += dt
    for (const slot of slots) {
      const gap = slot.goal - slot.u
      slot.u += slot.dragging ? gap : Math.sign(gap) * Math.min(Math.abs(gap), dt * 0.5)
    }

    clock += dt
    if (clock >= SCAN_EVERY) {
      clock -= SCAN_EVERY
      scan()
    }

    for (let i = 0; i < messages.length; i++) {
      const m = messages[i]
      m.t += dt / HOP_TIME[m.hop]
      if (m.t < 1) continue
      m.t = 0
      m.hop++
      if (m.hop === HOPS.length) {
        slots[SLOTS.findIndex((s) => s.id === m.slot)].shown = m.occupied
        messages.splice(i--, 1)
      }
    }
  }

  return api
}

export type Parking = ReturnType<typeof createParking>
