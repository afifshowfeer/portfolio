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
    title: 'The truck',
    text: 'In Euro Truck Simulator 2 and American Truck Simulator, a plugin turns what the truck is doing into vibration, so the controller feels like a diesel engine.',
    camera: [13, 3.8, 18],
    target: [0.5, 2.3, 0],
    explode: 0,
    pad: false,
    speed: 1,
  },
  {
    id: 'controller',
    title: 'The controller',
    text: 'The pad has two motors. The heavy one on the left is the engine block, and sends big, slow waves. The light one on the right is combustion and the road, and sends small, quick ones.',
    camera: [0, 11.5, 26],
    target: [0.5, 11.2, 0],
    explode: 0,
    pad: true,
    speed: 1,
  },
  {
    id: 'idle',
    title: 'Idle',
    text: 'Parked with the engine running, the left motor chugs about three times a second: a steady base with a deep beat. The right motor adds a small knock after each beat.',
    ...both,
    explode: 0,
    pad: true,
    speed: 1,
  },
  {
    id: 'travel',
    title: 'Driving',
    text: 'As the revs climb, the beats come faster and shallower and the right motor\'s clatter grows. The waves follow the rpm.',
    ...both,
    explode: 0,
    pad: true,
    speed: 1,
  },
  {
    id: 'start',
    title: 'Starting the engine',
    text: 'A starter whirr with compression pulses, a big thump as the engine catches, then straight into the idle chug. Shown slower than real time.',
    ...both,
    explode: 0,
    pad: true,
    speed: 0.6,
  },
  {
    id: 'gear',
    title: 'Changing gear',
    text: 'Every shift is a clunk on the left motor, then a small tick on the right. Shown at half speed.',
    ...both,
    explode: 0,
    pad: true,
    speed: 0.5,
  },
]
