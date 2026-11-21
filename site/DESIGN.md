# parthvpatil.github.io v2 — Design

## Brief
- Subject: Parth Vinod Patil, Robotics Engineer at Amazon Robotics (manufacturing test automation).
- Audience: recruiters, robotics/automation teams, research peers.
- Job: show the range (underwater, legged, warehouse, factory test) and that the site itself was built by AI.
- Assets: 3 talk cutouts (ICSE 2025, Purdue thesis defense x2). Models are procedural placeholders.

## Concept card
Idea:        Every project is a machine on a test stand. Scroll runs its test cycle.
Metaphor:    End-of-line test station: a part enters, a sequence runs, a verdict prints.
Signature:   Three cinematic WebGL scenes (AUV drop + splash, quadruped parkour, Vahan rack lift),
             each driven by scroll progress, with a live test HUD that ends in PASS.
Emotion:     Calm lab precision, then a moment of physics.
Motion verb: "Run like a test cycle": stepped, deliberate, with a settle at the end.
Screenshot:  The AUV hitting the water with the HUD reading `TR-03 DEPTH 0.00 m  PASS`.
Anchor:      Parth builds manufacturing test systems for robots. Nobody else's portfolio reads as a test report.

Alternatives rejected: "Swarm" (Vahan-only, ports to any AGV company), "Signal" (oscilloscope, too abstract).

## System
Palette
- ground  #0B0D10  (lab dark)
- panel   #12161B
- line    #232A33
- ink     #ECE9E2
- muted   #8C939D
- pass    #A3E635  (accent, verdicts only)
- warn    #F5A524  (rare)

Type
- Display/body: General Sans (Fontshare) 400/500/600
- HUD/data: JetBrains Mono 400/500
- Fluid scale: clamp-based, display tracks -0.03em, mono +0.04em uppercase.

Grid: 12 col, 24px gutter, 6vw margins. Shape: 2px radius everywhere except pills (none). 
Motion: ease `power3.out` 0.6s for UI; scenes scrubbed, no easing on scroll map.

## Sections (each a different layout family)
0. Gate (fullscreen split): "Here's what AI can do" / "Here's what I can do" (→ /classic)
1. Hero: name in large display, cutouts drifting in depth behind it (parallax layers)
2. TR-01..03 scenes: pinned fullscreen canvas + HUD sidebar, one per project
3. Amazon Robotics: Vulcan public facts as a spec sheet
4. Open source + papers: index table
5. Colophon: "Built by AI (Kiro) directed by Parth", stack, date

## Placeholders (replace before launch)
- Matsya: Sketchfab embed on the case page; scene uses a procedural hull.
- Unitree B1: procedural body; swap for unitree_ros meshes (BSD-3) converted to glTF.
- Vahan: lookalike AGV built from primitives (Udaan CAD not public).
