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
    short: 'Overview',
    text: 'A drone films a busy junction. Software then finds every vehicle, follows it and flags the ones breaking a rule. Most drivers here obey the signals; two do not.',
    drone: home,
    camera: [44, 50, 70],
    target: [1, 5, 1],
    explode: 0,
    show: { drone: true, footprint: false, ...off },
  },
  {
    id: 'drone',
    title: 'The drone',
    short: 'Drone',
    text: 'It carries the camera that feeds the rest of the system. This airframe is only illustrative.',
    hint: 'Click a part label to see what it does.',
    drone: home,
    camera: [34, 44, 52],
    target: [4, 29, 4],
    explode: 1,
    show: { drone: true, footprint: false, ...off },
  },
  {
    id: 'camera',
    title: 'What the camera sees',
    short: 'Camera',
    text: 'A top-down video frame. To software it is only pixels: nothing is labelled yet.',
    look: 'No boxes, no names. The next step adds them.',
    drone: home,
    camera: [4, 50, 4.1],
    target: [4, 0, 4],
    explode: 0,
    show: { drone: false, footprint: false, ...off },
  },
  {
    id: 'detection',
    title: 'Detection',
    short: 'Detect',
    text: 'A YOLO26l model, fine-tuned on aerial images, puts a box around each vehicle in the frame.',
    look: 'Each label shows the vehicle class and how confident the model is, from 0 to 1.',
    hint: 'Click any vehicle to inspect it.',
    drone: home,
    camera: [26, 28, 36],
    target: [3, 0, 2],
    explode: 0,
    show: { drone: true, footprint: true, boxes: true, trails: false, rules: false },
  },
  {
    id: 'tracking',
    title: 'Tracking',
    short: 'Track',
    text: 'A tracker (TrackTrack, earlier BoT-SORT) gives each vehicle an ID that stays with it from frame to frame.',
    look: 'The line behind each vehicle is its path so far. A vehicle that leaves the frame loses its track.',
    drone: home,
    camera: [-6, 46, 30],
    target: [3, 0, 2],
    explode: 0,
    show: { drone: true, footprint: true, boxes: true, trails: true, rules: false },
  },
  {
    id: 'violation',
    title: 'Violation rules',
    short: 'Rules',
    text: 'Each path is checked against simple rules: no stopping in the hatched zone, and no driving against the one-way service lane.',
    look: 'A vehicle that breaks a rule turns red, with the reason above it.',
    drone: { x: 15, z: -1, alt: 29 },
    camera: [44, 34, 44],
    target: [13, 0, -1],
    explode: 0,
    show: { drone: true, footprint: true, boxes: true, trails: true, rules: true },
  },
  {
    id: 'dashboard',
    title: 'Planning dashboard',
    short: 'Dashboard',
    planned: true,
    text: 'Counts and violations would feed a dashboard and digital twin for city planners. This stage is not built yet.',
    look: "The dashboard panel in the scene sketches the idea using this simulation's numbers.",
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
