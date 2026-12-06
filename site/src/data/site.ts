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

/** Peer-reviewed papers, preprints and the MS thesis, newest first (from Google Scholar, 2026-12-06). */
export const papers = [
  { venue: "ICSE 2026 \u00b7 Research track", year: "2026", title: "Do Unit Proofs Work? An Empirical Study of Compositional Bounded Model Checking for Memory Safety Verification", authors: "P. C. Amusuo, O. Cochell, T. Le Lievre, P. V. Patil, A. Machiry, J. C. Davis", href: "https://arxiv.org/abs/2503.13762" },
  { venue: "arXiv \u00b7 2026", year: "2026", title: "Model-Based Agentic Software Engineering", authors: "J. C. Davis, K. Kalu, H. Peng, P. V. Patil", href: "https://arxiv.org/abs/2608.25174" },
  { venue: "arXiv \u00b7 2026", year: "2026", title: "Beyond Local Code Optimization: Multi-Agent Reasoning for Software System Optimization", authors: "H. Peng, P. V. Patil, A. Z. Qiu, G. K. Thiruvathukal, J. C. Davis", href: "https://arxiv.org/abs/2603.14703" },
  { venue: "Workshop on Mathematical NLP \u00b7 2026", year: "2026", title: "Beyond Accuracy: Diagnosing Algebraic Reasoning Failures in LLMs Across Nine Complexity Dimensions", authors: "P. V. Patil, et al.", href: "https://scholar.google.com/scholar?q=%22Beyond+Accuracy:+Diagnosing+Algebraic+Reasoning+Failures+in+LLMs%22" },
  { venue: "ICSE 2025 \u00b7 NIER", year: "2025", title: "A Unit Proofing Framework for Code-level Verification: A Research Agenda", authors: "P. C. Amusuo, P. V. Patil, O. Cochell, T. Le Lievre, J. C. Davis", href: "https://arxiv.org/abs/2410.14818" },
  { venue: "ICSE 2025 \u00b7 NIER", year: "2025", title: "Recommending Pre-Trained Models for IoT Devices", authors: "P. V. Patil, W. Jiang, H. Peng, D. Lugo, K. G. Kalu, et al.", href: "https://scholar.google.com/scholar?q=%22Recommending+Pre-Trained+Models+for+IoT+Devices%22" },
  { venue: "Purdue MS thesis \u00b7 2025", year: "2025", title: "Cross-Select: A Transformer Framework for Pre-trained Model Recommendation", authors: "P. V. Patil", href: "https://scholar.google.com/scholar?q=%22CROSS-SELECT:+A+Transformer+Framework+for+Pre-trained+Model+Recommendation%22" },
];

/** Machine learning work shown next to the robots on the home page. */
export const ml = [
  { k: 'Reinforcement learning', t: 'A quadruped that walks, then reaches', d: 'Trot and manipulation policies for a Unitree B1, trained in Isaac Gym with thousands of robots in parallel.', href: '/work/legged/' },
  { k: 'Model recommendation \u00b7 MS thesis', t: 'Cross-Select', d: 'A transformer framework that recommends which pre-trained model to start from, plus an ICSE 2025 paper on picking models for IoT devices.', href: 'https://scholar.google.com/scholar?q=%22CROSS-SELECT:+A+Transformer+Framework+for+Pre-trained+Model+Recommendation%22' },
  { k: 'LLM evaluation', t: 'Where LLMs fail at algebra', d: 'Diagnosing algebraic reasoning failures in LLMs across nine complexity dimensions, beyond a single accuracy score.', href: 'https://scholar.google.com/scholar?q=%22Beyond+Accuracy:+Diagnosing+Algebraic+Reasoning+Failures+in+LLMs%22' },
  { k: 'LLM agents', t: 'Multi-agent software optimization', d: 'LLM agents that reason about a whole software system, not one function, to find performance wins.', href: 'https://arxiv.org/abs/2603.14703' },
  { k: 'Few-shot video', t: 'Anomalous activity detection', d: 'Flags abnormal events in CCTV video and adapts to a new camera scene from only a few frames.', href: '/work/anomaly/' },
  { k: 'Explainability', t: 'Grad-CAM on satellite images', d: 'Shows which parts of a multi-class satellite image drive a CNN prediction.', href: '/work/gradcam/' },
];

/** Posters and team technical design reports. */
export const reports = [
  { venue: "ICSE 2025 \u00b7 Poster", year: "2025", title: "Poster: A Unit Proofing Framework for Code-level Verification", href: "https://scholar.google.com/scholar?q=%22Poster:+A+Unit+Proofing+Framework+for+Code-level+Verification%22" },
  { venue: "RoboSub 2021 \u00b7 AUV-IITB", year: "2021", title: "Technical Design Report of Matsya 6A, Autonomous Underwater Vehicle", href: "https://scholar.google.com/scholar?q=%22Technical+Design+Report+of+Matsya+6A%22" },
  { venue: "RoboSub 2019 \u00b7 AUV-IITB", year: "2019", title: "Technical Design Report of Matsya 5B and Matsya 4C, Autonomous Underwater Vehicles", href: "https://robonation.org/app/uploads/sites/4/2019/10/IITB_RS19_TDR-min.pdf" },
  { venue: "RoboSub 2018 \u00b7 AUV-IITB", year: "2018", title: "Technical Design Report of Matsya 5A, Autonomous Underwater Vehicle", href: "https://scholar.google.com/scholar?q=%22Technical+Design+Report+of+Matsya+5A%22" },
];
