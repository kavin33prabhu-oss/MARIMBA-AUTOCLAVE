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

  MA.Levels = {
    getAll() {
      return LEVEL_CATALOG;
    },
    getMeta(index) {
      return LEVEL_CATALOG[index] || LEVEL_CATALOG[0];
    }
  };
})(window);
