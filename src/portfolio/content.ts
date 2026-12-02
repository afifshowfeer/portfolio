/**
 * All portfolio copy lives here. Facts come from the resume (public/Afif_Showfeer_Resume.pdf)
 * and the brief. Empty strings are placeholders: the UI hides or labels them until filled in.
 */

export const profile = {
  name: 'Afif Showfeer',
  first: 'Afif',
  location: 'Kollam, Kerala, India',
  email: 'afifshoufeer123@gmail.com',
  github: 'https://github.com/afifshowfeer',
  githubHandle: 'afifshowfeer',
  linkedin: 'https://www.linkedin.com/in/afif-showfeer-a84633238',
  resume: '/Afif_Showfeer_Resume.pdf',
  resumeFile: 'Afif_Showfeer_Resume.pdf',
  /** portrait in the hero, colour-graded to the dark theme */
  photo: '/media/afif-portrait.jpg',
}

export const hero = {
  /** greeting, then the full name */
  headline: ["Hi, I'm", 'Afif Showfeer.'],
  intro:
    'A Computer Science and Engineering student from Kollam, Kerala. I design APIs and databases, and right now I’m a Backend Developer Intern at µLearn Foundation.',
  descriptors: [
    'Backend Developer Intern · µLearn Foundation',
    'Technical Officer (Software) · Catalyst IEDC',
    'GATE 2026 qualified',
    'B.Tech CSE · 9.06 CGPA',
  ],
}

export const about = {
  heading: 'A little about me.',
  body: [
    "I'm Afif, a Computer Science and Engineering student at Mar Baselios College of Engineering and Technology in Kerala. I enjoy the backend side of software: designing APIs, working with databases and understanding how data moves through a system.",
    "Right now I'm a Backend Developer Intern at µLearn Foundation and the Technical Officer (Software) at Catalyst IEDC. Outside of that, I build projects to learn how things work, from a smart parking system on AWS to a plugin that makes a game controller rumble like a truck engine.",
  ],
  facts: [
    { value: '9.06', label: 'CGPA, B.Tech CSE' },
    { value: 'GATE', label: 'Qualified 2026' },
  ],
}

export interface Experience {
  id: string
  org: string
  role: string
  dates: string
  summary: string
  contributions: string[]
  tagsLabel: string
  tags: string[]
}

export const experience: Experience[] = [
  {
    id: 'mulearn',
    org: 'µLearn Foundation',
    role: 'Backend Developer Intern',
    dates: 'Jun 2026 – Present',
    summary: 'Built the in-app notification system for an existing production platform.',
    contributions: [
      'Designed and built an in-app notification system, now deployed across the platform and delivering alerts to around 1,000 users a month.',
      'Supported both personal notifications for a single user and broadcast notifications to many.',
      'Developed the REST API endpoints behind it: listing, marking as read, archiving and deleting, integrated across several platform modules.',
      'Worked in a cross-functional backend team on application design and database management for a production platform.',
    ],
    tagsLabel: 'Stack',
    tags: ['Python', 'Django', 'Django REST Framework', 'MySQL', 'REST APIs'],
  },
  {
    id: 'catalyst',
    org: 'Catalyst IEDC',
    role: 'Technical Officer (Software)',
    dates: 'Jan 2026 – Present',
    summary: "Supporting the software team and the organisation's website and internal tools.",
    contributions: [
      'Developer on the official Catalyst IEDC website (completed Jun 2026), working across frontend, backend and database layers: responsive UI, API integration and the admin dashboard.',
      'Look after the website and support the software team across web applications, backend APIs and internal tools.',
    ],
    tagsLabel: 'Areas',
    tags: ['Web development', 'Admin dashboard', 'Backend APIs', 'Internal tools'],
  },
]

export interface ProjectLink {
  label: string
  /** empty = not added yet */
  href: string
  internal?: boolean
}

export interface PortfolioProject {
  id: string
  title: string
  kicker: string
  dates: string
  description: string
  points: string[]
  stack: string[]
  /** looping recording of the project's simulation */
  preview?: { video: string; poster: string; label: string }
  links: ProjectLink[]
  note?: string
}

export const simulations = {
  href: '/illustrative-simulations',
}

export const projects: PortfolioProject[] = [
  {
    id: 'uav',
    title: 'UAV Traffic Surveillance',
    kicker: 'Computer vision · Team project',
    dates: 'Dec 2025 – Present',
    description:
      'A vision-based framework that detects and tracks vehicles in real time from drone footage, and flags violations such as wrong-way driving and illegal parking.',
    points: [
      'Worked on the object detection and tracking pipeline and on model fine-tuning.',
      'Built tooling to evaluate and improve the system across project phases.',
    ],
    stack: ['Python', 'YOLO', 'BoT-SORT', 'CARLA'],
    preview: {
      video: '/media/previews/uav.mp4',
      poster: '/media/previews/uav.jpg',
      label: 'Simulation preview: a drone over a city junction, vehicles detected and then tracked with IDs',
    },
    links: [
      { label: 'Explore', href: '/projects/uav', internal: true },
      { label: 'GitHub', href: 'https://github.com/afifshowfeer/main-project' },
    ],
  },
  {
    id: 'parking',
    title: 'Smart Parking System',
    kicker: 'IoT · Cloud',
    dates: 'Completed Nov 2025',
    description:
      'A real-time parking monitor. Ultrasonic sensors on an ESP32 detect slot occupancy, and a web dashboard shows live availability.',
    points: [
      'Built the hardware-to-cloud pipeline: ESP32 over MQTT to AWS IoT Core, processed by Lambda.',
      'Changes reach the dashboard within 2–3 seconds.',
    ],
    stack: ['ESP32', 'MQTT', 'AWS IoT Core', 'AWS Lambda'],
    preview: {
      video: '/media/previews/parking.mp4',
      poster: '/media/previews/parking.jpg',
      label: 'Simulation preview: ultrasonic sensors detect a car, and the update travels through AWS IoT Core, Lambda and the database to the dashboard',
    },
    links: [
      { label: 'Live dashboard', href: 'https://smart-parking-system.vercel.app' },
      { label: 'Explore', href: '/projects/parking', internal: true },
      { label: 'GitHub', href: 'https://github.com/afifshowfeer/Smart-Parking-System' },
    ],
  },
  {
    id: 'truck-rumble',
    title: 'Truck Rumble',
    kicker: 'C++ · Game plugin · Solo',
    dates: 'Version 3.0',
    description:
      'A native plugin for Euro Truck Simulator 2 and American Truck Simulator that makes a gamepad vibrate like a real diesel truck.',
    points: ["Reads the game's telemetry each frame and drives the controller's two motors through XInput."],
    stack: ['C++17', 'SCS Telemetry SDK', 'XInput'],
    preview: {
      video: '/media/previews/truck-rumble.mp4',
      poster: '/media/previews/truck-rumble.jpg',
      label: 'Simulation preview: a truck drives and changes gear while the controller shows big waves on the left and small waves on the right',
    },
    links: [
      { label: 'Explore', href: '/projects/truck-rumble', internal: true },
      { label: 'GitHub', href: 'https://github.com/afifshowfeer/rpm-haptics-ets2-ats' },
    ],
  },
]

export interface Skill {
  name: string
  note: string
}

export const skills: { group: string; glyph: 'code' | 'server' | 'db' | 'layout' | 'cloud' | 'vision'; items: Skill[] }[] = [
  {
    group: 'Programming',
    glyph: 'code',
    items: [
      { name: 'Python', note: 'My main backend language: Django REST APIs at µLearn, and the UAV detection and tracking pipeline.' },
      { name: 'C', note: 'Procedural programming close to the hardware: memory, pointers and data structures.' },
      { name: 'C++', note: 'Truck Rumble, a native C++17 plugin that turns game telemetry into controller vibration.' },
      { name: 'Java', note: 'Object-oriented programming with a strong type system.' },
      { name: 'JavaScript', note: 'The language of the web front end and of Node.js on the server.' },
      { name: 'SQL', note: 'Querying and shaping relational data, from joins to schema design.' },
    ],
  },
  {
    group: 'Backend',
    glyph: 'server',
    items: [
      { name: 'Django REST Framework', note: 'Built the notification API at µLearn: list, mark as read, archive and delete.' },
      { name: 'Node.js', note: 'JavaScript on the server, for APIs and tooling.' },
      { name: 'REST APIs', note: 'Resource-oriented endpoints that several modules of a platform can share.' },
    ],
  },
  {
    group: 'Databases',
    glyph: 'db',
    items: [
      { name: 'MySQL', note: 'The relational store behind the notification system at µLearn.' },
      { name: 'MongoDB', note: 'Document database for flexible, schema-light data.' },
    ],
  },
  {
    group: 'Frontend',
    glyph: 'layout',
    items: [
      { name: 'React', note: 'Component-based UIs, including this portfolio and its simulations.' },
      { name: 'Next.js', note: 'React framework with routing and server rendering.' },
      { name: 'HTML', note: 'Semantic structure first, so pages work for everyone.' },
      { name: 'CSS', note: 'Layout, motion and materials, like the glass on this page.' },
      { name: 'Tailwind CSS', note: 'Utility-first styling for building interfaces quickly.' },
    ],
  },
  {
    group: 'Cloud & Tools',
    glyph: 'cloud',
    items: [
      { name: 'AWS', note: 'IoT Core and Lambda in the Smart Parking pipeline. AWS Academy Graduate, Generative AI Foundations.' },
      { name: 'Git', note: 'Version control, branches and history.' },
      { name: 'GitHub', note: 'Collaboration, reviews and hosting code.' },
      { name: 'Linux (Ubuntu)', note: 'Development on the command line.' },
      { name: 'Figma', note: 'Interface design and prototyping.' },
    ],
  },
  {
    group: 'AI / ML',
    glyph: 'vision',
    items: [
      { name: 'Computer Vision', note: 'Vehicle detection and tracking from drone footage in the UAV project.' },
      { name: 'Deep Learning', note: 'Fine-tuning detection models. Infosys Springboard: Deep Learning and Neural Networks.' },
      { name: 'Machine Learning', note: 'Training, evaluating and improving models against defined metrics.' },
      { name: 'Pandas', note: 'Data wrangling and analysis in Python.' },
    ],
  },
]

export const education = [
  {
    title: 'B.Tech in Computer Science and Engineering',
    place: 'Mar Baselios College of Engineering and Technology, Kerala',
    dates: 'Sep 2023 – Present',
    /** fill in, e.g. 'Expected 2027' */
    graduation: '',
    score: '9.06 CGPA',
  },
  {
    title: 'Higher Secondary Education',
    place: 'Government Higher Secondary School Kottarakkara, Kollam',
    dates: 'Mar 2023',
    graduation: '',
    score: '96.9%',
  },
  {
    title: 'Secondary Education',
    place: 'Little Flower E.M High School Kundara, Kollam',
    dates: 'Mar 2021',
    graduation: '',
    score: '100%',
  },
]

export const achievements = [
  { title: 'GATE 2026', detail: 'Qualified', tag: 'Exam' },
  {
    title: 'AWS Academy Graduate',
    detail: 'Generative AI Foundations: LLMs, prompt engineering and AWS AI services (Bedrock, SageMaker).',
    tag: 'Certification',
  },
  { title: 'Infosys Springboard', detail: 'Python Fundamentals; Deep Learning and Neural Networks.', tag: 'Certification' },
  { title: 'Smart India Hackathon 2024', detail: 'Qualified in the college-level internal hackathon with Team PIXEL.', tag: 'Hackathon' },
]

export const interests = ['Database architecture', 'Backend system design', 'API security', 'Cloud infrastructure', 'Distributed systems']

export const sections = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
]
