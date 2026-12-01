import type { StoryChapter } from './shared'

export interface Chapter extends StoryChapter {
  drone: { x: number; z: number; alt: number }
  show: { drone: boolean; footprint: boolean; boxes: boolean; trails: boolean; rules: boolean }
}

const home = { x: 4, z: 4, alt: 26 }
const off = { boxes: false, trails: false, rules: false }

export const chapters: Chapter[] = [
  {
    id: 'overview',
    title: 'A junction, watched from above',
    text: 'Traffic obeys the signals, except for the two drivers who do not. Scroll to follow the system from the drone to the alert, and click any vehicle on the way.',
    drone: home,
    camera: [40, 44, 62],
    target: [0, 0, 0],
    explode: 0,
    show: { drone: true, footprint: false, ...off },
  },
  {
    id: 'drone',
    title: '1 · The eye in the air',
    text: 'The drone carries the camera that feeds everything else. This airframe is illustrative: click its parts to see what each one is for.',
    drone: home,
    camera: [34, 44, 52],
    target: [4, 29, 4],
    explode: 1,
    show: { drone: true, footprint: false, ...off },
  },
  {
    id: 'camera',
    title: '2 · What the camera sees',
    text: 'A top-down frame of the road. To software this is only pixels: no cars, lanes or rules yet.',
    drone: home,
    camera: [4, 50, 4.1],
    target: [4, 0, 4],
    explode: 0,
    show: { drone: false, footprint: false, ...off },
  },
  {
    id: 'detection',
    title: '3 · Detection',
    text: 'YOLO26l, fine-tuned on aerial data, finds each vehicle and gives it a class and a confidence score.',
    drone: home,
    camera: [26, 28, 36],
    target: [3, 0, 2],
    explode: 0,
    show: { drone: true, footprint: true, boxes: true, trails: false, rules: false },
  },
  {
    id: 'tracking',
    title: '4 · Tracking',
    text: 'TrackTrack (earlier BoT-SORT) keeps one identity per vehicle from frame to frame, so each one leaves a path. Leave the frame and the track ends.',
    drone: home,
    camera: [-6, 46, 30],
    target: [3, 0, 2],
    explode: 0,
    show: { drone: true, footprint: true, boxes: true, trails: true, rules: false },
  },
  {
    id: 'violation',
    title: '5 · Violation rules',
    text: 'Paths are checked against rules. A car standing too long in the hatched zone is flagged, and so is one driving against the one-way service lane.',
    drone: { x: 15, z: -1, alt: 29 },
    camera: [44, 34, 44],
    target: [13, 0, -1],
    explode: 0,
    show: { drone: true, footprint: true, boxes: true, trails: true, rules: true },
  },
  {
    id: 'dashboard',
    title: '6 · Planning dashboard',
    planned: true,
    text: 'Events and counts would feed a dashboard and digital twin for urban planning. This stage is planned, not built; the panel shows the idea using this simulation.',
    drone: { x: 4, z: 0, alt: 34 },
    camera: [0, 76, 52],
    target: [0, 0, 2],
    explode: 0,
    show: { drone: true, footprint: true, boxes: true, trails: true, rules: true },
  },
]

export const droneParts: Record<string, { label: string; detail: string }> = {
  shell: { label: 'Top shell', detail: 'Protects the electronics and keeps the airframe streamlined.' },
  battery: { label: 'Battery', detail: 'Powers motors and electronics. Its capacity limits how long a survey can last.' },
  board: { label: 'Flight controller', detail: 'Reads the inertial sensors and adjusts motor speeds to hold the drone steady.' },
  gps: { label: 'GPS mast', detail: 'Gives position. It sits high to stay clear of electrical noise.' },
  motor_1: { label: 'Motor and propeller', detail: 'Four brushless motors. Changing their speeds tilts, turns and moves the drone.' },
  gimbal: { label: 'Gimbal', detail: 'Keeps the camera level and still while the airframe moves.' },
  camera: { label: 'Camera', detail: 'Records the road from above. Its frames are the input to detection.' },
  frame: { label: 'Frame and legs', detail: 'The carbon arms that hold everything, with skids for landing.' },
}
