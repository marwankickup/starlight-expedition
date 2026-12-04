// Starlight Expedition — everything drawn on one canvas, no images, no assets.
// The look is hand-tuned gradients, glows and shapes: a painterly deep-space map.
import { CONFIG as C } from './config.js';
import { mulberry32, clamp, dist, fmtTime } from './random.js';

function makeNebula(seed) {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const cv = document.createElement('canvas');
  cv.width = C.viewW; cv.height = C.viewH;
  const g = cv.getContext('2d');
  const bg = g.createLinearGradient(0, 0, C.viewW, C.viewH);
  bg.addColorStop(0, '#050914');
  bg.addColorStop(0.5, '#0a1030');
  bg.addColorStop(1, '#04060f');
  g.fillStyle = bg;
  g.fillRect(0, 0, C.viewW, C.viewH);
  const blobs = [
    ['#1b2f6e', 0.55], ['#3d1b5e', 0.45], ['#0e4a52', 0.5], ['#5e1b2e', 0.35], ['#233d7a', 0.4],
  ];
  for (const [color, alpha] of blobs) {
    const x = rng() * C.viewW, y = rng() * C.viewH, r = 180 + rng() * 260;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color + Math.round(alpha * 255).toString(16).padStart(2, '0'));
    grad.addColorStop(1, color + '00');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return cv;
}

function planetGradient(ctx, x, y, r, color, atmo) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, color);
  g.addColorStop(1, '#0a0a18');
  return g;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let nebula = null;
  let nebulaSeed = -1;

  function ensureNebula(seed) {
    if (nebulaSeed !== seed) {
      nebula = makeNebula(seed);
      nebulaSeed = seed;
    }
  }

  function drawBackground(game, cam, t) {
    ensureNebula(game.world.seed);
    ctx.drawImage(nebula, 0, 0);
    // Parallax starfield.
    const layers = game.world.starLayers;
    for (let l = 0; l < layers.length; l++) {
      const f = 0.25 + l * 0.25;
      for (const s of layers[l]) {
        let x = (s.x - cam.x * f) % C.viewW;
        let y = (s.y - cam.y * f) % C.viewH;
        if (x < 0) x += C.viewW;
        if (y < 0) y += C.viewH;
        const tw = 0.55 + 0.45 * Math.sin(t * 1.5 + s.tw);
        ctx.globalAlpha = tw;
        ctx.fillStyle = s.hue;
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawOrbitPaths(game, cam) {
    ctx.save();
    ctx.strokeStyle = 'rgba(140, 170, 255, 0.10)';
    ctx.lineWidth = 1;
    for (const p of game.world.planets) {
      ctx.beginPath();
      ctx.arc(-cam.x, -cam.y, p.orbitR, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 200, 120, 0.07)';
    ctx.beginPath();
    ctx.arc(-cam.x, -cam.y, 1625, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawStar(game, cam) {
    const s = game.world.star;
    const x = s.x - cam.x, y = s.y - cam.y;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, s.radius * 3.2);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0.55)');
    glow.addColorStop(0.35, 'rgba(255, 160, 60, 0.22)');
    glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, s.radius * 3.2, 0, Math.PI * 2);
    ctx.fill();
    const body = ctx.createRadialGradient(x - 30, y - 35, 10, x, y, s.radius);
    body.addColorStop(0, '#fff7d6');
    body.addColorStop(0.5, '#ffd166');
    body.addColorStop(1, '#ff7a1a');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, s.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 200, 0.9)';
    ctx.font = '600 15px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SOLARA', x, y + s.radius + 24);
  }

  function drawPlanet(game, cam, p, t) {
    const x = p.x - cam.x, y = p.y - cam.y;
    // Atmosphere.
    const atmo = ctx.createRadialGradient(x, y, p.size * 0.9, x, y, p.size * 1.45);
    atmo.addColorStop(0, p.atmo + '55');
    atmo.addColorStop(1, p.atmo + '00');
    ctx.fillStyle = atmo;
    ctx.beginPath();
    ctx.arc(x, y, p.size * 1.45, 0, Math.PI * 2);
    ctx.fill();
    // Body with surface detail.
    ctx.fillStyle = planetGradient(ctx, x, y, p.size, p.color, p.atmo);
    ctx.beginPath();
    ctx.arc(x, y, p.size, 0, Math.PI * 2);
    ctx.fill();
    const rng = mulberry32(p.size * 7919 + 13);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, p.size, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.beginPath();
      ctx.ellipse(x + (rng() - 0.5) * p.size * 1.4, y + (rng() - 0.5) * p.size * 1.4,
        p.size * (0.2 + rng() * 0.35), p.size * (0.12 + rng() * 0.2), rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Night side shading.
    const shade = ctx.createLinearGradient(x - p.size, y - p.size, x + p.size, y + p.size);
    shade.addColorStop(0, 'rgba(255,255,255,0.10)');
    shade.addColorStop(0.6, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = shade;
    ctx.fillRect(x - p.size, y - p.size, p.size * 2, p.size * 2);
    ctx.restore();
    // Ring for the ringed giant.
    if (p.name === 'Icemere') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.42);
      ctx.strokeStyle = 'rgba(232, 213, 160, 0.55)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.7, p.size * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(232, 213, 160, 0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.95, p.size * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // Surveyed marker.
    if (p.surveyed) {
      ctx.strokeStyle = '#7fe0a8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, p.size + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#7fe0a8';
      ctx.font = '700 12px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓ SURVEYED', x, y - p.size - 16);
    }
    ctx.fillStyle = '#e8f0ff';
    ctx.font = '600 14px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.name.toUpperCase(), x, y + p.size + 24);
    ctx.fillStyle = 'rgba(200, 215, 255, 0.65)';
    ctx.font = '12px "Segoe UI", Arial, sans-serif';
    ctx.fillText(p.type, x, y + p.size + 41);
  }

  function drawStation(game, cam, st) {
    const x = st.x - cam.x, y = st.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(game.time * 0.4) * 0.1);
    ctx.fillStyle = '#2a3550';
    ctx.strokeStyle = '#9fc4ff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(-26, -10, 52, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3f5a8a';
    ctx.beginPath();
    ctx.rect(-40, -4, 14, 8);
    ctx.rect(26, -4, 14, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Docking ring.
    ctx.strokeStyle = 'rgba(127, 224, 168, 0.6)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(x, y, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#cfe3ff';
    ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(st.name.toUpperCase(), x, y + 72);
    ctx.fillStyle = '#7fe0a8';
    ctx.font = '12px "Segoe UI", Arial, sans-serif';
    ctx.fillText('FUEL DEPOT — dock to refuel', x, y + 89);
  }

  function drawAnomaly(game, cam, a, t) {
    const x = a.x - cam.x, y = a.y - cam.y;
    const pulse = 0.6 + 0.4 * Math.sin(t * 2.2 + a.x);
    const col = a.found ? '#7fe0a8' : a.scanned ? '#9fc4ff' : '#e08aff';
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 46 * pulse + 20);
    glow.addColorStop(0, col + '66');
    glow.addColorStop(1, col + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 18 + 4 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 26, y); ctx.lineTo(x - 12, y);
    ctx.moveTo(x + 12, y); ctx.lineTo(x + 26, y);
    ctx.moveTo(x, y - 26); ctx.lineTo(x, y - 12);
    ctx.moveTo(x, y + 12); ctx.lineTo(x, y + 26);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0e6ff';
    ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    const label = a.scanned ? (a.found ? '✓ ' + a.name.toUpperCase() : a.name.toUpperCase()) : '? ANOMALY';
    ctx.fillText(label, x, y + 44);
  }

  function drawAsteroid(game, cam, a) {
    const x = a.x - cam.x, y = a.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a.rot);
    ctx.fillStyle = '#6b6258';
    ctx.strokeStyle = '#8d8478';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const rng = mulberry32(Math.floor(a.seed * 1e6));
    const n = 8;
    for (let i = 0; i <= n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const rr = a.size * (0.75 + rng() * 0.4);
      const px = Math.cos(ang) * rr, py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(-a.size * 0.25, -a.size * 0.2, a.size * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBeacon(game, cam, t) {
    const b = game.world.beacon;
    const x = b.x - cam.x, y = b.y - cam.y;
    const pulse = 0.6 + 0.4 * Math.sin(t * 3);
    ctx.strokeStyle = `rgba(255, 209, 102, ${0.5 + 0.4 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 30 + 6 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BEACON ALPHA — HOME', x, y + 52);
  }

  function drawShip(game, cam) {
    const s = game.ship;
    const x = s.x - cam.x, y = s.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(s.angle);
    // Engine flame.
    if (s.thrusting) {
      const fl = 16 + Math.random() * 10;
      const fg = ctx.createLinearGradient(-12, 0, -12 - fl, 0);
      fg.addColorStop(0, 'rgba(255, 200, 80, 0.95)');
      fg.addColorStop(1, 'rgba(255, 90, 30, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-12, -6);
      ctx.lineTo(-12 - fl, 0);
      ctx.lineTo(-12, 6);
      ctx.closePath();
      ctx.fill();
    }
    // Hull.
    const hg = ctx.createLinearGradient(-14, 0, 18, 0);
    hg.addColorStop(0, '#8fa8d8');
    hg.addColorStop(0.5, '#dfe9ff');
    hg.addColorStop(1, '#5a74a8');
    ctx.fillStyle = hg;
    ctx.strokeStyle = '#2c3d63';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-14, -5);
    ctx.lineTo(-14, 5);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cockpit.
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Scan ring.
    if (game.state === 'scanning' && game.scan) {
      const p = game.scan.progress;
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 26 + p * 90, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#67e8f9';
      ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`SCANNING… ${Math.floor(p * 100)}%`, x, y - 34);
    }
    // Landing progress.
    if (game.state === 'landing' && game.land) {
      ctx.fillStyle = '#7fe0a8';
      ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`LANDING… ${Math.floor(game.land.progress * 100)}%`, x, y - 34);
    }
    // Autopilot target marker.
    if (game.target) {
      const tx = game.target.x - cam.x, ty = game.target.y - cam.y;
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx, ty, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(tx - 20, ty); ctx.lineTo(tx - 8, ty);
      ctx.moveTo(tx + 8, ty); ctx.lineTo(tx + 20, ty);
      ctx.moveTo(tx, ty - 20); ctx.lineTo(tx, ty - 8);
      ctx.moveTo(tx, ty + 8); ctx.lineTo(tx, ty + 20);
      ctx.stroke();
    }
  }

  function drawParticles(game, cam) {
    for (const p of game.particles) {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function bar(x, y, w, h, frac, fill, label) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    ctx.fillStyle = '#eaf2ff';
    ctx.font = '700 11px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 6, y + h - 4);
  }

  function drawHUD(game) {
    const s = game.ship;
    const w = game.world;
    // Top bar.
    ctx.fillStyle = 'rgba(4, 8, 20, 0.72)';
    ctx.fillRect(0, 0, C.viewW, 64);
    ctx.strokeStyle = 'rgba(140, 170, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, 64.5); ctx.lineTo(C.viewW, 64.5);
    ctx.stroke();
    bar(16, 14, 200, 18, s.fuel / C.fuelMax, s.fuel < 25 ? '#ff7a4d' : '#ffb347', `FUEL ${Math.round(s.fuel)}`);
    bar(16, 38, 200, 18, s.hull / C.hullMax, s.hull < 30 ? '#ff5a5a' : '#7fe0a8', `HULL ${Math.round(s.hull)}`);
    // Cargo.
    ctx.fillStyle = '#eaf2ff';
    ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    const cargo = `⛏ ${s.cargo.ore} ore   ❄ ${s.cargo.ice} ice   ◆ ${s.cargo.crystal} crystal   ✦ ${s.cargo.relic}/3 relics`;
    ctx.fillText(cargo, 240, 26);
    ctx.fillStyle = '#ffd166';
    ctx.font = '700 16px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`◈ ${s.credits} credits`, 240, 48);
    // Manifest + timer.
    const surveyed = w.planets.filter((p) => p.surveyed).length;
    ctx.fillStyle = '#cfe3ff';
    ctx.font = '600 14px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`MANIFEST  ${surveyed}/7 surveyed · ${s.cargo.relic}/3 relics`, C.viewW - 240, 26);
    ctx.fillText(`TIME ${fmtTime(game.time)}`, C.viewW - 240, 48);
    // Minimap.
    const mm = { x: C.viewW - 216, y: 76, w: 200, h: 200 };
    const scale = mm.w / (C.worldRadius * 2);
    ctx.fillStyle = 'rgba(4, 8, 20, 0.66)';
    ctx.fillRect(mm.x, mm.y, mm.w, mm.h);
    ctx.strokeStyle = 'rgba(140, 170, 255, 0.4)';
    ctx.strokeRect(mm.x + 0.5, mm.y + 0.5, mm.w, mm.h);
    const toMm = (wx, wy) => [mm.x + (wx + C.worldRadius) * scale, mm.y + (wy + C.worldRadius) * scale];
    ctx.fillStyle = '#ffd166';
    let [sx, sy] = toMm(0, 0);
    ctx.beginPath(); ctx.arc(sx, sy, 4, 0, Math.PI * 2); ctx.fill();
    for (const p of w.planets) {
      const [px, py] = toMm(p.x, p.y);
      ctx.fillStyle = p.surveyed ? '#7fe0a8' : p.color;
      ctx.beginPath(); ctx.arc(px, py, p.surveyed ? 4 : 3, 0, Math.PI * 2); ctx.fill();
    }
    for (const a of w.anomalies) {
      const [ax, ay] = toMm(a.x, a.y);
      ctx.fillStyle = a.found ? '#7fe0a8' : '#e08aff';
      ctx.beginPath(); ctx.arc(ax, ay, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    for (const st of w.stations) {
      const [tx, ty] = toMm(st.x, st.y);
      ctx.fillStyle = '#9fc4ff';
      ctx.fillRect(tx - 2, ty - 2, 4, 4);
    }
    const [bx, by] = toMm(w.beacon.x, w.beacon.y);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(bx - 3, by - 3, 6, 6);
    const [hx, hy] = toMm(s.x, s.y);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(hx, hy, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(hx, hy, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(207, 227, 255, 0.8)';
    ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SYSTEM MAP', mm.x, mm.y + mm.h + 14);
    // Discovery log (right side, under the map).
    const lx = C.viewW - 216, ly = 300;
    ctx.fillStyle = 'rgba(4, 8, 20, 0.66)';
    ctx.fillRect(lx, ly, 200, 236);
    ctx.strokeStyle = 'rgba(140, 170, 255, 0.4)';
    ctx.strokeRect(lx + 0.5, ly + 0.5, 200, 236);
    ctx.fillStyle = '#ffd166';
    ctx.font = '700 12px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('— DISCOVERY LOG —', lx + 10, ly + 18);
    ctx.font = '12px "Segoe UI", Arial, sans-serif';
    let yy = ly + 38;
    const entries = game.log.slice(0, 8);
    if (entries.length === 0) {
      ctx.fillStyle = 'rgba(207, 227, 255, 0.6)';
      ctx.fillText('No discoveries yet.', lx + 10, yy);
      ctx.fillText('Fly to a planet and', lx + 10, yy + 16);
      ctx.fillText('press E to scan it.', lx + 10, yy + 32);
    }
    for (const e of entries) {
      ctx.fillStyle = e.kind === 'relic' ? '#ffd166' : e.kind === 'good' ? '#7fe0a8' : '#cfe3ff';
      wrapText(e.text, lx + 10, yy, 180, 15, 3);
      yy += Math.min(3, Math.ceil(e.text.length / 34)) * 15 + 6;
      if (yy > ly + 226) break;
    }
    // Bottom hint bar.
    ctx.fillStyle = 'rgba(4, 8, 20, 0.6)';
    ctx.fillRect(0, C.viewH - 30, C.viewW, 30);
    ctx.fillStyle = 'rgba(207, 227, 255, 0.85)';
    ctx.font = '13px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('W A S D / arrows — thrust & steer      ·      Click a planet — autopilot      ·      E — scan      ·      L — land      ·      Space — brake      ·      P — pause      ·      M — mute', C.viewW / 2, C.viewH - 10);
    // Transient message.
    if (game.message && game.time < game.message.until) {
      ctx.fillStyle = 'rgba(4, 8, 20, 0.78)';
      const tw = ctx.measureText(game.message.text).width + 32;
      ctx.fillRect((C.viewW - tw) / 2, 78, tw, 30);
      ctx.strokeStyle = 'rgba(140, 170, 255, 0.4)';
      ctx.strokeRect((C.viewW - tw) / 2 + 0.5, 78.5, tw, 30);
      ctx.fillStyle = '#eaf2ff';
      ctx.font = '600 14px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(game.message.text, C.viewW / 2, 98);
    }
    // Flash.
    if (game.flash && game.time < game.flash.until) {
      const a = clamp((game.flash.until - game.time) / 0.6, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#ffd166';
      ctx.font = '700 30px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(game.flash.text, C.viewW / 2, 190);
      ctx.globalAlpha = 1;
    }
  }

  function wrapText(text, x, y, maxW, lh, maxLines) {
    const words = text.split(' ');
    let line = '';
    let lines = 0;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y + lines * lh);
        lines += 1;
        line = word;
        if (lines >= maxLines) return;
      } else {
        line = test;
      }
    }
    if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lh);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(4, 8, 20, 0.82)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(140, 170, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  }

  function drawTitle(game) {
    ctx.fillStyle = 'rgba(2, 4, 12, 0.45)';
    ctx.fillRect(0, 0, C.viewW, C.viewH);
    panel(290, 96, 700, 470);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
    ctx.fillText('— A SPACE EXPLORATION GAME —', C.viewW / 2, 138);
    ctx.fillStyle = '#f2f6ff';
    ctx.font = '700 58px "Segoe UI", Arial, sans-serif';
    ctx.fillText('STARLIGHT', C.viewW / 2, 202);
    ctx.fillText('EXPEDITION', C.viewW / 2, 264);
    ctx.fillStyle = '#9fc4ff';
    ctx.font = '16px "Segoe UI", Arial, sans-serif';
    ctx.fillText('Seven worlds orbit the star Solara. Three relics sleep in the dark.', C.viewW / 2, 300);
    ctx.fillText('Survey them all, bring the relics home, and finish the manifest.', C.viewW / 2, 324);
    ctx.fillStyle = '#eaf2ff';
    ctx.font = '600 15px "Segoe UI", Arial, sans-serif';
    const lines = [
      'W A S D or arrows — thrust and steer (fuel burns while you thrust)',
      'Click any planet, station or anomaly — autopilot flies you there',
      'E — scan a world or anomaly up close ·  L — land and harvest its cargo',
      'Dock at a fuel depot to refuel ·  Avoid asteroids and the heat of Solara',
      'Finish the manifest, then return to Beacon Alpha to win.',
    ];
    lines.forEach((l, i) => ctx.fillText(l, C.viewW / 2, 362 + i * 26));
    const pulse = 0.65 + 0.35 * Math.sin(game.time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffd166';
    ctx.font = '700 22px "Segoe UI", Arial, sans-serif';
    ctx.fillText('— CLICK OR PRESS ANY KEY TO LAUNCH —', C.viewW / 2, 528);
    ctx.globalAlpha = 1;
  }

  function drawEnd(game, victory) {
    ctx.fillStyle = 'rgba(2, 4, 12, 0.6)';
    ctx.fillRect(0, 0, C.viewW, C.viewH);
    panel(340, 150, 600, 380);
    ctx.textAlign = 'center';
    if (victory) {
      ctx.fillStyle = '#ffd166';
      ctx.font = '700 44px "Segoe UI", Arial, sans-serif';
      ctx.fillText('EXPEDITION COMPLETE', C.viewW / 2, 226);
      ctx.fillStyle = '#7fe0a8';
      ctx.font = '600 17px "Segoe UI", Arial, sans-serif';
      ctx.fillText('All seven worlds surveyed. Three relics brought home.', C.viewW / 2, 262);
    } else {
      ctx.fillStyle = '#ff7a6b';
      ctx.font = '700 44px "Segoe UI", Arial, sans-serif';
      ctx.fillText('EXPEDITION LOST', C.viewW / 2, 226);
      ctx.fillStyle = '#eaf2ff';
      ctx.font = '600 17px "Segoe UI", Arial, sans-serif';
      ctx.fillText(game.endReason, C.viewW / 2, 262);
    }
    const s = game.ship;
    ctx.fillStyle = '#eaf2ff';
    ctx.font = '600 16px "Segoe UI", Arial, sans-serif';
    const rows = [
      `Time in the field: ${fmtTime(game.time)}`,
      `Worlds surveyed: ${game.world.planets.filter((p) => p.surveyed).length} / 7`,
      `Relics recovered: ${s.cargo.relic} / 3`,
      `Cargo: ${s.cargo.ore} ore · ${s.cargo.ice} ice · ${s.cargo.crystal} crystal`,
      `Asteroid strikes: ${game.stats.asteroidsHit}`,
    ];
    rows.forEach((r, i) => ctx.fillText(r, C.viewW / 2, 306 + i * 28));
    ctx.fillStyle = '#ffd166';
    ctx.font = '700 24px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`FINAL SCORE  ${victory ? game.finalScore : scoreOf(game)}`, C.viewW / 2, 462);
    const pulse = 0.65 + 0.35 * Math.sin(game.time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#eaf2ff';
    ctx.font = '700 18px "Segoe UI", Arial, sans-serif';
    ctx.fillText('Press R to fly again', C.viewW / 2, 502);
    ctx.globalAlpha = 1;
  }

  function scoreOf(game) {
    const c = game.ship.cargo;
    return c.ore * C.oreValue + c.ice * C.iceValue + c.crystal * C.crystalValue + c.relic * C.relicValue;
  }

  return {
    render(game, cam, t) {
      ctx.clearRect(0, 0, C.viewW, C.viewH);
      drawBackground(game, cam, t);
      if (game.state === 'title') {
        // Title shows the system drifting behind the panel.
        const cx = cam.x, cy = cam.y;
        drawOrbitPaths(game, { x: cx, y: cy });
        drawStar(game, cam);
        for (const p of game.world.planets) drawPlanet(game, cam, p, t);
        drawTitle(game);
        return;
      }
      drawOrbitPaths(game, cam);
      drawStar(game, cam);
      drawBeacon(game, cam, t);
      for (const st of game.world.stations) drawStation(game, cam, st);
      for (const a of game.world.anomalies) drawAnomaly(game, cam, a, t);
      for (const a of game.world.asteroids) drawAsteroid(game, cam, a);
      for (const p of game.world.planets) drawPlanet(game, cam, p, t);
      drawParticles(game, cam);
      drawShip(game, cam);
      drawHUD(game);
      if (game.state === 'victory') drawEnd(game, true);
      else if (game.state === 'gameover') drawEnd(game, false);
      if (game.paused) {
        ctx.fillStyle = 'rgba(2, 4, 12, 0.55)';
        ctx.fillRect(0, 0, C.viewW, C.viewH);
        ctx.fillStyle = '#eaf2ff';
        ctx.font = '700 40px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', C.viewW / 2, C.viewH / 2);
      }
    },
  };
}
