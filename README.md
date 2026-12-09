# MARIMBA AUTOCLAVE (Project G1607)

A complete 2D HTML5 Canvas adventure, puzzle, timing, and physics game set inside mysterious percussion amphitheaters.

---

## Project Overview

In **Marimba Autoclave**, you operate networks of musical steam autoclaves across five percussion worlds and ten progressive levels. By toggling mallet-pitch steam valves, venting excess pressure, regulating chamber temperatures, balancing fragile resonant crystals, timing inputs around off-beat acoustic dampeners, and avoiding mechanical hazards, you must sterilize all sealed trays and restore the Grand Marimba.

---

## Gameplay Description

Each amphitheater presents a unique autoclave network configuration:

1. **Observe** the autoclave chambers, safe green pressure bands, target temperatures, and active hazards.
2. **Activate** mallet-pitch steam valves to heat chambers and build steam pressure.
3. **Stabilize** pressure inside each chamber's green safe range while temperature meets or exceeds the sterilization target.
4. **Vent** excess steam with `Q` or by clicking the chamber's `VENT [Q]` cap to avoid critical pressure rupture or overheating.
5. **Adapt** to pressure pulses, swinging mallets, moving valve windows, tilting crystal balance beams, acoustic dampeners, shared steam manifolds, and rotating pressure vaults.
6. **Complete** all sterilization cycles to earn a performance rank (`S` through `D`) and unlock the next level.

---

## Key Features

- **10 Distinct Playable Levels** across 5 themed worlds, each introducing unique layouts, mechanics, and challenges.
- **Custom 2D HTML5 Canvas Rendering** with responsive 16:9 scaling, DPR crispness, animated marimba resonator bars, brass pipes with animated steam flow, pressure dial gauges, steam particles, and level transition effects.
- **Responsive Dual Input** supporting full keyboard navigation (`WASD` / Arrows / `SPACE` / `E` / `Q` / `ESC` / `R`) and direct mouse interaction.
- **Physics & Systems Architecture**:
  - Steam valve cooldowns and availability windows
  - Pressure simulation with safe zones, natural bleed, auto-relief, and critical grace timers
  - Temperature heating/cooling & overheat warnings
  - Gated sterilization cycle progress
  - Gravity-driven tilting crystal balance beam physics
  - Off-beat acoustic dampeners with visual & audio telegraphs
  - Shared steam manifold equalization for 3- and 4-node networks
  - Swinging mallets, rotating platforms, moving steam pipes, and pressure surge zones
- **Procedural Web Audio Synthesizer** generating pitched marimba valve chimes, menu music, amphitheater ambience, steam hisses, warnings, and fanfares with zero external audio dependencies and independent Master/Music/SFX volume controls.
- **Persistent Progression** via browser `localStorage` saving unlocked levels, best scores, highest ranks, best times, and audio settings.

---

## The 10 Playable Levels

### World 1: The Introductory Amphitheater
1. **First Steam Symphony** *(Very Easy)* — Learn valve activation and safe pressure control across two nodes and two steam valves to sterilize one sealed tray.
2. **Twin Chamber Rhythm** *(Easy)* — Manage two connected chambers sequentially (`C1` then `C2`) across upper and lower valves without overheating.

### World 2: The Pressure Gallery
3. **Pressure Pulse** *(Easy to Moderate)* — Counteract surging pressure waves and automatic relief thresholds across three sterilization cycles.
4. **The Moving Mallets** *(Moderate)* — Dodge swinging mechanical mallets along the catwalk while activating moving valves inside their safe interaction windows.

### World 3: The Crystal Balance Hall
5. **Crystal on the Beam** *(Moderate)* — Balance a fragile resonant crystal atop a tilting steam beam by coordinating left/right valves and operator counterweight.
6. **Acoustic Interference** *(Moderate to Hard)* — Read amber/red dampener gong telegraphs and adjust valves before off-beat interference locks them temporarily.

### World 4: The Mechanical Storm
7. **Three Node Orchestra** *(Hard)* — Synchronize three interconnected autoclave nodes sharing a central steam manifold reserve.
8. **The Rotating Pressure Vault** *(Hard)* — Trigger valves mounted on rotating platforms, dodge moving steam jets, survive pressure surge zones, and balance the crystal payload.

### World 5: The Grand Marimba Chamber
9. **The Perfect Resonance** *(Very Hard)* — Stabilize four interconnected autoclave nodes under a strict timer while managing pressure zones, dampeners, and crystal balance.
10. **Grand Autoclave Finale** *(Final Challenge)* — Combine every mechanic in a multi-stage four-node synchronization finale to restore the Grand Marimba (`"THE GRAND MARIMBA IS RESTORED!"`).

---

## Controls

### Keyboard
- `A` / `Left Arrow`: Move operator left (also counterweights crystal beam)
- `D` / `Right Arrow`: Move operator right
- `W` / `Up Arrow`: Target upper-tier mechanisms
- `S` / `Down Arrow`: Target lower-tier mechanisms
- `SPACE` / `E`: Activate selected steam valve
- `Q`: Release excess steam from nearest/selected chamber
- `ESC`: Pause / Resume game
- `R`: Restart current level

### Mouse
- **Left Click Valve**: Select and toggle steam valve
- **Left Click `VENT [Q]`**: Release steam pressure on that chamber
- **Left Click Chamber**: Select chamber node
- **Left Click UI Buttons**: Navigate menus, settings, and pause/victory screens

---

## Installation & Running Locally

No build tools, bundlers, or package installations are required.

### Option 1: Direct Browser Launch
1. Clone or download the repository.
2. Open `index.html` directly in a modern desktop web browser (Chrome, Edge, or Firefox).

### Option 2: Local HTTP Server
Serve the project folder with any static server, for example:
```bash
npx serve .
# or
python -m http.server 8080
```
Then open `http://localhost:8080` in your browser.

---

## Technical Architecture

```text
MARIMBA-AUTOCLAVE/
|-- index.html                 # Entry document & script manifest
|-- style.css                  # Responsive UI, HUD, and theme styling
|-- README.md                  # Project documentation
|-- .gitignore                 # Git ignore rules
|-- src/
|   |-- main.js                # Application bootstrapper
|   |-- game.js                # Main loop, fixed-timestep integration & level lifecycle
|   |-- gameState.js           # Finite state machine (Menu, Playing, Paused, Victory, etc.)
|   |-- input.js               # Keyboard & logical-coordinate mouse input manager
|   |-- renderer.js            # 2D Canvas rendering engine & amphitheater visuals
|   |-- physics.js             # Clamping, fixed-timestep stepper & steam particle system
|   |-- collision.js           # Circle-circle, circle-rect, and point-rect hit testing
|   |-- audio.js               # Procedural Web Audio API synthesizer & volume mixing
|   |-- ui.js                  # Menus, HUD, Level Select, Pause, Settings, Victory/Loss screens
|   |-- levels.js              # Catalog & unique configurations for all 10 playable levels
|   |-- progression.js         # localStorage save/load for unlocks, ranks, scores, settings
|   |-- scoring.js             # Points, bonuses, penalties & S/A/B/C/D rank calculator
|   |-- autoclave.js           # Valve, Chamber & Operator entity factories and interaction logic
|   |-- pressureSystem.js      # Chamber pressure simulation, auto-relief & shared manifold
|   |-- temperatureSystem.js   # Heating, cooling & overheating failure simulation
|   |-- sterilization.js       # Multi-cycle tray progress & sequential lock enforcement
|   |-- crystalBalance.js      # Tilting beam torque & gravity-based crystal balance physics
|   |-- acousticDampener.js    # Rhythmic dampener intervals & valve lock telegraphs
|   |-- obstacles.js           # Swinging mallets, moving valves, rotating platforms, steam pipes
|-- assets/
|   |-- images/                # Reserved for optional image assets (custom Canvas art used)
|   |-- audio/                 # Reserved for optional audio assets (procedural Web Audio used)
|-- tests/
    |-- testRunner.html        # Browser-based automated test runner
    |-- gameTests.js           # State, scoring, progression & UI integration tests
    |-- mechanicsTests.js      # Valve, pressure, temp, sterilization, crystal, dampener & collision tests
    |-- levelTests.js          # All 10 levels uniqueness & full playable simulation tests
```

---

## Scoring System

### Bonuses
- **Successful Sterilization Cycle:** `+500` pts
- **Maintaining Perfect Pressure:** `+150` pts
- **Crystal Balance Bonus:** `+200` pts (when crystal level completed with no warnings)
- **No Damage Bonus:** `+250` pts
- **Within Time Target:** `+150` pts
- **First-Try (No Restart) Bonus:** `+100` pts

### Penalties (score never drops below `0`)
- **Pressure Instability Warning:** `-50` pts
- **Crystal Balance Warning:** `-25` pts
- **Mechanical Collision:** `-75` pts
- **Restarting Level:** Omits the `+100` First-Try completion bonus

### Performance Ranks
Calculated deterministically from final score ratio vs. level cycle baseline and total penalties: **S**, **A**, **B**, **C**, or **D**.

---

## Development Roadmap & 20 Git Milestones

1. `feat: initialize Marimba Autoclave project`
2. `feat: implement canvas rendering engine`
3. `feat: add game state and input management`
4. `feat: build main menu and navigation system`
5. `feat: implement interactive steam valve mechanics`
6. `feat: add autoclave pressure simulation`
7. `feat: implement temperature and sterilization systems`
8. `feat: add scoring and level completion systems`
9. `feat: develop introductory levels one and two`
10. `feat: develop pressure gallery levels three and four`
11. `feat: add crystal balance physics and level five`
12. `feat: implement acoustic interference and level six`
13. `feat: add multi-node systems and level seven`
14. `feat: implement rotating hazards and level eight`
15. `feat: develop advanced four-node level nine`
16. `feat: complete final level and grand finale`
17. `feat: polish visuals and gameplay animations`
18. `feat: add audio system and polish game interface`
19. `test: verify all levels and fix gameplay issues`
20. `release: finalize Marimba Autoclave game`

---

## Testing Instructions

Open `tests/testRunner.html` in a desktop web browser (directly via `file://` or via local HTTP server). The runner executes:
- **Game & UI Tests** (`tests/gameTests.js`)
- **Core Mechanics Tests** (`tests/mechanicsTests.js`)
- **10-Level Playability & Uniqueness Simulations** (`tests/levelTests.js`)

---

## Credits & Licensing

- **Project:** Marimba Autoclave (G1607)
- **Visuals & Audio:** 100% original procedural HTML5 Canvas graphics and Web Audio API synthesis. No third-party copyrighted sprites, fonts, or audio files are used.
