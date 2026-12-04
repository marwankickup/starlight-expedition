// Starlight Expedition — the star system, the ship, and the rules of the expedition.
// Everything here is original: invented names, invented places, invented physics tuning.
import { CONFIG as C } from './config.js';
import { mulberry32, pick, range, clamp, dist, angleTo, angleDiff } from './random.js';

const PLANET_DEFS = [
  { name: 'Aurelia',   type: 'Desert world',   color: '#d9a05b', atmo: '#e8c07a', size: 52, ore: 40, ice: 5,  crystal: 0,  blurb: 'Dune seas of rust-red sand hide veins of heavy ore.' },
  { name: 'Thistledown', type: 'Ocean world',  color: '#3f8fd2', atmo: '#7fc4f0', size: 58, ore: 10, ice: 25, crystal: 0,  blurb: 'One endless ocean under a thin sky. Icebergs drift like slow ships.' },
  { name: 'Kavor',     type: 'Volcanic world', color: '#c94f2e', atmo: '#f08a4a', size: 46, ore: 55, ice: 0,  crystal: 12, blurb: 'Lava rivers crack the crust. Crystals grow in the cooling flows.' },
  { name: 'Nyx-3',     type: 'Ice world',      color: '#bcd8ea', atmo: '#dff0fa', size: 44, ore: 8,  ice: 60, crystal: 0,  blurb: 'A frozen mirror. Water-ice here is worth more than gold back home.' },
  { name: 'Brindle',   type: 'Jungle world',   color: '#4f9e57', atmo: '#8fd694', size: 60, ore: 15, ice: 10, crystal: 8,  blurb: 'Spore forests glow at night. Something old hums beneath the canopy.' },
  { name: 'Icemere',   type: 'Ringed giant',   color: '#c9a86a', atmo: '#e8d5a0', size: 84, ore: 20, ice: 35, crystal: 6,  blurb: 'A gas giant wearing a ring of shattered moons. Rich, and hard to land on.' },
  { name: 'Voss Prime', type: 'Barren world',  color: '#8a8f98', atmo: '#b9bec7', size: 40, ore: 30, ice: 8,  crystal: 18, blurb: 'Dead rock, sharp shadows, and crystal seams no survey ever mapped.' },
];

const ANOMALY_DEFS = [
  { name: 'Signal Echo',          relic: false, hint: 'A repeating pulse, older than the beacon network.' },
  { name: 'Ancient Monolith',     relic: true,  hint: 'A black slab that drinks starlight. It is warm to the touch.' },
  { name: 'Derelict Ark',         relic: true,  hint: 'A generation ship, dark for centuries. Its vault is still sealed.' },
  { name: 'Void Bloom',           relic: false, hint: 'A flower of frozen light, blooming where nothing should grow.' },
  { name: 'Star Chart Fragment',  relic: true,  hint: 'A chart of systems no one has named. It points further out.' },
];

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const planets = PLANET_DEFS.map((def, i) => {
    const orbitR = 520 + i * 330 + range(rng, -40, 40);
    const angle = range(rng, 0, Math.PI * 2);
    return {
      ...def,
      orbitR,
      angle,
      orbitSpeed: (0.02 + rng() * 0.02) * (rng() < 0.5 ? 1 : -1) * (520 / orbitR),
      x: Math.cos(angle) * orbitR,
      y: Math.sin(angle) * orbitR,
      surveyed: false,
      landed: false,
      resourcesLeft: { ore: def.ore, ice: def.ice, crystal: def.crystal },
    };
  });

  const stations = [
    { name: 'Halcyon Depot', orbitR: 900, angle: range(rng, 0, Math.PI * 2), orbitSpeed: 0.012, x: 0, y: 0, kind: 'depot' },
    { name: 'Wayfarer Rest', orbitR: 2150, angle: range(rng, 0, Math.PI * 2), orbitSpeed: -0.008, x: 0, y: 0, kind: 'depot' },
  ];
  for (const s of stations) {
    s.x = Math.cos(s.angle) * s.orbitR;
    s.y = Math.sin(s.angle) * s.orbitR;
  }

  const anomalies = ANOMALY_DEFS.map((def) => {
    const a = range(rng, 0, Math.PI * 2);
    const r = range(rng, 700, C.worldRadius - 250);
    return { ...def, x: Math.cos(a) * r, y: Math.sin(a) * r, scanned: false, found: false };
  });

  const asteroids = [];
  for (let i = 0; i < 70; i++) {
    const belt = rng() < 0.6;
    const a = range(rng, 0, Math.PI * 2);
    const r = belt ? range(rng, 1500, 1750) : range(rng, 500, C.worldRadius - 200);
    asteroids.push({
      x: Math.cos(a) * r, y: Math.sin(a) * r,
      vx: range(rng, -12, 12), vy: range(rng, -12, 12),
      size: range(rng, 8, 26), rot: range(rng, 0, Math.PI * 2),
      rotSpeed: range(rng, -0.4, 0.4), seed: rng(),
    });
  }

  // Pre-rendered starfield: three parallax layers, seeded so every run looks the same.
  const starLayers = [];
  for (let layer = 0; layer < 3; layer++) {
    const stars = [];
    const n = [260, 170, 90][layer];
    for (let i = 0; i < n; i++) {
      stars.push({
        x: range(rng, 0, C.viewW), y: range(rng, 0, C.viewH),
        r: range(rng, 0.4, 1.1 + layer * 0.5),
        tw: range(rng, 0, Math.PI * 2),
        hue: pick(rng, ['#ffffff', '#cfe0ff', '#ffe9c4', '#ffb3a0']),
      });
    }
    starLayers.push(stars);
  }

  return {
    seed,
    star: { x: 0, y: 0, radius: C.starRadius, name: 'Solara' },
    planets, stations, anomalies, asteroids, starLayers,
    beacon: { x: 640, y: -260, name: 'Beacon Alpha' },
  };
}

export function createGame(seed) {
  const world = createWorld(seed);
  return {
    world,
    state: 'title', // title | playing | scanning | landing | docked | victory | gameover
    time: 0,
    ship: {
      x: world.beacon.x, y: world.beacon.y + 120,
      vx: 0, vy: 0, angle: -Math.PI / 2,
      fuel: C.fuelMax, hull: C.hullMax,
      cargo: { ore: 0, ice: 0, crystal: 0, relic: 0 },
      credits: 0,
      thrusting: false, braking: false,
    },
    scan: null,      // { target, progress }
    land: null,      // { target, progress }
    dockedAt: null,
    target: null,    // autopilot destination {x, y, label}
    log: [],
    logSeq: 0,
    message: null,   // { text, until }
    flash: null,     // { text, until } big centre message
    particles: [],
    events: [],      // one-frame event flags consumed by audio
    stats: { surveyed: 0, landed: 0, scanned: 0, asteroidsHit: 0 },
    endReason: '',
    finalScore: 0,
  };
}

export function addLog(game, text, kind = 'info') {
  game.logSeq += 1;
  game.log.unshift({ id: game.logSeq, t: game.time, text, kind });
  if (game.log.length > 9) game.log.length = 9;
}

export function setMessage(game, text, seconds = 3) {
  game.message = { text, until: game.time + seconds };
}

export function setFlash(game, text, seconds = 2.2) {
  game.flash = { text, until: game.time + seconds };
}

export function scoreOf(game) {
  const c = game.ship.cargo;
  return c.ore * C.oreValue + c.ice * C.iceValue + c.crystal * C.crystalValue
    + c.relic * C.relicValue + Math.max(0, Math.round(1200 - game.time)) * 0;
}

function spawnParticles(game, x, y, n, color, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    game.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 0.5 + Math.random() * 0.5, maxLife: 1, color, size: 1 + Math.random() * 2.5,
    });
  }
}

export function nearestPlanet(game) {
  const s = game.ship;
  let best = null, bestD = Infinity;
  for (const p of game.world.planets) {
    const d = dist(s.x, s.y, p.x, p.y) - p.size;
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, edgeDist: bestD };
}

export function nearestAnomaly(game) {
  const s = game.ship;
  let best = null, bestD = Infinity;
  for (const a of game.world.anomalies) {
    const d = dist(s.x, s.y, a.x, a.y);
    if (d < bestD) { bestD = d; best = a; }
  }
  return { anomaly: best, dist: bestD };
}

export function nearestStation(game) {
  const s = game.ship;
  let best = null, bestD = Infinity;
  for (const st of game.world.stations) {
    const d = dist(s.x, s.y, st.x, st.y);
    if (d < bestD) { bestD = d; best = st; }
  }
  return { station: best, dist: bestD };
}

function manifestComplete(game) {
  const relics = game.ship.cargo.relic >= C.relicsToWin;
  const surveyed = game.world.planets.every((p) => p.surveyed);
  return relics && surveyed;
}

export function update(game, input, dt) {
  const ship = game.ship;
  const w = game.world;
  game.events.length = 0;
  if (game.state !== 'playing' && game.state !== 'scanning' && game.state !== 'landing' && game.state !== 'docked') {
    return;
  }
  game.time += dt;

  // Orbit the planets, stations and anomalies drift slowly with their orbits.
  for (const p of w.planets) {
    p.angle += p.orbitSpeed * dt;
    p.x = Math.cos(p.angle) * p.orbitR;
    p.y = Math.sin(p.angle) * p.orbitR;
  }
  for (const st of w.stations) {
    st.angle += st.orbitSpeed * dt;
    st.x = Math.cos(st.angle) * st.orbitR;
    st.y = Math.sin(st.angle) * st.orbitR;
  }
  for (const a of w.asteroids) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.rotSpeed * dt;
    if (Math.abs(a.x) > C.worldRadius || Math.abs(a.y) > C.worldRadius) {
      a.x = -a.x * 0.9; a.y = -a.y * 0.9;
    }
  }

  const docked = game.state === 'docked';
  const busy = game.state === 'scanning' || game.state === 'landing';

  // ---- steering ----
  ship.thrusting = false; ship.braking = false;
  if (!busy && !docked) {
    let turn = 0;
    if (input.left) turn -= 1;
    if (input.right) turn += 1;
    if (game.target) {
      const want = angleTo(ship.x, ship.y, game.target.x, game.target.y);
      const diff = angleDiff(ship.angle, want);
      turn = clamp(diff * 2.2, -1, 1);
      const d = dist(ship.x, ship.y, game.target.x, game.target.y);
      const speed = Math.hypot(ship.vx, ship.vy);
      if (d < 90 || (d < 260 && speed > 120)) {
        // Arrive: brake instead of thrusting.
        ship.braking = true;
        if (d < 60) game.target = null;
      } else if (Math.abs(diff) < 0.7) {
        ship.thrusting = true;
      }
    }
    if (turn !== 0) ship.angle += turn * C.turnRate * dt;
    if (input.up) ship.thrusting = true;
    if (input.down || input.brake) ship.braking = true;

    if (ship.thrusting && ship.fuel > 0) {
      ship.vx += Math.cos(ship.angle) * C.thrustAccel * dt;
      ship.vy += Math.sin(ship.angle) * C.thrustAccel * dt;
      ship.fuel = Math.max(0, ship.fuel - C.fuelBurnThrust * dt);
      game.events.push('thrust');
    }
    if (ship.braking) {
      const sp = Math.hypot(ship.vx, ship.vy);
      if (sp > 1) {
        const f = Math.max(0, 1 - 2.4 * dt);
        ship.vx *= f; ship.vy *= f;
        ship.fuel = Math.max(0, ship.fuel - C.fuelBurnBrake * dt);
      }
    }
  }

  // Drag and speed cap.
  const dragF = Math.max(0, 1 - C.drag * dt);
  ship.vx *= dragF; ship.vy *= dragF;
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > C.maxSpeed) {
    ship.vx = (ship.vx / sp) * C.maxSpeed;
    ship.vy = (ship.vy / sp) * C.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const dc = Math.hypot(ship.x, ship.y);
  if (dc > C.worldRadius) {
    ship.x = (ship.x / dc) * C.worldRadius;
    ship.y = (ship.y / dc) * C.worldRadius;
    ship.vx *= -0.4; ship.vy *= -0.4;
    setMessage(game, 'Edge of the charted system — turning back.');
  }

  // Exhaust particles.
  if (ship.thrusting) {
    const bx = ship.x - Math.cos(ship.angle) * 16;
    const by = ship.y - Math.sin(ship.angle) * 16;
    game.particles.push({
      x: bx, y: by,
      vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 30,
      vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 30,
      life: 0.35, maxLife: 0.35, color: '#ffb347', size: 2,
    });
  }

  // ---- sun heat ----
  const sunD = dist(ship.x, ship.y, 0, 0);
  if (sunD < C.sunHeatRadius + C.starRadius) {
    ship.hull = Math.max(0, ship.hull - C.sunHeatDps * dt);
    game.events.push('heat');
    if (Math.random() < dt * 2) setMessage(game, 'Warning: hull temperature critical near Solara!');
  }

  // ---- asteroid collisions ----
  for (const a of w.asteroids) {
    const d = dist(ship.x, ship.y, a.x, a.y);
    if (d < a.size + 12) {
      ship.hull = Math.max(0, ship.hull - C.asteroidDamage);
      game.stats.asteroidsHit += 1;
      game.events.push('hit');
      spawnParticles(game, ship.x, ship.y, 14, '#ff6b4a', 160);
      // Bounce away and push the rock aside.
      const nx = (ship.x - a.x) / (d || 1), ny = (ship.y - a.y) / (d || 1);
      ship.vx = nx * 220; ship.vy = ny * 220;
      ship.x = a.x + nx * (a.size + 14);
      ship.y = a.y + ny * (a.size + 14);
      setFlash(game, 'HULL IMPACT — asteroid strike!');
      break;
    }
  }

  // ---- docking at a fuel depot ----
  const { station, dist: stD } = nearestStation(game);
  if (station && stD < 70 && !busy) {
    if (game.state !== 'docked') {
      game.state = 'docked';
      game.dockedAt = station;
      game.events.push('dock');
      addLog(game, `Docked at ${station.name}. Refuelling…`, 'good');
      setMessage(game, `${station.name}: fuel tanks refilling. Press any key to undock.`);
    }
  }
  if (game.state === 'docked') {
    ship.fuel = Math.min(C.fuelMax, ship.fuel + C.depotRefuelRate * dt);
    ship.vx = 0; ship.vy = 0;
    ship.x = station.x + Math.cos(station.angle + Math.PI / 2) * 44;
    ship.y = station.y + Math.sin(station.angle + Math.PI / 2) * 44;
    if (ship.fuel >= C.fuelMax && game.dockedAt) {
      setMessage(game, `${station.name}: tanks full. Press any key to undock.`);
    }
    if (input.anyKey) {
      game.state = 'playing';
      game.dockedAt = null;
      game.events.push('undock');
      setMessage(game, 'Undocked. Expedition continues.');
    }
    return;
  }

  // ---- scanning ----
  const { planet, edgeDist } = nearestPlanet(game);
  const { anomaly, dist: anD } = nearestAnomaly(game);
  if (input.scan && !game.scan && !game.land) {
    if (planet && edgeDist < C.scanRange && !planet.surveyed) {
      game.state = 'scanning';
      game.scan = { target: planet, kind: 'planet', progress: 0 };
      game.events.push('scanStart');
    } else if (anomaly && anD < C.scanRange && !anomaly.scanned) {
      game.state = 'scanning';
      game.scan = { target: anomaly, kind: 'anomaly', progress: 0 };
      game.events.push('scanStart');
    } else if (planet && edgeDist < C.scanRange && planet.surveyed) {
      setMessage(game, `${planet.name} is already surveyed. Fly on, explorer.`);
    } else {
      setMessage(game, 'Nothing in scan range. Fly closer to a planet or an anomaly.');
    }
  }
  if (game.state === 'scanning' && game.scan) {
    game.scan.progress += dt / C.scanTime;
    ship.fuel = Math.max(0, ship.fuel - (C.scanCost / C.scanTime) * dt);
    if (game.scan.progress >= 1) {
      const t = game.scan.target;
      if (game.scan.kind === 'planet') {
        t.surveyed = true;
        game.stats.surveyed += 1;
        game.events.push('scanDone');
        addLog(game, `Surveyed ${t.name} — ${t.type}. ${t.blurb}`, 'good');
        setFlash(game, `SURVEY COMPLETE — ${t.name.toUpperCase()}`);
      } else {
        t.scanned = true;
        game.stats.scanned += 1;
        game.events.push('scanDone');
        if (t.relic) {
          t.found = true;
          ship.cargo.relic += 1;
          ship.credits += C.relicValue;
          addLog(game, `RELIC recovered at ${t.name}! ${t.hint}`, 'relic');
          setFlash(game, '✦ RELIC RECOVERED ✦');
        } else {
          addLog(game, `Anomaly logged: ${t.name}. ${t.hint}`, 'info');
          setFlash(game, `ANOMALY LOGGED — ${t.name.toUpperCase()}`);
        }
      }
      game.scan = null;
      game.state = 'playing';
    }
  }

  // ---- landing ----
  if (input.land && !game.scan && !game.land) {
    if (planet && edgeDist < C.landRange) {
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed < C.landMaxSpeed) {
        game.state = 'landing';
        game.land = { target: planet, progress: 0 };
        game.events.push('landStart');
      } else {
        setMessage(game, `Too fast to land on ${planet.name} — brake first (Space).`);
      }
    } else {
      setMessage(game, 'No planet close enough to land on.');
    }
  }
  if (game.state === 'landing' && game.land) {
    game.land.progress += dt / C.landTime;
    ship.vx *= Math.max(0, 1 - 3 * dt);
    ship.vy *= Math.max(0, 1 - 3 * dt);
    if (game.land.progress >= 1) {
      const t = game.land.target;
      const got = t.resourcesLeft;
      const ore = got.ore, ice = got.ice, crystal = got.crystal;
      ship.cargo.ore += ore; ship.cargo.ice += ice; ship.cargo.crystal += crystal;
      ship.credits += ore * C.oreValue + ice * C.iceValue + crystal * C.crystalValue;
      t.resourcesLeft = { ore: 0, ice: 0, crystal: 0 };
      t.landed = true;
      game.stats.landed += 1;
      game.events.push('landDone');
      spawnParticles(game, ship.x, ship.y, 24, '#7fe0a8', 120);
      addLog(game, `Landed on ${t.name}: +${ore} ore, +${ice} ice, +${crystal} crystal.`, 'good');
      setFlash(game, `SURFACE HAUL — ${t.name.toUpperCase()}`);
      // A landed planet refuels a little from its own ice.
      if (ice > 0) ship.fuel = Math.min(C.fuelMax, ship.fuel + 18);
      game.land = null;
      game.state = 'playing';
    }
  }

  // ---- victory: manifest complete, return to the beacon ----
  if (manifestComplete(game)) {
    const bD = dist(ship.x, ship.y, w.beacon.x, w.beacon.y);
    if (bD < 120) {
      game.state = 'victory';
      game.endAt = game.time;
      game.finalScore = scoreOf(game) + Math.max(0, 1500 - Math.floor(game.time)) ;
      game.events.push('victory');
      addLog(game, 'Expedition complete — manifest delivered to Beacon Alpha.', 'relic');
    } else if (!game.message || game.time > game.message.until) {
      setMessage(game, 'Manifest complete! Return to Beacon Alpha to finish the expedition.');
    }
  }

  // ---- defeat ----
  if (ship.hull <= 0) {
    game.state = 'gameover';
    game.endAt = game.time;
    game.endReason = 'Your ship broke apart among the asteroids.';
    game.events.push('gameover');
  } else if (ship.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 8 && game.state === 'playing') {
    game.state = 'gameover';
    game.endAt = game.time;
    game.endReason = 'Out of fuel, adrift in the dark between worlds.';
    game.events.push('gameover');
  }

  // Particles age.
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.life <= 0) game.particles.splice(i, 1);
  }
  if (game.particles.length > 400) game.particles.length = 400;
}

export function startExpedition(game) {
  game.state = 'playing';
  game.time = 0;
  game.log = [];
  game.logSeq = 0;
  addLog(game, 'Expedition launched from Beacon Alpha. Survey all 7 worlds, recover 3 relics, return home.', 'info');
  setMessage(game, 'Fly with W A S D or arrows. Click a planet to autopilot. E scans, L lands.');
}
