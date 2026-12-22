(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const LEVEL_CATALOG = [
    {
      number: 1,
      world: 'World 1: The Introductory Amphitheater',
      name: 'First Steam Symphony',
      difficulty: 'Very Easy',
      difficultyTier: 'easy',
      mechanicTag: 'Valves & Safe Zone',
      description: 'Learn valve activation and safe pressure control to sterilize your first sealed tray.'
    },
    {
      number: 2,
      world: 'World 1: The Introductory Amphitheater',
      name: 'Twin Chamber Rhythm',
      difficulty: 'Easy',
      difficultyTier: 'easy',
      mechanicTag: 'Sequential Chambers',
      description: 'Manage two connected chambers sequentially without overheating either autoclave.'
    },
    {
      number: 3,
      world: 'World 2: The Pressure Gallery',
      name: 'Pressure Pulse',
      difficulty: 'Easy to Moderate',
      difficultyTier: 'moderate',
      mechanicTag: 'Pressure Surges',
      description: 'Counteract rising pressure pulses and release excess steam across three sterilization stages.'
    },
    {
      number: 4,
      world: 'World 2: The Pressure Gallery',
      name: 'The Moving Mallets',
      difficulty: 'Moderate',
      difficultyTier: 'moderate',
      mechanicTag: 'Swinging Mallets',
      description: 'Time your activations on shifting valve platforms while dodging swinging mechanical mallets.'
    },
    {
      number: 5,
      world: 'World 3: The Crystal Balance Hall',
      name: 'Crystal on the Beam',
      difficulty: 'Moderate',
      difficultyTier: 'moderate',
      mechanicTag: 'Crystal Balance',
      description: 'Balance a fragile resonant crystal atop a tilting steam beam during sterilization.'
    },
    {
      number: 6,
      world: 'World 3: The Crystal Balance Hall',
      name: 'Acoustic Interference',
      difficulty: 'Moderate to Hard',
      difficultyTier: 'hard',
      mechanicTag: 'Acoustic Dampeners',
      description: 'Read rhythmic visual cues and navigate off-beat acoustic dampeners that lock valves.'
    },
    {
      number: 7,
      world: 'World 4: The Mechanical Storm',
      name: 'Three Node Orchestra',
      difficulty: 'Hard',
      difficultyTier: 'hard',
      mechanicTag: '3-Node Manifold',
      description: 'Synchronize three interconnected autoclave nodes sharing a central steam manifold.'
    },
    {
      number: 8,
      world: 'World 4: The Mechanical Storm',
      name: 'The Rotating Pressure Vault',
      difficulty: 'Hard',
      difficultyTier: 'hard',
      mechanicTag: 'Rotating Platforms',
      description: 'Brave rotating platforms, moving steam pipes, pressure zones, and a fragile crystal payload.'
    },
    {
      number: 9,
      world: 'World 5: The Grand Marimba Chamber',
      name: 'The Perfect Resonance',
      difficulty: 'Very Hard',
      difficultyTier: 'final',
      mechanicTag: '4-Node Resonance',
      description: 'Master a four-node network with shifting pressure zones and complex dampener rhythms.'
    },
    {
      number: 10,
      world: 'World 5: The Grand Marimba Chamber',
      name: 'Grand Autoclave Finale',
      difficulty: 'Final Challenge',
      difficultyTier: 'final',
      mechanicTag: 'All Mechanics United',
      description: 'Unite every mechanic in the grand percussion amphitheater to restore the Grand Marimba.'
    }
  ];

  function buildLevel(levelIndex) {
    const AE = MA.AutoclaveEntities;
    const idx = Math.max(0, Math.min(9, levelIndex || 0));
    const meta = LEVEL_CATALOG[idx];

    const config = {
      levelIndex: idx,
      meta,
      theme: {
        bgTop: '#12081c',
        bgMid: '#28153c',
        bgFloor: '#1a0f24',
        stageGlow: 'rgba(240, 185, 74, 0.14)'
      },
      chambers: [],
      valves: [],
      pipes: [],
      sequentialMode: false,
      timeTarget: 75,
      timeLimit: null,
      hasCrystal: false,
      crystalConfig: null,
      dampenerConfig: null,
      obstacleConfig: null,
      sharedManifoldConfig: null,
      objectiveText: meta.description
    };

    if (idx === 0) {
      // LEVEL 1: First Steam Symphony — 2 autoclave nodes, 2 steam valves, 1 sealed tray
      config.timeTarget = 60;
      config.objectiveText =
        'Activate Valve V1 & V2 (SPACE / Click) to heat Node A1 into the green safe pressure zone and sterilize 1 tray. Press Q to vent excess steam.';
      config.chambers = [
        AE.createChamber({
          index: 0,
          id: 'A1',
          name: 'Primary Autoclave',
          x: 470,
          y: 280,
          initialPressure: 26,
          safeMin: 38,
          safeMax: 78,
          criticalHigh: 90,
          naturalDecayRate: 4.5,
          initialTemp: 82,
          targetTemp: 112,
          maxSafeTemp: 152,
          criticalTemp: 165,
          requiredCycles: 1,
          cycleDuration: 6.0
        }),
        AE.createChamber({
          index: 1,
          id: 'A2',
          name: 'Resonator Buffer Node',
          x: 820,
          y: 280,
          initialPressure: 44,
          safeMin: 35,
          safeMax: 80,
          criticalHigh: 92,
          naturalDecayRate: 3.5,
          initialTemp: 90,
          targetTemp: 110,
          isAuxiliary: true
        })
      ];
      config.valves = [
        AE.createValve({
          id: 'V1',
          label: 'V1',
          pitch: 'C4',
          x: 310,
          y: 430,
          tier: 'upper',
          chamberIndex: 0,
          pressureContribution: 13,
          heatContribution: 13
        }),
        AE.createValve({
          id: 'V2',
          label: 'V2',
          pitch: 'G4',
          x: 660,
          y: 430,
          tier: 'upper',
          chamberIndex: 0,
          pressureContribution: 9,
          heatContribution: 10
        })
      ];
      config.pipes = [
        { points: [{ x: 310, y: 430 }, { x: 310, y: 280 }, { x: 375, y: 280 }], valveIndex: 0 },
        { points: [{ x: 660, y: 430 }, { x: 660, y: 280 }, { x: 565, y: 280 }], valveIndex: 1 },
        { points: [{ x: 565, y: 260 }, { x: 725, y: 260 }], valveIndex: 1 }
      ];
    } else if (idx === 1) {
      // LEVEL 2: Twin Chamber Rhythm — 2 independent chambers, sequential sterilization, 4 valves (upper/lower)
      config.timeTarget = 85;
      config.sequentialMode = true;
      config.objectiveText =
        'Twin Chamber Rhythm: Sterilize C1 first, then C2! Use W/S to switch upper/lower valves and prevent overheating.';
      config.chambers = [
        AE.createChamber({
          index: 0,
          id: 'C1',
          name: 'Left Twin Chamber',
          x: 410,
          y: 265,
          initialPressure: 28,
          safeMin: 40,
          safeMax: 75,
          criticalHigh: 89,
          naturalDecayRate: 5.0,
          initialTemp: 78,
          targetTemp: 118,
          maxSafeTemp: 146,
          criticalTemp: 160,
          requiredCycles: 1,
          cycleDuration: 6.5
        }),
        AE.createChamber({
          index: 1,
          id: 'C2',
          name: 'Right Twin Chamber',
          x: 870,
          y: 265,
          initialPressure: 24,
          safeMin: 40,
          safeMax: 75,
          criticalHigh: 89,
          naturalDecayRate: 5.0,
          initialTemp: 76,
          targetTemp: 118,
          maxSafeTemp: 146,
          criticalTemp: 160,
          requiredCycles: 1,
          cycleDuration: 6.8,
          lockedUntilOrder: true
        })
      ];
      config.valves = [
        AE.createValve({ id: 'V1', pitch: 'C4', x: 250, y: 390, tier: 'upper', chamberIndex: 0, pressureContribution: 12, heatContribution: 13 }),
        AE.createValve({ id: 'V2', pitch: 'E4', x: 540, y: 460, tier: 'lower', chamberIndex: 0, pressureContribution: 10, heatContribution: 11 }),
        AE.createValve({ id: 'V3', pitch: 'G4', x: 740, y: 390, tier: 'upper', chamberIndex: 1, pressureContribution: 12, heatContribution: 13 }),
        AE.createValve({ id: 'V4', pitch: 'B4', x: 1030, y: 460, tier: 'lower', chamberIndex: 1, pressureContribution: 10, heatContribution: 11 })
      ];
      config.pipes = [
        { points: [{ x: 250, y: 390 }, { x: 250, y: 265 }, { x: 315, y: 265 }], valveIndex: 0 },
        { points: [{ x: 540, y: 460 }, { x: 410, y: 460 }, { x: 410, y: 350 }], valveIndex: 1 },
        { points: [{ x: 740, y: 390 }, { x: 740, y: 265 }, { x: 775, y: 265 }], valveIndex: 2 },
        { points: [{ x: 1030, y: 460 }, { x: 870, y: 460 }, { x: 870, y: 350 }], valveIndex: 3 },
        { points: [{ x: 505, y: 265 }, { x: 775, y: 265 }], valveIndex: 2 }
      ];
    } else if (idx === 2) {
      // LEVEL 3: Pressure Pulse — pressure fluctuations, auto-release relief, 3 sterilization cycles
      config.timeTarget = 95;
      config.theme = {
        bgTop: '#101428',
        bgMid: '#1f2347',
        bgFloor: '#14172b',
        stageGlow: 'rgba(66, 232, 245, 0.16)'
      };
      config.objectiveText =
        'Pressure Pulse: Ride the surging pressure waves across 3 sterilization cycles! Auto-relief triggers at 84 PSI; use Q to stabilize.';
      config.chambers = [
        AE.createChamber({
          index: 0,
          id: 'P1',
          name: 'Pulse Gallery Alpha',
          x: 430,
          y: 265,
          initialPressure: 36,
          safeMin: 42,
          safeMax: 70,
          criticalHigh: 87,
          autoReleaseThreshold: 84,
          pulseAmplitude: 8.5,
          pulseFrequency: 1.35,
          naturalDecayRate: 4.2,
          initialTemp: 86,
          targetTemp: 118,
          requiredCycles: 2,
          cycleDuration: 5.5
        }),
        AE.createChamber({
          index: 1,
          id: 'P2',
          name: 'Pulse Gallery Beta',
          x: 850,
          y: 265,
          initialPressure: 34,
          safeMin: 42,
          safeMax: 70,
          criticalHigh: 87,
          autoReleaseThreshold: 84,
          pulseAmplitude: 9.0,
          pulseFrequency: 1.45,
          naturalDecayRate: 4.2,
          initialTemp: 86,
          targetTemp: 118,
          requiredCycles: 1,
          cycleDuration: 6.5
        })
      ];
      config.valves = [
        AE.createValve({ id: 'V1', pitch: 'D4', x: 255, y: 405, tier: 'upper', chamberIndex: 0, pressureContribution: 12, heatContribution: 13 }),
        AE.createValve({ id: 'V2', pitch: 'F4', x: 585, y: 455, tier: 'lower', chamberIndex: 0, pressureContribution: 9, heatContribution: 11 }),
        AE.createValve({ id: 'V3', pitch: 'A4', x: 705, y: 405, tier: 'upper', chamberIndex: 1, pressureContribution: 12, heatContribution: 13 }),
        AE.createValve({ id: 'V4', pitch: 'C5', x: 1025, y: 455, tier: 'lower', chamberIndex: 1, pressureContribution: 9, heatContribution: 11 })
      ];
      config.pipes = [
        { points: [{ x: 255, y: 405 }, { x: 255, y: 265 }, { x: 335, y: 265 }], valveIndex: 0 },
        { points: [{ x: 585, y: 455 }, { x: 430, y: 455 }, { x: 430, y: 350 }], valveIndex: 1 },
        { points: [{ x: 705, y: 405 }, { x: 705, y: 265 }, { x: 755, y: 265 }], valveIndex: 2 },
        { points: [{ x: 1025, y: 455 }, { x: 850, y: 455 }, { x: 850, y: 350 }], valveIndex: 3 }
      ];
    } else if (idx === 3) {
      // LEVEL 4: The Moving Mallets — swinging mechanical mallets + oscillating valve platforms + timed windows
      config.timeTarget = 100;
      config.theme = {
        bgTop: '#1d1020',
        bgMid: '#361b34',
        bgFloor: '#1a0e1b',
        stageGlow: 'rgba(255, 170, 43, 0.16)'
      };
      config.objectiveText =
        'The Moving Mallets: Dodge swinging mallets along the catwalk and trigger moving valves when their interaction window is open!';
      config.chambers = [
        AE.createChamber({
          index: 0,
          id: 'M1',
          name: 'Mallet Forge Left',
          x: 420,
          y: 235,
          initialPressure: 32,
          safeMin: 40,
          safeMax: 74,
          naturalDecayRate: 4.6,
          initialTemp: 84,
          targetTemp: 118,
          requiredCycles: 1,
          cycleDuration: 6.5
        }),
        AE.createChamber({
          index: 1,
          id: 'M2',
          name: 'Mallet Forge Right',
          x: 860,
          y: 235,
          initialPressure: 30,
          safeMin: 40,
          safeMax: 74,
          naturalDecayRate: 4.6,
          initialTemp: 84,
          targetTemp: 118,
          requiredCycles: 1,
          cycleDuration: 6.5
        })
      ];
      config.valves = [
        AE.createValve({ id: 'V1', pitch: 'C4', x: 250, y: 410, tier: 'upper', chamberIndex: 0, pressureContribution: 13, heatContribution: 14 }),
        AE.createValve({ id: 'V2', pitch: 'E4', x: 560, y: 445, tier: 'lower', chamberIndex: 0, pressureContribution: 11, heatContribution: 11 }),
        AE.createValve({ id: 'V3', pitch: 'G4', x: 720, y: 410, tier: 'upper', chamberIndex: 1, pressureContribution: 13, heatContribution: 14 }),
        AE.createValve({ id: 'V4', pitch: 'B4', x: 1030, y: 445, tier: 'lower', chamberIndex: 1, pressureContribution: 11, heatContribution: 11 })
      ];
      config.pipes = [
        { points: [{ x: 250, y: 410 }, { x: 250, y: 235 }, { x: 325, y: 235 }], valveIndex: 0 },
        { points: [{ x: 560, y: 445 }, { x: 420, y: 445 }, { x: 420, y: 320 }], valveIndex: 1 },
        { points: [{ x: 720, y: 410 }, { x: 720, y: 235 }, { x: 765, y: 235 }], valveIndex: 2 },
        { points: [{ x: 1030, y: 445 }, { x: 860, y: 445 }, { x: 860, y: 320 }], valveIndex: 3 }
      ];
      config.obstacleConfig = {
        mallets: [
          { anchorX: 430, anchorY: 315, length: 245, radius: 20, speed: 1.85, amplitude: 0.58, phase: 0, damage: 25 },
          { anchorX: 850, anchorY: 315, length: 245, radius: 20, speed: 1.95, amplitude: 0.58, phase: 2.1, damage: 25 }
        ],
        movingValves: [
          { valveIndex: 1, rangeX: 70, rangeY: 16, speed: 1.3, phase: 0.3, windowWidth: 0.78 },
          { valveIndex: 2, rangeX: 70, rangeY: 16, speed: 1.45, phase: 1.9, windowWidth: 0.78 }
        ]
      };
    } else if (idx === 4) {
      // LEVEL 5: Crystal on the Beam — fragile crystal payload + tilting balance beam
      config.timeTarget = 95;
      config.hasCrystal = true;
      config.theme = {
        bgTop: '#0d1b29',
        bgMid: '#182f46',
        bgFloor: '#111a26',
        stageGlow: 'rgba(66, 232, 245, 0.2)'
      };
      config.objectiveText =
        'Crystal on the Beam: Balance active left/right valves & operator position so the resonant crystal stays inside the green safe beam zone!';
      config.chambers = [
        AE.createChamber({
          index: 0,
          id: 'B1',
          name: 'Harmonic Balance Left',
          x: 340,
          y: 315,
          initialPressure: 32,
          safeMin: 40,
          safeMax: 74,
          naturalDecayRate: 4.5,
          initialTemp: 86,
          targetTemp: 118,
          requiredCycles: 1,
          cycleDuration: 7.0
        }),
        AE.createChamber({
          index: 1,
          id: 'B2',
          name: 'Harmonic Balance Right',
          x: 940,
          y: 315,
          initialPressure: 32,
          safeMin: 40,
          safeMax: 74,
          naturalDecayRate: 4.5,
          initialTemp: 86,
          targetTemp: 118,
          requiredCycles: 1,
          cycleDuration: 7.0
        })
      ];
      config.valves = [
        AE.createValve({ id: 'V1', pitch: 'C4', x: 200, y: 450, tier: 'upper', chamberIndex: 0, pressureContribution: 12, heatContribution: 13 }),
        AE.createValve({ id: 'V2', pitch: 'E4', x: 475, y: 450, tier: 'lower', chamberIndex: 0, pressureContribution: 10, heatContribution: 11 }),
        AE.createValve({ id: 'V3', pitch: 'G4', x: 805, y: 450, tier: 'lower', chamberIndex: 1, pressureContribution: 10, heatContribution: 11 }),
        AE.createValve({ id: 'V4', pitch: 'C5', x: 1080, y: 450, tier: 'upper', chamberIndex: 1, pressureContribution: 12, heatContribution: 13 })
      ];
      config.pipes = [
        { points: [{ x: 200, y: 450 }, { x: 200, y: 315 }, { x: 245, y: 315 }], valveIndex: 0 },
        { points: [{ x: 475, y: 450 }, { x: 340, y: 450 }, { x: 340, y: 400 }], valveIndex: 1 },
        { points: [{ x: 805, y: 450 }, { x: 940, y: 450 }, { x: 940, y: 400 }], valveIndex: 2 },
        { points: [{ x: 1080, y: 450 }, { x: 1080, y: 315 }, { x: 1035, y: 315 }], valveIndex: 3 },
        { points: [{ x: 435, y: 270 }, { x: 640, y: 210 }, { x: 845, y: 270 }], valveIndex: 1 }
      ];
      config.crystalConfig = {
        cx: 640,
        cy: 175,
        beamWidth: 340,
        steamTorque: 0.42,
        driftAmp: 0.14
      };
    } else if (idx === 5) {
      // LEVEL 6: Acoustic Interference — off-beat acoustic dampeners & musical timing patterns
      config.timeTarget = 105;
      config.theme = {
        bgTop: '#160d2b',
        bgMid: '#2a164a',
        bgFloor: '#150c24',
        stageGlow: 'rgba(255, 77, 90, 0.14)'
      };
      config.objectiveText =
        'Acoustic Interference: Watch the amber/red dampener gongs! Adjust valves before off-beat interference locks them temporarily.';
      config.chambers = [
        AE.createChamber({
          index: 0,
          id: 'R1',
          name: 'Acoustic Hall West',
          x: 410,
          y: 265,
          initialPressure: 36,
          safeMin: 40,
          safeMax: 75,
          naturalDecayRate: 4.6,
          initialTemp: 86,
          targetTemp: 118,
          requiredCycles: 2,
          cycleDuration: 5.5
        }),
        AE.createChamber({
          index: 1,
          id: 'R2',
          name: 'Acoustic Hall East',
          x: 870,
          y: 265,
          initialPressure: 36,
          safeMin: 40,
          safeMax: 75,
          naturalDecayRate: 4.6,
          initialTemp: 86,
          targetTemp: 118,
          requiredCycles: 2,
          cycleDuration: 5.5
        })
      ];
      config.valves = [
        AE.createValve({ id: 'V1', pitch: 'D4', x: 245, y: 405, tier: 'upper', chamberIndex: 0, pressureContribution: 12, heatContribution: 13 }),
        AE.createValve({ id: 'V2', pitch: 'F4', x: 560, y: 455, tier: 'lower', chamberIndex: 0, pressureContribution: 10, heatContribution: 11 }),
        AE.createValve({ id: 'V3', pitch: 'A4', x: 720, y: 405, tier: 'upper', chamberIndex: 1, pressureContribution: 12, heatContribution: 13 }),
        AE.createValve({ id: 'V4', pitch: 'D5', x: 1035, y: 455, tier: 'lower', chamberIndex: 1, pressureContribution: 10, heatContribution: 11 })
      ];
      config.pipes = [
        { points: [{ x: 245, y: 405 }, { x: 245, y: 265 }, { x: 315, y: 265 }], valveIndex: 0 },
        { points: [{ x: 560, y: 455 }, { x: 410, y: 455 }, { x: 410, y: 350 }], valveIndex: 1 },
        { points: [{ x: 720, y: 405 }, { x: 720, y: 265 }, { x: 775, y: 265 }], valveIndex: 2 },
        { points: [{ x: 1035, y: 455 }, { x: 870, y: 455 }, { x: 870, y: 350 }], valveIndex: 3 }
      ];
      config.dampenerConfig = {
        nodes: [
          { id: 'D1', x: 400, y: 525, targetValves: [0, 2], interval: 6.8, warnDuration: 1.4, activeDuration: 2.2, phaseOffset: 0.5 },
          { id: 'D2', x: 880, y: 525, targetValves: [1, 3], interval: 6.8, warnDuration: 1.4, activeDuration: 2.2, phaseOffset: 3.9 }
        ]
      };
    } else if (idx === 6) {
      // LEVEL 7: Three Node Orchestra — 3 interconnected autoclave nodes & shared steam manifold
      config.timeTarget = 120;
      config.theme = {
        bgTop: '#140f24',
        bgMid: '#291f44',
        bgFloor: '#181129',
        stageGlow: 'rgba(240, 185, 74, 0.18)'
      };
      config.objectiveText =
        'Three Node Orchestra: Synchronize 3 connected autoclave nodes! Watch the shared steam manifold so you do not starve all chambers.';
      config.chambers = [
        AE.createChamber({
          index: 0,
          id: 'N1',
          name: 'Bass Node',
          x: 245,
          y: 265,
          width: 175,
          initialPressure: 32,
          safeMin: 38,
          safeMax: 68,
          naturalDecayRate: 4.4,
          initialTemp: 84,
          targetTemp: 116,
          requiredCycles: 1,
          cycleDuration: 7.0
        }),
        AE.createChamber({
          index: 1,
          id: 'N2',
          name: 'Tenor Node',
          x: 640,
          y: 265,
          width: 175,
          initialPressure: 38,
          safeMin: 46,
          safeMax: 78,
          naturalDecayRate: 4.8,
          initialTemp: 84,
          targetTemp: 120,
          requiredCycles: 1,
          cycleDuration: 7.0
        }),
        AE.createChamber({
          index: 2,
          id: 'N3',
          name: 'Soprano Node',
          x: 1035,
          y: 265,
          width: 175,
          initialPressure: 30,
          safeMin: 42,
          safeMax: 72,
          naturalDecayRate: 4.5,
          initialTemp: 84,
          targetTemp: 118,
          requiredCycles: 1,
          cycleDuration: 7.0
        })
      ];
      config.valves = [
        AE.createValve({ id: 'V1', pitch: 'C4', x: 165, y: 425, tier: 'upper', chamberIndex: 0, pressureContribution: 11, heatContribution: 13 }),
        AE.createValve({ id: 'V2', pitch: 'E4', x: 325, y: 465, tier: 'lower', chamberIndex: 0, pressureContribution: 9, heatContribution: 11 }),
        AE.createValve({ id: 'V3', pitch: 'G4', x: 560, y: 425, tier: 'upper', chamberIndex: 1, pressureContribution: 12, heatContribution: 14 }),
        AE.createValve({ id: 'V4', pitch: 'A4', x: 720, y: 465, tier: 'lower', chamberIndex: 1, pressureContribution: 10, heatContribution: 12 }),
        AE.createValve({ id: 'V5', pitch: 'B4', x: 955, y: 425, tier: 'upper', chamberIndex: 2, pressureContribution: 11, heatContribution: 13 }),
        AE.createValve({ id: 'V6', pitch: 'D5', x: 1115, y: 465, tier: 'lower', chamberIndex: 2, pressureContribution: 9, heatContribution: 11 })
      ];
      config.pipes = [
        { points: [{ x: 165, y: 425 }, { x: 165, y: 350 }, { x: 245, y: 350 }], valveIndex: 0 },
        { points: [{ x: 325, y: 465 }, { x: 245, y: 465 }, { x: 245, y: 350 }], valveIndex: 1 },
        { points: [{ x: 560, y: 425 }, { x: 560, y: 350 }, { x: 640, y: 350 }], valveIndex: 2 },
        { points: [{ x: 720, y: 465 }, { x: 640, y: 465 }, { x: 640, y: 350 }], valveIndex: 3 },
        { points: [{ x: 955, y: 425 }, { x: 955, y: 350 }, { x: 1035, y: 350 }], valveIndex: 4 },
        { points: [{ x: 1115, y: 465 }, { x: 1035, y: 465 }, { x: 1035, y: 350 }], valveIndex: 5 },
        { points: [{ x: 332, y: 265 }, { x: 552, y: 265 }], valveIndex: 2 },
        { points: [{ x: 728, y: 265 }, { x: 948, y: 265 }], valveIndex: 4 }
      ];
      config.sharedManifoldConfig = {
        initialReserve: 100,
        regenRate: 14,
        drainPerActiveValve: 3.8,
        crossFlowRate: 0.14,
        links: [
          [0, 1],
          [1, 2]
        ]
      };
    } else if (idx === 7) {
      // LEVEL 8: The Rotating Pressure Vault — rotating platforms, moving steam pipes, pressure zones, crystal payload
      config.timeTarget = 125;
      config.hasCrystal = true;
      config.theme = {
        bgTop: '#191020',
        bgMid: '#351b30',
        bgFloor: '#180d17',
        stageGlow: 'rgba(255, 170, 43, 0.18)'
      };
      config.objectiveText =
        'The Rotating Pressure Vault: Trigger rotating valves in their lower window, dodge moving steam pipes, counter pressure surges, and balance the crystal!';
      config.chambers = [
        AE.createChamber({
          index: 0,
          id: 'VLT-L',
          name: 'Vault West',
          x: 280,
          y: 255,
          width: 180,
          initialPressure: 34,
          safeMin: 40,
          safeMax: 74,
          naturalDecayRate: 4.4,
          initialTemp: 88,
          targetTemp: 118,
          requiredCycles: 1,
          cycleDuration: 7.0
        }),
        AE.createChamber({
          index: 1,
          id: 'VLT-R',
          name: 'Vault East',
          x: 1000,
          y: 255,
          width: 180,
          initialPressure: 34,
          safeMin: 40,
          safeMax: 74,
          naturalDecayRate: 4.4,
          initialTemp: 88,
          targetTemp: 118,
          requiredCycles: 1,
          cycleDuration: 7.0
        })
      ];
      config.valves = [
        AE.createValve({ id: 'V1', pitch: 'D4', x: 280, y: 465, tier: 'upper', chamberIndex: 0, pressureContribution: 12, heatContribution: 13 }),
        AE.createValve({ id: 'V2', pitch: 'F4', x: 400, y: 465, tier: 'lower', chamberIndex: 0, pressureContribution: 10, heatContribution: 11 }),
        AE.createValve({ id: 'V3', pitch: 'A4', x: 880, y: 465, tier: 'lower', chamberIndex: 1, pressureContribution: 10, heatContribution: 11 }),
        AE.createValve({ id: 'V4', pitch: 'C5', x: 1000, y: 465, tier: 'upper', chamberIndex: 1, pressureContribution: 12, heatContribution: 13 })
      ];
      config.pipes = [
        { points: [{ x: 340, y: 430 }, { x: 280, y: 340 }], valveIndex: 0 },
        { points: [{ x: 940, y: 430 }, { x: 1000, y: 340 }], valveIndex: 2 }
      ];
      config.crystalConfig = {
        cx: 640,
        cy: 165,
        beamWidth: 310,
        steamTorque: 0.36,
        driftAmp: 0.16
      };
      config.obstacleConfig = {
        rotatingPlatforms: [
          { cx: 340, cy: 430, radius: 78, speed: 0.72, phase: 0, valveIndices: [0, 1] },
          { cx: 940, cy: 430, radius: 78, speed: -0.72, phase: 1.5, valveIndices: [2, 3] }
        ],
        movingPipes: [
          { x: 640, y: 445, width: 34, height: 140, rangeX: 170, speed: 1.35, phase: 0.4, damage: 20 }
        ],
        pressureZones: [
          { x: 280, y: 255, width: 230, chamberIndex: 0, period: 8.5, phase: 0, biasAmount: 6.5 },
          { x: 1000, y: 255, width: 230, chamberIndex: 1, period: 8.5, phase: 4.2, biasAmount: 6.5 }
        ]
      };
    } else if (idx === 8) {
      // LEVEL 9: The Perfect Resonance — 4 interconnected autoclave nodes, multiple pressure zones, acoustic dampeners, crystal, time limit
      config.timeTarget = 110;
      config.timeLimit = 150;
      config.hasCrystal = true;
      config.theme = {
        bgTop: '#110b22',
        bgMid: '#241846',
        bgFloor: '#140c24',
        stageGlow: 'rgba(66, 232, 245, 0.22)'
      };
      config.objectiveText =
        'The Perfect Resonance: Stabilize all 4 autoclave nodes within 150s while guarding the crystal and dodging off-beat dampeners!';
      config.chambers = [
        AE.createChamber({
          index: 0,
          id: 'Q1',
          name: 'Resonance Node I',
          x: 185,
          y: 285,
          width: 165,
          height: 155,
          initialPressure: 34,
          safeMin: 38,
          safeMax: 74,
          naturalDecayRate: 4.2,
          initialTemp: 88,
          targetTemp: 116,
          requiredCycles: 1,
          cycleDuration: 6.8
        }),
        AE.createChamber({
          index: 1,
          id: 'Q2',
          name: 'Resonance Node II',
          x: 475,
          y: 285,
          width: 165,
          height: 155,
          initialPressure: 36,
          safeMin: 40,
          safeMax: 76,
          naturalDecayRate: 4.4,
          initialTemp: 88,
          targetTemp: 118,
          requiredCycles: 1,
          cycleDuration: 6.8
        }),
        AE.createChamber({
          index: 2,
          id: 'Q3',
          name: 'Resonance Node III',
          x: 805,
          y: 285,
          width: 165,
          height: 155,
          initialPressure: 36,
          safeMin: 40,
          safeMax: 76,
          naturalDecayRate: 4.4,
          initialTemp: 88,
          targetTemp: 118,
          requiredCycles: 1,
          cycleDuration: 6.8
        }),
        AE.createChamber({
          index: 3,
          id: 'Q4',
          name: 'Resonance Node IV',
          x: 1095,
          y: 285,
          width: 165,
          height: 155,
          initialPressure: 34,
          safeMin: 38,
          safeMax: 74,
          naturalDecayRate: 4.2,
          initialTemp: 88,
          targetTemp: 116,
          requiredCycles: 1,
          cycleDuration: 6.8
        })
      ];
      config.valves = [
        AE.createValve({ id: 'V1', pitch: 'C4', x: 185, y: 425, tier: 'upper', chamberIndex: 0, pressureContribution: 14, heatContribution: 16 }),
        AE.createValve({ id: 'V2', pitch: 'E4', x: 475, y: 425, tier: 'upper', chamberIndex: 1, pressureContribution: 14, heatContribution: 16 }),
        AE.createValve({ id: 'V3', pitch: 'G4', x: 805, y: 425, tier: 'upper', chamberIndex: 2, pressureContribution: 14, heatContribution: 16 }),
        AE.createValve({ id: 'V4', pitch: 'B4', x: 1095, y: 425, tier: 'upper', chamberIndex: 3, pressureContribution: 14, heatContribution: 16 }),
        AE.createValve({ id: 'V5', pitch: 'D4', x: 330, y: 485, tier: 'lower', chamberIndex: 1, pressureContribution: 8, heatContribution: 10 }),
        AE.createValve({ id: 'V6', pitch: 'A4', x: 950, y: 485, tier: 'lower', chamberIndex: 2, pressureContribution: 8, heatContribution: 10 })
      ];
      config.pipes = [
        { points: [{ x: 185, y: 425 }, { x: 185, y: 365 }], valveIndex: 0 },
        { points: [{ x: 475, y: 425 }, { x: 475, y: 365 }], valveIndex: 1 },
        { points: [{ x: 805, y: 425 }, { x: 805, y: 365 }], valveIndex: 2 },
        { points: [{ x: 1095, y: 425 }, { x: 1095, y: 365 }], valveIndex: 3 },
        { points: [{ x: 268, y: 285 }, { x: 392, y: 285 }], valveIndex: 0 },
        { points: [{ x: 558, y: 285 }, { x: 722, y: 285 }], valveIndex: 1 },
        { points: [{ x: 888, y: 285 }, { x: 1012, y: 285 }], valveIndex: 2 }
      ];
      config.sharedManifoldConfig = {
        initialReserve: 100,
        regenRate: 16,
        drainPerActiveValve: 3.4,
        crossFlowRate: 0.12,
        links: [
          [0, 1],
          [1, 2],
          [2, 3]
        ]
      };
      config.crystalConfig = {
        cx: 640,
        cy: 152,
        beamWidth: 285,
        steamTorque: 0.22,
        driftAmp: 0.1
      };
      config.dampenerConfig = {
        nodes: [
          { id: 'D1', x: 330, y: 545, targetValves: [0, 2], interval: 7.4, warnDuration: 1.5, activeDuration: 2.0, phaseOffset: 0.8 },
          { id: 'D2', x: 950, y: 545, targetValves: [1, 3], interval: 7.4, warnDuration: 1.5, activeDuration: 2.0, phaseOffset: 4.5 }
        ]
      };
      config.obstacleConfig = {
        pressureZones: [
          { x: 185, y: 285, width: 195, chamberIndex: 0, period: 9.0, phase: 0, biasAmount: 5.5 },
          { x: 1095, y: 285, width: 195, chamberIndex: 3, period: 9.0, phase: 4.5, biasAmount: 5.5 }
        ]
      };
    } else if (idx === 9) {
      // LEVEL 10: Grand Autoclave Finale — all mechanics united in the Grand Marimba Chamber
      config.timeTarget = 145;
      config.timeLimit = 195;
      config.hasCrystal = true;
      config.theme = {
        bgTop: '#190b24',
        bgMid: '#37174b',
        bgFloor: '#180c21',
        stageGlow: 'rgba(255, 224, 138, 0.24)'
      };
      config.objectiveText =
        'Grand Autoclave Finale: Stabilize all 4 Grand Marimba chambers across multi-stage cycles while protecting the crystal and dodging hazards!';
      config.chambers = [
        AE.createChamber({
          index: 0,
          id: 'G1',
          name: 'Grand Bass',
          x: 180,
          y: 270,
          width: 162,
          height: 152,
          initialPressure: 36,
          safeMin: 40,
          safeMax: 74,
          pulseAmplitude: 4.5,
          pulseFrequency: 1.1,
          autoReleaseThreshold: 86,
          naturalDecayRate: 4.4,
          initialTemp: 90,
          targetTemp: 118,
          requiredCycles: 1,
          cycleDuration: 7.0
        }),
        AE.createChamber({
          index: 1,
          id: 'G2',
          name: 'Grand Tenor',
          x: 475,
          y: 270,
          width: 162,
          height: 152,
          initialPressure: 38,
          safeMin: 42,
          safeMax: 76,
          pulseAmplitude: 5.0,
          pulseFrequency: 1.25,
          autoReleaseThreshold: 86,
          naturalDecayRate: 4.5,
          initialTemp: 90,
          targetTemp: 120,
          requiredCycles: 2,
          cycleDuration: 5.5
        }),
        AE.createChamber({
          index: 2,
          id: 'G3',
          name: 'Grand Alto',
          x: 805,
          y: 270,
          width: 162,
          height: 152,
          initialPressure: 38,
          safeMin: 42,
          safeMax: 76,
          pulseAmplitude: 5.0,
          pulseFrequency: 1.25,
          autoReleaseThreshold: 86,
          naturalDecayRate: 4.5,
          initialTemp: 90,
          targetTemp: 120,
          requiredCycles: 2,
          cycleDuration: 5.5
        }),
        AE.createChamber({
          index: 3,
          id: 'G4',
          name: 'Grand Soprano',
          x: 1100,
          y: 270,
          width: 162,
          height: 152,
          initialPressure: 36,
          safeMin: 40,
          safeMax: 74,
          pulseAmplitude: 4.5,
          pulseFrequency: 1.1,
          autoReleaseThreshold: 86,
          naturalDecayRate: 4.4,
          initialTemp: 90,
          targetTemp: 118,
          requiredCycles: 1,
          cycleDuration: 7.0
        })
      ];
      config.valves = [
        AE.createValve({ id: 'V1', pitch: 'C4', x: 180, y: 420, tier: 'upper', chamberIndex: 0, pressureContribution: 14, heatContribution: 16 }),
        AE.createValve({ id: 'V2', pitch: 'E4', x: 475, y: 420, tier: 'upper', chamberIndex: 1, pressureContribution: 14, heatContribution: 16 }),
        AE.createValve({ id: 'V3', pitch: 'G4', x: 805, y: 420, tier: 'upper', chamberIndex: 2, pressureContribution: 14, heatContribution: 16 }),
        AE.createValve({ id: 'V4', pitch: 'C5', x: 1100, y: 420, tier: 'upper', chamberIndex: 3, pressureContribution: 14, heatContribution: 16 }),
        AE.createValve({ id: 'V5', pitch: 'F4', x: 325, y: 485, tier: 'lower', chamberIndex: 1, pressureContribution: 9, heatContribution: 11 }),
        AE.createValve({ id: 'V6', pitch: 'A4', x: 955, y: 485, tier: 'lower', chamberIndex: 2, pressureContribution: 9, heatContribution: 11 })
      ];
      config.pipes = [
        { points: [{ x: 180, y: 420 }, { x: 180, y: 348 }], valveIndex: 0 },
        { points: [{ x: 475, y: 420 }, { x: 475, y: 348 }], valveIndex: 1 },
        { points: [{ x: 805, y: 420 }, { x: 805, y: 348 }], valveIndex: 2 },
        { points: [{ x: 1100, y: 420 }, { x: 1100, y: 348 }], valveIndex: 3 },
        { points: [{ x: 262, y: 270 }, { x: 393, y: 270 }], valveIndex: 0 },
        { points: [{ x: 557, y: 270 }, { x: 723, y: 270 }], valveIndex: 1 },
        { points: [{ x: 887, y: 270 }, { x: 1018, y: 270 }], valveIndex: 2 }
      ];
      config.sharedManifoldConfig = {
        initialReserve: 100,
        regenRate: 17,
        drainPerActiveValve: 3.2,
        crossFlowRate: 0.14,
        links: [
          [0, 1],
          [1, 2],
          [2, 3]
        ]
      };
      config.crystalConfig = {
        cx: 640,
        cy: 148,
        beamWidth: 295,
        steamTorque: 0.17,
        driftAmp: 0.1
      };
      config.dampenerConfig = {
        nodes: [
          { id: 'D1', x: 325, y: 542, targetValves: [0, 3], interval: 7.2, warnDuration: 1.5, activeDuration: 2.0, phaseOffset: 0.4 },
          { id: 'D2', x: 955, y: 542, targetValves: [1, 2], interval: 7.2, warnDuration: 1.5, activeDuration: 2.0, phaseOffset: 4.0 }
        ]
      };
      config.obstacleConfig = {
        mallets: [
          { anchorX: 640, anchorY: 315, length: 245, radius: 19, speed: 1.9, amplitude: 0.52, phase: 0, damage: 22 }
        ],
        movingValves: [
          { valveIndex: 4, rangeX: 55, rangeY: 12, speed: 1.2, phase: 0.2, windowWidth: 0.8 },
          { valveIndex: 5, rangeX: 55, rangeY: 12, speed: 1.2, phase: 2.4, windowWidth: 0.8 }
        ],
        pressureZones: [
          { x: 475, y: 270, width: 190, chamberIndex: 1, period: 9.5, phase: 0, biasAmount: 5.5 },
          { x: 805, y: 270, width: 190, chamberIndex: 2, period: 9.5, phase: 4.7, biasAmount: 5.5 }
        ]
      };
    }

    return config;
  }

  MA.Levels = {
    getAll() {
      return LEVEL_CATALOG;
    },
    getMeta(index) {
      return LEVEL_CATALOG[index] || LEVEL_CATALOG[0];
    },
    buildLevel
  };
})(window);
