/* =========================================================
   NEON VANGUARD v4 — LOCAL ON-DEVICE AI SYNTHESIS ENGINE
   100% offline, zero-latency procedural perk & enemy species
   synthesis tailored dynamically to the player's live build,
   with balanced diminishing returns & strict STAT_CAPS.
   ========================================================= */

export const STAT_CAPS = Object.freeze({
  maxDrones: 8,
  maxXpMult: 3.2,
  maxCreditMult: 4.0,
  maxFireRateMult: 4.2,
  maxSpeedMult: 1.85,
  maxCritChance: 0.85,
  maxArmor: 0.55,
  maxShield: 280,
  maxExtraProj: 6,
  maxAiProcs: 8,
  maxDamageMult: 12.0,
  maxCritMult: 4.5,
  maxRegen: 14,
  maxMagnet: 360
});

const seenPerkNames = new Set();
const seenSpeciesNames = new Set();
const aiPerkRegistry = new Map();

let perkSerial = 0;
let speciesSerial = 0;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function round2(v) {
  return Math.round(v * 100) / 100;
}

function round3(v) {
  return Math.round(v * 1000) / 1000;
}

/**
 * Smooth diminishing returns for multiplicative stats approaching a cap.
 * Grants full value near `base`, tapering smoothly as `current` nears `cap`.
 */
export function applyDiminishingMult(current, boostPct, cap, base = 1) {
  const cur = typeof current === 'number' && Number.isFinite(current) ? current : base;
  if (boostPct <= 0) return Math.min(cap, cur * (1 + boostPct));
  if (cur >= cap) return cap;
  const span = Math.max(1e-6, cap - base);
  const headroom = clamp((cap - cur) / span, 0, 1);
  const effectiveFactor = Math.pow(headroom, 0.75);
  const delta = cur * boostPct * effectiveFactor;
  return Math.min(cap, round3(cur + delta));
}

/**
 * Smooth diminishing returns for additive stats approaching a cap.
 * Grants full value up to `softStart`, tapering smoothly toward `cap`.
 */
export function applyDiminishingAdd(current, addAmount, cap, softStart = 0) {
  const cur = typeof current === 'number' && Number.isFinite(current) ? current : 0;
  if (addAmount <= 0) return Math.min(cap, cur + addAmount);
  if (cur >= cap) return cap;
  if (cur <= softStart) return Math.min(cap, round3(cur + addAmount));
  const span = Math.max(1e-6, cap - softStart);
  const headroom = clamp((cap - cur) / span, 0, 1);
  const scale = 0.3 + 0.7 * Math.pow(headroom, 0.7);
  return Math.min(cap, round3(cur + addAmount * scale));
}

/**
 * Apply a drone perk with cap overflow protection:
 * If `p.droneCount >= STAT_CAPS.maxDrones`, grants +0.32 `droneDmgMult`
 * instead of spawning a 9th+ drone.
 */
export function applyDronePerk(p, addCount = 1, baseDmgBonus = 0.25) {
  if (!p) return;
  const curDrones = Math.max(0, Math.floor(p.droneCount || 0));
  if (curDrones >= STAT_CAPS.maxDrones) {
    p.droneCount = STAT_CAPS.maxDrones;
    p.droneDmgMult = round3((p.droneDmgMult || 1) + 0.32);
    return;
  }
  const room = STAT_CAPS.maxDrones - curDrones;
  const added = Math.min(room, Math.max(0, addCount));
  const overflow = Math.max(0, addCount - added);
  p.droneCount = curDrones + added;
  p.droneDmgMult = round3((p.droneDmgMult || 1) + baseDmgBonus + overflow * 0.32);
}

/**
 * Apply an AI procedural proc with cap overflow protection:
 * If `p.aiProcs.length >= STAT_CAPS.maxAiProcs`, upgrades an existing proc's
 * `power` (+0.25) and lowers its `cooldown` (*0.92) instead of adding more procs.
 */
export function applyAiProc(p, newProc) {
  if (!p || !newProc) return;
  if (!Array.isArray(p.aiProcs)) p.aiProcs = [];
  if (p.aiProcs.length >= STAT_CAPS.maxAiProcs) {
    const target =
      p.aiProcs.find((pr) => pr && pr.effect === newProc.effect) ||
      p.aiProcs.reduce(
        (best, pr) => (!best || (pr && (pr.power || 1) < (best.power || 1)) ? pr : best),
        null
      ) ||
      p.aiProcs[0];
    if (target) {
      target.power = round2(Math.min(4.8, (target.power || 1) + 0.25));
      target.cooldown = round2(Math.max(0.45, (target.cooldown || 2.0) * 0.92));
      if (typeof target.chance === 'number' && target.chance < 1) {
        target.chance = round2(Math.min(0.95, target.chance + 0.04));
      }
    }
    return;
  }
  p.aiProcs.push({ ...newProc, timer: 0 });
}

/**
 * Enforce all STAT_CAPS cleanly on a player object.
 */
export function clampPlayerStats(p) {
  if (!p || typeof p !== 'object') return p;

  if (typeof p.droneCount === 'number' && Number.isFinite(p.droneCount)) {
    p.droneCount = Math.max(0, Math.min(STAT_CAPS.maxDrones, Math.floor(p.droneCount)));
  }
  if (typeof p.droneDmgMult === 'number' && Number.isFinite(p.droneDmgMult)) {
    p.droneDmgMult = Math.max(0.5, round3(p.droneDmgMult));
  }
  if (typeof p.xpMult === 'number' && Number.isFinite(p.xpMult)) {
    p.xpMult = clamp(round3(p.xpMult), 0.5, STAT_CAPS.maxXpMult);
  }
  if (typeof p.creditMult === 'number' && Number.isFinite(p.creditMult)) {
    p.creditMult = clamp(round3(p.creditMult), 0.5, STAT_CAPS.maxCreditMult);
  }
  if (typeof p.fireRateMult === 'number' && Number.isFinite(p.fireRateMult)) {
    p.fireRateMult = clamp(round3(p.fireRateMult), 0.4, STAT_CAPS.maxFireRateMult);
  }
  if (typeof p.speedMult === 'number' && Number.isFinite(p.speedMult)) {
    p.speedMult = clamp(round3(p.speedMult), 0.5, STAT_CAPS.maxSpeedMult);
  }
  if (typeof p.critChance === 'number' && Number.isFinite(p.critChance)) {
    p.critChance = clamp(round3(p.critChance), 0, STAT_CAPS.maxCritChance);
  }
  if (typeof p.armor === 'number' && Number.isFinite(p.armor)) {
    p.armor = clamp(round3(p.armor), 0, STAT_CAPS.maxArmor);
  }
  if (typeof p.shieldMax === 'number' && Number.isFinite(p.shieldMax)) {
    p.shieldMax = Math.max(0, Math.min(STAT_CAPS.maxShield, Math.round(p.shieldMax)));
    if (typeof p.shieldHp === 'number' && Number.isFinite(p.shieldHp)) {
      p.shieldHp = clamp(p.shieldHp, 0, p.shieldMax);
    }
  }
  if (typeof p.extraProj === 'number' && Number.isFinite(p.extraProj)) {
    p.extraProj = Math.max(0, Math.min(STAT_CAPS.maxExtraProj, Math.floor(p.extraProj)));
  }
  if (Array.isArray(p.aiProcs) && p.aiProcs.length > STAT_CAPS.maxAiProcs) {
    const overflow = p.aiProcs.splice(STAT_CAPS.maxAiProcs);
    for (let i = 0; i < overflow.length; i++) {
      const target = p.aiProcs[i % p.aiProcs.length];
      if (target) {
        target.power = round2(Math.min(4.8, (target.power || 1) + 0.25));
        target.cooldown = round2(Math.max(0.45, (target.cooldown || 2.0) * 0.92));
      }
    }
  }
  if (typeof p.damageMult === 'number' && Number.isFinite(p.damageMult)) {
    p.damageMult = clamp(round3(p.damageMult), 0.4, STAT_CAPS.maxDamageMult);
  }
  if (typeof p.critMult === 'number' && Number.isFinite(p.critMult)) {
    p.critMult = clamp(round3(p.critMult), 1.2, STAT_CAPS.maxCritMult);
  }
  if (typeof p.regen === 'number' && Number.isFinite(p.regen)) {
    p.regen = clamp(round3(p.regen), 0, STAT_CAPS.maxRegen);
  }
  if (typeof p.magnet === 'number' && Number.isFinite(p.magnet)) {
    p.magnet = clamp(Math.round(p.magnet), 40, STAT_CAPS.maxMagnet);
  }

  // Secondary combat safety bounds
  if (typeof p.maxHp === 'number' && Number.isFinite(p.maxHp)) {
    p.maxHp = Math.max(35, Math.round(p.maxHp));
    if (typeof p.hp === 'number' && Number.isFinite(p.hp) && p.hp > p.maxHp) {
      p.hp = p.maxHp;
    }
  }
  if (typeof p.dashCd === 'number' && Number.isFinite(p.dashCd)) {
    p.dashCd = clamp(round2(p.dashCd), 0.65, 6.0);
  }
  if (typeof p.shieldCd === 'number' && Number.isFinite(p.shieldCd)) {
    p.shieldCd = clamp(round2(p.shieldCd), 3.5, 12.0);
  }
  if (typeof p.projSpeedMult === 'number' && Number.isFinite(p.projSpeedMult)) {
    p.projSpeedMult = clamp(round3(p.projSpeedMult), 0.6, 2.6);
  }
  if (typeof p.bonusPierce === 'number' && Number.isFinite(p.bonusPierce)) {
    p.bonusPierce = Math.max(0, Math.min(12, Math.floor(p.bonusPierce)));
  }
  if (typeof p.bounces === 'number' && Number.isFinite(p.bounces)) {
    p.bounces = Math.max(0, Math.min(6, Math.floor(p.bounces)));
  }
  if (typeof p.bonusSplash === 'number' && Number.isFinite(p.bonusSplash)) {
    p.bonusSplash = clamp(Math.round(p.bonusSplash), 0, 180);
  }
  if (typeof p.vampOnKill === 'number' && Number.isFinite(p.vampOnKill)) {
    p.vampOnKill = clamp(round2(p.vampOnKill), 0, 14);
  }
  if (typeof p.hpDrainPerSec === 'number' && Number.isFinite(p.hpDrainPerSec)) {
    p.hpDrainPerSec = clamp(round2(p.hpDrainPerSec), 0, 8);
  }
  if (typeof p.damageTakenMult === 'number' && Number.isFinite(p.damageTakenMult)) {
    p.damageTakenMult = clamp(round3(p.damageTakenMult), 0.4, 3.0);
  }
  if (typeof p.enemySpeedMult === 'number' && Number.isFinite(p.enemySpeedMult)) {
    p.enemySpeedMult = clamp(round3(p.enemySpeedMult), 0.7, 2.2);
  }

  return p;
}

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

function randInt(min, max) {
  return Math.floor(randRange(min, max + 1));
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function weightedPick(entries) {
  let total = 0;
  for (let i = 0; i < entries.length; i++) {
    total += Math.max(0, entries[i].weight || 0);
  }
  if (total <= 0) return entries[0]?.item;
  let roll = Math.random() * total;
  for (let i = 0; i < entries.length; i++) {
    roll -= Math.max(0, entries[i].weight || 0);
    if (roll <= 0) return entries[i].item;
  }
  return entries[entries.length - 1]?.item;
}

function uniqueToken(prefix, serial) {
  const rand = Math.floor(Math.random() * 1296).toString(36).padStart(2, '0');
  const stamp = (Date.now() & 0xffff).toString(36);
  return `${prefix}_${serial.toString(36)}_${stamp}${rand}`;
}

/* =========================================================
   1. AI PERK SYNTHESIZER
   ========================================================= */

const PERK_THEMES = {
  voltaic: {
    prefixes: ['Voltaic', 'Arc-Surge', 'Stormcore', 'Tesla', 'Ion-Pulse', 'Static', 'Thunder'],
    cores: ['Conduit', 'Resonator', 'Arc-Relay', 'Coil', 'Capacitor', 'Dynamo', 'Discharge'],
    suffixes: ['Matrix', 'Over-Relay', 'Array', 'Core', 'Amplifier', 'Circuit', 'Node'],
    icons: ['⚡', '🌩️', '💠'],
    color: '#38bdf8'
  },
  cryo: {
    prefixes: ['Cryo-Fission', 'Glacial', 'Zero-Kelvin', 'Frostbite', 'Subzero', 'Boreal', 'Permafrost'],
    cores: ['Nova', 'Shatter', 'Vortex', 'Prism', 'Lattice', 'Pulse', 'Vent'],
    suffixes: ['Matrix', 'Emitter', 'Core', 'Chamber', 'Diffuser', 'Engine', 'Array'],
    icons: ['❄️', '💎', '💠'],
    color: '#67e8f9'
  },
  kinetic: {
    prefixes: ['Hyper-Kinetic', 'Rail-Driver', 'Ballistic', 'Mach-Nine', 'Gauss', 'Tachyon', 'Vector'],
    cores: ['Rail', 'Salvo', 'Lance', 'Accelerator', 'Injector', 'Bore', 'Autoloader'],
    suffixes: ['Core', 'Breach', 'Module', 'Assembly', 'Drive', 'Feed', 'Chamber'],
    icons: ['🔱', '🗡️', '🎯', '🚀'],
    color: '#facc15'
  },
  singularity: {
    prefixes: ['Singularity', 'Event-Horizon', 'Graviton', 'Void-Fold', 'Dark-Matter', 'Quantum', 'Abyssal'],
    cores: ['Siphon', 'Collapse', 'Well', 'Anchor', 'Rift', 'Vortex', 'Lens'],
    suffixes: ['Core', 'Catalyst', 'Projector', 'Matrix', 'Stabilizer', 'Beacon', 'Conduit'],
    icons: ['🌀', '⚛️', '☄️'],
    color: '#c084fc'
  },
  siphon: {
    prefixes: ['Nano-Siphon', 'Bio-Reactor', 'Vampiric', 'Aegis-Mend', 'Helix', 'Lazarus', 'Crimson-Cell'],
    cores: ['Siphon', 'Regenerator', 'Weave', 'Infuser', 'Lattice', 'Transfuser', 'Shell'],
    suffixes: ['Over-Relay', 'Matrix', 'Core', 'Protocol', 'Harness', 'Module', 'Vein'],
    icons: ['🩸', '🛡️', '🧬', '🔰'],
    color: '#4ade80'
  },
  ordnance: {
    prefixes: ['Thermobaric', 'Solar-Flare', 'Fission', 'Hellfire', 'Nova-Blast', 'Pyroclast', 'Plasma'],
    cores: ['Warhead', 'Ordnance', 'Detonator', 'Salvo', 'Mine-Bay', 'Payload', 'Cluster'],
    suffixes: ['Rack', 'Launcher', 'Core', 'Matrix', 'Battery', 'Pod', 'Array'],
    icons: ['🚀', '💣', '🔥', '☄️'],
    color: '#fb923c'
  },
  phase: {
    prefixes: ['Phantom', 'Slipstream', 'Afterburn', 'Chrono-Step', 'Warp-Shift', 'Mirage', 'Flux'],
    cores: ['Thruster', 'Afterburner', 'Phase-Shift', 'Impulse', 'Slip-Drive', 'Wave', 'Blink'],
    suffixes: ['Over-Relay', 'Drive', 'Core', 'Stabilizer', 'Booster', 'Module', 'Rig'],
    icons: ['💥', '👻', '✨'],
    color: '#e879f9'
  },
  swarm: {
    prefixes: ['Autonomous', 'Hive-Link', 'Orbital', 'Tactical', 'Aegis-Swarm', 'Cyber-Wing', 'Sentinel'],
    cores: ['Drone-Link', 'Escort', 'Command', 'Telemetry', 'Uplink', 'Interceptor', 'Grid'],
    suffixes: ['Hub', 'Array', 'Matrix', 'Nexus', 'Core', 'Relay', 'Command'],
    icons: ['🛸', '✈️', '🔆'],
    color: '#22d3ee'
  },
  mutation: {
    prefixes: ['Corrupted', 'Overclocked', 'Unstable', 'Volatile', 'Apex-Hazard', 'Black-Box', 'Forbidden'],
    cores: ['Catalyst', 'Over-Core', 'Mutagen', 'Feedback', 'Fission', 'Siphon', 'Reactor'],
    suffixes: ['Protocol', 'Override', 'Matrix', 'Engine', 'Conduit', 'Splice', 'Nexus'],
    icons: ['☢️', '☠️', '💢', '🧬'],
    color: '#f43f5e'
  }
};

function composeUniquePerkName(themeKey, secondaryThemeKey, hasDrawback) {
  const primary = PERK_THEMES[themeKey] || PERK_THEMES.voltaic;
  const secondary = PERK_THEMES[secondaryThemeKey] || primary;
  const mut = PERK_THEMES.mutation;

  for (let attempt = 0; attempt < 48; attempt++) {
    const pPool = hasDrawback && attempt % 2 === 0 ? mut.prefixes : primary.prefixes;
    const cPool = attempt % 3 === 1 ? secondary.cores : primary.cores;
    const sPool = hasDrawback && attempt % 3 === 2 ? mut.suffixes : primary.suffixes;

    const prefix = pick(pPool);
    const core = pick(cPool);
    const suffix = pick(sPool);

    if (prefix.toLowerCase() === core.toLowerCase() || core.toLowerCase() === suffix.toLowerCase()) {
      continue;
    }

    const candidate = `${prefix} ${core} ${suffix}`;
    if (!seenPerkNames.has(candidate)) {
      seenPerkNames.add(candidate);
      return candidate;
    }
  }

  // Deterministic exhaustion fallback
  const base = `${pick(primary.prefixes)} ${pick(secondary.cores)} ${pick(primary.suffixes)}`;
  let mk = 2;
  while (seenPerkNames.has(`${base} Mk.${mk}`)) mk++;
  const finalName = `${base} Mk.${mk}`;
  seenPerkNames.add(finalName);
  return finalName;
}

/**
 * Real stat boost builders strictly using the existing 36 player properties,
 * with cap-aware weighting and diminishing returns against STAT_CAPS.
 */
function buildStatBoostPool(player, scale, wave) {
  const hpRatio = player && player.maxHp > 0 ? player.hp / player.maxHp : 1;
  const droneCount = Number(player?.droneCount) || 0;
  const hasDrones = droneCount > 0;
  const dronesCapped = droneCount >= STAT_CAPS.maxDrones;
  const shieldMax = Number(player?.shieldMax) || 0;
  const hasShield = shieldMax > 0;
  const shieldCapped = shieldMax >= STAT_CAPS.maxShield;
  const critChance = Number(player?.critChance) || 0;
  const critMult = Number(player?.critMult) || 1.9;
  const highCrit = critChance >= 0.22;
  const lowSpeed = (player?.speedMult || 1) < 1.05;
  const xpCapped = (player?.xpMult || 1) >= STAT_CAPS.maxXpMult * 0.96;
  const credCapped = (player?.creditMult || 1) >= STAT_CAPS.maxCreditMult * 0.96;
  const magCapped = (player?.magnet || 96) >= STAT_CAPS.maxMagnet * 0.96;

  const pct = (base) => Math.round(base * scale);

  return [
    {
      key: 'damageMult',
      theme: 'ordnance',
      weight: (player?.damageMult || 1) >= STAT_CAPS.maxDamageMult * 0.98 ? 0.08 : 1.4,
      build: () => {
        const gain = clamp(pct(16), 12, 36);
        return {
          text: `+${gain}% all weapon & ability damage`,
          apply: (p) => {
            p.damageMult = applyDiminishingMult(p.damageMult || 1, gain / 100, STAT_CAPS.maxDamageMult, 1);
          }
        };
      }
    },
    {
      key: 'fireRateMult',
      theme: 'kinetic',
      weight: (player?.fireRateMult || 1) >= STAT_CAPS.maxFireRateMult * 0.98 ? 0.02 : 1.35,
      build: () => {
        const gain = clamp(pct(14), 10, 32);
        return {
          text: `+${gain}% weapon fire rate`,
          apply: (p) => {
            p.fireRateMult = applyDiminishingMult(p.fireRateMult || 1, gain / 100, STAT_CAPS.maxFireRateMult, 1);
          }
        };
      }
    },
    {
      key: 'critBundle',
      theme: 'voltaic',
      weight:
        critChance >= STAT_CAPS.maxCritChance * 0.98 && critMult >= STAT_CAPS.maxCritMult * 0.98
          ? 0.02
          : highCrit
            ? 1.75
            : 1.15,
      build: () => {
        const chance = clamp(pct(9), 7, 20);
        const dmg = clamp(pct(24), 18, 52);
        const rateMaxed = critChance >= STAT_CAPS.maxCritChance * 0.98;
        return {
          text: rateMaxed
            ? `+${dmg}% Crit Damage (Crit Rate Capped)`
            : `+${chance}% Crit Chance & +${dmg}% Crit Damage`,
          apply: (p) => {
            p.critChance = applyDiminishingAdd(p.critChance || 0, chance / 100, STAT_CAPS.maxCritChance, 0.25);
            p.critMult = applyDiminishingAdd(p.critMult || 1.9, dmg / 100, STAT_CAPS.maxCritMult, 2.2);
          }
        };
      }
    },
    {
      key: 'extraProj',
      theme: 'kinetic',
      weight:
        (player?.extraProj || 0) >= STAT_CAPS.maxExtraProj
          ? 0
          : (player?.extraProj || 0) < 3
            ? 0.72
            : 0.22,
      build: () => ({
        text: '+1 extra primary projectile per shot',
        apply: (p) => {
          if ((p.extraProj || 0) >= STAT_CAPS.maxExtraProj) {
            p.extraProj = STAT_CAPS.maxExtraProj;
            p.damageMult = applyDiminishingMult(p.damageMult || 1, 0.14, STAT_CAPS.maxDamageMult, 1);
          } else {
            p.extraProj = (p.extraProj || 0) + 1;
          }
        }
      })
    },
    {
      key: 'pierceProj',
      theme: 'kinetic',
      weight: (player?.bonusPierce || 0) >= 10 ? 0.15 : 1.05,
      build: () => {
        const pierce = scale >= 1.35 ? 2 : 1;
        const speedGain = clamp(pct(16), 12, 34);
        return {
          text: `+${pierce} projectile pierce & +${speedGain}% shot velocity`,
          apply: (p) => {
            p.bonusPierce = Math.min(12, (p.bonusPierce || 0) + pierce);
            p.projSpeedMult = applyDiminishingMult(p.projSpeedMult || 1, speedGain / 100, 2.6, 1);
          }
        };
      }
    },
    {
      key: 'bounces',
      theme: 'voltaic',
      weight: (player?.bounces || 0) >= 6 ? 0 : (player?.bounces || 0) < 4 ? 0.85 : 0.25,
      build: () => ({
        text: '+1 projectile ricochet bounce',
        apply: (p) => {
          p.bounces = Math.min(6, (p.bounces || 0) + 1);
        }
      })
    },
    {
      key: 'bonusSplash',
      theme: 'ordnance',
      weight: (player?.bonusSplash || 0) >= 160 ? 0.1 : 0.95,
      build: () => {
        const splash = clamp(Math.round(26 * scale), 20, 56);
        return {
          text: `+${splash}px explosive splash radius on primary shots`,
          apply: (p) => {
            p.bonusSplash = Math.min(180, (p.bonusSplash || 0) + splash);
          }
        };
      }
    },
    {
      key: 'speedDash',
      theme: 'phase',
      weight:
        (player?.speedMult || 1) >= STAT_CAPS.maxSpeedMult * 0.98 && (player?.dashCd || 2.8) <= 0.85
          ? 0.05
          : lowSpeed
            ? 1.55
            : 1.0,
      build: () => {
        const spd = clamp(pct(11), 8, 22);
        const cdCut = clamp(pct(14), 10, 25);
        return {
          text: `+${spd}% move speed & -${cdCut}% dash cooldown`,
          apply: (p) => {
            p.speedMult = applyDiminishingMult(p.speedMult || 1, spd / 100, STAT_CAPS.maxSpeedMult, 1);
            p.dashCd = Math.max(0.75, (p.dashCd || 2.8) * (1 - cdCut / 100));
          }
        };
      }
    },
    {
      key: 'hullRegen',
      theme: 'siphon',
      weight:
        hpRatio < 0.6
          ? 2.4
          : (player?.regen || 0) >= STAT_CAPS.maxRegen
            ? 0.45
            : 0.9,
      build: () => {
        const hpGain = clamp(Math.round(24 * scale), 18, 55);
        const regenGain = round2(clamp(1.2 * scale, 0.9, 2.8));
        return {
          text: `+${hpGain} Max HP (heal ${hpGain}) & +${regenGain} HP/s regen`,
          apply: (p) => {
            p.maxHp = (p.maxHp || 100) + hpGain;
            p.hp = Math.min(p.maxHp, (p.hp || 0) + hpGain);
            p.regen = applyDiminishingAdd(p.regen || 0, regenGain, STAT_CAPS.maxRegen, 3.2);
          }
        };
      }
    },
    {
      key: 'vampOnKill',
      theme: 'siphon',
      weight: (player?.vampOnKill || 0) >= 12 ? 0.15 : hpRatio < 0.65 ? 2.1 : 0.95,
      build: () => {
        const vamp = round2(clamp(1.5 * scale, 1.1, 3.6));
        return {
          text: `Restore +${vamp} HP on every kill`,
          apply: (p) => {
            p.vampOnKill = applyDiminishingAdd(p.vampOnKill || 0, vamp, 14, 4);
          }
        };
      }
    },
    {
      key: 'aegisBoost',
      theme: 'siphon',
      weight: shieldCapped
        ? hpRatio < 0.65
          ? 0.35
          : 0.05
        : hasShield || hpRatio < 0.65
          ? 1.65
          : 0.85,
      build: () => {
        const shield = clamp(Math.round(26 * scale), 20, 56);
        return {
          text: shieldCapped
            ? 'Instant full Aegis Shield recharge & -8% recharge delay'
            : `+${shield} Max Energy Shield & instant shield recharge`,
          apply: (p) => {
            p.shieldMax = Math.round(applyDiminishingAdd(p.shieldMax || 0, shield, STAT_CAPS.maxShield, 105));
            p.shieldHp = p.shieldMax;
            p.shieldCd = Math.max(4.0, (p.shieldCd || 8.5) * 0.92);
          }
        };
      }
    },
    {
      key: 'armorPlating',
      theme: 'siphon',
      weight:
        (player?.armor || 0) >= STAT_CAPS.maxArmor
          ? 0
          : (player?.armor || 0) < 0.4
            ? hpRatio < 0.6
              ? 1.5
              : 0.75
            : 0.2,
      build: () => {
        const armorPct = clamp(Math.round(6 * scale), 5, 12);
        return {
          text: `+${armorPct}% hull damage mitigation`,
          apply: (p) => {
            p.armor = applyDiminishingAdd(p.armor || 0, armorPct / 100, STAT_CAPS.maxArmor, 0.15);
          }
        };
      }
    },
    {
      key: 'droneOverclock',
      theme: 'swarm',
      weight: dronesCapped ? 0.5 : hasDrones ? 1.85 : 0.7,
      build: () => {
        const dmgPct = clamp(pct(24), 18, 48);
        return {
          text: dronesCapped
            ? '+32% Orbital Saw Drone damage & orbit speed (Max 8 Drones Overclock)'
            : `+1 Orbital Saw Drone & +${dmgPct}% drone damage`,
          apply: (p) => {
            applyDronePerk(p, 1, dmgPct / 100);
          }
        };
      }
    },
    {
      key: 'magnetXp',
      theme: 'singularity',
      weight:
        xpCapped && credCapped && magCapped
          ? 0
          : xpCapped
            ? 0.15
            : wave <= 5
              ? 1.0
              : 0.55,
      build: () => {
        const mag = clamp(pct(32), 24, 60);
        const xp = clamp(pct(18), 14, 38);
        const cred = clamp(pct(16), 12, 36);
        return {
          text: `+${mag}% pickup radius, +${xp}% XP & +${cred}% Credits`,
          apply: (p) => {
            p.magnet = applyDiminishingMult(p.magnet || 96, mag / 100, STAT_CAPS.maxMagnet, 96);
            p.xpMult = applyDiminishingMult(p.xpMult || 1, xp / 100, STAT_CAPS.maxXpMult, 1);
            p.creditMult = applyDiminishingMult(p.creditMult || 1, cred / 100, STAT_CAPS.maxCreditMult, 1);
          }
        };
      }
    },
    {
      key: 'systemOverdrive',
      theme: 'swarm',
      weight: wave >= 2 ? 0.85 : 0.45,
      build: () => {
        // Upgrades an active tactical subsystem (or unlocks a fresh one)
        const candidates = [
          { prop: 'missileLevel', cap: 5, label: '+1 Homing Micro-Missile tier' },
          { prop: 'lightningLevel', cap: 4, label: '+1 Arc Chain Lightning tier' },
          { prop: 'novaLevel', cap: 4, label: '+1 Cryo Nova Pulse tier' },
          { prop: 'mineLevel', cap: 4, label: '+1 Tesla Shock Mine tier' },
          { prop: 'blackHoleLevel', cap: 4, label: '+1 Singularity Launcher tier' },
          { prop: 'laserSweepLevel', cap: 4, label: '+1 Orbital Sweep Laser tier' },
          { prop: 'rearTurretLevel', cap: 4, label: '+1 Tail Defense Turret tier' },
          { prop: 'empDashLevel', cap: 4, label: '+1 EMP Afterburner tier' }
        ].filter((c) => (player?.[c.prop] || 0) < c.cap);

        const chosen = candidates.length > 0 ? pick(candidates) : null;
        if (!chosen) {
          const gain = clamp(pct(18), 14, 38);
          return {
            text: `+${gain}% all weapon & ability damage`,
            apply: (p) => {
              p.damageMult = applyDiminishingMult(p.damageMult || 1, gain / 100, STAT_CAPS.maxDamageMult, 1);
            }
          };
        }
        return {
          text: chosen.label,
          apply: (p) => {
            p[chosen.prop] = Math.min(chosen.cap, (p[chosen.prop] || 0) + 1);
          }
        };
      }
    }
  ];
}

/**
 * Procedural combat proc templates matching the exact engine.js `player.aiProcs` schema:
 * { id, label, trigger, effect, chance, cooldown, timer: 0, power, radius, color }
 */
const PROC_EFFECTS = [
  {
    effect: 'nova',
    theme: 'cryo',
    label: 'Cryo Nova',
    verb: 'erupt a freezing cryo nova',
    basePower: 1.15,
    baseRadius: 155,
    color: '#67e8f9',
    cdScale: 1.05
  },
  {
    effect: 'lightning',
    theme: 'voltaic',
    label: 'Arc Chain',
    verb: 'unleash branching arc lightning',
    basePower: 1.1,
    baseRadius: 215,
    color: '#38bdf8',
    cdScale: 0.85
  },
  {
    effect: 'missile',
    theme: 'ordnance',
    label: 'Seeker Salvo',
    verb: 'launch homing micro-missiles',
    basePower: 1.15,
    baseRadius: 95,
    color: '#fb923c',
    cdScale: 0.9
  },
  {
    effect: 'mine',
    theme: 'ordnance',
    label: 'Volt Mine',
    verb: 'deploy a volatile shock mine',
    basePower: 1.25,
    baseRadius: 135,
    color: '#facc15',
    cdScale: 1.15
  },
  {
    effect: 'blackHole',
    theme: 'singularity',
    label: 'Micro-Singularity',
    verb: 'collapse a miniature black hole',
    basePower: 1.15,
    baseRadius: 145,
    color: '#c084fc',
    cdScale: 1.45
  },
  {
    effect: 'heal',
    theme: 'siphon',
    label: 'Nanite Mend',
    verb: 'emit a nanite hull-repair pulse',
    basePower: 1.0,
    baseRadius: 110,
    color: '#4ade80',
    cdScale: 1.35
  },
  {
    effect: 'shockwave',
    theme: 'phase',
    label: 'Kinetic Pulse',
    verb: 'blast a repelling shockwave',
    basePower: 1.1,
    baseRadius: 165,
    color: '#e879f9',
    cdScale: 0.95
  },
  {
    effect: 'volley',
    theme: 'kinetic',
    label: 'Radial Volley',
    verb: 'fire a 360° plasma bolt volley',
    basePower: 1.05,
    baseRadius: 180,
    color: '#22d3ee',
    cdScale: 1.0
  }
];

const PROC_TRIGGERS = [
  {
    trigger: 'onKill',
    phrase: 'On Kill',
    baseChance: 0.34,
    baseCd: 2.2
  },
  {
    trigger: 'onCrit',
    phrase: 'On Crit',
    baseChance: 0.42,
    baseCd: 1.9
  },
  {
    trigger: 'onDash',
    phrase: 'On Dash',
    baseChance: 1.0,
    baseCd: 1.2
  },
  {
    trigger: 'periodic',
    phrase: 'Periodic',
    baseChance: 1.0,
    baseCd: 5.2
  }
];

function synthesizeProc(player, scale, wave, token) {
  const hpRatio = player && player.maxHp > 0 ? player.hp / player.maxHp : 1;
  const critChance = player?.critChance || 0.08;
  const dashFast = (player?.dashCd || 2.8) <= 2.3 || (player?.empDashLevel || 0) > 0 || (player?.decoyLevel || 0) > 0;
  const waveScale = 1 + Math.min(0.45, Math.max(0, wave - 1) * 0.04);

  // Build-aware trigger weighting
  const trigChoice = weightedPick(
    PROC_TRIGGERS.map((t) => {
      let w = 1.0;
      if (t.trigger === 'onCrit') w = critChance >= 0.2 ? 2.2 : 0.75;
      if (t.trigger === 'onDash') w = dashFast ? 1.9 : 1.0;
      if (t.trigger === 'onKill') w = 1.35;
      if (t.trigger === 'periodic') w = 1.15;
      return { item: t, weight: w };
    })
  );

  // Build-aware effect weighting
  const effChoice = weightedPick(
    PROC_EFFECTS.map((e) => {
      let w = 1.0;
      if (e.effect === 'heal') w = hpRatio < 0.6 ? 2.8 : 0.45;
      if (e.effect === 'lightning' && (player?.lightningLevel || 0) > 0) w = 1.7;
      if (e.effect === 'nova' && (player?.novaLevel || 0) > 0) w = 1.7;
      if (e.effect === 'missile' && (player?.missileLevel || 0) > 0) w = 1.7;
      if (e.effect === 'blackHole' && (player?.blackHoleLevel || 0) > 0) w = 1.65;
      if (e.effect === 'mine' && (player?.mineLevel || 0) > 0) w = 1.65;
      if (e.effect === 'shockwave' && trigChoice.trigger === 'onDash') w = 1.85;
      if (e.effect === 'volley' && (player?.extraProj || 0) > 0) w = 1.6;
      return { item: e, weight: w };
    })
  );

  const rawChance =
    trigChoice.baseChance >= 1
      ? 1
      : clamp(round2(trigChoice.baseChance * randRange(0.88, 1.18) * (scale > 1.2 ? 1.18 : 1)), 0.22, 0.85);

  const rawCd =
    trigChoice.trigger === 'periodic'
      ? clamp(round2((trigChoice.baseCd * effChoice.cdScale * randRange(0.88, 1.1)) / Math.sqrt(scale)), 2.6, 8.5)
      : clamp(round2((trigChoice.baseCd * effChoice.cdScale * randRange(0.88, 1.12)) / Math.pow(scale, 0.4)), 0.8, 6.0);

  const power = clamp(round2(effChoice.basePower * scale * waveScale * randRange(0.92, 1.12)), 0.9, 2.45);
  const radius = Math.round(clamp(effChoice.baseRadius * randRange(0.92, 1.14) * (scale > 1.2 ? 1.1 : 1), 85, 275));

  const proc = {
    id: `proc_${token}`,
    label: effChoice.label,
    trigger: trigChoice.trigger,
    effect: effChoice.effect,
    chance: rawChance,
    cooldown: rawCd,
    timer: 0,
    power,
    radius,
    color: effChoice.color
  };

  let procDesc;
  const procsCapped = Array.isArray(player?.aiProcs) && player.aiProcs.length >= STAT_CAPS.maxAiProcs;
  if (procsCapped) {
    procDesc = `Proc Overclock (${STAT_CAPS.maxAiProcs}/${STAT_CAPS.maxAiProcs} Max): upgrades an active AI Proc (+0.25× power & -8% cooldown)`;
  } else if (trigChoice.trigger === 'periodic') {
    procDesc = `Every ${rawCd.toFixed(1)}s: ${effChoice.verb} (${power.toFixed(2)}× power)`;
  } else if (rawChance >= 1) {
    procDesc = `${trigChoice.phrase} (${rawCd.toFixed(1)}s CD): ${effChoice.verb} (${power.toFixed(2)}× power)`;
  } else {
    procDesc = `${trigChoice.phrase} (${Math.round(rawChance * 100)}%, ${rawCd.toFixed(1)}s CD): ${effChoice.verb} (${power.toFixed(2)}× power)`;
  }

  return { proc, procDesc, theme: effChoice.theme };
}

function pickMutationDrawback(player) {
  const hpRatio = player && player.maxHp > 0 ? player.hp / player.maxHp : 1;
  const maxHp = player?.maxHp || 100;

  const pool = [
    {
      weight: hpRatio > 0.45 && maxHp >= 65 ? 1.2 : 0.2,
      text: '-15% Max Hull HP (min 35 HP)',
      apply: (p) => {
        p.maxHp = Math.max(35, Math.round((p.maxHp || 100) * 0.85));
        p.hp = Math.min(p.hp || p.maxHp, p.maxHp);
      }
    },
    {
      weight: 1.25,
      text: 'All enemies move +12% faster',
      apply: (p) => {
        p.enemySpeedMult = (p.enemySpeedMult || 1) * 1.12;
      }
    },
    {
      weight: hpRatio > 0.4 ? 1.15 : 0.25,
      text: 'Hull drains 1.0 HP/s continuously',
      apply: (p) => {
        p.hpDrainPerSec = (p.hpDrainPerSec || 0) + 1.0;
      }
    },
    {
      weight: 1.2,
      text: '+20% Dash cooldown',
      apply: (p) => {
        p.dashCd = (p.dashCd || 2.8) * 1.2;
      }
    },
    {
      weight: hpRatio > 0.4 ? 1.05 : 0.4,
      text: 'Take +16% incoming damage',
      apply: (p) => {
        p.damageTakenMult = (p.damageTakenMult || 1) * 1.16;
      }
    },
    {
      weight: (player?.speedMult || 1) > 0.85 ? 0.95 : 0.25,
      text: '-12% move speed',
      apply: (p) => {
        p.speedMult = Math.max(0.55, (p.speedMult || 1) * 0.88);
      }
    },
    {
      weight: 0.85,
      text: '-12% weapon fire rate',
      apply: (p) => {
        p.fireRateMult = Math.max(0.45, (p.fireRateMult || 1) * 0.88);
      }
    }
  ];

  return weightedPick(pool.map((d) => ({ item: d, weight: d.weight })));
}

function classifyBuildSynergy(player, wave, hasDrawback, forceEpic = false) {
  const hpRatio = player && player.maxHp > 0 ? player.hp / player.maxHp : 1;
  if (forceEpic) return 'Ultra-Tier Apex Synthesis';
  if (hasDrawback) return 'High-Risk AI Overclock Mutation';
  if (hpRatio < 0.55) return 'Low-Hull Survival Synthesis';
  if ((player?.critChance || 0) >= 0.24) return 'Crit-Resonance Synergy';
  if ((player?.droneCount || 0) >= 2 || (player?.wingmanLevel || 0) > 0) return 'Autonomous Swarm Link';
  if ((player?.empDashLevel || 0) > 0 || (player?.decoyLevel || 0) > 0) return 'Hyper-Mobility Phase Link';
  if (wave >= 6) return `Deep-Wave Sector ${wave} Adaptation`;
  return 'Quantum Wildcard Synthesis';
}

/**
 * Generates a brand-new, mechanically real, unique AI perk on the spot.
 * Matches the exact PERKS contract plus AI metadata fields and enforces STAT_CAPS.
 */
export function generateAiPerk(player = {}, context = {}) {
  perkSerial += 1;
  const token = uniqueToken('perk', perkSerial);
  const wave = Math.max(1, Number(context?.wave) || Number(player?.wave) || 1);
  const forceEpic = context?.forceEpic === true;
  const surgeBonus = context?.surgeBonus === true;
  const allowDrawback = !forceEpic && context?.allowDrawback !== false;
  const hasDrawback =
    !forceEpic && (context?.forceDrawback === true || (allowDrawback && Math.random() < 0.35));

  // Mutations & Ultra-Epic rolls get stronger stats & procs (bounded cleanly by diminishing returns & STAT_CAPS)
  let powerScale = forceEpic
    ? randRange(1.24, 1.44)
    : hasDrawback
      ? randRange(1.38, 1.62)
      : randRange(0.95, 1.18);
  if (surgeBonus) powerScale *= 1.1;

  const existingProcs = Array.isArray(player?.aiProcs) ? player.aiProcs.length : 0;
  // ~78% chance to include a procedural combat proc (lower when approaching/at STAT_CAPS.maxAiProcs)
  const includeProc = forceEpic
    ? true
    : existingProcs >= STAT_CAPS.maxAiProcs
      ? Math.random() < 0.45
      : existingProcs >= 5
        ? Math.random() < 0.52
        : Math.random() < 0.78;
  const statCount = forceEpic
    ? 2
    : includeProc
      ? hasDrawback
        ? 2
        : Math.random() < 0.55
          ? 2
          : 1
      : hasDrawback
        ? 3
        : 2;

  // Pick distinct real stat boosts (skipping weight 0 maxed stats unless pool exhausted)
  const pool = buildStatBoostPool(player, powerScale, wave);
  const chosenStats = [];
  const usedKeys = new Set();
  const themes = [];

  for (let i = 0; i < statCount; i++) {
    let remaining = pool.filter((entry) => !usedKeys.has(entry.key) && entry.weight > 0);
    if (remaining.length === 0) {
      remaining = pool.filter((entry) => !usedKeys.has(entry.key));
    }
    if (remaining.length === 0) break;
    const picked = weightedPick(remaining.map((e) => ({ item: e, weight: Math.max(0.01, e.weight) })));
    usedKeys.add(picked.key);
    themes.push(picked.theme);
    chosenStats.push(picked.build());
  }

  let procBundle = null;
  if (includeProc) {
    procBundle = synthesizeProc(player, powerScale, wave, token);
    themes.unshift(procBundle.theme);
  }

  const drawbackObj = hasDrawback ? pickMutationDrawback(player) : null;
  const primaryTheme = themes[0] || 'voltaic';
  const secondaryTheme = themes[1] || primaryTheme;
  const name = composeUniquePerkName(primaryTheme, secondaryTheme, hasDrawback);
  const themeIcons = (PERK_THEMES[primaryTheme] || PERK_THEMES.voltaic).icons;
  const icon = hasDrawback && Math.random() < 0.45 ? pick(PERK_THEMES.mutation.icons) : pick(themeIcons);
  const aiSynergy = classifyBuildSynergy(player, wave, hasDrawback, forceEpic);

  const upsideParts = chosenStats.map((s) => s.text);
  if (procBundle) upsideParts.push(procBundle.procDesc);
  const upsideText = `${upsideParts.join('. ')}.`;
  const drawbackText = drawbackObj ? `${drawbackObj.text}.` : null;
  const descText = drawbackText ? `${upsideText} | Drawback: ${drawbackText}` : upsideText;

  const statKeys = Array.from(usedKeys);
  const aiHints = {
    hasHeal:
      usedKeys.has('hullRegen') ||
      usedKeys.has('vampOnKill') ||
      procBundle?.proc?.effect === 'heal',
    hasDefense:
      usedKeys.has('hullRegen') ||
      usedKeys.has('aegisBoost') ||
      usedKeys.has('armorPlating') ||
      usedKeys.has('vampOnKill') ||
      procBundle?.proc?.effect === 'heal',
    hasProc: Boolean(procBundle),
    procEffect: procBundle?.proc?.effect || null,
    procPower: procBundle?.proc?.power || 0,
    statKeys
  };

  const perk = {
    id: `ai_${token}`,
    name,
    icon,
    rarity: forceEpic ? 'epic' : hasDrawback ? 'cursed' : 'ai',
    isCursed: hasDrawback,
    isUltraTier: forceEpic,
    isAiGenerated: true,
    aiTag: forceEpic ? '👑 ULTRA EPIC' : hasDrawback ? '✦ AI MUTATION' : '✦ AI SYNTH',
    aiSynergy,
    aiHints,
    maxLevel: 1,
    upside: () => upsideText,
    drawback: () => drawbackText,
    desc: () => descText,
    apply(p, _lvl) {
      if (!p) return;
      if (!Array.isArray(p.aiProcs)) p.aiProcs = [];
      for (let i = 0; i < chosenStats.length; i++) {
        chosenStats[i].apply(p);
      }
      if (procBundle) {
        applyAiProc(p, procBundle.proc);
      }
      if (drawbackObj) {
        drawbackObj.apply(p);
      }
      clampPlayerStats(p);
    }
  };

  aiPerkRegistry.set(perk.id, perk);
  return perk;
}

/* =========================================================
   2. AI-EVOLVED ENEMY SPECIES GENERATOR
   ========================================================= */

const HULL_ARCHETYPES = {
  trident: {
    radius: [17, 20],
    hpMult: [1.08, 1.38],
    speedMult: [1.04, 1.24],
    dmgMult: [1.06, 1.28],
    nouns: ['Trident', 'Lancer', 'Valkyrie', 'Harpoon', 'Striker', 'Corsair']
  },
  mantis: {
    radius: [15, 18],
    hpMult: [0.92, 1.2],
    speedMult: [1.18, 1.42],
    dmgMult: [1.1, 1.35],
    nouns: ['Mantis', 'Stalker', 'Wraith', 'Reaper', 'Raptor', 'Scythe']
  },
  monolith: {
    radius: [21, 25],
    hpMult: [1.45, 1.95],
    speedMult: [0.78, 0.96],
    dmgMult: [1.18, 1.48],
    nouns: ['Monolith', 'Bastion', 'Colossus', 'Obelisk', 'Juggernaut', 'Citadel']
  },
  orbiter: {
    radius: [18, 21],
    hpMult: [1.12, 1.42],
    speedMult: [0.95, 1.15],
    dmgMult: [1.06, 1.34],
    nouns: ['Orbiter', 'Chakram', 'Aether-Ring', 'Gyro', 'Sovereign', 'Halo']
  },
  sawblade: {
    radius: [16, 20],
    hpMult: [1.0, 1.32],
    speedMult: [1.12, 1.36],
    dmgMult: [1.14, 1.42],
    nouns: ['Sawblade', 'Shredder', 'Ripper', 'Cyclone', 'Grinder', 'Vortex']
  }
};

const SPECIES_PREFIXES = {
  blink: ['Phase', 'Warp', 'Blink', 'Mirage', 'Quantum', 'Slipstream'],
  shielded: ['Aegis', 'Bastion', 'Prism', 'Ironclad', 'Bulwark', 'Vanguard'],
  mortar: ['Siege', 'Artillery', 'Bombard', 'Cataclysm', 'Barrage', 'Scorch'],
  split: ['Hydra', 'Mitosis', 'Fractal', 'Swarm', 'Fission', 'Brood'],
  flank_volley: ['Volley', 'Crossfire', 'Tempest', 'Flank', 'Broadside', 'Arc'],
  berserk_low_hp: ['Feral', 'Bloodrage', 'Apex', 'Frenzy', 'Crimson', 'Overdrive']
};

const SPECIES_SUFFIXES = [
  'Strain', 'Prime', 'Hunter', 'Protocol', 'Apex', 'Variant', 'Hound', 'Unit', 'Predator', 'Mk-X'
];

const SPECIES_PALETTES = [
  { primaryColor: '#f43f5e', secondaryColor: '#fb923c', coreColor: '#fef08a' }, // Solar Crimson
  { primaryColor: '#c084fc', secondaryColor: '#38bdf8', coreColor: '#e0f2fe' }, // Void Amethyst
  { primaryColor: '#22d3ee', secondaryColor: '#f472b6', coreColor: '#ffffff' }, // Neon Hyper-Cyan
  { primaryColor: '#f97316', secondaryColor: '#facc15', coreColor: '#fffbeb' }, // Magma Amber
  { primaryColor: '#10b981', secondaryColor: '#22d3ee', coreColor: '#d1fae5' }, // Bio-Venom Emerald
  { primaryColor: '#ec4899', secondaryColor: '#a855f7', coreColor: '#fde047' }, // Plasma Magenta
  { primaryColor: '#fb7185', secondaryColor: '#38bdf8', coreColor: '#f8fafc' }, // Coral Pulse
  { primaryColor: '#84cc16', secondaryColor: '#facc15', coreColor: '#ecfccb' }  // Acid Volt
];

const ALL_MUTATIONS = ['blink', 'shielded', 'mortar', 'split', 'flank_volley', 'berserk_low_hp'];

function composeUniqueSpeciesName(primaryMutation, archetypeKey) {
  const prefixes = SPECIES_PREFIXES[primaryMutation] || SPECIES_PREFIXES.blink;
  const nouns = (HULL_ARCHETYPES[archetypeKey] || HULL_ARCHETYPES.trident).nouns;

  for (let attempt = 0; attempt < 40; attempt++) {
    const candidate = `${pick(prefixes)}-${pick(nouns)}${attempt >= 16 ? ` ${pick(SPECIES_SUFFIXES)}` : ''}`;
    if (!seenSpeciesNames.has(candidate)) {
      seenSpeciesNames.add(candidate);
      return candidate;
    }
  }

  let idx = 2;
  const base = `${pick(prefixes)}-${pick(nouns)}`;
  while (seenSpeciesNames.has(`${base} Ω-${idx}`)) idx++;
  const finalName = `${base} Ω-${idx}`;
  seenSpeciesNames.add(finalName);
  return finalName;
}

function buildCounterSubtitle(profile, mutations) {
  const camping = Number(profile?.campingScore) || 0;
  const hasDrones = Boolean(profile?.hasDrones);
  const speed = Number(profile?.speed) || 0;
  const dps = Number(profile?.dps) || 0;
  const sectorDist = Number(profile?.sectorDist) || 0;

  if (camping > 0.5 && (mutations.includes('mortar') || mutations.includes('blink'))) {
    return 'AI Anti-Camp Flush Strain';
  }
  if (hasDrones && (mutations.includes('flank_volley') || mutations.includes('mortar') || mutations.includes('split'))) {
    return 'AI Drone-Breaker Counter';
  }
  if (speed >= 265 && (mutations.includes('blink') || mutations.includes('berserk_low_hp'))) {
    return 'AI High-Velocity Interceptor';
  }
  if (dps >= 130 && (mutations.includes('shielded') || mutations.includes('split'))) {
    return 'AI Burst-Tank Adaptation';
  }
  if (sectorDist >= 900) {
    return 'Deep-Sector Evolved Apex';
  }
  return 'AI Adaptive Hunter Strain';
}

/**
 * Analyzes playerProfile and synthesizes a unique AI-Evolved Enemy Species
 * designed to counter the player's current build & playstyle.
 */
export function generateAiEnemyBlueprint(wave = 1, playerProfile = {}) {
  speciesSerial += 1;
  const token = uniqueToken('sp', speciesSerial);
  const effectiveWave = Math.max(1, Number(wave) || Number(playerProfile?.wave) || 1);

  const campingScore = clamp(Number(playerProfile?.campingScore) || 0, 0, 1);
  const hasDrones = Boolean(playerProfile?.hasDrones);
  const playerSpeed = Number(playerProfile?.speed) || 210;
  const playerDps = Number(playerProfile?.dps) || 70;
  const sectorDist = Math.max(0, Number(playerProfile?.sectorDist) || 0);

  // 1. Adaptive mutation weights
  const mutWeights = {
    blink: 1.0,
    shielded: 1.0,
    mortar: 1.0,
    split: 1.0,
    flank_volley: 1.0,
    berserk_low_hp: 1.0
  };

  if (campingScore > 0.5) {
    const campBoost = 1 + (campingScore - 0.5) * 2;
    mutWeights.mortar *= 3.8 * campBoost;
    mutWeights.blink *= 3.2 * campBoost;
  }
  if (hasDrones) {
    mutWeights.flank_volley *= 2.5;
    mutWeights.mortar *= 2.0;
    mutWeights.split *= 1.9;
  }
  if (playerSpeed >= 265) {
    mutWeights.blink *= 2.3;
    mutWeights.flank_volley *= 2.1;
    mutWeights.berserk_low_hp *= 2.0;
  }
  if (playerDps >= 130) {
    mutWeights.shielded *= 2.7;
    mutWeights.split *= 2.2;
    mutWeights.berserk_low_hp *= 1.6;
  }
  if (sectorDist >= 900) {
    mutWeights.blink *= 1.35;
    mutWeights.split *= 1.35;
  }

  // Decide mutation count based on wave progression (1..3 unique mutations)
  let mutCount = 1;
  if (effectiveWave >= 6) {
    mutCount = Math.random() < 0.45 ? 3 : 2;
  } else if (effectiveWave >= 3) {
    mutCount = Math.random() < 0.7 ? 2 : 1;
  } else if (campingScore > 0.65) {
    mutCount = Math.random() < 0.5 ? 2 : 1;
  }

  const mutations = [];
  const mutPool = [...ALL_MUTATIONS];
  for (let i = 0; i < mutCount && mutPool.length > 0; i++) {
    const chosen = weightedPick(mutPool.map((m) => ({ item: m, weight: mutWeights[m] })));
    mutations.push(chosen);
    const idx = mutPool.indexOf(chosen);
    if (idx !== -1) mutPool.splice(idx, 1);
  }

  // 2. Choose fitting hull archetype based on mutations & counter profile
  const archWeights = {
    trident: 1.1,
    mantis: 1.0,
    monolith: 0.9,
    orbiter: 1.0,
    sawblade: 1.0
  };
  if (mutations.includes('mortar') || mutations.includes('shielded')) archWeights.monolith *= 2.3;
  if (mutations.includes('blink')) archWeights.mantis *= 2.4;
  if (mutations.includes('flank_volley')) {
    archWeights.orbiter *= 2.2;
    archWeights.trident *= 1.8;
  }
  if (mutations.includes('berserk_low_hp') || mutations.includes('split')) {
    archWeights.sawblade *= 2.1;
    archWeights.mantis *= 1.4;
  }
  if (campingScore > 0.5) {
    archWeights.monolith *= 1.4;
    archWeights.mantis *= 1.4;
  }

  const hullArchetype = weightedPick(
    Object.keys(HULL_ARCHETYPES).map((k) => ({ item: k, weight: archWeights[k] }))
  );
  const arch = HULL_ARCHETYPES[hullArchetype];

  // 3. Scale stats gently with wave, sector depth & mutation count
  const waveBonus = Math.min(0.45, (effectiveWave - 1) * 0.035);
  const sectorBonus = Math.min(0.22, sectorDist / 6000);
  const mutBonus = (mutations.length - 1) * 0.14;

  const radius = Math.round(randRange(arch.radius[0], arch.radius[1]));
  const hpMult = round2(
    clamp(randRange(arch.hpMult[0], arch.hpMult[1]) * (1 + waveBonus * 0.7 + sectorBonus * 0.5) * (playerDps >= 140 ? 1.1 : 1), 0.85, 2.35)
  );
  const speedMult = round2(
    clamp(randRange(arch.speedMult[0], arch.speedMult[1]) * (playerSpeed >= 265 ? 1.08 : 1), 0.75, 1.55)
  );
  const dmgMult = round2(
    clamp(randRange(arch.dmgMult[0], arch.dmgMult[1]) * (1 + waveBonus * 0.45), 0.95, 1.75)
  );
  const scoreMult = round2(clamp(1.3 + mutBonus + waveBonus * 0.5 + sectorBonus, 1.25, 2.5));
  const xpMult = round2(clamp(1.25 + mutBonus + waveBonus * 0.4 + sectorBonus, 1.2, 2.35));
  const creditChance = round2(clamp(0.16 + mutBonus * 0.35 + sectorBonus * 0.25, 0.14, 0.42));

  const palette = pick(SPECIES_PALETTES);
  const name = composeUniqueSpeciesName(mutations[0], hullArchetype);
  const subtitle = buildCounterSubtitle(playerProfile, mutations);

  return {
    id: `ai_species_${token}`,
    name,
    subtitle,
    hullArchetype,
    primaryColor: palette.primaryColor,
    secondaryColor: palette.secondaryColor,
    coreColor: palette.coreColor,
    radius,
    hpMult,
    speedMult,
    dmgMult,
    scoreMult,
    xpMult,
    creditChance,
    mutations
  };
}

/**
 * Look up any previously synthesized AI perk by ID (useful for HUD perk strip).
 */
export function getAiPerkById(id) {
  return aiPerkRegistry.get(id) || null;
}

/**
 * Reset per-session uniqueness caches (optional helper for starting a fresh run).
 */
export function resetAiSynthSession() {
  seenPerkNames.clear();
  seenSpeciesNames.clear();
  aiPerkRegistry.clear();
}
