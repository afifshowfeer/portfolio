import type { StoryChapter } from '../story/shared'

export const chapters: StoryChapter[] = [
  {
    id: 'overview',
    title: 'A parking lot on a tabletop',
    text: 'The real prototype was toy cars on a paper lot, one ultrasonic sensor per slot and an ESP32. Drag a car from the lane into a slot, or click it, and watch what the system does.',
    camera: [38, 62, 74],
    target: [0, 0, -4],
    explode: 0,
  },
  {
    id: 'sensing',
    title: '1 · Sensing',
    text: 'Each HC-SR04 sits at the back of its slot, sends an ultrasonic pulse and times the echo. A car waiting in the lane is out of range. Once it is in the slot and 10 cm or less away, the slot counts as occupied.',
    camera: [2, 30, 46],
    target: [-12, 0, 9],
    explode: 0,
  },
  {
    id: 'esp32',
    title: '2 · The ESP32',
    text: 'One board reads all four sensors every half second, syncs its clock over NTP and holds the secure connection to the cloud. Click a part to see its job.',
    camera: [2, 36, 98],
    target: [0, 2, 29],
    explode: 1,
  },
  {
    id: 'change',
    title: '3 · Send only changes',
    text: 'A parked car is read again and again, but nothing is sent. One message goes out only when a slot changes, which keeps traffic and cost low.',
    camera: [0, 62, 42],
    target: [0, 0, 2],
    explode: 0,
  },
  {
    id: 'cloud',
    title: '4 · The journey to the cloud',
    text: 'The message travels over MQTT with TLS and certificate authentication to AWS IoT Core. A rule invokes a Lambda function, which writes the slot to the database.',
    camera: [-2, 40, 42],
    target: [0, 6, -30],
    explode: 0,
  },
  {
    id: 'dashboard',
    title: '5 · Dashboard',
    text: 'The web dashboard reads the database and turns the slot red or green, within 2–3 seconds of the car moving.',
    camera: [26, 18, 2],
    target: [25, 10, -36],
    explode: 0,
  },
]

export const espParts: Record<string, { label: string; detail: string; anchor: [number, number, number] }> = {
  module: { label: 'ESP32 module', detail: 'The microcontroller. It runs the loop that reads, compares and publishes.', anchor: [5.2, 10.6, 35] },
  antenna: { label: 'Wi-Fi antenna', detail: 'The trace antenna that carries messages to the router and on to AWS.', anchor: [15.7, 6.4, 33] },
  usb: { label: 'USB port', detail: 'Power, firmware upload and the serial monitor.', anchor: [-18.2, 7.6, 33] },
  pins: { label: 'GPIO pins', detail: 'Four trigger and echo pairs, one per slot: 2/15, 22/23, 5/18 and 21/19.', anchor: [-4, 0.2, 31.5] },
  regulator: { label: 'Buttons and power', detail: 'Reset and boot buttons, voltage regulator and status LED.', anchor: [-9.4, 9.4, 36] },
}
