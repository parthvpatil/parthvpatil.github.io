// Case-study content for /work/<slug>/ pages.
// Sources: classic Jekyll posts in ../_posts/projects/*.md, resume PDFs in ../assets/files/,
// and the public Vulcan facts in ./site.ts (amazon object).

export type Media = { src: string; alt: string; caption?: string; video?: string };
export type Block = { h?: string; p?: string[]; list?: string[]; media?: Media[]; table?: string[][] };
export type Work = {
  slug: string;
  title: string;
  kicker: string;
  years: string;
  role: string;
  summary: string;
  cover: Media;
  facts: [string, string][];
  stack: string[];
  blocks: Block[];
  links: { label: string; href: string }[];
  featured: boolean;
};

export const work: Work[] = [
  {
    slug: 'auv',
    title: 'Matsya, AUV-IITB',
    kicker: 'Autonomous underwater vehicle',
    years: '2017 to 2020',
    role: 'Software engineer, then software subdivision lead',
    summary:
      'I spent three years on the software team of AUV-IITB, the IIT Bombay student team that builds Matsya, an autonomous underwater vehicle for the AUVSI RoboSub competition in San Diego. I built testing tools, acoustics code and a sensor fusion study, then led the software subdivision.',
    cover: {
      src: '/work/auv/matsya-run.webp',
      video: '/work/auv/matsya-run.mp4',
      alt: 'CAD render of the Matsya AUV with its gripper arm and thrusters',
      caption: 'Matsya, the AUV-IITB vehicle.',
    },
    facts: [
      ['Role', 'Software lead, 2019 to 2020'],
      ['Team', 'AUV-IITB, about 40 members'],
      ['Years', '2017 to 2020'],
      ['Competition', 'AUVSI RoboSub, San Diego'],
    ],
    stack: ['ROS', 'Python', 'C++', 'Django', 'pygame', 'FFTW', 'NumPy', 'HDF5', 'Wireshark'],
    blocks: [
      {
        h: 'The team',
        p: [
          'AUV-IITB is a student team of about 40 people across mechanical, electrical and software. Each year the team puts around 30,000 hours into designing, building and testing Matsya for RoboSub, held every July in San Diego.',
          'I joined the software subdivision after a written test and an interview. In my first year I learned ROS, git and bash on the job. By my third year I was leading the subdivision and represented IIT Bombay at RoboSub 2019.',
        ],
        media: [{ src: '/work/auv/team.webp', alt: 'The AUV-IITB team posing with Matsya', caption: 'Team AUV-IITB.' }],
        table: [
          ['Year', 'Result'],
          ['2016', 'Runners-up at RoboSub, among 50 international teams'],
          ['2016', 'Best performance by an Asian AUV at RoboSub'],
          ['2016', 'Winners at NIOT SAVe, among 14 national teams'],
          ['2017', 'Finalists at RoboSub'],
          ['2018 and 2019', 'Semi-finalists at RoboSub'],
          ['2019', 'Winners at NIOT SAVe, among 14 national teams'],
        ],
      },
      {
        h: 'A testing interface anyone could use',
        p: [
          'Testing the vehicle meant running terminal commands over SSH, so even small checks on the electrical stack needed someone from software. Many teammates worked on Windows and the pool link was low bandwidth, so a desktop GUI over X forwarding was not an option.',
          'I built a web interface with Django and ROS. Each button is a Django model, so adding or changing an action happens in the admin page without touching code. It also has a remote terminal, live ROS topic monitoring over WebSockets, and a screen cast with mouse and keyboard control of the vehicle.',
        ],
        media: [{ src: '/work/auv/testing-gui.webp', alt: 'Web testing interface with buttons for sensors, thrusters and actuators', caption: 'The web testing interface, served from the vehicle.' }],
      },
      {
        h: 'Testing in the pool',
        p: [
          'Every change ran in the simulator first, so it would not do anything dangerous on the real vehicle. Then we took Matsya to the pool, rebuilt the task setup and debugged across software, electrical and mechanical.',
          'Pool testing taught me that code which looks right on a laptop often fails once everything else is running. That lesson is most of why I still build test tools today.',
        ],
        media: [
          { src: '/work/auv/pool-test.webp', alt: 'Matsya on the pool deck during a test session' },
          { src: '/work/auv/matsya.webp', alt: 'Matsya AUV on a stand', caption: 'Matsya between test runs.' },
        ],
      },
      {
        h: 'Acoustics: finding the pinger',
        p: [
          'One RoboSub task is to locate an underwater pinger. Matsya has four hydrophones and we triangulate with time difference of arrival, sampling a million points in two seconds per hydrophone.',
          'I wrote the auto frequency detector. It takes an FFT of the signal, computes the power spectrum, drops the spurious peaks at both ends and picks the dominant frequency, so we can filter around the pinger. I also stored the raw data, about 64 MB per capture, in compressed HDF5.',
          'The NI-DAQ that samples the hydrophones only had Windows drivers, and the Windows VM we ran it in crashed during a competition final. I reverse engineered the driver by capturing its TCP traffic in Wireshark and replaying the same packets from Ubuntu, with a script that turned pcap files into C++ data.',
        ],
        media: [{ src: '/work/auv/power-spectrum.webp', alt: 'Power spectrum plot of a hydrophone recording with one clear peak', caption: 'Power spectrum of a hydrophone recording.' }],
      },
      {
        h: 'ML labelling tool and sensor fusion',
        p: [
          'When the competition needed detection of complex images, we moved from classical vision to machine learning, and labelling became the bottleneck. I built a pygame tool that loads a video and lets you draw, resize and label boxes frame by frame. It is split into text, button, box, video and database layers, so each part can change on its own.',
          'I also ran a feasibility study on localization with an Extended Kalman Filter, fusing IMU and DVL data for pose estimation, since underwater there are no cheap ranging sensors.',
        ],
      },
    ],
    links: [
      { label: 'Classic write-up', href: '/classic/project/auv' },
      { label: 'ML tool demo (YouTube)', href: 'https://www.youtube.com/watch?v=oCQhEiyp7Qw' },
      { label: 'Pool testing video (YouTube)', href: 'https://www.youtube.com/watch?v=pBTPOfwCIH8' },
      { label: 'ML tool user manual', href: 'https://docs.google.com/document/d/1W8gAhqm99xFzlaoBV75tdzljE78NmYU5rdVN632-Gw8/edit?usp=sharing' },
      { label: 'EKF sensor fusion report', href: 'https://drive.google.com/open?id=18C8FGEi4wOHUhlTGkrG85NHJXSQpWK3z' },
      { label: 'Auto frequency detection report', href: 'https://drive.google.com/open?id=1fdE8ClGhuKoybTfVAC6F0ZWcdG5mGa-V' },
    ],
    featured: true,
  },
  {
    slug: 'legged',
    title: 'Beyond locomotion',
    kicker: 'Reinforcement learning for quadrupeds',
    years: '2024',
    role: 'Course project, CS 558 Robot Learning, Purdue',
    summary:
      'Quadrupeds can walk and run well, but in nature legs also push buttons and grab things. I set up a framework in Isaac Gym to train a Unitree B1 to use one leg as a manipulator, starting with a locomotion policy.',
    cover: {
      src: '/work/legged/b1-walk.webp',
      video: '/work/legged/b1-walk.mp4',
      alt: 'Simulated Unitree B1 quadruped walking toward a target on uneven ground',
      caption: 'B1 locomotion policy in Isaac Gym.',
    },
    facts: [
      ['Course', 'CS 558, Purdue, April 2024'],
      ['Robot', 'Unitree B1'],
      ['Simulator', 'Isaac Gym, 4096 parallel robots'],
    ],
    stack: ['Python', 'Isaac Gym', 'IsaacGymEnvs', 'legged_gym'],
    blocks: [
      {
        h: 'The idea',
        p: [
          'Most quadruped research stops at walking. I wanted the robot to use a leg as an arm, for tasks like pressing a button while standing still.',
          'I split the problem into separate RL policies, one for moving from A to B and one for manipulation, with a higher level policy that picks between them. This follows Cheng, Kumar and Pathak, "Legs as Manipulator" (ICRA 2023).',
        ],
        media: [{ src: '/work/legged/quadruped.webp', alt: 'Quadruped robot raising one front leg', caption: 'A quadruped using a leg as a manipulator.' }],
      },
      {
        h: 'Simulation setup',
        p: [
          'I trained in Isaac Gym with 4096 B1 robots on a plane in parallel on one GPU. I built on the IsaacGymEnvs, legged_gym and extreme-parkour repositories.',
          'The observation is 48-dimensional: base position, orientation, joint velocities and accelerations. The action is 12 joint angle targets, one per joint.',
        ],
        media: [
          { src: '/work/legged/b1-train.webp', alt: 'Rows of simulated B1 robots training in parallel', caption: 'Training B1 in parallel.' },
          { src: '/work/legged/isaacgym.webp', alt: 'Unitree B1 model in Isaac Gym', caption: 'B1 in Isaac Gym.' },
          { src: '/work/legged/anymal.webp', alt: 'Many simulated ANYmal robots on terrain', caption: 'Training ANYmal as a baseline.' },
        ],
      },
      {
        h: 'Where it landed',
        p: [
          'I got the Isaac Gym pipeline running and trained a working locomotion policy for the B1. The manipulation policy and the high level switch are the next steps.',
        ],
        list: [
          'Train a manipulation policy for one leg.',
          'Refine the locomotion policy for a smoother B1 gait.',
          'Add tasks that combine walking and manipulation.',
        ],
      },
      {
        h: 'References',
        list: [
          'Cheng, Kumar, Pathak. Legs as Manipulator: Pushing Quadrupedal Agility Beyond Locomotion. ICRA 2023.',
          'Makoviychuk et al. Isaac Gym: High Performance GPU-Based Physics Simulation for Robot Learning. arXiv 2021.',
          'Cheng, Shi, Agarwal, Pathak. Extreme Parkour with Legged Robots. arXiv 2023.',
          'Rudin, Hoeller, Reist, Hutter. Learning to Walk in Minutes Using Massively Parallel Deep Reinforcement Learning. arXiv 2021.',
        ],
      },
    ],
    links: [
      { label: 'Classic write-up', href: '/classic/project/legged' },
      { label: 'Final report (PDF)', href: '/classic/assets/files/CS_558_Robotics_Final_Report.pdf' },
    ],
    featured: true,
  },
  {
    slug: 'vahan',
    title: 'Vahan, AGV swarm',
    kicker: 'Goods-to-person warehouse robots',
    years: '2021 to 2023',
    role: 'Robotics Engineer 2, Udaan',
    summary:
      'At Udaan I worked on Vahan, a goods-to-person system where a swarm of AGVs lifts racks of up to half a metric ton and brings them to a picker. I built the multi-robot path planner, the rotation controller, the motor integration and the pick station.',
    cover: {
      src: '/work/vahan/vahan-live.webp',
      video: '/work/vahan/vahan-live.mp4',
      alt: 'Red Vahan AGV with its cover off, driving on a warehouse floor',
      caption: 'A Vahan robot on the test floor.',
    },
    facts: [
      ['Role', 'Robotics Engineer 2'],
      ['Team', 'Automation and Hardware, Udaan'],
      ['Years', 'July 2021 to January 2023'],
      ['Payload', 'Up to 500 kg per rack'],
    ],
    stack: ['Python', 'D* Lite', 'ZeroMQ', 'Modbus', 'Web app', 'Barcode scanners'],
    blocks: [
      {
        h: 'The system',
        p: [
          'Udaan is a B2B buying platform for retailers. Our team built warehouse automation, and Vahan was the goods-to-person system: robots drive under a rack, lift it and carry it to a person who picks from it, so pick times drop.',
          'The robots navigate on a grid of QR codes on the floor and only make 90 degree turns. Some implementation details are left out here because of an NDA.',
        ],
        media: [
          { src: '/work/vahan/vahan-cad.webp', alt: 'CAD render of the Vahan AGV', caption: 'Vahan CAD.' },
          { src: '/work/vahan/vahan.webp', alt: 'Vahan robot in the warehouse' },
        ],
        table: [
          ['Project', 'What it does'],
          ['Vahan', 'Robot swarm that brings racks to pickers'],
          ['Airavat', 'Robot swarm that moves heavy pallets to storage'],
          ['Dhristri', 'Image-based rig that measures SKU dimensions'],
          ['Viman', 'B2B drone delivery to refill satellite warehouses'],
        ],
      },
      {
        h: 'Multi-robot path planning',
        p: [
          'I kept it simple with a reservation system. Each robot plans its path with D* Lite and reserves every node on it, and other robots plan around reserved nodes.',
          'The design was easy to iterate on. We could swap the planner, reserve partial paths, or mark danger zones when one robot had a hardware failure.',
        ],
        list: [
          'A robot gets a task to move Rack 1 from A to B.',
          'It checks that Rack 1 is free and reserves it.',
          'It plans the shortest path to A, avoiding reserved nodes, and reserves that path.',
          'It drives to A and lifts the rack.',
          'It plans and reserves a path to B the same way.',
        ],
        media: [{ src: '/work/vahan/swarm.webp', alt: 'Several AGVs on a grid floor', caption: 'Robots on the QR grid.' }],
      },
      {
        h: 'Rotation controller',
        p: [
          'When a robot spun in place with equal and opposite wheel speeds, it drifted off its center in a helix. We could not model the cause, so an open loop controller was out.',
          'I built a closed loop controller based on the Springer Handbook of Robotics. It plans a trapezoidal velocity profile whose area equals the target angle, within the motor torque limit and gentle enough not to shake items off the rack, then corrects each wheel from the gap between reference and measured angle.',
        ],
      },
      {
        h: 'Motors and messaging',
        p: [
          'The wheel servos spoke Modbus, so I worked out the register values from the motor controller datasheet. It was slow, careful work.',
          'I also wrote a small ROS-like pub-sub framework on ZeroMQ that talked to the velocity controller at more than 100 Hz.',
        ],
      },
      {
        h: 'Pilot with a purchased robot',
        p: [
          'While our own robot was in development, I integrated a robot we had bought from OKAGV with our software. That let us tune the software outside simulation, and it gave the warehouse a pilot to train operators and set up the process for goods-to-person on the floor.',
        ],
      },
      {
        h: 'Pick Put Station',
        p: [
          'The Pick Put Station is where an operator stands while robots queue with racks. I designed the station hardware, the operator flows and the console web app.',
          'The console shows at a glance whether to pick or put, which item, how many, and which rack slot. Everything runs hands-free from a barcode scanner, and the screen updates as each location is scanned.',
        ],
        media: [
          { src: '/work/vahan/pps.webp', video: '/work/vahan/pps.mp4', alt: 'Operator scanning items at the pick put station', caption: 'Pick Put Station in use.' },
          { src: '/work/vahan/pps-console.webp', alt: 'Pick Put Station console showing the current task', caption: 'The operator console.' },
        ],
      },
    ],
    links: [
      { label: 'Classic write-up', href: '/classic/project/vahan' },
      { label: 'Path planning video', href: 'https://drive.google.com/file/d/19P_-ofMVM3q81I8JuTge61WEIjfn6kQA/view' },
      { label: 'Rotation controller video', href: 'https://drive.google.com/file/d/1UoBiCrga7zUAA3F2Zk1QoqmR7qzHbcVK/view' },
      { label: 'OKAGV pilot video', href: 'https://drive.google.com/file/d/18k-kgf9wyJnBdZGGaFviWqPVgNTcA4fT/view' },
      { label: 'Velocity profile (Desmos)', href: 'https://www.desmos.com/calculator/gc2h2fmbhl' },
      { label: 'Angle profile (Desmos)', href: 'https://www.desmos.com/calculator/t94rpw6rji' },
    ],
    featured: true,
  },
  {
    slug: 'vulcan',
    title: 'Vulcan, Amazon Robotics',
    kicker: 'Test software for a robot that can feel',
    years: 'Present',
    role: 'Robotics Engineer, Amazon Robotics',
    summary:
      "At Amazon Robotics I build end-of-line test software for robotic hardware, including the end-of-arm tooling for Vulcan, Amazon's first robot with a sense of touch.",
    cover: {
      src: '/studio/vulcan-stage.webp',
      alt: 'Illustration of a robot arm stowing items into a fabric storage pod',
      caption: 'Vulcan stows items by touch.',
    },
    facts: [
      ['Vulcan announced', 'May 2025, Dortmund'],
      ['Picks and stows', '~75% of warehouse items'],
      ['Sensing', 'Force feedback in the end-of-arm tool'],
      ['My part', 'End-of-line test software'],
    ],
    stack: ['Python', 'PLCs', 'Test frameworks'],
    blocks: [
      {
        h: 'The robot',
        p: [
          'Amazon announced Vulcan in May 2025 in Dortmund. It stows items by touch, using force feedback in its end-of-arm tool, and can handle about 75% of the items in a warehouse.',
        ],
      },
      {
        h: 'My part',
        p: [
          'I write the end-of-line test software for the end-of-arm tooling, the part of Vulcan that does the touching.',
        ],
      },
      {
        h: 'From PLC to Python',
        p: [
          'The work connects PLCs to Python test frameworks, so engineers can write tests in Python against the hardware the PLC controls.',
        ],
      },
      {
        h: 'Tools for test engineers',
        p: [
          'A good part of my work is tooling that lets engineers author and run tests faster. It is the same thing I started on Matsya: make testing easy enough that people do more of it.',
        ],
      },
    ],
    links: [
      { label: 'About Amazon', href: 'https://www.aboutamazon.com/news/operations/amazon-vulcan-robot-pick-stow-touch' },
      { label: 'Amazon Science', href: 'https://www.amazon.science/blog/how-amazons-vulcan-robots-use-touch-to-plan-and-execute-motions' },
    ],
    featured: true,
  },
  {
    slug: 'gsoc',
    title: 'Django FormSets, GSoC 2019',
    kicker: 'Google Summer of Code',
    years: '2019',
    role: 'GSoC student, Django Software Foundation',
    summary:
      'For Google Summer of Code 2019 I worked on the forms layer of Django: FormSet, ModelFormSet and InlineFormSet. I added a declarative syntax for formsets and an edit-only mode that blocks new objects from forged POST requests.',
    cover: { src: '/work/gsoc/django.webp', alt: 'Django logo', caption: 'Django Software Foundation.' },
    facts: [
      ['Program', 'Google Summer of Code'],
      ['Org', 'Django Software Foundation'],
      ['Years', 'May to August 2019'],
    ],
    stack: ['Python', 'Django', 'Metaclasses'],
    blocks: [
      {
        h: 'Declarative formsets',
        p: [
          'Formsets were built with formset_factory(), so adding one method meant subclassing BaseFormSet and passing it back into the factory. I added the declarative class syntax that Django models and forms already use.',
          'This meant learning how Python builds classes and writing a metaclass, plus the docs and tests that Django requires.',
        ],
        media: [{ src: '/work/gsoc/formset.webp', alt: 'Diagram of Django formset classes' }],
      },
      {
        h: 'Edit-only mode and smaller fixes',
        p: [
          'I added a way to edit only the queried rows of a model, so a forged form cannot create or change entries the user should not touch. I also fixed documentation bugs and showed that a requested per-form argument feature already worked with existing code and only needed docs.',
        ],
      },
    ],
    links: [
      { label: 'Classic write-up', href: '/classic/project/gsoc' },
      { label: 'GSoC blog', href: '/classic/blog/gsoc' },
    ],
    featured: false,
  },
  {
    slug: 'ar-glasses',
    title: 'Augmented reality glasses',
    kicker: 'Assistive eyewear',
    years: '2018',
    role: 'Institute technical summer project, IIT Bombay',
    summary:
      'Glasses with a camera and a heads-up display, driven by a Raspberry Pi, that show a zoomed view of what is in front of you for people with low vision, and name the people they recognize.',
    cover: {
      src: '/work/ar-glasses/ar-demo.webp',
      video: '/work/ar-glasses/ar-demo.mp4',
      alt: 'Line drawing of glasses with a display unit clipped to one side',
      caption: 'The glasses with the Vufine display.',
    },
    facts: [
      ['Years', 'April to July 2018'],
      ['Hardware', 'Raspberry Pi 3, Vufine display'],
      ['Recognition', 'dlib, 1 FPS'],
    ],
    stack: ['Python', 'pygame', 'OpenCV', 'dlib', 'Raspberry Pi'],
    blocks: [
      {
        h: 'Architecture',
        p: [
          'A video loop reads the Pi camera at 30 FPS, the display loop draws it, and face recognition runs in its own process at 1 FPS because it is heavy. All three share one data object, which took a fair amount of work to get right across threads and processes.',
          'A small web server on the Pi lets a phone on the same Wi-Fi control the glasses.',
        ],
        media: [
          { src: '/work/ar-glasses/architecture.webp', video: '/work/ar-glasses/architecture.mp4', alt: 'Diagram of the display loop and face recognition loop sharing data', caption: 'Program structure.' },
          { src: '/work/ar-glasses/face-recognition.webp', alt: 'Face recognition output with a name label' },
        ],
      },
      {
        h: 'Hardware',
        p: [
          'Vufine gave us their heads-up display for free, which solved the hardest part. We 3D printed mounts to hold the camera behind it, and compiled OpenCV 3 from source on the Pi, which took 6 to 7 hours.',
        ],
        media: [
          { src: '/work/ar-glasses/mounts.webp', alt: '3D models of the camera and display mounts', caption: '3D printed mounts.' },
          { src: '/work/ar-glasses/web-server.webp', alt: 'Web control page for the glasses' },
        ],
      },
    ],
    links: [
      { label: 'Classic write-up', href: '/classic/project/ar_glasses' },
      { label: 'GitHub', href: 'https://github.com/Parth1811/ar_glasses' },
      { label: 'Abstract', href: 'https://docs.google.com/document/d/119tF4hsVYfIseQLEynLZiuRH2OAPsMJEiyEhomz3WPc/edit?usp=sharing' },
      { label: 'Documentation', href: 'https://docs.google.com/document/d/e/2PACX-1vSJm3iGaP9p2oE4Dkf6_g-AjQo2yeSR4TtwmQUu0zLUEXUNirP0IfndCtOB6DAzWju5kSM2lOHZfcnG/pub' },
    ],
    featured: false,
  },
  {
    slug: 'anomaly',
    title: 'Anomalous human activity detection',
    kicker: 'Few-shot video anomaly detection',
    years: '2021',
    role: 'B.Tech project, IIT Bombay',
    summary:
      'Detecting abnormal events in CCTV video, such as people passing an entrance gate without paying, with a model that adapts to a new camera scene from only a few frames.',
    cover: {
      src: '/work/anomaly/anomaly-demo.webp',
      video: '/work/anomaly/anomaly-demo.mp4',
      alt: 'CCTV frame of a station entrance gate labelled passing without payment',
      caption: 'Example anomaly: passing the gate without payment.',
    },
    facts: [
      ['Project', 'B.Tech project II, June 2021'],
      ['Guides', 'Rajbabu Velmurugan, Biplab Banerjee'],
      ['Method', 'Prototypical memory, meta-training'],
    ],
    stack: ['Python', 'CNNs', 'Memory networks'],
    blocks: [
      {
        h: 'The problem',
        p: [
          'Most CNN anomaly detectors learn what normal looks like by reconstructing frames, then flag high reconstruction error. They ignore how varied normal behavior is, and they need many normal samples from each scene, which makes real deployment hard.',
        ],
      },
      {
        h: 'My approach',
        p: [
          'I combined a memory module that stores prototypical features of normal data with meta-training, so the model can be adapted to a new scene from a few frames. The code is on GitHub.',
        ],
        media: [
          { src: '/work/anomaly/prototypes.webp', alt: 'Scatter plot of data points with prototypes and criticisms marked', caption: 'Prototypes and criticisms.' },
          { src: '/work/anomaly/results.webp', alt: 'Results table across anomaly detection datasets', caption: 'Results on several datasets.' },
        ],
      },
    ],
    links: [
      { label: 'Classic write-up', href: '/classic/project/anomaly_detection' },
      { label: 'GitHub', href: 'https://github.com/Parth1811/Few-Shot-Protypical-Anomaly-Detection' },
      { label: 'Report (PDF)', href: '/classic/assets/files/BTP_II_project_report.pdf' },
    ],
    featured: false,
  },
  {
    slug: 'gradcam',
    title: 'Grad-CAM on satellite images',
    kicker: 'Explainable CNNs',
    years: '2019',
    role: 'Course project with Prof. Biplab Banerjee, IIT Bombay',
    summary:
      'I implemented Grad-CAM on the UC Merced satellite image dataset to show which parts of an image drive a CNN prediction, on images that contain more than one class.',
    cover: { src: '/work/gradcam/network.webp', alt: 'Grad-CAM and Guided Grad-CAM pipeline diagram', caption: 'Grad-CAM pipeline.' },
    facts: [
      ['Years', 'January to April 2019'],
      ['Dataset', 'UC Merced land use'],
      ['Method', 'Grad-CAM and Guided Grad-CAM'],
    ],
    stack: ['Python', 'CNNs', 'Grad-CAM'],
    blocks: [
      {
        h: 'Two classes in one image',
        p: [
          'The test image has an airplane with a dense city behind it. For the Airplane class, Grad-CAM lights up the plane and blurs the city. For DenseResidential, it does the opposite.',
        ],
        media: [
          { src: '/work/gradcam/original.webp', alt: 'Satellite image of an airplane over a dense city', caption: 'Input.' },
          { src: '/work/gradcam/airplane-gradcam.webp', alt: 'Guided Grad-CAM output for the Airplane class', caption: 'Airplane.' },
          { src: '/work/gradcam/city-gradcam.webp', alt: 'Guided Grad-CAM output for the DenseResidential class', caption: 'DenseResidential.' },
        ],
      },
      {
        h: 'How Grad-CAM works',
        p: [
          'Grad-CAM takes the class-specific gradients flowing into the last convolutional layer and turns them into a coarse map of the important regions. It needs no retraining and works on any CNN. Combined with guided backpropagation it gives a sharp, class-specific view called Guided Grad-CAM.',
        ],
      },
    ],
    links: [
      { label: 'Classic write-up', href: '/classic/project/gradcam' },
      { label: 'Paper (arXiv)', href: 'https://arxiv.org/abs/1610.02391' },
      { label: 'GitHub', href: 'https://github.com/Parth1811/grad_cam' },
    ],
    featured: false,
  },
];
