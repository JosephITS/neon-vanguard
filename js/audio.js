// Neon Vanguard v4 — Zero-Dependency Throttled Web Audio Synthesizer

const MAX_ACTIVE_VOICES = 20;

let audioCtx = null;
let masterGain = null;
let compressor = null;
let noiseBuffer = null;
let crackleBuffer = null;
let muted = false;
let activeVoices = 0;
let listenersBound = false;

// Per-channel throttle timestamps (ms)
const lastPlayed = {
  shoot: -Infinity,
  explode: -Infinity,
  explodeBig: -Infinity,
  xp: -Infinity,
  credit: -Infinity,
  hit: -Infinity,
  mine: -Infinity,
  uiClick: -Infinity,
  blackHole: -Infinity,
  bossLaser: -Infinity,
  powerup: -Infinity,
  heal: -Infinity,
  fuseStart: -Infinity,
  fuseComplete: -Infinity,
  selfDestruct: -Infinity,
  beaconCapture: -Infinity,
  orbitalWarning: -Infinity,
  aiEvolve: -Infinity,
  nitroPulse: -Infinity,
  laserTick: -Infinity,
  lockOn: -Infinity,
  wavePulse: -Infinity,
  revive: -Infinity,
  shopBuy: -Infinity,
  jackpotDraft: -Infinity,
};

let xpPitchStep = 0;

function nowMs() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

function throttle(channel, minGapMs) {
  const t = nowMs();
  const prev = lastPlayed[channel] ?? -Infinity;
  if (t - prev < minGapMs) return false;
  lastPlayed[channel] = t;
  return true;
}

function createNoiseBuffer(ctx) {
  const length = Math.floor(ctx.sampleRate * 1.1);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Subtle pink-tilted white noise for richer, less harsh detonation roars
  let prev = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    prev = prev * 0.28 + white * 0.72;
    data[i] = Math.max(-1, Math.min(1, prev * 1.25));
  }
  return buffer;
}

function createCrackleBuffer(ctx) {
  const length = Math.floor(ctx.sampleRate * 0.65);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Sparse sharp metallic shrapnel transients + gritty micro-pops
  let decay = 0;
  for (let i = 0; i < length; i++) {
    const r = Math.random();
    if (r < 0.014) {
      decay = (Math.random() < 0.5 ? 1 : -1) * (0.65 + Math.random() * 0.35);
    } else if (r < 0.045) {
      decay += (Math.random() * 2 - 1) * 0.35;
    }
    data[i] = Math.max(-1, Math.min(1, decay + (Math.random() * 2 - 1) * 0.08));
    decay *= 0.86;
  }
  return buffer;
}

function ensureAudio() {
  if (muted) return null;
  if (typeof window === 'undefined') return null;

  if (!audioCtx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      audioCtx = new AudioCtor();
      compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-15, audioCtx.currentTime);
      compressor.knee.setValueAtTime(16, audioCtx.currentTime);
      compressor.ratio.setValueAtTime(6.5, audioCtx.currentTime);
      compressor.attack.setValueAtTime(0.0025, audioCtx.currentTime);
      compressor.release.setValueAtTime(0.14, audioCtx.currentTime);

      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(muted ? 0 : 0.85, audioCtx.currentTime);

      compressor.connect(masterGain);
      masterGain.connect(audioCtx.destination);
      noiseBuffer = createNoiseBuffer(audioCtx);
      crackleBuffer = createCrackleBuffer(audioCtx);
    } catch {
      return null;
    }
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function acquireVoice(priority = false) {
  const cap = priority ? MAX_ACTIVE_VOICES + 8 : MAX_ACTIVE_VOICES;
  if (activeVoices >= cap) return false;
  activeVoices += 1;
  return true;
}

function releaseVoice() {
  if (activeVoices > 0) activeVoices -= 1;
}

function playTone(
  freq,
  endFreq,
  duration,
  type = 'triangle',
  gainVal = 0.08,
  delay = 0,
  priority = false
) {
  const ctx = ensureAudio();
  if (!ctx || !compressor) return;
  if (!acquireVoice(priority)) return;

  try {
    const start = ctx.currentTime + delay;
    const stop = start + duration + 0.025;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), start);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainVal, start + Math.min(0.01, duration * 0.22));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(compressor);

    let released = false;
    osc.onended = () => {
      if (!released) {
        released = true;
        releaseVoice();
      }
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {}
    };

    osc.start(start);
    osc.stop(stop);
  } catch {
    releaseVoice();
  }
}

function playNoise(
  duration,
  filterType = 'bandpass',
  startFreq = 900,
  endFreq = 220,
  q = 1.2,
  gainVal = 0.08,
  delay = 0,
  priority = false,
  useCrackle = false
) {
  const ctx = ensureAudio();
  const buf = useCrackle ? crackleBuffer || noiseBuffer : noiseBuffer;
  if (!ctx || !compressor || !buf) return;
  if (!acquireVoice(priority)) return;

  try {
    const start = ctx.currentTime + delay;
    const stop = start + duration + 0.025;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = duration > (useCrackle ? 0.55 : 0.95);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, start);
    filter.frequency.setValueAtTime(Math.max(40, startFreq), start);
    if (endFreq !== startFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainVal, start + Math.min(0.01, duration * 0.18));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(compressor);

    let released = false;
    src.onended = () => {
      if (!released) {
        released = true;
        releaseVoice();
      }
      try {
        src.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {}
    };

    src.start(start);
    src.stop(stop);
  } catch {
    releaseVoice();
  }
}

export const SFX = {
  get muted() {
    return muted;
  },

  init(initialMuted = false) {
    muted = Boolean(initialMuted);
    if (masterGain && audioCtx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, audioCtx.currentTime, 0.015);
    }
    if (!listenersBound && typeof window !== 'undefined') {
      listenersBound = true;
      const unlockOnce = () => {
        SFX.unlockAudio();
      };
      window.addEventListener('pointerdown', unlockOnce, { passive: true, once: true });
      window.addEventListener('touchstart', unlockOnce, { passive: true, once: true });
      window.addEventListener('keydown', unlockOnce, { passive: true, once: true });
    }
  },

  setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    if (masterGain && audioCtx) {
      try {
        masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, audioCtx.currentTime, 0.015);
      } catch {}
    }
  },

  unlockAudio() {
    if (typeof window === 'undefined') return;
    if (!audioCtx) {
      const prevMuted = muted;
      // Temporarily allow AudioContext creation on user gesture even if muted,
      // keeping masterGain at 0 so unmuting later works instantaneously.
      muted = false;
      ensureAudio();
      muted = prevMuted;
      if (masterGain && audioCtx) {
        masterGain.gain.setValueAtTime(muted ? 0 : 0.85, audioCtx.currentTime);
      }
      return;
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  },

  shoot(weaponType = 'pulse') {
    const gap = weaponType === 'vulcan' ? 52 : 65;
    if (!throttle('shoot', gap)) return;

    switch (weaponType) {
      case 'rail':
      case 'rail_laser':
        playTone(1320, 220, 0.13, 'sawtooth', 0.068);
        playTone(620, 145, 0.11, 'triangle', 0.048, 0.014);
        break;
      case 'flak':
      case 'flak_healer':
        playTone(240, 62, 0.13, 'square', 0.075);
        playNoise(0.085, 'lowpass', 1100, 240, 1.0, 0.06);
        break;
      case 'plasma':
      case 'laser':
        playTone(560, 260, 0.085, 'sine', 0.06);
        playTone(840, 420, 0.06, 'triangle', 0.03);
        break;
      case 'twin_laser_healer':
        playTone(880, 1140, 0.075, 'sine', 0.052);
        playTone(1320, 990, 0.08, 'triangle', 0.038, 0.012);
        break;
      case 'void_lance':
        playTone(420, 1080, 0.1, 'sawtooth', 0.055);
        playTone(1480, 360, 0.11, 'sine', 0.05, 0.01);
        break;
      case 'vulcan':
        playTone(760, 310, 0.045, 'square', 0.038);
        playNoise(0.03, 'highpass', 2400, 1200, 1.0, 0.025);
        break;
      case 'nova':
      case 'nova_wave':
        playTone(720, 340, 0.09, 'triangle', 0.055);
        playTone(1080, 540, 0.075, 'sine', 0.04, 0.01);
        break;
      case 'missile':
      case 'autolock':
        playTone(340, 780, 0.1, 'triangle', 0.048);
        playNoise(0.11, 'bandpass', 1500, 520, 1.3, 0.045);
        break;
      default:
        playTone(680, 290, 0.065, 'triangle', 0.048);
        break;
    }
  },

  explode(big = false) {
    if (big) {
      if (!throttle('explodeBig', 45)) return;
      lastPlayed.explode = nowMs();
      // 1. Deep tactile sub-bass shockwave punch
      playTone(108, 24, 0.52, 'sine', 0.19, 0, true);
      // 2. Low-mid metallic hull rupture growl
      playTone(175, 36, 0.34, 'sawtooth', 0.10, 0.008, true);
      // 3. Bandpass-filtered detonation noise roar
      playNoise(0.48, 'bandpass', 1180, 115, 0.85, 0.15, 0, true, false);
      // 4. Deep shockwave rumble tail
      playNoise(0.56, 'lowpass', 460, 65, 0.9, 0.11, 0.035, true, false);
      // 5. Crisp metallic shrapnel crackle burst
      playNoise(0.34, 'highpass', 3100, 1100, 1.0, 0.095, 0.04, true, true);
    } else {
      if (!throttle('explode', 55)) return;
      // 1. Punchy sub-bass thump
      playTone(132, 30, 0.17, 'sine', 0.135);
      // 2. Bandpass-filtered detonation roar
      playNoise(0.21, 'bandpass', 960, 170, 1.05, 0.10, 0, false, false);
      // 3. Crisp metallic shrapnel crackle snap
      playNoise(0.11, 'highpass', 2800, 1250, 0.9, 0.075, 0.02, false, true);
    }
  },

  xp() {
    const t = nowMs();
    if (t - lastPlayed.xp > 900) xpPitchStep = 0;
    if (!throttle('xp', 46)) return;
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5, 1174.66];
    const base = notes[xpPitchStep];
    xpPitchStep = (xpPitchStep + 1) % notes.length;
    playTone(base, base * 1.12, 0.075, 'sine', 0.048);
  },

  credit() {
    if (!throttle('credit', 55)) return;
    playTone(987.77, 1046.5, 0.065, 'triangle', 0.055);
    playTone(1318.5, 1396.9, 0.11, 'sine', 0.055, 0.055);
  },

  heal() {
    if (!throttle('heal', 120)) return;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      playTone(n, n * 1.03, 0.18, 'sine', 0.065, i * 0.05, true);
    });
  },

  powerup() {
    if (!throttle('powerup', 100)) return;
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      playTone(n, n * 1.06, 0.14, 'triangle', 0.065, i * 0.04, true);
    });
  },

  dash() {
    playTone(210, 820, 0.15, 'sine', 0.085, 0, true);
    playTone(460, 130, 0.17, 'triangle', 0.05, 0.025, true);
    playNoise(0.16, 'bandpass', 1800, 420, 1.4, 0.065, 0, true);
  },

  hit() {
    if (!throttle('hit', 75)) return;
    playTone(185, 52, 0.16, 'sawtooth', 0.115, 0, true);
    playNoise(0.1, 'lowpass', 900, 180, 1.0, 0.08, 0, true);
  },

  shieldBreak() {
    playNoise(0.24, 'highpass', 3200, 680, 1.8, 0.11, 0, true, true);
    playTone(1240, 260, 0.22, 'sawtooth', 0.08, 0, true);
    playTone(880, 180, 0.26, 'triangle', 0.07, 0.04, true);
  },

  levelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      playTone(n, n * 1.015, 0.24, 'triangle', 0.085, i * 0.062, true);
    });
  },

  boss() {
    playTone(155, 92, 0.3, 'sawtooth', 0.11, 0, true);
    playTone(116, 70, 0.32, 'square', 0.07, 0.02, true);
    playTone(146, 80, 0.38, 'sawtooth', 0.11, 0.26, true);
    playTone(108, 58, 0.4, 'square', 0.075, 0.28, true);
  },

  bossLaser() {
    if (!throttle('bossLaser', 220)) return;
    playTone(260, 960, 0.16, 'sawtooth', 0.07, 0, true);
    playTone(180, 68, 0.42, 'sawtooth', 0.115, 0.13, true);
    playNoise(0.36, 'bandpass', 1400, 320, 1.6, 0.09, 0.13, true);
  },

  unlock() {
    const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.5];
    notes.forEach((n, i) => {
      playTone(n, n * 1.01, 0.22, 'sine', 0.08, i * 0.055, true);
    });
  },

  uiClick() {
    if (!throttle('uiClick', 35)) return;
    playTone(720, 980, 0.04, 'triangle', 0.045, 0, true);
  },

  blackHole() {
    if (!throttle('blackHole', 240)) return;
    playTone(125, 42, 0.48, 'sine', 0.11, 0, true);
    playTone(240, 64, 0.44, 'triangle', 0.065, 0.03, true);
    playNoise(0.38, 'lowpass', 420, 95, 2.2, 0.07, 0.02, true);
  },

  mine() {
    if (!throttle('mine', 90)) return;
    playTone(1040, 1320, 0.06, 'square', 0.05);
    playTone(880, 440, 0.09, 'triangle', 0.045, 0.055);
  },

  // --- v3 New Gameplay SFX ---

  fuseStart() {
    if (!throttle('fuseStart', 180)) return;
    // Magnetic energy convergence hum & harmonic charge-up
    playTone(175, 520, 0.44, 'sawtooth', 0.065, 0, true);
    playTone(262.5, 780, 0.44, 'sine', 0.07, 0.02, true);
    playNoise(0.4, 'bandpass', 420, 1950, 2.4, 0.065, 0, true, false);
  },

  fuseComplete() {
    if (!throttle('fuseComplete', 180)) return;
    // Heavy hydraulic hull-lock thud + radiant hyper-fusion power chord
    playTone(145, 40, 0.18, 'sine', 0.15, 0, true);
    const chord = [392.0, 587.33, 783.99, 1174.66];
    chord.forEach((n, i) => {
      playTone(n, n * 1.02, 0.28, i % 2 === 0 ? 'triangle' : 'sine', 0.072, 0.04 + i * 0.045, true);
    });
    playNoise(0.22, 'highpass', 3600, 1500, 1.2, 0.065, 0.04, true, true);
  },

  selfDestruct() {
    if (!throttle('selfDestruct', 350)) return;
    lastPlayed.explode = nowMs();
    lastPlayed.explodeBig = nowMs();

    // Stage 1: Urgent escalating reactor alarm + overload whine (0.00s - 0.42s)
    playTone(660, 940, 0.095, 'square', 0.07, 0.0, true);
    playTone(820, 1180, 0.095, 'square', 0.08, 0.13, true);
    playTone(1020, 1560, 0.11, 'square', 0.09, 0.26, true);
    playTone(210, 1120, 0.4, 'sawtooth', 0.065, 0.0, true);

    // Stage 2: Massive multi-stage core detonation boom (0.42s - 1.24s)
    playTone(115, 22, 0.72, 'sine', 0.22, 0.42, true);
    playNoise(0.62, 'bandpass', 1400, 95, 0.8, 0.17, 0.42, true, false);
    playTone(150, 28, 0.56, 'sawtooth', 0.12, 0.54, true);
    playNoise(0.68, 'lowpass', 520, 60, 1.0, 0.13, 0.56, true, false);
    playNoise(0.46, 'highpass', 2900, 950, 0.95, 0.11, 0.48, true, true);
  },

  beaconCapture() {
    if (!throttle('beaconCapture', 140)) return;
    // Crisp crystalline tactical beacon lock chime
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, i) => {
      playTone(n, n * 1.01, 0.2, i < 3 ? 'triangle' : 'sine', 0.068, i * 0.045, true);
    });
  },

  orbitalWarning() {
    if (!throttle('orbitalWarning', 280)) return;
    // Deep ominous twin-pulse orbital strike lock siren + atmospheric beam charge
    playTone(540, 355, 0.18, 'sawtooth', 0.085, 0.0, true);
    playTone(270, 178, 0.19, 'square', 0.06, 0.01, true);
    playTone(540, 355, 0.21, 'sawtooth', 0.095, 0.22, true);
    playTone(270, 178, 0.22, 'square', 0.065, 0.23, true);
    playNoise(0.4, 'bandpass', 2400, 880, 2.0, 0.06, 0.04, true, false);
  },

  aiEvolve() {
    if (!throttle('aiEvolve', 220)) return;
    // Cybernetic neural-evolution glitch cascade over dark harmonic sweep
    playTone(155, 440, 0.28, 'sawtooth', 0.075, 0, true);
    const seq = [330, 495, 660, 523.25, 880, 1318.5];
    seq.forEach((n, i) => {
      playTone(n, n * 1.04, 0.085, i % 2 === 0 ? 'sawtooth' : 'sine', 0.055, 0.02 + i * 0.036, true);
    });
    playNoise(0.24, 'bandpass', 2900, 1150, 3.0, 0.055, 0.04, true, false);
  },

  // --- v4 Craft Arsenal, Nitro & Shop SFX ---

  nitroPulse(variant = 'nitro') {
    if (!throttle('nitroPulse', 95)) return;
    if (variant === 'nitro_chronos' || variant === 'chronos') {
      // Temporal warp hum + crisp high crystalline bend
      playTone(110, 74, 0.14, 'sine', 0.065);
      playTone(460, 310, 0.11, 'triangle', 0.042, 0.01);
      playNoise(0.12, 'bandpass', 1400, 520, 2.2, 0.045);
    } else if (variant === 'nitro_solar' || variant === 'solar') {
      // Blazing solar flare turbine roar
      playTone(118, 172, 0.13, 'sawtooth', 0.052);
      playTone(320, 480, 0.1, 'triangle', 0.038, 0.01);
      playNoise(0.13, 'bandpass', 900, 1950, 1.3, 0.058);
    } else if (variant === 'nitro_phase' || variant === 'phase') {
      // Sleek phase-shift jet whoosh
      playTone(165, 290, 0.11, 'triangle', 0.048);
      playNoise(0.12, 'bandpass', 1800, 760, 1.8, 0.052);
    } else {
      // Continuous afterburner turbine rumble + supersonic jet roar
      playTone(96, 148, 0.12, 'sawtooth', 0.048);
      playTone(144, 196, 0.1, 'triangle', 0.036, 0.012);
      playNoise(0.12, 'bandpass', 680, 1620, 1.35, 0.055);
    }
  },

  laserTick() {
    if (!throttle('laserTick', 85)) return;
    // Focused continuous plasma beam sizzle/resonance
    playTone(640, 710, 0.08, 'sine', 0.038);
    playTone(1280, 1140, 0.075, 'sawtooth', 0.022, 0.006);
    playNoise(0.065, 'bandpass', 2400, 1650, 2.6, 0.026);
  },

  lockOn() {
    if (!throttle('lockOn', 70)) return;
    // Crisp tactical radar target-lock double chirp
    playTone(1280, 1660, 0.042, 'sine', 0.045);
    playTone(1760, 2093, 0.048, 'triangle', 0.04, 0.032);
  },

  wavePulse() {
    if (!throttle('wavePulse', 180)) return;
    // Deep expanding shockwave / EMP / gravity wave bloom
    playTone(185, 42, 0.34, 'sine', 0.135, 0, true);
    playTone(540, 175, 0.28, 'triangle', 0.07, 0.015, true);
    playNoise(0.3, 'bandpass', 1650, 240, 1.4, 0.085, 0.01, true, false);
  },

  revive() {
    if (!throttle('revive', 400)) return;
    // Heroic Second Wind emergency reactor surge + clearing EMP chime
    playTone(140, 48, 0.28, 'sine', 0.16, 0, true);
    playNoise(0.26, 'bandpass', 2200, 420, 1.5, 0.09, 0.01, true, false);
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
    notes.forEach((n, i) => {
      playTone(n, n * 1.02, 0.24, i % 2 === 0 ? 'triangle' : 'sine', 0.078, 0.03 + i * 0.052, true);
    });
  },

  shopBuy() {
    if (!throttle('shopBuy', 90)) return;
    // Crisp vault acquisition click + shimmering crystalline confirmation chord
    playTone(880, 1180, 0.045, 'triangle', 0.055, 0, true);
    const chord = [659.25, 987.77, 1318.51, 1567.98];
    chord.forEach((n, i) => {
      playTone(n, n * 1.012, 0.18, 'sine', 0.064, 0.03 + i * 0.042, true);
    });
  },

  jackpotDraft() {
    if (!throttle('jackpotDraft', 220)) return;
    // High-energy rare jackpot fanfare for All-Epic / AI Synthesis Surge / Chaos drafts
    playTone(261.63, 523.25, 0.14, 'triangle', 0.07, 0, true);
    const arp = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
    arp.forEach((n, i) => {
      playTone(n, n * 1.015, 0.22, i < 4 ? 'triangle' : 'sine', 0.075, 0.02 + i * 0.044, true);
    });
    playNoise(0.24, 'highpass', 3600, 1900, 1.4, 0.05, 0.06, true, true);
  },
};
