// Starlight Expedition — game loop, camera, autopilot clicks, and screenshot staging.
import { CONFIG as C } from './config.js';
import { createGame, update, startExpedition, addLog, setMessage, setFlash } from './world.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { clamp, dist } from './random.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const seed = parseInt(params.get('seed') || '7', 10) || 7;
const shot = params.get('shot') || '';

const game = createGame(seed);
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();

// Small debug/test handle (read-only inspection of live state).
window.__starlight = { game };

const cam = { x: game.ship.x - C.viewW / 2, y: game.ship.y - C.viewH / 2 };
let shotMode = false;
let frozenTime = 0;

if (shot) {
  shotMode = true;
  stageShot(game, shot);
  frozenTime = game.time;
}

function pickTarget(wx, wy) {
  // Clicking near a planet, station, anomaly or the beacon sets an autopilot target.
  const w = game.world;
  const candidates = [
    ...w.planets.map((p) => ({ x: p.x, y: p.y, label: p.name, r: p.size + 30 })),
    ...w.stations.map((s) => ({ x: s.x, y: s.y, label: s.name, r: 60 })),
    ...w.anomalies.map((a) => ({ x: a.x, y: a.y, label: a.name, r: 50 })),
    { x: w.beacon.x, y: w.beacon.y, label: w.beacon.name, r: 70 },
  ];
  let best = null, bestD = Infinity;
  for (const c of candidates) {
    const d = dist(wx, wy, c.x, c.y);
    if (d < c.r + 60 && d < bestD) { bestD = d; best = c; }
  }
  if (best) {
    game.target = best;
    setMessage(game, `Autopilot set: ${best.label}.`);
  } else {
    game.target = { x: wx, y: wy, label: 'waypoint', r: 0 };
    setMessage(game, 'Autopilot set: waypoint.');
  }
}

let last = performance.now();
let acc = 0;

function frame(now) {
  const rawDt = Math.min(0.05, (now - last) / 1000);
  last = now;

  const clicked = input.poll();
  if (input.muteToggle) {
    const m = audio.toggleMute();
    setMessage(game, m ? 'Sound muted.' : 'Sound on.');
    input.muteToggle = false;
  }

  if (!shotMode) {
    if (game.state === 'title') {
      game.time += rawDt;
      if (input.anyKey || clicked) {
        audio.unlock();
        startExpedition(game);
      }
    } else if (game.state === 'victory' || game.state === 'gameover') {
      game.time += rawDt;
      if (input.anyKey || clicked) {
        // Restart a fresh expedition on R or any key after a short beat.
        if (game.time > (game.endAt || 0) + 1.2) location.reload();
      }
    } else if (!input.paused) {
      if (clicked) {
        audio.unlock();
        const wx = input.mouse.clickX + cam.x;
        const wy = input.mouse.clickY + cam.y;
        pickTarget(wx, wy);
      }
      acc += rawDt;
      const step = 1 / 60;
      let n = 0;
      while (acc >= step && n < 5) {
        update(game, input, step);
        acc -= step;
        n += 1;
      }
      // Audio events from this frame.
      for (const ev of game.events) audio.play(ev);
      audio.setThrust(game.ship.thrusting && game.state === 'playing');
    } else {
      audio.setThrust(false);
    }
  }

  // Camera follows the ship smoothly.
  const tx = game.ship.x - C.viewW / 2;
  const ty = game.ship.y - C.viewH / 2;
  cam.x += (tx - cam.x) * Math.min(1, rawDt * 4);
  cam.y += (ty - cam.y) * Math.min(1, rawDt * 4);
  if (shotMode) {
    cam.x = tx; cam.y = ty;
  }

  renderer.render(game, cam, shotMode ? frozenTime : game.time);
  if (!shotMode) requestAnimationFrame(frame);
}

if (shotMode) {
  // One deterministic frame: camera snapped, time frozen, no loop.
  cam.x = game.ship.x - C.viewW / 2;
  cam.y = game.ship.y - C.viewH / 2;
  renderer.render(game, cam, frozenTime);
  document.title = `Starlight Expedition — shot ${shot}`;
} else {
  requestAnimationFrame(frame);
}
