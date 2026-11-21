export const site = {
  name: 'Parth Vinod Patil',
  role: 'Robotics Engineer, Amazon Robotics',
  url: 'https://parthvpatil.github.io',
  description:
    'Robotics engineer building manufacturing test automation at Amazon Robotics. Before that: warehouse robot swarms, quadruped RL, and autonomous underwater vehicles.',
  github: 'https://github.com/parth1811',
  linkedin: 'https://www.linkedin.com/in/parth-patil-256291117/',
  email: 'parthvin@gmail.com',
  classic: '/classic/',
  scholar: 'https://scholar.google.com/scholar?q=%22Parth+Vinod+Patil%22',
};

export const talks = [
  { src: '/media/icse-2025.webp', alt: 'Parth presenting at ICSE 2025 in Ottawa', caption: 'ICSE 2025, Ottawa' },
  { src: '/media/defense-podium.webp', alt: "Parth at the podium during his Master's thesis defense at Purdue", caption: 'Thesis defense, Purdue, Dec 2025' },
];

export const heroBackdrop = { src: '/media/teaching-banner.webp', alt: 'Parth teaching a full lecture hall at IIT Bombay' };

export type Scene = 'auv' | 'dog' | 'vahan' | 'vulcan';
export const projects: {
  id: string; tr: string; scene: Scene; title: string; short: string; href: string;
  hud: { label: string; unit: string; from: number; to: number }[];
}[] = [
  {
    id: 'auv', tr: 'TR-01', scene: 'auv', title: 'Matsya, AUV-IITB',
    short: 'Software lead for an autonomous underwater vehicle built for naval-style missions. EKF sensor fusion cut pose drift by 90%.',
    href: '/work/auv/',
    hud: [ { label: 'DEPTH', unit: 'm', from: -2.0, to: 0.0 }, { label: 'POSE DRIFT', unit: '%', from: 100, to: 10 } ],
  },
  {
    id: 'dog', tr: 'TR-02', scene: 'dog', title: 'Beyond locomotion',
    short: 'Reinforcement learning in Isaac Gym that lets a Unitree quadruped use a leg as a manipulator.',
    href: '/work/legged/',
    hud: [ { label: 'GAIT PHASE', unit: '', from: 0, to: 1 }, { label: 'OBSTACLES', unit: '', from: 0, to: 3 } ],
  },
  {
    id: 'vahan', tr: 'TR-03', scene: 'vahan', title: 'Vahan, AGV swarm',
    short: 'Led a goods-to-person swarm at Udaan: robots that drive under 500 kg racks, lift them and bring them to pickers. D* planning with node reservation, zero-collision paths.',
    href: '/work/vahan/',
    hud: [ { label: 'PAYLOAD', unit: 'kg', from: 0, to: 500 }, { label: 'LIFT', unit: 'mm', from: 0, to: 60 } ],
  },
  {
    id: 'vulcan', tr: 'TR-04', scene: 'vulcan', title: 'Vulcan, Amazon Robotics',
    short: "Now: end-of-line test software for robotic hardware, including end-of-arm tooling for Vulcan, Amazon's first robot with a sense of touch.",
    href: 'https://www.aboutamazon.com/news/operations/amazon-vulcan-robot-pick-stow-touch',
    hud: [ { label: 'CONTACT', unit: 'N', from: 0, to: 12 }, { label: 'STOWED', unit: '', from: 0, to: 1 } ],
  },
];

/** Two projects share each page. */
export const pages = [['auv', 'dog'], ['vahan', 'vulcan']] as const;

export const amazon = {
  heading: 'Testing robots that can feel',
  body:
    "At Amazon Robotics I build manufacturing test systems for robotic hardware, including end-of-arm tooling for Vulcan, Amazon's first robot with a sense of touch. The work connects PLCs to Python test frameworks and builds tools that let engineers author and run tests faster.",
  facts: [
    ['Vulcan announced', 'May 2025, Dortmund'],
    ['Picks and stows', '~75% of warehouse items'],
    ['Sensing', 'Force feedback in the end-of-arm tool'],
    ['My part', 'End-of-line test software'],
  ],
  sources: [
    { label: 'About Amazon', href: 'https://www.aboutamazon.com/news/operations/amazon-vulcan-robot-pick-stow-touch' },
    { label: 'Amazon Science', href: 'https://www.amazon.science/blog/how-amazons-vulcan-robots-use-touch-to-plan-and-execute-motions' },
  ],
};

export const openSource = [
  { name: 'JevFlow', note: 'Claude Code plugin that gates every agent stop with phases, checks and a judge model', href: 'https://github.com/parth1811/JevFlow' },
  { name: 'Django (GSoC 2019)', note: 'Declarative FormSets and an edit-only ModelFormSet mode', href: 'https://parthvpatil.github.io/classic/blog/gsoc' },
  { name: 'beautilog', note: 'Minimal Python logger with readable color output', href: 'https://github.com/parth1811/beautilog' },
];

export const papers = [
  { venue: 'ICSE 2025 · SERP4IoT', title: 'Recommending Pre-Trained Models for IoT Devices', authors: 'P. V. Patil, W. Jiang, H. Peng, et al.', href: 'https://scholar.google.com/scholar?q=%22Recommending%20Pre-Trained%20Models%20for%20IoT%20Devices%22' },
  { venue: 'ICSE 2025 · NIER', title: 'Enabling Unit Proofing for Software Implementation Verification', authors: 'P. C. Amusuo, P. V. Patil, et al.', href: 'https://scholar.google.com/scholar?q=%22Enabling%20Unit%20Proofing%20for%20Software%20Implementation%20Verification%22' },
  { venue: 'Purdue MS thesis · 2025', title: 'Cross-Sight: Recommending Pre-trained Models using Transformers', authors: 'P. V. Patil', href: 'https://scholar.google.com/scholar?q=%22Recommending%20Pre-trained%20Models%20using%20Transformers%22' },
];
