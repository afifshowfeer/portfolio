import type { StoryChapter } from '../story/shared'

export interface TruckChapter extends StoryChapter {
  /** whether the controller is on stage */
  pad: boolean
  /** simulation speed for this page; below 1 is slow motion */
  speed: number
}

// the controller floats above the truck; most pages share one wide view of both
const both = { camera: [9, 8.6, 34] as [number, number, number], target: [0.5, 7.4, 0] as [number, number, number] }

export const chapters: TruckChapter[] = [
  {
    id: 'truck',
    title: 'A truck you can feel',
    short: 'Truck',
    group: 'Meet it',
    text: 'In Euro Truck Simulator 2 and American Truck Simulator, this plugin turns what the truck is doing into gamepad vibration, so the controller feels like a diesel engine.',
    camera: [13, 3.8, 18],
    target: [0.5, 2.3, 0],
    explode: 0,
    pad: false,
    speed: 1,
  },
  {
    id: 'controller',
    title: 'Two motors, two jobs',
    short: 'Controller',
    group: 'Meet it',
    text: 'A gamepad has two vibration motors. The heavy left one plays the engine block. The light right one plays combustion and the road.',
    look: 'Big, slow waves come from the left grip, small, quick ones from the right.',
    camera: [0, 11.5, 26],
    target: [0.5, 11.2, 0],
    explode: 0,
    pad: true,
    speed: 1,
  },
  {
    id: 'idle',
    title: 'Idle',
    short: 'Idle',
    group: 'Feel it',
    text: 'Parked with the engine running, the left motor chugs about three times a second. The right motor adds a small knock after each beat.',
    look: 'Each bold ring on the left is one chug.',
    ...both,
    explode: 0,
    pad: true,
    speed: 1,
  },
  {
    id: 'travel',
    title: 'Driving',
    short: 'Driving',
    group: 'Feel it',
    text: 'As the revs climb, the beats come faster and lighter, and the right motor\'s clatter grows.',
    look: 'Watch the rpm: the waves speed up and slow down with it.',
    ...both,
    explode: 0,
    pad: true,
    speed: 1,
  },
  {
    id: 'start',
    title: 'Starting the engine',
    short: 'Engine start',
    group: 'Feel it',
    text: 'A starter whirr with compression pulses, a big thump as the engine catches, then the idle chug. Shown in slow motion.',
    ...both,
    explode: 0,
    pad: true,
    speed: 0.6,
  },
  {
    id: 'gear',
    title: 'Changing gear',
    short: 'Gear change',
    group: 'Feel it',
    text: 'Every shift is a clunk on the left motor, then a small tick on the right. Shown at half speed.',
    look: 'At each shift: one bold ring on the left, then a small one on the right.',
    ...both,
    explode: 0,
    pad: true,
    speed: 0.5,
  },
]
