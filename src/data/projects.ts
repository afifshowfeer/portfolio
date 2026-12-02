export interface Project {
  id: string
  figure: string
  title: string
  role: string
  dates: string
  stack: string[]
  summary: string
  /** what the simulation shows, in one sentence, for the simulations index */
  shows: string
  /** what a visitor can do in it */
  actions: string[]
  contribution: string[]
  /** extra line under "My part" */
  note?: string
  media: { src: string; alt: string; caption: string; video?: boolean }[]
}

export const projects: Project[] = [
  {
    id: 'uav',
    figure: 'FIG.01',
    title: 'UAV Traffic Surveillance',
    role: 'Detection and tracking',
    dates: 'Dec 2025 – present',
    stack: ['YOLO26l', 'BoT-SORT', 'TrackTrack', 'CARLA', 'Python'],
    shows: 'Follow drone footage through a computer-vision pipeline, from a camera over a junction to vehicles that are detected, tracked and flagged for breaking a rule.',
    actions: ['Step through the pipeline', 'Inspect any vehicle', 'Fly the drone'],
    summary:
      'A team project that uses computer vision on drone footage to detect and track vehicles in real time and flag violations such as wrong-way driving and illegal parking.',
    contribution: [
      'Integrated the BoT-SORT pipeline, tracklet stitching and Phase 1 video processing.',
      'Moved the default tracker to TrackTrack and tuned it against defined metrics.',
      'Fine-tuned YOLO26l and YOLO26l-OBB, including dataset preparation and training scripts.',
      'Built a CARLA synthetic-data pipeline, a retraining pipeline and evaluation tooling.',
    ],
    note: 'Detection baseline from Phase 1, on the VisDrone validation split: car mAP50 0.832, all classes 0.457.',
    media: [
      {
        src: '/media/uav/violation.jpg',
        alt: 'Top-down view of a road junction with one car boxed and labelled as a parking violation',
        caption:
          'Pipeline output. Demonstration only: the flagged car is stopped at a traffic light, and the time threshold is set very low.',
      },
    ],
  },
  {
    id: 'parking',
    figure: 'FIG.02',
    title: 'Smart Parking System',
    role: 'Firmware and cloud pipeline',
    dates: 'Completed Nov 2025',
    stack: ['ESP32', 'MQTT / TLS', 'AWS IoT Core', 'Lambda', 'Web dashboard'],
    shows: 'Watch a toy car parking on a paper lot turn into a red slot on a web dashboard, via a sensor, a microcontroller and the cloud.',
    actions: ['Follow one message', 'Park the cars yourself', 'Inspect the ESP32'],
    summary:
      'A real-time parking monitor: ultrasonic sensors detect whether each slot is occupied, an ESP32 reports changes to AWS, and a web dashboard shows live availability.',
    contribution: [
      'Built the ESP32 firmware: Wi-Fi and NTP sync, and MQTT to AWS IoT Core with TLS and X.509 certificates.',
      'Sensed four slots with ultrasonic sensors, publishing only when occupancy changes.',
      'Designed the path from sensor to Lambda, database and dashboard, with updates within 2–3 seconds.',
    ],
    media: [
      {
        src: '/media/parking/hardware-setup.jpeg',
        alt: 'Toy cars and ultrasonic sensors on a hand-drawn paper parking lot',
        caption: 'The physical prototype.',
      },
      {
        src: '/media/parking/demo.mp4',
        alt: 'Recording of the sensors and the web dashboard updating',
        caption: 'The real system: hand over a sensor, and the dashboard updates.',
        video: true,
      },
    ],
  },
  {
    id: 'truck-rumble',
    figure: 'FIG.03',
    title: 'Truck Rumble',
    role: 'Solo project',
    dates: 'Version 3.0',
    stack: ['C++17', 'SCS Telemetry SDK', 'XInput', 'INI settings'],
    shows: "See how a game plugin makes a controller rumble like a diesel truck: the two motors' waves as the truck idles, drives, starts and changes gear.",
    actions: ['Pick a moment', 'Compare left and right motors'],
    summary:
      'A native plugin for Euro Truck Simulator 2 and American Truck Simulator that makes a gamepad vibrate like a real diesel truck: idling, pulling uphill, lugging, coasting, engine braking, and bouncing off the rev limiter.',
    contribution: [
      'Wrote the C++ plugin that reads the game\'s telemetry each frame and drives the controller\'s two motors through XInput.',
      'Modelled a diesel engine as a base level with a beat on the left motor and clatter with a knock on the right, following rpm, load, lugging and coasting.',
      'Added start and stop, brake, road texture, suspension bumps and gear-shift effects, mixed so steady layers never swamp events.',
      'Added a settings file that reloads while you play, with a master level, per-effect tuning, a solo mode and a debug log.',
    ],
    note: 'The rumble logic on this page is a port of the plugin\'s mixer. The truck, road and game values around it are simulated.',
    media: [],
  },
]

export const upcoming: { figure: string; title: string; note: string }[] = []
