// Screenshot staging for Starlight Expedition.
// ?shot=start   — title screen over the live system
// ?shot=orbit   — mid-flight near Kavor, log already has discoveries
// ?shot=scan    — scanning Thistledown, data panel and scan ring visible
// ?shot=haul    — victory screen after a completed expedition
// Each shot is deterministic: fixed seed, fixed ship state, frozen time.
import { CONFIG as C } from './config.js';
import { addLog, setFlash } from './world.js';

export function stageShot(game, shot) {
  const w = game.world;
  const s = game.ship;
  if (shot === 'start') {
    game.state = 'title';
    game.time = 0.52; // pulse of the launch prompt near full brightness
    return;
  }

  if (shot === 'orbit') {
    const kavor = w.planets.find((p) => p.name === 'Kavor');
    const thistle = w.planets.find((p) => p.name === 'Thistledown');
    thistle.surveyed = true;
    game.state = 'playing';
    game.time = 742;
    s.x = kavor.x + 260; s.y = kavor.y - 190;
    s.vx = -40; s.vy = 55; s.angle = Math.PI * 0.75;
    s.fuel = 72; s.hull = 94;
    s.cargo = { ore: 26, ice: 12, crystal: 4, relic: 1 };
    s.credits = 26 * C.oreValue + 12 * C.iceValue + 4 * C.crystalValue + C.relicValue;
    game.target = { x: kavor.x, y: kavor.y, label: kavor.name, r: kavor.size + 30 };
    game.log = [];
    game.logSeq = 0;
    addLog(game, 'RELIC recovered at Ancient Monolith! A black slab that drinks starlight.', 'relic');
    addLog(game, 'Surveyed Thistledown — Ocean world. One endless ocean under a thin sky.', 'good');
    addLog(game, 'Landed on Aurelia: +40 ore, +5 ice, +0 crystal.', 'good');
    addLog(game, 'Expedition launched from Beacon Alpha. Survey all 7 worlds, recover 3 relics, return home.', 'info');
    setFlash(game, 'SURVEY COMPLETE — THISTLEDOWN', 0.01);
    game.flash = null;
    return;
  }

  if (shot === 'scan') {
    const thistle = w.planets.find((p) => p.name === 'Thistledown');
    const aurelia = w.planets.find((p) => p.name === 'Aurelia');
    aurelia.surveyed = true;
    game.state = 'scanning';
    game.time = 318;
    s.x = thistle.x + thistle.size + 120; s.y = thistle.y - 60;
    s.vx = 0; s.vy = 0; s.angle = Math.PI;
    s.fuel = 81; s.hull = 100;
    s.cargo = { ore: 40, ice: 5, crystal: 0, relic: 0 };
    s.credits = 40 * C.oreValue + 5 * C.iceValue;
    game.scan = { target: thistle, kind: 'planet', progress: 0.62 };
    game.log = [];
    game.logSeq = 0;
    addLog(game, 'Surveyed Aurelia — Desert world. Dune seas of rust-red sand hide veins of heavy ore.', 'good');
    addLog(game, 'Landed on Aurelia: +40 ore, +5 ice, +0 crystal.', 'good');
    addLog(game, 'Expedition launched from Beacon Alpha. Survey all 7 worlds, recover 3 relics, return home.', 'info');
    return;
  }

  if (shot === 'haul') {
    const relicSites = w.anomalies.filter((a) => a.relic);
    for (const a of relicSites) { a.scanned = true; a.found = true; }
    for (const p of w.planets) p.surveyed = true;
    game.state = 'victory';
    game.time = 1847.6; // keeps the 30:47 display; "Press R" pulse near full brightness
    s.x = w.beacon.x + 40; s.y = w.beacon.y + 30;
    s.vx = 0; s.vy = 0; s.angle = -Math.PI / 2;
    s.fuel = 34; s.hull = 88;
    s.cargo = { ore: 168, ice: 133, crystal: 44, relic: 3 };
    s.credits = 168 * C.oreValue + 133 * C.iceValue + 44 * C.crystalValue + 3 * C.relicValue;
    game.finalScore = s.credits + 1500 - Math.floor(game.time);
    game.log = [];
    game.logSeq = 0;
    addLog(game, 'Expedition complete — manifest delivered to Beacon Alpha.', 'relic');
    addLog(game, 'RELIC recovered at Star Chart Fragment! A chart of systems no one has named.', 'relic');
    addLog(game, 'RELIC recovered at Derelict Ark! A generation ship, dark for centuries.', 'relic');
    addLog(game, 'Surveyed Voss Prime — Barren world. Dead rock, sharp shadows, and crystal seams.', 'good');
    return;
  }

  // Unknown shot: fall back to the title screen.
  game.state = 'title';
  game.time = 1.6;
}
