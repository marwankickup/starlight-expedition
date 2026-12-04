// Tiny synthesized sound engine — every sound is generated with WebAudio,
// no audio files, no network. Created lazily on the first user gesture.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let hum = null;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass || 900;
    const g = c.createGain();
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t0);
  }

  const api = {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    play(event) {
      switch (event) {
        case 'thrust': break; // hum handles continuous thrust
        case 'scanStart': tone(880, 0.18, 'sine', 0.10, 1320); break;
        case 'scanDone': tone(660, 0.12, 'sine', 0.12); setTimeout(() => tone(990, 0.22, 'sine', 0.12), 110); break;
        case 'landStart': tone(330, 0.3, 'triangle', 0.12, 220); break;
        case 'landDone':
          tone(523, 0.12, 'sine', 0.12);
          setTimeout(() => tone(659, 0.12, 'sine', 0.12), 110);
          setTimeout(() => tone(784, 0.24, 'sine', 0.12), 220);
          break;
        case 'dock': tone(440, 0.2, 'sine', 0.10, 660); break;
        case 'undock': tone(660, 0.15, 'sine', 0.10, 440); break;
        case 'hit': noiseBurst(0.25, 0.28, 700); tone(140, 0.25, 'sawtooth', 0.12, 60); break;
        case 'heat': tone(220, 0.15, 'square', 0.05, 180); break;
        case 'victory':
          [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.13), i * 160));
          break;
        case 'gameover': tone(320, 0.7, 'sawtooth', 0.12, 70); break;
        default: break;
      }
    },
    setThrust(on) {
      if (muted) on = false;
      const c = ensure();
      if (!c) return;
      if (on && !hum) {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'sawtooth';
        o.frequency.value = 52;
        g.gain.value = 0.045;
        const f = c.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 320;
        o.connect(f).connect(g).connect(c.destination);
        o.start();
        hum = { o, g };
      } else if (!on && hum) {
        try { hum.o.stop(); } catch { /* already stopped */ }
        hum = null;
      }
    },
  };
  return api;
}
