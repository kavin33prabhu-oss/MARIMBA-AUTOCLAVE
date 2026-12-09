(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const LEVEL_CATALOG = [
    {
      number: 1,
      world: 'World 1: The Introductory Amphitheater',
      name: 'First Steam Symphony',
      difficulty: 'Very Easy',
      description: 'Learn valve activation and safe pressure control to sterilize your first sealed tray.'
    },
    {
      number: 2,
      world: 'World 1: The Introductory Amphitheater',
      name: 'Twin Chamber Rhythm',
      difficulty: 'Easy',
      description: 'Manage two connected chambers sequentially without overheating either autoclave.'
    },
    {
      number: 3,
      world: 'World 2: The Pressure Gallery',
      name: 'Pressure Pulse',
      difficulty: 'Easy to Moderate',
      description: 'Counteract rising pressure pulses and release excess steam across three sterilization stages.'
    },
    {
      number: 4,
      world: 'World 2: The Pressure Gallery',
      name: 'The Moving Mallets',
      difficulty: 'Moderate',
      description: 'Time your activations on shifting valve platforms while dodging swinging mechanical mallets.'
    },
    {
      number: 5,
      world: 'World 3: The Crystal Balance Hall',
      name: 'Crystal on the Beam',
      difficulty: 'Moderate',
      description: 'Balance a fragile resonant crystal atop a tilting steam beam during sterilization.'
    },
    {
      number: 6,
      world: 'World 3: The Crystal Balance Hall',
      name: 'Acoustic Interference',
      difficulty: 'Moderate to Hard',
      description: 'Read rhythmic visual cues and navigate off-beat acoustic dampeners that lock valves.'
    },
    {
      number: 7,
      world: 'World 4: The Mechanical Storm',
      name: 'Three Node Orchestra',
      difficulty: 'Hard',
      description: 'Synchronize three interconnected autoclave nodes sharing a central steam manifold.'
    },
    {
      number: 8,
      world: 'World 4: The Mechanical Storm',
      name: 'The Rotating Pressure Vault',
      difficulty: 'Hard',
      description: 'Brave rotating platforms, moving steam pipes, pressure zones, and a fragile crystal payload.'
    },
    {
      number: 9,
      world: 'World 5: The Grand Marimba Chamber',
      name: 'The Perfect Resonance',
      difficulty: 'Very Hard',
      description: 'Master a four-node network with shifting pressure zones and complex dampener rhythms.'
    },
    {
      number: 10,
      world: 'World 5: The Grand Marimba Chamber',
      name: 'Grand Autoclave Finale',
      difficulty: 'Final Challenge',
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
