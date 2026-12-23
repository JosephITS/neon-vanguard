// Neon Vanguard v4 — Enemies, Swarm Fusion, AI-Evolved Species & Multi-Part Bosses
// Zero canvas blur filters: all ships, bosses, fused super-ships, AI species,
// telegraphs, and beams use crisp 2-tone beveled metallic shading, specular rim
// highlights, dark chassis outlines (#020617), and bright inner cores for locked 120 FPS.

const TWO_PI = Math.PI * 2;
const DARK_EDGE = '#020617';
const ARMOR_DARK = '#0b1120';
const ARMOR_MID = '#1e293b';
const ARMOR_STEEL = '#334155';

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function clampWorld(val, halfWorld, radius) {
  if (!Number.isFinite(halfWorld)) return val;
  return clamp(val, -halfWorld + radius, halfWorld - radius);
}

function wrapAngle(a) {
  while (a > Math.PI) a -= TWO_PI;
  while (a < -Math.PI) a += TWO_PI;
  return a;
}

function turnToward(current, target, maxStep) {
  const diff = wrapAngle(target - current);
  if (Math.abs(diff) <= maxStep) return target;
  return current + Math.sign(diff) * maxStep;
}

function toRoman(n) {
  const map = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  return map[n - 1] || String(n);
}

// Fast cached hex color shader for 2-tone metallic armor facets (O(1) hot path)
const _shadeCache = new Map();
function shadeHex(hex, amount) {
  if (typeof hex !== 'string' || hex[0] !== '#') return hex || '#94a3b8';
  const key = `${hex}|${amount}`;
  const cached = _shadeCache.get(key);
  if (cached) return cached;

  let h = hex.slice(1);
  if (h.length === 3) {
    h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  }
  const num = parseInt(h, 16);
  if (Number.isNaN(num)) return hex;

  let r = (num >> 16) & 255;
  let g = (num >> 8) & 255;
  let b = num & 255;

  if (amount >= 0) {
    r = Math.round(r + (255 - r) * amount);
    g = Math.round(g + (255 - g) * amount);
    b = Math.round(b + (255 - b) * amount);
  } else {
    const f = 1 + amount;
    r = Math.round(r * f);
    g = Math.round(g * f);
    b = Math.round(b * f);
  }

  const out =
    '#' +
    ((1 << 24) | (clamp(r, 0, 255) << 16) | (clamp(g, 0, 255) << 8) | clamp(b, 0, 255))
      .toString(16)
      .slice(1);
  if (_shadeCache.size < 512) _shadeCache.set(key, out);
  return out;
}

// ============================================================================
// 0. ADAPTIVE LEVEL + WAVE + TIME DIFFICULTY CURVES (v4 Late-Game Balance)
// ============================================================================

function computeAdaptivePowerCurve(powerScale = 1) {
  const p = Number.isFinite(powerScale) ? Math.max(0.75, powerScale) : 1;
  if (p <= 1) return p;
  // Smooth super-linear ramp above 1.0 so high-level / shop-upgraded builds face real threats
  return p + Math.pow(p - 1, 1.38) * 0.42;
}

function computeDifficultyScale(wave = 1, gameTime = 0, powerScale = 1) {
  const w = Math.max(1, wave);
  const t = Math.max(0, Number.isFinite(gameTime) ? gameTime : 0);
  const base =
    1 +
    (w - 1) * 0.34 +
    Math.pow(Math.max(0, w - 2), 1.62) * 0.24 +
    t * 0.0045;
  return base * computeAdaptivePowerCurve(powerScale);
}

function computeProjSpeedMult(wave = 1, powerScale = 1) {
  const w = Math.max(1, wave);
  const p = Number.isFinite(powerScale) ? Math.max(1, powerScale) : 1;
  const early = Math.max(0, w - 2) * 0.065;
  // Meaningful speed ramp past Wave 4 to keep dodging sharp in late-game
  const lateWaveBoost = w > 4 ? Math.pow(w - 4, 1.18) * 0.075 : 0;
  const powerBoost = Math.min(0.28, Math.max(0, p - 1.2) * 0.065);
  return clamp(1 + early + lateWaveBoost + powerBoost, 1, 2.25);
}

function computeFireRateMult(wave = 1, powerScale = 1) {
  const w = Math.max(1, wave);
  const p = Number.isFinite(powerScale) ? Math.max(1, powerScale) : 1;
  const early = Math.max(0, w - 2) * 0.075;
  // Meaningful firing cadence ramp past Wave 4
  const lateWaveBoost = w > 4 ? Math.pow(w - 4, 1.2) * 0.095 : 0;
  const powerBoost = Math.min(0.36, Math.max(0, p - 1.2) * 0.085);
  return clamp(1 + early + lateWaveBoost + powerBoost, 1, 2.65);
}

function computeDmgScale(wave = 1, powerScale = 1) {
  const w = Math.max(1, wave);
  const rawP = Number.isFinite(powerScale) ? Math.max(0.8, powerScale) : 1;
  // Smooth logarithmic damage pressure for high powerScale (lethal yet fair)
  const p = rawP <= 1 ? rawP : clamp(1 + Math.log2(rawP) * 0.48, 1, 2.15);
  return (1 + (w - 1) * 0.115 + Math.pow(Math.max(0, w - 3), 1.28) * 0.05) * p;
}

// ============================================================================
// 1. BOSS ARCHETYPES (5 Iconic Multi-Part Bosses, Waves 3, 6, 9, 12, 15+)
// ============================================================================

export const BOSS_ARCHETYPES = [
  {
    id: 'carrier',
    wave: 3,
    name: 'SKYRAIDER CARRIER',
    subtitle: 'Twin-Hull Assault Carrier',
    radius: 48,
    baseHp: 980,
    speed: 82,
    dmg: 26,
    xp: 260,
    score: 1300,
    color: '#f43f5e',
    accentColor: '#fb923c',
    coreColor: '#fde047',
    hullDark: '#4c0519'
  },
  {
    id: 'mothership',
    wave: 6,
    name: 'OMEGA MOTHERSHIP',
    subtitle: 'Hyper-Laser Orbital Saucer',
    radius: 50,
    baseHp: 1120,
    speed: 90,
    dmg: 29,
    xp: 325,
    score: 1700,
    color: '#a855f7',
    accentColor: '#38bdf8',
    coreColor: '#e0f2fe',
    hullDark: '#2e1065'
  },
  {
    id: 'leviathan',
    wave: 9,
    name: 'VOID LEVIATHAN',
    subtitle: 'Articulated 8-Segment Serpent',
    radius: 34,
    baseHp: 1080,
    speed: 146,
    dmg: 32,
    xp: 400,
    score: 2250,
    color: '#10b981',
    accentColor: '#f43f5e',
    coreColor: '#67e8f9',
    hullDark: '#022c22'
  },
  {
    id: 'battleship',
    wave: 12,
    name: 'AEGIS DREADNOUGHT',
    subtitle: 'Tri-Wing Rail-Laser Battleship',
    radius: 52,
    baseHp: 1260,
    speed: 78,
    dmg: 35,
    xp: 480,
    score: 2800,
    color: '#38bdf8',
    accentColor: '#f59e0b',
    coreColor: '#fef08a',
    hullDark: '#0c2340'
  },
  {
    id: 'overlord',
    wave: 15,
    name: 'ASTRAL OVERLORD',
    subtitle: 'Six-Pointed Star-Prism Core',
    radius: 50,
    baseHp: 1380,
    speed: 106,
    dmg: 38,
    xp: 600,
    score: 3650,
    color: '#ec4899',
    accentColor: '#facc15',
    coreColor: '#22d3ee',
    hullDark: '#500724'
  }
];

// ============================================================================
// 2. REGULAR ENEMY DEFINITIONS (8 Distinct Classes)
// ============================================================================

const ENEMY_DEFS = {
  scout: {
    name: 'Crimson Dart',
    radius: 13,
    hp: 32,
    speed: 128,
    speedPerWave: 3.6,
    dmg: 11,
    xp: 12,
    score: 45,
    color: '#fb7185',
    accentColor: '#fda4af',
    shape: 'dart',
    creditChance: 0.04
  },
  viper: {
    name: 'Solar Viper',
    radius: 14,
    hp: 46,
    speed: 164,
    speedPerWave: 4.4,
    dmg: 14,
    xp: 18,
    score: 75,
    color: '#f97316',
    accentColor: '#fde047',
    shape: 'viper',
    creditChance: 0.07
  },
  saucer: {
    name: 'Plasma Saucer',
    radius: 16,
    hp: 66,
    speed: 105,
    speedPerWave: 2.5,
    dmg: 14,
    xp: 26,
    score: 110,
    color: '#c084fc',
    accentColor: '#38bdf8',
    shape: 'ufo',
    shoots: true,
    shootCd: 1.85,
    creditChance: 0.12
  },
  cruiser: {
    name: 'Hex Dreadnought',
    radius: 23,
    hp: 164,
    speed: 78,
    speedPerWave: 2.0,
    dmg: 22,
    xp: 54,
    score: 205,
    color: '#ef4444',
    accentColor: '#38bdf8',
    shape: 'hex',
    creditChance: 0.28
  },
  splitter: {
    name: 'Prism Splitter',
    radius: 17,
    hp: 82,
    speed: 132,
    speedPerWave: 2.8,
    dmg: 17,
    xp: 32,
    score: 145,
    color: '#facc15',
    accentColor: '#fb923c',
    shape: 'diamond',
    splits: true,
    splitCount: 3,
    creditChance: 0.18
  },
  mini: {
    name: 'Shard Swarmer',
    radius: 9,
    hp: 18,
    speed: 188,
    speedPerWave: 3.8,
    dmg: 8,
    xp: 8,
    score: 30,
    color: '#fde047',
    accentColor: '#fef9c3',
    shape: 'mini',
    creditChance: 0.03
  },
  sniper: {
    name: 'Rail Needle',
    radius: 15,
    hp: 58,
    speed: 118,
    speedPerWave: 2.4,
    dmg: 16,
    xp: 36,
    score: 160,
    color: '#22d3ee',
    accentColor: '#e879f9',
    shape: 'sniper',
    shoots: true,
    shootCd: 2.05,
    creditChance: 0.16
  },
  lancer: {
    name: 'Vanguard Rammer',
    radius: 18,
    hp: 112,
    speed: 118,
    speedPerWave: 3.0,
    dmg: 24,
    xp: 44,
    score: 180,
    color: '#10b981',
    accentColor: '#f43f5e',
    shape: 'lancer',
    creditChance: 0.2
  }
};

export function pickWaveEnemyType(wave = 1) {
  const r = Math.random();
  if (wave <= 1) {
    return r < 0.72 ? 'scout' : 'viper';
  }
  if (wave === 2) {
    if (r < 0.40) return 'scout';
    if (r < 0.64) return 'viper';
    if (r < 0.85) return 'saucer';
    return 'sniper';
  }
  if (wave === 3) {
    if (r < 0.25) return 'scout';
    if (r < 0.43) return 'viper';
    if (r < 0.61) return 'saucer';
    if (r < 0.75) return 'cruiser';
    if (r < 0.88) return 'sniper';
    return 'lancer';
  }
  if (wave <= 6) {
    if (r < 0.17) return 'scout';
    if (r < 0.31) return 'viper';
    if (r < 0.47) return 'saucer';
    if (r < 0.61) return 'cruiser';
    if (r < 0.73) return 'splitter';
    if (r < 0.87) return 'sniper';
    return 'lancer';
  }
  // Wave 7+: high ranged & elite pressure to prevent AFK play
  if (r < 0.11) return 'scout';
  if (r < 0.24) return 'viper';
  if (r < 0.41) return 'saucer';
  if (r < 0.56) return 'cruiser';
  if (r < 0.69) return 'splitter';
  if (r < 0.85) return 'sniper';
  return 'lancer';
}

export function createEnemy(type, x, y, wave = 1, gameTime = 0, powerScale = 1) {
  const resolvedType = ENEMY_DEFS[type] ? type : 'scout';
  const d = ENEMY_DEFS[resolvedType];
  const w = Math.max(1, wave);
  const p = Number.isFinite(powerScale) ? Math.max(0.75, powerScale) : 1;
  const scale = computeDifficultyScale(w, gameTime, p);
  const dmgScale = computeDmgScale(w, p);
  const projSpeedMult = computeProjSpeedMult(w, p);
  const fireRateMult = computeFireRateMult(w, p);
  const maxHp = Math.round(d.hp * scale);
  const speedBonus = Math.min(
    165,
    (w - 1) * d.speedPerWave + Math.pow(Math.max(0, w - 2), 1.18) * 4.4 + Math.min(34, Math.max(0, p - 1) * 8)
  );

  const en = {
    type: resolvedType,
    isBoss: false,
    bossType: null,
    isFused: false,
    fusedType: null,
    isAiEvolved: false,
    canFuse: true,
    wave: w,
    powerScale: p,
    timeSlowMult: 1,
    hasShieldBreaker: resolvedType === 'sniper' || (resolvedType === 'cruiser' && w >= 6),
    projSpeedMult,
    fireRateMult,
    name: d.name,
    x,
    y,
    vx: 0,
    vy: 0,
    angle: 0,
    radius: d.radius,
    hp: maxHp,
    maxHp,
    _lastHp: maxHp,
    shieldHp: 0,
    shieldMax: 0,
    shieldFlash: 0,
    speed: d.speed + speedBonus,
    dmg: Math.round(d.dmg * dmgScale),
    xp: d.xp,
    score: d.score,
    color: d.color,
    accentColor: d.accentColor,
    coreColor: '#ffffff',
    shape: d.shape,
    shoots: !!d.shoots || (resolvedType === 'cruiser' && w >= 4),
    shootCd: d.shootCd
      ? (d.shootCd / fireRateMult) * (0.7 + Math.random() * 0.5)
      : resolvedType === 'cruiser' && w >= 4
      ? (w >= 6 ? 1.85 : 2.2) / Math.sqrt(fireRateMult)
      : 0,
    splits: !!d.splits,
    splitCount: d.splitCount || 0,
    creditChance: d.creditChance,
    creditDrops: 0,
    creditBonus: 0,
    hitFlash: 0,
    slowTimer: 0,
    wobble: Math.random() * TWO_PI,
    orbitDir: Math.random() < 0.5 ? 1 : -1,
    // Sniper fields
    sniperState: 'move',
    aimTimer: 0,
    aimDuration: clamp(0.85 - Math.max(0, w - 3) * 0.032 - Math.min(0.1, Math.max(0, p - 1) * 0.025), 0.54, 0.85),
    aimAngle: 0,
    // Lancer fields
    lancerState: 'stalk',
    chargeTimer: 0,
    dashTimer: 0,
    dashCd: (1.4 + Math.random() * 0.9) / Math.sqrt(fireRateMult),
    dashVx: 0,
    dashVy: 0
  };

  return en;
}

// ============================================================================
// 2B. SWARM FUSION FACTORY (4 Composite Super-Ship Classes)
// ============================================================================

const LIGHT_TYPES = new Set(['scout', 'viper', 'mini']);
const RANGED_TYPES = new Set(['saucer', 'sniper']);
const HEAVY_TYPES = new Set(['cruiser', 'lancer']);

function classifyFusionType(sourceEnemies) {
  let lightCount = 0;
  let rangedCount = 0;
  let heavyCount = 0;
  const total = sourceEnemies.length;

  for (const s of sourceEnemies) {
    const t = s?.type || 'scout';
    if (LIGHT_TYPES.has(t)) lightCount++;
    else if (RANGED_TYPES.has(t)) rangedCount++;
    else if (HEAVY_TYPES.has(t)) heavyCount++;
  }

  if (total > 0 && lightCount === total) return 'chimera';
  if (rangedCount >= Math.ceil(total / 2) && rangedCount > heavyCount) return 'prism_matrix';
  if (heavyCount >= Math.ceil(total / 2) && heavyCount >= rangedCount) return 'juggernaut';
  return 'apex_hybrid';
}

const FUSED_SPECS = {
  chimera: {
    name: 'SWARM CHIMERA',
    baseRadius: 24,
    color: '#fb923c',
    accentColor: '#fb7185',
    coreColor: '#fde047',
    speedFloor: 162,
    speedMult: 1.12,
    dmgMult: 1.35,
    shieldFrac: 0,
    splits: false,
    splitCount: 0
  },
  prism_matrix: {
    name: 'PRISM MATRIX',
    baseRadius: 27,
    color: '#c084fc',
    accentColor: '#22d3ee',
    coreColor: '#f43f5e',
    speedFloor: 112,
    speedMult: 0.96,
    dmgMult: 1.4,
    shieldFrac: 0,
    splits: false,
    splitCount: 0
  },
  juggernaut: {
    name: 'TITAN JUGGERNAUT',
    baseRadius: 31,
    color: '#ef4444',
    accentColor: '#38bdf8',
    coreColor: '#facc15',
    speedFloor: 102,
    speedMult: 0.94,
    dmgMult: 1.55,
    shieldFrac: 0.36,
    splits: false,
    splitCount: 0
  },
  apex_hybrid: {
    name: 'APEX HYBRID',
    baseRadius: 28,
    color: '#ec4899',
    accentColor: '#22d3ee',
    coreColor: '#fde047',
    speedFloor: 138,
    speedMult: 1.05,
    dmgMult: 1.45,
    shieldFrac: 0.16,
    splits: true,
    splitCount: 2
  }
};

export function createFusedEnemy(sourceEnemies, wave = 1, gameTime = 0, powerScale = 1) {
  const sources =
    Array.isArray(sourceEnemies) && sourceEnemies.length > 0
      ? sourceEnemies
      : [createEnemy('scout', 0, 0, wave, gameTime, powerScale), createEnemy('viper', 0, 0, wave, gameTime, powerScale)];

  const w = Math.max(1, wave);
  const t = Math.max(0, Number.isFinite(gameTime) ? gameTime : 0);
  const pScale = Number.isFinite(powerScale) ? Math.max(0.85, powerScale) : 1;
  const count = sources.length;
  const fusedType = classifyFusionType(sources);
  const spec = FUSED_SPECS[fusedType];

  let sumX = 0;
  let sumY = 0;
  let sumRemHp = 0;
  let sumXp = 0;
  let sumScore = 0;
  let sumSpeed = 0;
  let sumSourcePower = 0;
  let maxDmg = 14;
  const sourceColors = [];

  for (const s of sources) {
    sumX += Number.isFinite(s.x) ? s.x : 0;
    sumY += Number.isFinite(s.y) ? s.y : 0;
    const remHp = Math.max(12, Number.isFinite(s.hp) && s.hp > 0 ? s.hp : s.maxHp || 45);
    sumRemHp += remHp;
    sumXp += s.xp || 16;
    sumScore += s.score || 60;
    sumSpeed += s.speed || 120;
    sumSourcePower += Number.isFinite(s.powerScale) ? Math.max(0.75, s.powerScale) : 1;
    if ((s.dmg || 0) > maxDmg) maxDmg = s.dmg;
    if (s.color && sourceColors.length < 3) sourceColors.push(s.color);
  }

  const cx = sumX / count;
  const cy = sumY / count;
  const avgSourcePower = sumSourcePower / count;
  const relativePower = pScale / avgSourcePower;
  const waveScale = 1 + (w - 1) * 0.08 + Math.pow(Math.max(0, w - 2), 1.25) * 0.035 + t * 0.0008;
  // Converges smoothly whether sources were pre-scaled by powerScale or unscaled
  const adaptivePowerBoost =
    computeAdaptivePowerCurve(Math.max(0.85, relativePower)) * (1 + Math.max(0, pScale - 1) * 0.16);
  const maxHp = Math.round(sumRemHp * 1.48 * waveScale * adaptivePowerBoost);
  const shieldMax = spec.shieldFrac > 0 ? Math.round(maxHp * spec.shieldFrac) : 0;
  const radius = clamp(Math.round(spec.baseRadius + Math.min(4, (count - 1) * 1.6)), 24, 34);
  const projSpeedMult = computeProjSpeedMult(w, pScale);
  const fireRateMult = computeFireRateMult(w, pScale);
  const avgSpeed = sumSpeed / count;
  const dmgPowerBoost =
    (relativePower > 1 ? computeDmgScale(1, relativePower) : 1) * (1 + Math.min(0.25, Math.max(0, pScale - 1) * 0.05));

  return {
    type: fusedType,
    isBoss: false,
    bossType: null,
    isFused: true,
    fusedType,
    fusedCount: count,
    isAiEvolved: false,
    canFuse: false,
    wave: w,
    powerScale: pScale,
    timeSlowMult: 1,
    maxHitFraction: 0.28,
    hasShieldBreaker: fusedType === 'prism_matrix' || w >= 6,
    projSpeedMult,
    fireRateMult,
    name: spec.name,
    x: cx,
    y: cy,
    vx: 0,
    vy: 0,
    angle: sources[0]?.angle || 0,
    radius,
    hp: maxHp,
    maxHp,
    _lastHp: maxHp,
    shieldHp: shieldMax,
    shieldMax,
    shieldFlash: 0,
    speed:
      Math.max(spec.speedFloor, Math.round(avgSpeed * spec.speedMult)) +
      Math.min(62, (w - 1) * 3.2 + Math.min(20, Math.max(0, pScale - 1) * 5)),
    dmg: Math.round(maxDmg * spec.dmgMult * dmgPowerBoost),
    xp: Math.round(sumXp * 2.6),
    score: Math.round(sumScore * 2.5),
    creditChance: 0.95,
    creditBonus: 14 + w * 3,
    creditDrops: Math.max(2, Math.round(2 + w * 0.35)),
    color: spec.color,
    accentColor: spec.accentColor,
    coreColor: spec.coreColor,
    sourceColors: sourceColors.length ? sourceColors : [spec.color, spec.accentColor],
    shape: fusedType,
    shoots: true,
    shootCd: 0.95 / fireRateMult,
    specialCd: 2.2 / fireRateMult,
    splits: spec.splits,
    splitCount: spec.splitCount,
    hitFlash: 0,
    slowTimer: 0,
    fusePulse: 1.0,
    wobble: Math.random() * TWO_PI,
    orbitDir: Math.random() < 0.5 ? 1 : -1,
    // Burst / dash / sniper states used by fused classes
    burstShotsLeft: 0,
    burstDelay: 0,
    burstPhase: 0,
    sniperState: 'move',
    aimTimer: 0,
    aimDuration: clamp(0.8 - Math.max(0, w - 3) * 0.028 - Math.min(0.08, Math.max(0, pScale - 1) * 0.02), 0.54, 0.8),
    aimAngle: 0,
    sniperCd: 2.8 / fireRateMult,
    lancerState: 'stalk',
    chargeTimer: 0,
    dashTimer: 0,
    dashCd: 2.3 / Math.sqrt(fireRateMult),
    dashVx: 0,
    dashVy: 0
  };
}

// ============================================================================
// 2C. AI-EVOLVED ENEMY FACTORY (5 Procedural Hull Archetypes + 6 Mutations)
// ============================================================================

const VALID_AI_ARCHETYPES = new Set(['trident', 'mantis', 'monolith', 'orbiter', 'sawblade']);

export function createAiEvolvedEnemy(blueprint, x, y, wave = 1, gameTime = 0, powerScale = 1) {
  const bp = blueprint && typeof blueprint === 'object' ? blueprint : {};
  const w = Math.max(1, wave);
  const p = Number.isFinite(powerScale) ? Math.max(0.75, powerScale) : 1;
  const diffScale = computeDifficultyScale(w, gameTime, p);
  const dmgScale = computeDmgScale(w, p);
  const projSpeedMult = computeProjSpeedMult(w, p);
  const fireRateMult = computeFireRateMult(w, p);

  const hullArchetype = VALID_AI_ARCHETYPES.has(bp.hullArchetype) ? bp.hullArchetype : 'trident';
  const mutations = Array.isArray(bp.mutations) ? [...bp.mutations] : [];
  const hasShield = mutations.includes('shielded');
  const hasSplit = mutations.includes('split');
  const hasRangedMutation = mutations.includes('flank_volley') || mutations.includes('mortar');

  const hpMult = Number.isFinite(bp.hpMult) ? bp.hpMult : 1.3;
  const speedMult = Number.isFinite(bp.speedMult) ? bp.speedMult : 1.05;
  const dmgMult = Number.isFinite(bp.dmgMult) ? bp.dmgMult : 1.15;
  const xpMult = Number.isFinite(bp.xpMult) ? bp.xpMult : 1.45;
  const scoreMult = Number.isFinite(bp.scoreMult) ? bp.scoreMult : 1.5;

  const maxHp = Math.round(74 * diffScale * hpMult);
  const shieldMax = hasShield ? Math.round(maxHp * 0.42) : 0;
  const baseSpeed =
    124 + Math.min(148, (w - 1) * 3.4 + Math.pow(Math.max(0, w - 2), 1.15) * 4.0 + Math.min(30, Math.max(0, p - 1) * 7));
  const radius = clamp(Math.round(bp.radius || 17), 13, 28);

  return {
    type: bp.id || `ai_${hullArchetype}`,
    isBoss: false,
    bossType: null,
    isFused: false,
    fusedType: null,
    isAiEvolved: true,
    aiBlueprint: bp,
    hullArchetype,
    mutations,
    canFuse: true,
    wave: w,
    powerScale: p,
    timeSlowMult: 1,
    projSpeedMult,
    fireRateMult,
    name: bp.name || 'Evolved Vanguard',
    subtitle: bp.subtitle || 'AI-Evolved Strain',
    x,
    y,
    vx: 0,
    vy: 0,
    angle: 0,
    radius,
    hp: maxHp,
    maxHp,
    _lastHp: maxHp,
    shieldHp: shieldMax,
    shieldMax,
    shieldFlash: 0,
    speed: Math.round(baseSpeed * speedMult),
    dmg: Math.round(16 * dmgScale * dmgMult),
    xp: Math.round((34 + w * 4) * xpMult),
    score: Math.round((155 + w * 20) * scoreMult),
    creditChance: clamp(bp.creditChance ?? 0.32, 0.1, 0.85),
    creditDrops: 0,
    creditBonus: 4 + Math.floor(w * 1.2),
    color: bp.primaryColor || '#38bdf8',
    accentColor: bp.secondaryColor || '#a855f7',
    coreColor: bp.coreColor || '#fde047',
    shape: hullArchetype,
    shoots: hasRangedMutation || hullArchetype === 'orbiter' || hullArchetype === 'monolith',
    shootCd: (1.6 + Math.random() * 0.6) / fireRateMult,
    splits: hasSplit,
    splitCount: hasSplit ? (w >= 6 ? 3 : 2) : 0,
    hitFlash: 0,
    slowTimer: 0,
    wobble: Math.random() * TWO_PI,
    orbitDir: Math.random() < 0.5 ? 1 : -1,
    // Mutation timers & FX states
    blinkCd: (2.2 + Math.random() * 1.1) / Math.sqrt(fireRateMult),
    blinkFlash: 0,
    blinkFromX: x,
    blinkFromY: y,
    mortarCd: (2.3 + Math.random() * 1.0) / Math.sqrt(fireRateMult),
    mortarFlash: 0,
    flankVolleyCd: (1.7 + Math.random() * 0.8) / fireRateMult,
    berserkActive: false
  };
}

// ============================================================================
// 3. BOSS FACTORY (Adaptive Level + Wave + Time Scaling & Per-Hit Damage Cap)
// ============================================================================

export function createBoss(wave, x, y, powerScale = 1, gameTime = 0) {
  const w = Math.max(3, wave || 3);
  const tier = Math.max(1, Math.floor(w / 3));
  const idx = (tier - 1) % BOSS_ARCHETYPES.length;
  const cycle = Math.floor((tier - 1) / BOSS_ARCHETYPES.length);
  const arch = BOSS_ARCHETYPES[idx];

  const pScale = Number.isFinite(powerScale) ? Math.max(0.85, powerScale) : 1;
  const t = Math.max(0, Number.isFinite(gameTime) ? gameTime : 0);
  const powerHpMult = computeAdaptivePowerCurve(pScale);
  const timeMult = 1 + t * 0.0025;
  const hpScale =
    Math.pow(1.75, tier - 1) *
    (1 + Math.max(0, w - 3) * 0.12 + Math.pow(Math.max(0, w - 5), 1.35) * 0.045) *
    timeMult *
    powerHpMult;
  const maxHp = Math.round(arch.baseHp * hpScale);
  const displayName = cycle > 0 ? `${arch.name} MK-${toRoman(cycle + 1)}` : arch.name;
  const projSpeedMult = computeProjSpeedMult(w, pScale);
  const fireRateMult = computeFireRateMult(w, pScale);
  const bossRate = Math.pow(fireRateMult, 0.72);
  const dmgPowerMult = pScale <= 1 ? pScale : clamp(1 + Math.log2(pScale) * 0.45, 1, 2.0);
  const bossDmg = Math.round((arch.dmg + (tier - 1) * 5.0) * dmgPowerMult * (1 + Math.min(0.45, t * 0.0005)));

  const boss = {
    type: 'boss',
    isBoss: true,
    bossType: arch.id,
    isFused: false,
    isAiEvolved: false,
    canFuse: false,
    wave: w,
    tier,
    powerScale: pScale,
    timeSlowMult: 1,
    maxHitFraction: 0.08,
    hasShieldBreaker: true,
    projSpeedMult,
    fireRateMult,
    phase: 1,
    phaseFlash: 0,
    name: displayName,
    subtitle: arch.subtitle,
    x,
    y,
    vx: 0,
    vy: 0,
    angle: 0,
    radius: arch.radius,
    hp: maxHp,
    maxHp,
    _lastHp: maxHp,
    shieldHp: 0,
    shieldMax: 0,
    shieldFlash: 0,
    speed: arch.speed + (tier - 1) * 9 + Math.min(28, Math.max(0, pScale - 1) * 6),
    dmg: bossDmg,
    xp: Math.round(arch.xp * (1 + (tier - 1) * 0.3)),
    score: Math.round(arch.score * (1 + (tier - 1) * 0.5)),
    creditDrops: 8 + tier * 3,
    creditChance: 1,
    creditBonus: 18 + tier * 6,
    color: arch.color,
    accentColor: arch.accentColor,
    coreColor: arch.coreColor,
    hullDark: arch.hullDark,
    shape: arch.id,
    shoots: true,
    shootCd: 1.15 / bossRate,
    attackCd: 2.0 / bossRate,
    specialCd: 3.1 / bossRate,
    burstPhase: 0,
    attackCycle: 0,
    hitFlash: 0,
    slowTimer: 0,
    wobble: 0,
    orbitAngle: 0,
    orbitDir: 1,
    aimAngle: 0,
    turretAngle: 0,
    chargeTimer: 0,
    bayGlow: 0,
    minionCd: 3.5 / Math.sqrt(bossRate),
    beamHitCd: 0,
    bladeExpand: 0,
    // Leviathan lunge & 7 trailing segments (8 total segments with head)
    lungeState: 'slither',
    lungeTimer: 0,
    lungeCd: 2.6 / Math.sqrt(bossRate),
    lungeAngle: 0,
    flankCd: 1.4 / bossRate,
    flankToggle: 0,
    segments: [],
    // Active / telegraphed beams for Mothership, Battleship, Overlord
    lasers: []
  };

  if (arch.id === 'leviathan') {
    const radii = [27, 25, 23, 21, 19, 17, 14];
    const spacings = [33, 29, 27, 25, 23, 21, 19];
    let distBack = 0;
    for (let i = 0; i < radii.length; i++) {
      distBack += spacings[i];
      boss.segments.push({
        x: x - distBack,
        y,
        angle: 0,
        radius: radii[i],
        spacing: spacings[i],
        fireFlash: 0
      });
    }
  }

  return boss;
}

// ============================================================================
// 4. UPDATE BEHAVIOR (Regular, Fused Super-Ships, AI Mutations, Bosses)
// ============================================================================

function syncShieldAbsorption(en, dt, helpers) {
  if (en.shieldFlash > 0) en.shieldFlash = Math.max(0, en.shieldFlash - dt);
  if (!en.shieldMax || en.shieldMax <= 0) {
    en._lastHp = en.hp;
    return;
  }

  // If engine reduced en.hp directly while shieldHp is still active, absorb into shield
  if (en.shieldHp > 0 && Number.isFinite(en._lastHp) && en.hp < en._lastHp) {
    const hpLost = en._lastHp - en.hp;
    const absorbed = Math.min(en.shieldHp, hpLost);
    en.shieldHp = Math.max(0, en.shieldHp - absorbed);
    en.hp = Math.min(en.maxHp, en.hp + absorbed * 0.72);
    en.shieldFlash = 0.24;
    if (en.shieldHp <= 0) {
      helpers?.spawnShockwave?.(en.x, en.y, en.radius * 2.4, '#38bdf8');
    }
  } else if (en.shieldHp <= 0 && en._hadShield) {
    en._hadShield = false;
    helpers?.spawnShockwave?.(en.x, en.y, en.radius * 2.4, '#38bdf8');
  }
  if (en.shieldHp > 0) en._hadShield = true;
  en._lastHp = en.hp;
}

function checkBeamHitPlayer(laser, player, beamDmg, en, helpers) {
  if (laser.state !== 'active' || en.beamHitCd > 0) return;
  const dx = Math.cos(laser.angle);
  const dy = Math.sin(laser.angle);
  const px = player.x - laser.ox;
  const py = player.y - laser.oy;
  const proj = px * dx + py * dy;
  if (proj < -player.radius || proj > laser.length + player.radius) return;

  const clamped = proj < 0 ? 0 : proj > laser.length ? laser.length : proj;
  const cx = laser.ox + dx * clamped;
  const cy = laser.oy + dy * clamped;
  const ex = player.x - cx;
  const ey = player.y - cy;
  const hitR = laser.width * 0.52 + player.radius - 2;
  if (ex * ex + ey * ey <= hitR * hitR) {
    en.beamHitCd = 0.26;
    helpers?.damagePlayer?.(beamDmg);
  }
}

function updateBossLasers(en, dt, slowMult, timeSlowMult, player, helpers) {
  if (!en.lasers || en.lasers.length === 0) return;
  if (en.beamHitCd > 0) en.beamHitCd -= dt;

  const cosA = Math.cos(en.angle);
  const sinA = Math.sin(en.angle);
  const beamDmg = Math.round(en.dmg * 0.85);

  for (let i = en.lasers.length - 1; i >= 0; i--) {
    const l = en.lasers[i];
    const lx = l.localX || 0;
    const ly = l.localY || 0;
    l.ox = en.x + lx * cosA - ly * sinA;
    l.oy = en.y + lx * sinA + ly * cosA;

    const stepRate = l.state === 'telegraph' ? timeSlowMult : slowMult;
    l.timer -= dt * stepRate;

    if (l.state === 'telegraph') {
      if (l.trackPlayer && l.timer > l.duration * 0.55) {
        const target = helpers?.tauntTarget || player;
        const aim = Math.atan2(target.y - l.oy, target.x - l.ox);
        l.angle = turnToward(l.angle, aim + (l.angleOffset || 0), 1.45 * dt * stepRate);
      } else if (l.telegraphAngVel) {
        l.angle += l.telegraphAngVel * dt * stepRate;
      }

      if (l.timer <= 0) {
        l.state = 'active';
        l.timer = l.activeDuration;
        l.duration = l.activeDuration;
        if (!l._firedSfx) {
          l._firedSfx = true;
          helpers?.onBossLaser?.(en);
        }
      }
    } else {
      if (l.angVel) {
        l.angle += l.angVel * dt * slowMult;
      }
      checkBeamHitPlayer(l, player, beamDmg, en, helpers);
      if (l.timer <= 0) {
        en.lasers.splice(i, 1);
      }
    }
  }
}

function updateCarrierBoss(en, dt, slowMult, speedMult, target, dist, dx, dy, halfWorld, helpers) {
  const isP2 = en.phase >= 2;
  const pSpd = en.projSpeedMult || 1;
  const fRate = Math.pow(en.fireRateMult || 1, 0.68);
  const desiredAngle = Math.atan2(dy, dx);
  en.angle = turnToward(en.angle, desiredAngle, (isP2 ? 1.85 : 1.4) * dt * slowMult);
  en.turretAngle = desiredAngle;
  en.wobble += dt * 1.8 * slowMult;

  const dirX = dx / dist;
  const dirY = dy / dist;
  const perpX = -dirY;
  const perpY = dirX;
  let moveX = perpX * Math.sin(en.wobble * 0.7) * 0.75;
  let moveY = perpY * Math.sin(en.wobble * 0.7) * 0.75;
  if (dist > 310) {
    moveX += dirX * 0.92;
    moveY += dirY * 0.92;
  } else if (dist < 210) {
    moveX -= dirX * 0.55;
    moveY -= dirY * 0.55;
  }

  const spd = en.speed * (isP2 ? 1.2 : 1) * slowMult * speedMult;
  en.vx = moveX * spd;
  en.vy = moveY * spd;
  en.x = clampWorld(en.x + en.vx * dt, halfWorld, en.radius);
  en.y = clampWorld(en.y + en.vy * dt, halfWorld, en.radius);

  // Twin Deck Turrets (Shield-Breaker energy bolts)
  en.shootCd -= dt * slowMult;
  if (en.shootCd <= 0) {
    const cosA = Math.cos(en.angle);
    const sinA = Math.sin(en.angle);
    const turretOffsets = [
      { lx: 10, ly: -34 },
      { lx: 10, ly: 34 }
    ];
    const bulletSpeed = (isP2 ? 295 : 256) * pSpd;

    if (!isP2) {
      for (const off of turretOffsets) {
        const tx = en.x + off.lx * cosA - off.ly * sinA;
        const ty = en.y + off.lx * sinA + off.ly * cosA;
        const baseA = Math.atan2(target.y - ty, target.x - tx);
        for (let k = -1; k <= 1; k += 2) {
          const a = baseA + k * 0.08;
          helpers?.spawnEnemyBullet?.({
            x: tx,
            y: ty,
            vx: Math.cos(a) * bulletSpeed,
            vy: Math.sin(a) * bulletSpeed,
            radius: 6.2,
            dmg: Math.round(en.dmg * 0.62),
            color: '#fb7185',
            life: 3.4,
            shieldBreaker: true,
            shieldDmgMult: 1.45
          });
        }
      }
      en.shootCd = 1.5 / fRate;
    } else {
      en.burstPhase = (en.burstPhase + 1) % 2;
      const count = en.burstPhase === 0 ? 5 : 4;
      const spread = en.burstPhase === 0 ? 0.16 : 0.21;
      for (const off of turretOffsets) {
        const tx = en.x + off.lx * cosA - off.ly * sinA;
        const ty = en.y + off.lx * sinA + off.ly * cosA;
        const baseA = Math.atan2(target.y - ty, target.x - tx);
        for (let k = 0; k < count; k++) {
          const a = baseA + (k - (count - 1) / 2) * spread;
          helpers?.spawnEnemyBullet?.({
            x: tx,
            y: ty,
            vx: Math.cos(a) * bulletSpeed,
            vy: Math.sin(a) * bulletSpeed,
            radius: 6.6,
            dmg: Math.round(en.dmg * 0.66),
            color: k % 2 === 0 ? '#fb923c' : '#f43f5e',
            life: 3.5,
            shieldBreaker: true,
            shieldDmgMult: 1.45
          });
        }
      }
      en.shootCd = 1.32 / fRate;
    }
  }

  // Launch Bays — Interceptor Drones
  en.minionCd -= dt * slowMult;
  if (en.minionCd <= 0.75 && en.minionCd > 0) {
    en.bayGlow = clamp(1 - en.minionCd / 0.75, 0, 1);
  } else if (en.minionCd <= 0) {
    en.bayGlow = 1;
    const cosA = Math.cos(en.angle);
    const sinA = Math.sin(en.angle);
    const bays = [
      { lx: -10, ly: -44, kind: 'scout' },
      { lx: -10, ly: 44, kind: isP2 ? 'viper' : 'scout' }
    ];
    if (isP2) {
      bays.push({ lx: -40, ly: 0, kind: 'mini' });
    }
    for (const bay of bays) {
      const mx = clampWorld(en.x + bay.lx * cosA - bay.ly * sinA, halfWorld, 30);
      const my = clampWorld(en.y + bay.lx * sinA + bay.ly * cosA, halfWorld, 30);
      helpers?.spawnMinion?.(bay.kind, mx, my);
    }
    en.minionCd = (isP2 ? 4.0 : 5.1) / Math.sqrt(fRate);
  } else {
    en.bayGlow = Math.max(0, en.bayGlow - dt * 2.2 * slowMult);
  }
}

function updateMothershipBoss(en, dt, slowMult, speedMult, target, dist, dx, dy, halfWorld, helpers) {
  const isP2 = en.phase >= 2;
  const pSpd = en.projSpeedMult || 1;
  const fRate = Math.pow(en.fireRateMult || 1, 0.68);
  const laserActive = en.lasers.length > 0;

  en.orbitAngle += dt * (isP2 ? 2.6 : 1.65) * slowMult;
  en.angle += dt * (isP2 ? 1.2 : 0.8) * slowMult;
  en.wobble += dt * 1.4 * slowMult;

  const dirX = dx / dist;
  const dirY = dy / dist;
  const perpX = -dirY * en.orbitDir;
  const perpY = dirX * en.orbitDir;
  let moveX = perpX * 0.74;
  let moveY = perpY * 0.74;
  if (dist > 280) {
    moveX += dirX * 0.78;
    moveY += dirY * 0.78;
  } else if (dist < 170) {
    moveX -= dirX * 0.45;
    moveY -= dirY * 0.45;
  }

  const moveFactor = laserActive ? 0.34 : 1;
  const spd = en.speed * (isP2 ? 1.18 : 1) * slowMult * speedMult * moveFactor;
  en.vx = moveX * spd;
  en.vy = moveY * spd;
  en.x = clampWorld(en.x + en.vx * dt, halfWorld, en.radius);
  en.y = clampWorld(en.y + en.vy * dt, halfWorld, en.radius);

  // Spiral Bullet Curtains (Alternating Shield-Breaker arms)
  en.shootCd -= dt * slowMult;
  if (en.shootCd <= 0) {
    const arms = isP2 ? 8 : 6;
    const baseA = en.orbitAngle * 1.3;
    const bSpd = (isP2 ? 255 : 222) * pSpd;
    for (let k = 0; k < arms; k++) {
      const a = baseA + (k * TWO_PI) / arms;
      const isBreaker = k % 2 === 0;
      helpers?.spawnEnemyBullet?.({
        x: en.x + Math.cos(a) * (en.radius * 0.85),
        y: en.y + Math.sin(a) * (en.radius * 0.85),
        vx: Math.cos(a) * bSpd,
        vy: Math.sin(a) * bSpd,
        radius: isBreaker ? 6.2 : 5.5,
        dmg: Math.round(en.dmg * 0.58),
        color: isBreaker ? '#f43f5e' : '#38bdf8',
        life: 3.6,
        shieldBreaker: isBreaker,
        shieldDmgMult: isBreaker ? 1.45 : 1
      });
    }
    en.shootCd = (laserActive ? (isP2 ? 1.05 : 1.42) : (isP2 ? 0.74 : 0.96)) / fRate;
  }

  // Telegraphed Rotating Hyper-Laser Beam
  en.specialCd -= dt * slowMult;
  if (en.specialCd <= 0 && en.lasers.length === 0) {
    const aimToTarget = Math.atan2(dy, dx);
    en.orbitDir *= -1;
    const spinVel = (isP2 ? 1.08 : 0.9) * en.orbitDir;
    const startOffset = -spinVel * 0.65;
    const beamCount = isP2 ? 2 : 1;

    for (let b = 0; b < beamCount; b++) {
      en.lasers.push({
        localX: 0,
        localY: 0,
        ox: en.x,
        oy: en.y,
        angle: aimToTarget + startOffset + b * Math.PI,
        length: 800,
        width: isP2 ? 24 : 22,
        state: 'telegraph',
        timer: 0.88,
        duration: 0.88,
        activeDuration: 1.65,
        angVel: spinVel,
        telegraphAngVel: spinVel * 0.08,
        color: '#e879f9',
        coreColor: '#ffffff',
        shieldBreaker: true,
        shieldDmgMult: 1.45,
        _firedSfx: false
      });
    }
    en.specialCd = (isP2 ? 4.0 : 4.9) / Math.sqrt(fRate);
  }
}

function updateLeviathanBoss(en, dt, slowMult, speedMult, player, target, dist, dx, dy, halfWorld, helpers) {
  const isP2 = en.phase >= 2;
  const pSpd = en.projSpeedMult || 1;
  const fRate = Math.pow(en.fireRateMult || 1, 0.68);
  en.wobble += dt * (isP2 ? 5.4 : 4.0) * slowMult;

  if (en.lungeState === 'slither') {
    const desired = Math.atan2(dy, dx) + Math.sin(en.wobble) * 0.52;
    en.angle = turnToward(en.angle, desired, (isP2 ? 4.3 : 3.3) * dt * slowMult);
    const spd = en.speed * (isP2 ? 1.2 : 1) * slowMult * speedMult;
    en.vx = Math.cos(en.angle) * spd;
    en.vy = Math.sin(en.angle) * spd;

    en.lungeCd -= dt * slowMult;
    if (en.lungeCd <= 0 && dist < 580) {
      en.lungeState = 'telegraph';
      en.lungeTimer = isP2 ? 0.65 : 0.76;
      en.lungeAngle = Math.atan2(dy, dx);
    }
  } else if (en.lungeState === 'telegraph') {
    const targetAim = Math.atan2(dy, dx);
    if (en.lungeTimer > 0.26) {
      en.lungeAngle = turnToward(en.lungeAngle, targetAim, 3.0 * dt * slowMult);
    }
    en.angle = turnToward(en.angle, en.lungeAngle, 8 * dt * slowMult);
    const coilSpd = en.speed * 0.18 * slowMult;
    en.vx = -Math.cos(en.angle) * coilSpd;
    en.vy = -Math.sin(en.angle) * coilSpd;

    en.lungeTimer -= dt * slowMult;
    if (en.lungeTimer <= 0) {
      en.lungeState = 'dashing';
      en.lungeTimer = isP2 ? 0.94 : 0.84;
      helpers?.spawnShockwave?.(en.x, en.y, 115, '#10b981');
    }
  } else {
    en.angle = en.lungeAngle;
    const dashSpd = (isP2 ? 535 : 465) * slowMult * speedMult;
    en.vx = Math.cos(en.lungeAngle) * dashSpd;
    en.vy = Math.sin(en.lungeAngle) * dashSpd;

    en.lungeTimer -= dt * slowMult;
    const nextX = en.x + en.vx * dt;
    const nextY = en.y + en.vy * dt;
    const hitEdge =
      Number.isFinite(halfWorld) &&
      (Math.abs(nextX) >= halfWorld - en.radius - 4 || Math.abs(nextY) >= halfWorld - en.radius - 4);
    if (en.lungeTimer <= 0 || hitEdge) {
      en.lungeState = 'slither';
      en.lungeCd = (isP2 ? 2.1 : 2.85) / Math.sqrt(fRate);
    }
  }

  en.x = clampWorld(en.x + en.vx * dt, halfWorld, en.radius);
  en.y = clampWorld(en.y + en.vy * dt, halfWorld, en.radius);

  // Smooth articulated 7-segment chain follow physics + segment contact collision
  const pRad = player.radius || 16;
  const segDmg = Math.round(en.dmg * 0.78);
  for (let i = 0; i < en.segments.length; i++) {
    const seg = en.segments[i];
    if (seg.fireFlash > 0) seg.fireFlash -= dt;

    const prev = i === 0 ? en : en.segments[i - 1];
    const sx = prev.x - seg.x;
    const sy = prev.y - seg.y;
    const d = Math.hypot(sx, sy) || 0.001;
    seg.angle = Math.atan2(sy, sx);

    const spacing = seg.spacing;
    if (d > spacing) {
      const pull = (d - spacing) / d;
      seg.x += sx * pull;
      seg.y += sy * pull;
    } else if (d < spacing * 0.7) {
      const push = ((spacing * 0.7 - d) / d) * 0.45;
      seg.x -= sx * push;
      seg.y -= sy * push;
    }

    seg.x = clampWorld(seg.x, halfWorld, seg.radius);
    seg.y = clampWorld(seg.y, halfWorld, seg.radius);

    const pdx = player.x - seg.x;
    const pdy = player.y - seg.y;
    const hitDist = seg.radius + pRad - 3;
    if (pdx * pdx + pdy * pdy < hitDist * hitDist) {
      helpers?.damagePlayer?.(segDmg);
    }
  }

  // Body Segment Flank Orbs (Crimson flank bolts are Shield-Breakers)
  en.flankCd -= dt * slowMult;
  if (en.flankCd <= 0 && en.lungeState !== 'telegraph') {
    en.flankToggle = (en.flankToggle + 1) % 2;
    const indices = isP2
      ? en.flankToggle === 0
        ? [0, 2, 4, 6]
        : [1, 3, 5]
      : en.flankToggle === 0
      ? [1, 4]
      : [2, 5];
    const orbSpd = (isP2 ? 255 : 218) * pSpd;

    for (const idx of indices) {
      const seg = en.segments[idx];
      if (!seg) continue;
      seg.fireFlash = 0.4;
      for (const side of [-1, 1]) {
        const a = seg.angle + side * (Math.PI * 0.5);
        const isBreaker = side < 0 || isP2;
        helpers?.spawnEnemyBullet?.({
          x: seg.x + Math.cos(a) * (seg.radius * 0.8),
          y: seg.y + Math.sin(a) * (seg.radius * 0.8),
          vx: Math.cos(a) * orbSpd,
          vy: Math.sin(a) * orbSpd,
          radius: isBreaker ? 6 : 5.5,
          dmg: Math.round(en.dmg * 0.56),
          color: side > 0 ? '#34d399' : '#f43f5e',
          life: 3.1,
          shieldBreaker: isBreaker,
          shieldDmgMult: isBreaker ? 1.45 : 1
        });
      }
    }
    en.flankCd = (en.lungeState === 'dashing' ? 0.36 : isP2 ? 1.02 : 1.38) / fRate;
  }
}

function updateBattleshipBoss(en, dt, slowMult, speedMult, target, dist, dx, dy, halfWorld, helpers) {
  const isP2 = en.phase >= 2;
  const pSpd = en.projSpeedMult || 1;
  const fRate = Math.pow(en.fireRateMult || 1, 0.68);
  const firingLasers = en.lasers.length > 0;

  const desiredAngle = Math.atan2(dy, dx);
  const turnRate = firingLasers ? 0.36 : isP2 ? 1.65 : 1.3;
  en.angle = turnToward(en.angle, desiredAngle, turnRate * dt * slowMult);
  en.wobble += dt * 1.3 * slowMult;

  const dirX = dx / dist;
  const dirY = dy / dist;
  const perpX = -dirY;
  const perpY = dirX;
  let moveX = perpX * Math.cos(en.wobble) * 0.55;
  let moveY = perpY * Math.cos(en.wobble) * 0.55;
  if (dist > 330) {
    moveX += dirX * 0.88;
    moveY += dirY * 0.88;
  } else if (dist < 220) {
    moveX -= dirX * 0.45;
    moveY -= dirY * 0.45;
  }

  const spd = en.speed * (firingLasers ? 0.38 : 1) * (isP2 ? 1.18 : 1) * slowMult * speedMult;
  en.vx = moveX * spd;
  en.vy = moveY * spd;
  en.x = clampWorld(en.x + en.vx * dt, halfWorld, en.radius);
  en.y = clampWorld(en.y + en.vy * dt, halfWorld, en.radius);

  // Heavy Shield-Breaker Spread Torpedoes
  en.shootCd -= dt * slowMult;
  if (en.shootCd <= 0) {
    const count = isP2 ? 7 : 5;
    const spread = isP2 ? 0.17 : 0.19;
    const bSpd = (isP2 ? 286 : 250) * pSpd;
    const baseA = Math.atan2(dy, dx);
    for (let k = 0; k < count; k++) {
      const a = baseA + (k - (count - 1) / 2) * spread;
      helpers?.spawnEnemyBullet?.({
        x: en.x + Math.cos(a) * (en.radius * 0.72),
        y: en.y + Math.sin(a) * (en.radius * 0.72),
        vx: Math.cos(a) * bSpd,
        vy: Math.sin(a) * bSpd,
        radius: 7.5,
        dmg: Math.round(en.dmg * 0.64),
        color: '#f59e0b',
        life: 3.6,
        shieldBreaker: true,
        shieldDmgMult: 1.45
      });
    }
    en.shootCd = (isP2 ? 1.52 : 1.9) / fRate;
  }

  // Dual Telegraphed Rail-Laser Lanes
  en.specialCd -= dt * slowMult;
  if (en.specialCd <= 0 && en.lasers.length === 0) {
    const baseAim = Math.atan2(dy, dx);
    const cosA = Math.cos(en.angle);
    const sinA = Math.sin(en.angle);
    const wingOffsets = [
      { lx: 24, ly: -38, side: -1 },
      { lx: 24, ly: 38, side: 1 }
    ];

    for (const w of wingOffsets) {
      const ox = en.x + w.lx * cosA - w.ly * sinA;
      const oy = en.y + w.lx * sinA + w.ly * cosA;
      const startSpread = isP2 ? w.side * 0.42 : 0;
      const sweepVel = isP2 ? -w.side * 0.66 : 0;
      en.lasers.push({
        localX: w.lx,
        localY: w.ly,
        ox,
        oy,
        angle: baseAim + startSpread,
        angleOffset: startSpread,
        length: 860,
        width: isP2 ? 18 : 16,
        state: 'telegraph',
        timer: 0.88,
        duration: 0.88,
        activeDuration: isP2 ? 1.55 : 1.28,
        angVel: sweepVel,
        trackPlayer: true,
        color: isP2 ? '#f43f5e' : '#38bdf8',
        coreColor: '#ffffff',
        shieldBreaker: true,
        shieldDmgMult: 1.45,
        _firedSfx: false
      });
    }
    en.specialCd = (isP2 ? 3.7 : 4.5) / Math.sqrt(fRate);
  }
}

function updateOverlordBoss(en, dt, slowMult, speedMult, target, dist, dx, dy, halfWorld, helpers) {
  const isP2 = en.phase >= 2;
  const pSpd = en.projSpeedMult || 1;
  const fRate = Math.pow(en.fireRateMult || 1, 0.68);
  const laserActive = en.lasers.length > 0;

  en.angle += dt * (isP2 ? 1.5 : 1.0) * slowMult;
  en.orbitAngle -= dt * (isP2 ? 3.0 : 2.1) * slowMult;
  en.wobble += dt * 2.1 * slowMult;
  en.bladeExpand = Math.max(0, en.bladeExpand - dt * 1.8 * slowMult);

  const dirX = dx / dist;
  const dirY = dy / dist;
  const perpX = -dirY * en.orbitDir;
  const perpY = dirX * en.orbitDir;
  const moveX = perpX * 0.82 + dirX * (dist > 250 ? 0.72 : -0.2);
  const moveY = perpY * 0.82 + dirY * (dist > 250 ? 0.72 : -0.2);

  const spd = en.speed * (laserActive ? 0.46 : 1.1) * (isP2 ? 1.22 : 1) * slowMult * speedMult;
  en.vx = moveX * spd;
  en.vy = moveY * spd;
  en.x = clampWorld(en.x + en.vx * dt, halfWorld, en.radius);
  en.y = clampWorld(en.y + en.vy * dt, halfWorld, en.radius);

  // Rapid Shield-Breaker Phase Bursts
  en.shootCd -= dt * slowMult;
  if (en.shootCd <= 0) {
    const baseA = Math.atan2(dy, dx);
    const shots = isP2 ? 5 : 3;
    const bSpd = (isP2 ? 325 : 284) * pSpd;
    for (let k = 0; k < shots; k++) {
      const a = baseA + (k - (shots - 1) / 2) * 0.14;
      helpers?.spawnEnemyBullet?.({
        x: en.x + Math.cos(a) * (en.radius * 0.75),
        y: en.y + Math.sin(a) * (en.radius * 0.75),
        vx: Math.cos(a) * bSpd,
        vy: Math.sin(a) * bSpd,
        radius: 6.2,
        dmg: Math.round(en.dmg * 0.6),
        color: k % 2 === 0 ? '#22d3ee' : '#facc15',
        life: 3.3,
        shieldBreaker: true,
        shieldDmgMult: 1.45
      });
    }
    en.shootCd = (isP2 ? 0.96 : 1.22) / fRate;
  }

  // Alternating Specials: Radial Gravity Pulse Ring & Cross-Laser Sweeps
  en.specialCd -= dt * slowMult;
  if (en.specialCd <= 0 && en.lasers.length === 0) {
    en.attackCycle = (en.attackCycle + 1) % 2;

    if (en.attackCycle === 0) {
      en.bladeExpand = 1;
      helpers?.spawnShockwave?.(en.x, en.y, 265, '#ec4899');
      const count = isP2 ? 18 : 14;
      const offset = en.angle;
      for (let k = 0; k < count; k++) {
        if (k % 7 === 0) continue;
        const a = offset + (k * TWO_PI) / count;
        const ringSpd = (k % 2 === 0 ? 232 : 292) * (isP2 ? 1.12 : 1) * pSpd;
        const isBreaker = k % 2 === 0;
        helpers?.spawnEnemyBullet?.({
          x: en.x + Math.cos(a) * (en.radius * 0.9),
          y: en.y + Math.sin(a) * (en.radius * 0.9),
          vx: Math.cos(a) * ringSpd,
          vy: Math.sin(a) * ringSpd,
          radius: isBreaker ? 6.4 : 5.8,
          dmg: Math.round(en.dmg * 0.6),
          color: isBreaker ? '#ec4899' : '#facc15',
          life: 3.8,
          shieldBreaker: isBreaker,
          shieldDmgMult: isBreaker ? 1.45 : 1
        });
      }
      en.specialCd = (isP2 ? 2.2 : 2.75) / Math.sqrt(fRate);
    } else {
      en.orbitDir *= -1;
      const spin = (isP2 ? 1.02 : 0.78) * en.orbitDir;
      const startAngle = Math.atan2(dy, dx) + Math.PI * 0.25;
      for (let b = 0; b < 4; b++) {
        en.lasers.push({
          localX: 0,
          localY: 0,
          ox: en.x,
          oy: en.y,
          angle: startAngle + b * (Math.PI * 0.5),
          length: 800,
          width: isP2 ? 17 : 15,
          state: 'telegraph',
          timer: 0.88,
          duration: 0.88,
          activeDuration: 1.55,
          angVel: spin,
          telegraphAngVel: spin * 0.1,
          color: b % 2 === 0 ? '#ec4899' : '#22d3ee',
          coreColor: '#ffffff',
          shieldBreaker: true,
          shieldDmgMult: 1.45,
          _firedSfx: false
        });
      }
      en.specialCd = (isP2 ? 3.9 : 4.6) / Math.sqrt(fRate);
    }
  }
}

// ---------------- FUSED SUPER-SHIP BEHAVIORS ----------------

function updateFusedBehavior(en, dt, slowMult, speedMult, target, dist, dx, dy, halfWorld, helpers) {
  if (en.fusePulse > 0) en.fusePulse = Math.max(0, en.fusePulse - dt * 1.4);
  syncShieldAbsorption(en, dt, helpers);

  const dirX = dx / dist;
  const dirY = dy / dist;
  const perpX = -dirY * en.orbitDir;
  const perpY = dirX * en.orbitDir;
  const pSpd = en.projSpeedMult || 1;
  const fRate = en.fireRateMult || 1;
  const w = en.wave || 1;

  // 1) SWARM CHIMERA: twin-fuselage hunter with dual rapid bursts & periodic side-step dash
  if (en.fusedType === 'chimera') {
    en.wobble += dt * 4.5 * slowMult;

    if (en.dashTimer > 0) {
      en.dashTimer -= dt * slowMult;
      en.vx = en.dashVx * slowMult;
      en.vy = en.dashVy * slowMult;
      en.angle = Math.atan2(dy, dx);
    } else {
      const weave = Math.sin(en.wobble) * 0.6;
      let moveX = dirX * (dist > 175 ? 0.92 : 0.25) + perpX * (0.48 + weave * 0.4);
      let moveY = dirY * (dist > 175 ? 0.92 : 0.25) + perpY * (0.48 + weave * 0.4);
      const spd = en.speed * slowMult * speedMult;
      en.vx = moveX * spd;
      en.vy = moveY * spd;
      en.angle = turnToward(en.angle, Math.atan2(dy, dx), 6.5 * dt * slowMult);

      en.dashCd -= dt * slowMult;
      if (en.dashCd <= 0 && dist < 440) {
        en.orbitDir *= -1;
        en.dashTimer = 0.28;
        const sideA = Math.atan2(dy, dx) + en.orbitDir * (Math.PI * 0.44);
        const dashSpd = 460 * speedMult;
        en.dashVx = Math.cos(sideA) * dashSpd;
        en.dashVy = Math.sin(sideA) * dashSpd;
        en.dashCd = 2.35 / Math.sqrt(fRate);
        helpers?.spawnShockwave?.(en.x, en.y, en.radius * 2.1, '#fb923c');
      }
    }

    en.x = clampWorld(en.x + en.vx * dt, halfWorld, en.radius);
    en.y = clampWorld(en.y + en.vy * dt, halfWorld, en.radius);

    // Dual rapid bursts from twin fuselages
    if (en.burstShotsLeft > 0) {
      en.burstDelay -= dt * slowMult;
      if (en.burstDelay <= 0) {
        en.burstShotsLeft--;
        en.burstDelay = 0.14;
        const aim = Math.atan2(dy, dx);
        const cosA = Math.cos(aim);
        const sinA = Math.sin(aim);
        const bSpd = 315 * pSpd;
        const isBreaker = w >= 6;
        for (const side of [-1, 1]) {
          const ly = side * (en.radius * 0.54);
          const bx = en.x + en.radius * 0.8 * cosA - ly * sinA;
          const by = en.y + en.radius * 0.8 * sinA + ly * cosA;
          helpers?.spawnEnemyBullet?.({
            x: bx,
            y: by,
            vx: cosA * bSpd,
            vy: sinA * bSpd,
            radius: 5.4,
            dmg: Math.round(en.dmg * 0.56),
            color: side > 0 ? '#fb923c' : '#fde047',
            life: 2.8,
            shieldBreaker: isBreaker,
            shieldDmgMult: isBreaker ? 1.45 : 1
          });
        }
      }
    } else {
      en.shootCd -= dt * slowMult;
      if (en.shootCd <= 0 && dist < 500) {
        en.burstShotsLeft = 2;
        en.burstDelay = 0;
        en.shootCd = 1.45 / fRate;
      }
    }
    return;
  }

  // 2) PRISM MATRIX: tri-core heavy artillery saucer firing triple plasma spreads + Shield-Breaker sniper lock
  if (en.fusedType === 'prism_matrix') {
    en.wobble += dt * 2.0 * en.orbitDir * slowMult;

    if (en.sniperState === 'aiming') {
      en.vx *= 0.85;
      en.vy *= 0.85;
      en.aimTimer += dt * slowMult;
      if (en.aimTimer < en.aimDuration * 0.56) {
        en.aimAngle = turnToward(en.aimAngle, Math.atan2(dy, dx), 3.2 * dt * slowMult);
      }
      en.angle = en.aimAngle;

      if (en.aimTimer >= en.aimDuration) {
        const boltSpd = 575 * pSpd;
        helpers?.spawnEnemyBullet?.({
          x: en.x + Math.cos(en.aimAngle) * (en.radius + 8),
          y: en.y + Math.sin(en.aimAngle) * (en.radius + 8),
          vx: Math.cos(en.aimAngle) * boltSpd,
          vy: Math.sin(en.aimAngle) * boltSpd,
          radius: 7.0,
          dmg: Math.round(en.dmg * 0.96),
          color: '#f43f5e',
          life: 2.5,
          shieldBreaker: true,
          shieldDmgMult: 1.45
        });
        en.sniperState = 'move';
        en.aimTimer = 0;
        en.sniperCd = 3.0 / Math.sqrt(fRate);
      }
    } else {
      en.angle = Math.atan2(dy, dx);
      let moveX = perpX * 0.78;
      let moveY = perpY * 0.78;
      if (dist > 370) {
        moveX += dirX * 0.82;
        moveY += dirY * 0.82;
      } else if (dist < 240) {
        moveX -= dirX * 0.58;
        moveY -= dirY * 0.58;
      }
      const spd = en.speed * slowMult * speedMult;
      en.vx = moveX * spd;
      en.vy = moveY * spd;

      // Triple plasma spread
      en.shootCd -= dt * slowMult;
      if (en.shootCd <= 0 && dist < 540) {
        const baseA = Math.atan2(dy, dx);
        const bSpd = 256 * pSpd;
        for (let k = -1; k <= 1; k++) {
          const a = baseA + k * 0.24;
          const isBreaker = k === 0 && w >= 5;
          helpers?.spawnEnemyBullet?.({
            x: en.x + Math.cos(a) * (en.radius * 0.85),
            y: en.y + Math.sin(a) * (en.radius * 0.85),
            vx: Math.cos(a) * bSpd,
            vy: Math.sin(a) * bSpd,
            radius: 6,
            dmg: Math.round(en.dmg * 0.58),
            color: k === 0 ? '#22d3ee' : '#c084fc',
            life: 3.1,
            shieldBreaker: isBreaker,
            shieldDmgMult: isBreaker ? 1.45 : 1
          });
        }
        en.shootCd = 1.6 / fRate;
      }

      // Red Sniper Lock
      en.sniperCd -= dt * slowMult;
      if (en.sniperCd <= 0 && dist < 600) {
        en.sniperState = 'aiming';
        en.aimTimer = 0;
        en.aimAngle = Math.atan2(dy, dx);
      }
    }

    en.x = clampWorld(en.x + en.vx * dt, halfWorld, en.radius);
    en.y = clampWorld(en.y + en.vy * dt, halfWorld, en.radius);
    return;
  }

  // 3) TITAN JUGGERNAUT: frontal shield arc, heavy flak burst, and ramming shockwaves
  if (en.fusedType === 'juggernaut') {
    if (en.lancerState === 'charging') {
      en.chargeTimer += dt * slowMult;
      if (en.chargeTimer < 0.44) {
        en.aimAngle = turnToward(en.aimAngle, Math.atan2(dy, dx), 4.2 * dt * slowMult);
      }
      en.angle = en.aimAngle;
      en.vx = -Math.cos(en.angle) * 26 * slowMult;
      en.vy = -Math.sin(en.angle) * 26 * slowMult;

      if (en.chargeTimer >= 0.68) {
        en.lancerState = 'dashing';
        en.dashTimer = 0.62;
        const dashSpd = 425 * speedMult;
        en.dashVx = Math.cos(en.aimAngle) * dashSpd;
        en.dashVy = Math.sin(en.aimAngle) * dashSpd;
        helpers?.spawnShockwave?.(en.x, en.y, en.radius * 3.4, '#38bdf8');
      }
    } else if (en.lancerState === 'dashing') {
      en.dashTimer -= dt * slowMult;
      en.angle = en.aimAngle;
      en.vx = en.dashVx * slowMult;
      en.vy = en.dashVy * slowMult;

      if (en.dashTimer <= 0) {
        en.lancerState = 'stalk';
        en.chargeTimer = 0;
        en.dashCd = 3.0 / Math.sqrt(fRate);
        // Terminal ramming shockwave + radial flak ring!
        helpers?.spawnShockwave?.(en.x, en.y, en.radius * 3.8, '#ef4444');
        const ringSpd = 228 * pSpd;
        const isBreaker = w >= 6;
        for (let k = 0; k < 6; k++) {
          const a = en.angle + (k * TWO_PI) / 6;
          helpers?.spawnEnemyBullet?.({
            x: en.x + Math.cos(a) * (en.radius * 0.8),
            y: en.y + Math.sin(a) * (en.radius * 0.8),
            vx: Math.cos(a) * ringSpd,
            vy: Math.sin(a) * ringSpd,
            radius: 6.2,
            dmg: Math.round(en.dmg * 0.56),
            color: '#facc15',
            life: 2.2,
            shieldBreaker: isBreaker,
            shieldDmgMult: isBreaker ? 1.45 : 1
          });
        }
      }
    } else {
      en.angle = turnToward(en.angle, Math.atan2(dy, dx), 3.4 * dt * slowMult);
      const spd = en.speed * slowMult * speedMult;
      en.vx = dirX * spd;
      en.vy = dirY * spd;

      // Heavy 5-shell flak burst (Shield-Breaker at Wave 6+)
      en.shootCd -= dt * slowMult;
      if (en.shootCd <= 0 && dist < 440) {
        const baseA = Math.atan2(dy, dx);
        const bSpd = 252 * pSpd;
        const isBreaker = w >= 6;
        for (let k = -2; k <= 2; k++) {
          const a = baseA + k * 0.16;
          helpers?.spawnEnemyBullet?.({
            x: en.x + Math.cos(a) * (en.radius * 0.85),
            y: en.y + Math.sin(a) * (en.radius * 0.85),
            vx: Math.cos(a) * bSpd,
            vy: Math.sin(a) * bSpd,
            radius: 6.4,
            dmg: Math.round(en.dmg * 0.54),
            color: k % 2 === 0 ? '#ef4444' : '#fb923c',
            life: 2.6,
            shieldBreaker: isBreaker && k % 2 === 0,
            shieldDmgMult: isBreaker && k % 2 === 0 ? 1.45 : 1
          });
        }
        en.shootCd = 1.95 / fRate;
      }

      en.dashCd -= dt * slowMult;
      if (en.dashCd <= 0 && dist < 340) {
        en.lancerState = 'charging';
        en.chargeTimer = 0;
        en.aimAngle = Math.atan2(dy, dx);
      }
    }

    en.x = clampWorld(en.x + en.vx * dt, halfWorld, en.radius);
    en.y = clampWorld(en.y + en.vy * dt, halfWorld, en.radius);
    return;
  }

  // 4) APEX HYBRID: composite multi-wing super-craft — ranged volleys + dash burst + splits into 2 minis
  en.wobble += dt * 3.4 * slowMult;
  if (en.dashTimer > 0) {
    en.dashTimer -= dt * slowMult;
    en.vx = en.dashVx * slowMult;
    en.vy = en.dashVy * slowMult;
    en.angle = Math.atan2(en.vy, en.vx);
  } else {
    en.angle = turnToward(en.angle, Math.atan2(dy, dx), 5.0 * dt * slowMult);
    const moveX = dirX * (dist > 200 ? 0.85 : 0.25) + perpX * Math.sin(en.wobble * 0.65) * 0.68;
    const moveY = dirY * (dist > 200 ? 0.85 : 0.25) + perpY * Math.sin(en.wobble * 0.65) * 0.68;
    const spd = en.speed * slowMult * speedMult;
    en.vx = moveX * spd;
    en.vy = moveY * spd;

    en.dashCd -= dt * slowMult;
    if (en.dashCd <= 0 && dist < 410) {
      en.dashTimer = 0.34;
      const dashA = Math.atan2(dy, dx) + en.orbitDir * 0.28;
      en.orbitDir *= -1;
      const dashSpd = 430 * speedMult;
      en.dashVx = Math.cos(dashA) * dashSpd;
      en.dashVy = Math.sin(dashA) * dashSpd;
      en.dashCd = 2.85 / Math.sqrt(fRate);
      helpers?.spawnShockwave?.(en.x, en.y, en.radius * 2.6, '#ec4899');
    }
  }

  en.x = clampWorld(en.x + en.vx * dt, halfWorld, en.radius);
  en.y = clampWorld(en.y + en.vy * dt, halfWorld, en.radius);

  en.shootCd -= dt * slowMult;
  if (en.shootCd <= 0 && dist < 520) {
    en.burstPhase = (en.burstPhase + 1) % 2;
    const baseA = Math.atan2(dy, dx);
    const bSpd = 278 * pSpd;
    const count = en.burstPhase === 0 ? 4 : 3;
    const spread = en.burstPhase === 0 ? 0.16 : 0.24;
    const isBreakerWave = w >= 6;
    for (let k = 0; k < count; k++) {
      const a = baseA + (k - (count - 1) / 2) * spread;
      const isBreaker = isBreakerWave && k % 2 === 0;
      helpers?.spawnEnemyBullet?.({
        x: en.x + Math.cos(a) * (en.radius * 0.8),
        y: en.y + Math.sin(a) * (en.radius * 0.8),
        vx: Math.cos(a) * bSpd,
        vy: Math.sin(a) * bSpd,
        radius: 5.8,
        dmg: Math.round(en.dmg * 0.58),
        color: k % 2 === 0 ? '#ec4899' : '#22d3ee',
        life: 3.1,
        shieldBreaker: isBreaker,
        shieldDmgMult: isBreaker ? 1.45 : 1
      });
    }
    en.shootCd = 1.45 / fRate;
  }
}

// ---------------- AI-EVOLVED ENEMY BEHAVIOR & MUTATIONS ----------------

function updateAiEvolvedBehavior(en, dt, slowMult, speedMult, player, target, dist, dx, dy, halfWorld, helpers) {
  syncShieldAbsorption(en, dt, helpers);
  if (en.blinkFlash > 0) en.blinkFlash = Math.max(0, en.blinkFlash - dt);
  if (en.mortarFlash > 0) en.mortarFlash = Math.max(0, en.mortarFlash - dt);

  const muts = en.mutations || [];
  const hasBerserk = muts.includes('berserk_low_hp');
  const hasBlink = muts.includes('blink');
  const hasMortar = muts.includes('mortar');
  const hasFlankVolley = muts.includes('flank_volley');

  // 'berserk_low_hp': +55% speed & 25% faster cooldowns below 45% HP!
  en.berserkActive = hasBerserk && en.hp > 0 && en.hp <= en.maxHp * 0.45;
  const berserkSpd = en.berserkActive ? 1.55 : 1;
  const berserkCd = en.berserkActive ? 1.25 : 1;
  const pSpd = en.projSpeedMult || 1;
  const fRate = (en.fireRateMult || 1) * berserkCd;

  const dirX = dx / dist;
  const dirY = dy / dist;
  const perpX = -dirY * en.orbitDir;
  const perpY = dirX * en.orbitDir;

  // Hull-archetype movement signatures
  let moveX = dirX;
  let moveY = dirY;
  en.wobble += dt * (en.hullArchetype === 'sawblade' ? 7.5 : 4.2) * slowMult;

  if (en.hullArchetype === 'mantis') {
    const arc = Math.sin(en.wobble * 0.85) * 0.78;
    moveX = dirX + perpX * arc;
    moveY = dirY + perpY * arc;
    en.angle = Math.atan2(moveY, moveX);
  } else if (en.hullArchetype === 'orbiter') {
    if (dist < 265) {
      moveX = perpX * 0.9 - dirX * (dist < 170 ? 0.35 : 0.1);
      moveY = perpY * 0.9 - dirY * (dist < 170 ? 0.35 : 0.1);
    } else {
      moveX = dirX * 0.75 + perpX * 0.55;
      moveY = dirY * 0.75 + perpY * 0.55;
    }
    en.angle += dt * (en.berserkActive ? 4.4 : 2.6) * en.orbitDir * slowMult;
  } else if (en.hullArchetype === 'monolith') {
    if ((hasMortar || hasFlankVolley) && dist < 245) {
      moveX = perpX * 0.65 - dirX * 0.25;
      moveY = perpY * 0.65 - dirY * 0.25;
    } else {
      moveX = dirX * 0.88 + perpX * Math.sin(en.wobble * 0.4) * 0.28;
      moveY = dirY * 0.88 + perpY * Math.sin(en.wobble * 0.4) * 0.28;
    }
    en.angle = turnToward(en.angle, Math.atan2(dy, dx), 3.2 * dt * slowMult);
  } else if (en.hullArchetype === 'sawblade') {
    en.angle += dt * (en.berserkActive ? 11.5 : 7.5) * en.orbitDir * slowMult;
    moveX = dirX * 1.06 + perpX * Math.sin(en.wobble * 0.5) * 0.24;
    moveY = dirY * 1.06 + perpY * Math.sin(en.wobble * 0.5) * 0.24;
  } else {
    // trident: sharp flanking predator
    moveX = dirX * 0.95 + perpX * Math.sin(en.wobble * 0.7) * 0.42;
    moveY = dirY * 0.95 + perpY * Math.sin(en.wobble * 0.7) * 0.42;
    en.angle = Math.atan2(dy, dx);
  }

  const spd = en.speed * berserkSpd * slowMult * speedMult;
  en.vx = moveX * spd;
  en.vy = moveY * spd;
  en.x = clampWorld(en.x + en.vx * dt, halfWorld, en.radius);
  en.y = clampWorld(en.y + en.vy * dt, halfWorld, en.radius);

  // Mutation 1: 'blink' — short tactical phase-step toward flank with after-flash
  if (hasBlink) {
    en.blinkCd -= dt * slowMult * berserkCd;
    if (en.blinkCd <= 0 && dist < 560 && dist > 95) {
      en.blinkFromX = en.x;
      en.blinkFromY = en.y;
      const flankSign = Math.random() < 0.5 ? 1 : -1;
      const stepAngle = Math.atan2(dy, dx) + flankSign * (0.95 + Math.random() * 0.42);
      const stepDist = 125 + Math.random() * 55;
      en.x = clampWorld(en.x + Math.cos(stepAngle) * stepDist, halfWorld, en.radius);
      en.y = clampWorld(en.y + Math.sin(stepAngle) * stepDist, halfWorld, en.radius);
      en.blinkFlash = 0.36;
      en.blinkCd = (2.85 + Math.random() * 0.85) / Math.sqrt(fRate);
      helpers?.spawnShockwave?.(en.x, en.y, en.radius * 2.2, en.coreColor || '#38bdf8');
    }
  }

  // Mutation 2: 'mortar' — telegraphed ground/space artillery zone predicting player path
  if (hasMortar) {
    en.mortarCd -= dt * slowMult * berserkCd;
    if (en.mortarCd <= 0 && dist < 680) {
      const leadTime = 0.52;
      const predX = clampWorld(
        target.x + (target.vx || 0) * leadTime + (Math.random() - 0.5) * 28,
        halfWorld,
        40
      );
      const predY = clampWorld(
        target.y + (target.vy || 0) * leadTime + (Math.random() - 0.5) * 28,
        halfWorld,
        40
      );
      const zoneRadius = clamp(54 + en.wave * 2.2, 54, 78);
      const delay = clamp(1.2 - Math.max(0, en.wave - 3) * 0.03, 0.9, 1.2);
      const mortarDmg = Math.round(en.dmg * 1.15);

      if (typeof helpers?.spawnHazardZone === 'function') {
        helpers.spawnHazardZone(predX, predY, zoneRadius, delay, mortarDmg, '#f43f5e');
      } else {
        // Fallback for callers without spawnHazardZone
        const aim = Math.atan2(predY - en.y, predX - en.x);
        helpers?.spawnEnemyBullet?.({
          x: en.x,
          y: en.y,
          vx: Math.cos(aim) * 260 * pSpd,
          vy: Math.sin(aim) * 260 * pSpd,
          radius: 7,
          dmg: mortarDmg,
          color: '#f43f5e',
          life: 3.0,
          shieldBreaker: en.wave >= 6,
          shieldDmgMult: en.wave >= 6 ? 1.45 : 1
        });
      }
      en.mortarFlash = 0.42;
      en.mortarCd = (3.2 + Math.random() * 0.9) / Math.sqrt(fRate);
    }
  }

  // Mutation 3: 'flank_volley' — angled 3-shot burst
  if (hasFlankVolley) {
    en.flankVolleyCd -= dt * slowMult * berserkCd;
    if (en.flankVolleyCd <= 0 && dist < 520) {
      const baseA = Math.atan2(dy, dx);
      const bSpd = 262 * pSpd;
      const isLateBreaker = (en.wave || 1) >= 6;
      for (let k = -1; k <= 1; k++) {
        const a = baseA + k * 0.26;
        const isBreaker = isLateBreaker && k === 0;
        helpers?.spawnEnemyBullet?.({
          x: en.x + Math.cos(a) * (en.radius * 0.8),
          y: en.y + Math.sin(a) * (en.radius * 0.8),
          vx: Math.cos(a) * bSpd,
          vy: Math.sin(a) * bSpd,
          radius: 5.4,
          dmg: Math.round(en.dmg * 0.65),
          color: k === 0 ? en.coreColor : en.accentColor,
          life: 2.9,
          shieldBreaker: isBreaker,
          shieldDmgMult: isBreaker ? 1.45 : 1
        });
      }
      en.flankVolleyCd = (2.1 + Math.random() * 0.45) / fRate;
    }
  } else if (en.shoots && (en.hullArchetype === 'orbiter' || en.hullArchetype === 'monolith')) {
    // Baseline ranged pressure for Orbiter / Monolith when they didn't roll flank_volley
    en.shootCd -= dt * slowMult * berserkCd;
    if (en.shootCd <= 0 && dist < 470) {
      const baseA = Math.atan2(dy, dx);
      const bSpd = 242 * pSpd;
      helpers?.spawnEnemyBullet?.({
        x: en.x + Math.cos(baseA) * (en.radius * 0.8),
        y: en.y + Math.sin(baseA) * (en.radius * 0.8),
        vx: Math.cos(baseA) * bSpd,
        vy: Math.sin(baseA) * bSpd,
        radius: 5.4,
        dmg: Math.round(en.dmg * 0.68),
        color: en.coreColor || '#38bdf8',
        life: 2.9
      });
      en.shootCd = 1.95 / fRate;
    }
  }
}

export function updateEnemyBehavior(en, dt, player, helpers = {}) {
  const target = helpers.tauntTarget || player;
  // TRUE INFINITE OPEN WORLD: only clamp when helpers.halfWorld is explicitly finite
  const halfWorld = Number.isFinite(helpers.halfWorld) ? helpers.halfWorld : Infinity;
  const cryoSlow = en.slowTimer > 0 ? 0.45 : 1;
  const rawTimeSlow = helpers.timeSlowMult;
  const timeSlowMult = Number.isFinite(rawTimeSlow) ? clamp(rawTimeSlow, 0.15, 2.0) : 1.0;
  en.timeSlowMult = timeSlowMult;
  const slowMult = cryoSlow * timeSlowMult;
  const speedMult = helpers.enemySpeedMult ?? player.enemySpeedMult ?? 1;

  const dx = target.x - en.x;
  const dy = target.y - en.y;
  const dist = Math.hypot(dx, dy) || 1;

  // ---------------- BOSS BEHAVIOR ----------------
  if (en.isBoss) {
    if (en.phaseFlash > 0) en.phaseFlash -= dt;

    if (en.phase === 1 && en.hp > 0 && en.hp <= en.maxHp * 0.5) {
      en.phase = 2;
      en.phaseFlash = 0.85;
      en.specialCd = Math.min(en.specialCd, 0.85);
      helpers.spawnShockwave?.(en.x, en.y, en.radius * 4.5, en.accentColor || '#f43f5e');
    }

    switch (en.bossType) {
      case 'carrier':
        updateCarrierBoss(en, dt, slowMult, speedMult, target, dist, dx, dy, halfWorld, helpers);
        break;
      case 'mothership':
        updateMothershipBoss(en, dt, slowMult, speedMult, target, dist, dx, dy, halfWorld, helpers);
        break;
      case 'leviathan':
        updateLeviathanBoss(en, dt, slowMult, speedMult, player, target, dist, dx, dy, halfWorld, helpers);
        break;
      case 'battleship':
        updateBattleshipBoss(en, dt, slowMult, speedMult, target, dist, dx, dy, halfWorld, helpers);
        break;
      case 'overlord':
      default:
        updateOverlordBoss(en, dt, slowMult, speedMult, target, dist, dx, dy, halfWorld, helpers);
        break;
    }

    updateBossLasers(en, dt, slowMult, timeSlowMult, player, helpers);
    return;
  }

  // ---------------- FUSED SUPER-SHIP BEHAVIOR ----------------
  if (en.isFused) {
    updateFusedBehavior(en, dt, slowMult, speedMult, target, dist, dx, dy, halfWorld, helpers);
    return;
  }

  // ---------------- AI-EVOLVED ENEMY BEHAVIOR ----------------
  if (en.isAiEvolved) {
    updateAiEvolvedBehavior(en, dt, slowMult, speedMult, player, target, dist, dx, dy, halfWorld, helpers);
    return;
  }

  // ---------------- REGULAR ENEMY BEHAVIOR ----------------
  const dirX = dx / dist;
  const dirY = dy / dist;
  const pSpd = en.projSpeedMult || 1;
  const fRate = en.fireRateMult || 1;
  const w = en.wave || 1;

  if (en.type === 'sniper') {
    if (en.sniperState === 'aiming') {
      en.vx = 0;
      en.vy = 0;
      en.aimTimer += dt * slowMult;
      const lockCut = en.aimDuration * 0.58;
      if (en.aimTimer < lockCut) {
        en.aimAngle = turnToward(en.aimAngle, Math.atan2(dy, dx), 3.6 * dt * slowMult);
      }
      en.angle = en.aimAngle;

      if (en.aimTimer >= en.aimDuration) {
        const boltSpeed = 545 * pSpd;
        helpers.spawnEnemyBullet?.({
          x: en.x + Math.cos(en.aimAngle) * (en.radius + 8),
          y: en.y + Math.sin(en.aimAngle) * (en.radius + 8),
          vx: Math.cos(en.aimAngle) * boltSpeed,
          vy: Math.sin(en.aimAngle) * boltSpeed,
          radius: 5.8,
          dmg: Math.round(en.dmg * 1.14),
          color: '#f43f5e',
          life: 2.35,
          shieldBreaker: true,
          shieldDmgMult: 1.45
        });
        en.sniperState = 'move';
        en.aimTimer = 0;
        en.shootCd = (2.25 + Math.random() * 0.5) / Math.pow(fRate, 0.65);
      }
    } else {
      en.angle = Math.atan2(dy, dx);
      let moveX = 0;
      let moveY = 0;
      const perpX = -dirY * en.orbitDir;
      const perpY = dirX * en.orbitDir;

      if (dist > 395) {
        moveX = dirX * 0.95 + perpX * 0.25;
        moveY = dirY * 0.95 + perpY * 0.25;
      } else if (dist < 245) {
        moveX = -dirX * 0.72 + perpX * 0.55;
        moveY = -dirY * 0.72 + perpY * 0.55;
      } else {
        moveX = perpX * 0.72;
        moveY = perpY * 0.72;
      }

      const spd = en.speed * slowMult * speedMult;
      en.vx = moveX * spd;
      en.vy = moveY * spd;
      en.x = clampWorld(en.x + en.vx * dt, halfWorld, en.radius);
      en.y = clampWorld(en.y + en.vy * dt, halfWorld, en.radius);

      en.shootCd -= dt * slowMult;
      if (en.shootCd <= 0 && dist < 560) {
        en.sniperState = 'aiming';
        en.aimTimer = 0;
        en.aimAngle = Math.atan2(dy, dx);
      }
    }
    return;
  }

  if (en.type === 'lancer') {
    if (en.lancerState === 'charging') {
      en.chargeTimer += dt * slowMult;
      if (en.chargeTimer < 0.40) {
        en.aimAngle = turnToward(en.aimAngle, Math.atan2(dy, dx), 5.8 * dt * slowMult);
      }
      en.angle = en.aimAngle;
      en.vx = -Math.cos(en.angle) * 24 * slowMult;
      en.vy = -Math.sin(en.angle) * 24 * slowMult;
      en.x = clampWorld(en.x + en.vx * dt, halfWorld, en.radius);
      en.y = clampWorld(en.y + en.vy * dt, halfWorld, en.radius);

      if (en.chargeTimer >= 0.62) {
        en.lancerState = 'dashing';
        en.dashTimer = 0.56;
        const dashSpd = (445 + Math.min(125, (w - 1) * 14)) * speedMult;
        en.dashVx = Math.cos(en.aimAngle) * dashSpd;
        en.dashVy = Math.sin(en.aimAngle) * dashSpd;
      }
      return;
    }

    if (en.lancerState === 'dashing') {
      en.dashTimer -= dt * slowMult;
      en.angle = en.aimAngle;
      en.vx = en.dashVx * slowMult;
      en.vy = en.dashVy * slowMult;
      en.x = clampWorld(en.x + en.vx * dt, halfWorld, en.radius);
      en.y = clampWorld(en.y + en.vy * dt, halfWorld, en.radius);

      if (en.dashTimer <= 0) {
        en.lancerState = 'stalk';
        en.chargeTimer = 0;
        en.dashCd = (1.85 + Math.random() * 0.45) / Math.sqrt(fRate);
      }
      return;
    }

    en.angle = Math.atan2(dy, dx);
    const spd = en.speed * slowMult * speedMult;
    en.vx = dirX * spd;
    en.vy = dirY * spd;
    en.x = clampWorld(en.x + en.vx * dt, halfWorld, en.radius);
    en.y = clampWorld(en.y + en.vy * dt, halfWorld, en.radius);

    en.dashCd -= dt * slowMult;
    if (en.dashCd <= 0 && dist < 325) {
      en.lancerState = 'charging';
      en.chargeTimer = 0;
      en.aimAngle = Math.atan2(dy, dx);
    }
    return;
  }

  // Standard classes: scout, viper, saucer, cruiser, splitter, mini
  en.angle = Math.atan2(dy, dx);
  let moveX = dirX;
  let moveY = dirY;

  if (en.type === 'viper') {
    en.wobble += dt * 5.0 * slowMult;
    const perpX = -dirY;
    const perpY = dirX;
    const weave = Math.sin(en.wobble) * 0.74;
    moveX += perpX * weave;
    moveY += perpY * weave;
    en.angle = Math.atan2(moveY, moveX);
  } else if (en.type === 'saucer') {
    if (dist < 235) {
      const perpX = -dirY * en.orbitDir;
      const perpY = dirX * en.orbitDir;
      moveX = perpX * 0.88 - dirX * (dist < 160 ? 0.35 : 0.12);
      moveY = perpY * 0.88 - dirY * (dist < 160 ? 0.35 : 0.12);
    }
  } else if (en.type === 'splitter') {
    en.wobble += dt * 5.2 * slowMult;
  }

  const spd = en.speed * slowMult * speedMult;
  en.vx = moveX * spd;
  en.vy = moveY * spd;
  en.x = clampWorld(en.x + en.vx * dt, halfWorld, en.radius);
  en.y = clampWorld(en.y + en.vy * dt, halfWorld, en.radius);

  // Saucer plasma orb shooting (scales into twin angled bolts at Wave 6+)
  if (en.type === 'saucer' && en.shoots) {
    en.shootCd -= dt * slowMult;
    if (en.shootCd <= 0 && dist < 480) {
      const bSpd = 235 * pSpd;
      const baseA = Math.atan2(dy, dx);
      if (w >= 6) {
        for (const off of [-0.14, 0.14]) {
          const a = baseA + off;
          helpers.spawnEnemyBullet?.({
            x: en.x,
            y: en.y,
            vx: Math.cos(a) * bSpd,
            vy: Math.sin(a) * bSpd,
            radius: 5.4,
            dmg: Math.round(en.dmg * 0.86),
            color: '#e879f9',
            life: 2.95
          });
        }
      } else {
        helpers.spawnEnemyBullet?.({
          x: en.x,
          y: en.y,
          vx: dirX * bSpd,
          vy: dirY * bSpd,
          radius: 5.2,
          dmg: Math.round(en.dmg * 0.88),
          color: '#e879f9',
          life: 2.9
        });
      }
      en.shootCd = 2.1 / fRate;
    }
  } else if (en.type === 'cruiser' && en.shoots && w >= 4) {
    // Wave 4+ Cruisers fire defensive 3-orb pulse; Wave 6+ upgrades to Shield-Breaker energy bolts!
    en.shootCd -= dt * slowMult;
    const isShieldBreakerWave = w >= 6;
    const engageDist = isShieldBreakerWave ? 345 : 290;
    if (en.shootCd <= 0 && dist < engageDist) {
      const baseA = Math.atan2(dy, dx);
      const bSpd = (isShieldBreakerWave ? 225 : 205) * pSpd;
      for (let k = -1; k <= 1; k++) {
        const a = baseA + k * 0.32;
        helpers.spawnEnemyBullet?.({
          x: en.x + Math.cos(a) * (en.radius * 0.85),
          y: en.y + Math.sin(a) * (en.radius * 0.85),
          vx: Math.cos(a) * bSpd,
          vy: Math.sin(a) * bSpd,
          radius: isShieldBreakerWave ? 6.0 : 5.5,
          dmg: Math.round(en.dmg * (isShieldBreakerWave ? 0.65 : 0.6)),
          color: isShieldBreakerWave ? '#f59e0b' : '#38bdf8',
          life: isShieldBreakerWave ? 2.55 : 2.3,
          shieldBreaker: isShieldBreakerWave,
          shieldDmgMult: isShieldBreakerWave ? 1.45 : 1
        });
      }
      en.shootCd = (isShieldBreakerWave ? 2.25 : 2.55) / Math.pow(fRate, 0.65);
    }
  }
}

// ============================================================================
// 5. VECTOR RENDERING — 2-TONE SHADED METALLIC-NEON (ZERO BLUR FILTERS)
// ============================================================================

function getBodyColor(en) {
  if (en.hitFlash > 0) return '#ffffff';
  if (en.slowTimer > 0) return '#67e8f9';
  return en.color;
}

function getArmorTones(en, bodyCol) {
  if (en.hitFlash > 0) {
    return { lit: '#ffffff', base: '#f8fafc', dark: '#cbd5e1', chassis: '#94a3b8', rim: '#ffffff' };
  }
  return {
    lit: shadeHex(bodyCol, 0.34),
    base: bodyCol,
    dark: shadeHex(bodyCol, -0.38),
    chassis: shadeHex(bodyCol, -0.62),
    rim: shadeHex(bodyCol, 0.62)
  };
}

// High-contrast dark silhouette backplate (zero blur, O(1) arc) so every craft reads
// sharply over intense late-game laser, shockwave, and explosion FX at 120 FPS.
function drawSilhouetteBackplate(ctx, r, alpha = 0.42) {
  ctx.fillStyle = `rgba(2, 6, 23, ${alpha})`;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.16, 0, TWO_PI);
  ctx.fill();
}

// Crisp Chronos Time-Dilation visual feedback ring when slowed by Time-Warp Nitro
function drawTimeSlowAura(ctx, en, nowSec) {
  if (!Number.isFinite(en.timeSlowMult) || en.timeSlowMult >= 0.85) return;
  const r = en.radius * (en.isBoss ? 1.24 : 1.32);
  const spin = -nowSec * 1.6;
  ctx.save();
  ctx.translate(en.x, en.y);
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.62)';
  ctx.lineWidth = en.isBoss ? 3.2 : 2.1;
  ctx.setLineDash([7, 5]);
  ctx.lineDashOffset = -nowSec * 22;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TWO_PI);
  ctx.stroke();
  ctx.setLineDash([]);

  // 4 violet-cyan chronometer ticks
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = en.isBoss ? 2.4 : 1.6;
  for (let i = 0; i < 4; i++) {
    const a = spin + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
    ctx.lineTo(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4));
    ctx.stroke();
  }
  ctx.restore();
}

// Crisp rotating tactical threat frame behind Bosses for unmistakable silhouette clarity
function drawBossThreatFrame(ctx, en, nowSec) {
  const r = en.radius * 1.28;
  const isP2 = en.phase >= 2;
  const spin = nowSec * (isP2 ? 0.95 : 0.48);
  ctx.save();
  ctx.translate(en.x, en.y);

  // Dark silhouette contrast ring behind boss hull
  ctx.fillStyle = 'rgba(2, 6, 23, 0.46)';
  ctx.beginPath();
  ctx.arc(0, 0, en.radius * 1.15, 0, TWO_PI);
  ctx.fill();

  // 4 rotating tactical lock arcs
  ctx.strokeStyle = isP2 ? '#fb923c' : en.accentColor || '#f43f5e';
  ctx.globalAlpha = isP2 ? 0.72 : 0.44;
  ctx.lineWidth = isP2 ? 3.0 : 2.2;
  for (let i = 0; i < 4; i++) {
    const a0 = spin + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, a0 - 0.28, a0 + 0.28);
    ctx.stroke();
  }
  ctx.restore();
}

function drawThrusterNozzle(ctx, x, y, halfW, flameLen, outerCol, coreCol = '#fef9c3') {
  // Plasma jet plume
  ctx.fillStyle = outerCol;
  ctx.beginPath();
  ctx.moveTo(x - 1, y - halfW * 0.86);
  ctx.lineTo(x - flameLen, y);
  ctx.lineTo(x - 1, y + halfW * 0.86);
  ctx.closePath();
  ctx.fill();

  // White-hot inner flame core
  ctx.fillStyle = coreCol;
  ctx.beginPath();
  ctx.moveTo(x - 1, y - halfW * 0.42);
  ctx.lineTo(x - flameLen * 0.54, y);
  ctx.lineTo(x - 1, y + halfW * 0.42);
  ctx.closePath();
  ctx.fill();

  // Metallic thruster bell housing
  ctx.fillStyle = ARMOR_MID;
  ctx.strokeStyle = DARK_EDGE;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x + 3.5, y - halfW * 0.78);
  ctx.lineTo(x - 2.5, y - halfW);
  ctx.lineTo(x - 2.5, y + halfW);
  ctx.lineTo(x + 3.5, y + halfW * 0.78);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawArmoredCockpit(ctx, x, y, rx, ry, tintCol, specCol = '#ffffff') {
  // Dark recessed frame
  ctx.fillStyle = ARMOR_DARK;
  ctx.strokeStyle = DARK_EDGE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 1.15, ry * 1.18, 0, 0, TWO_PI);
  ctx.fill();
  ctx.stroke();

  // Tinted glass canopy
  ctx.fillStyle = tintCol;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TWO_PI);
  ctx.fill();

  // Curved glass specular highlight
  ctx.fillStyle = specCol;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.16, y - ry * 0.34, rx * 0.5, ry * 0.25, -0.18, 0, TWO_PI);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawFrontShieldArc(ctx, r, color, halfArc, nowSec, flash = 0) {
  const pulse = 0.8 + 0.2 * Math.sin(nowSec * 10);
  const col = flash > 0 ? '#ffffff' : color;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = col;
  ctx.globalAlpha = flash > 0 ? 0.55 : 0.28 * pulse;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, -halfArc, halfArc);
  ctx.stroke();

  ctx.globalAlpha = flash > 0 ? 1 : 0.92;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, -halfArc, halfArc);
  ctx.stroke();

  // Crisp hex emitter ticks along shield rim
  ctx.fillStyle = '#ffffff';
  for (const frac of [-0.72, 0, 0.72]) {
    const a = frac * halfArc;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 2.2, 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();
}

function drawSniperSightline(ctx, en, nowSec, r) {
  const progress = clamp(en.aimTimer / (en.aimDuration || 0.8), 0, 1);
  const sx = en.x + Math.cos(en.aimAngle) * (r + 6);
  const sy = en.y + Math.sin(en.aimAngle) * (r + 6);
  const ex = sx + Math.cos(en.aimAngle) * 780;
  const ey = sy + Math.sin(en.aimAngle) * 780;

  ctx.save();
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
  ctx.lineWidth = 6 - progress * 2.5;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  ctx.strokeStyle = progress > 0.72 ? '#fef08a' : '#f43f5e';
  ctx.lineWidth = 1.6 + progress * 1.5;
  ctx.setLineDash(progress > 0.65 ? [] : [10, 8]);
  ctx.lineDashOffset = -nowSec * 115;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawBossLasers(ctx, en, nowSec) {
  if (!en.lasers || en.lasers.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  for (const l of en.lasers) {
    const ex = l.ox + Math.cos(l.angle) * l.length;
    const ey = l.oy + Math.sin(l.angle) * l.length;

    if (l.state === 'telegraph') {
      const progress = clamp(1 - l.timer / (l.duration || 0.9), 0, 1);
      const pulse = 0.55 + 0.45 * Math.sin(nowSec * 30);

      ctx.strokeStyle = 'rgba(244, 63, 94, 0.16)';
      ctx.lineWidth = l.width * (0.45 + progress * 0.45);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(l.ox, l.oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.strokeStyle = progress > 0.72 ? '#fef08a' : '#fb7185';
      ctx.lineWidth = 2.2 + progress * 1.6;
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -nowSec * 120;
      ctx.beginPath();
      ctx.moveTo(l.ox, l.oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      const orbR = 6 + progress * 11 + pulse * 3;
      ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
      ctx.beginPath();
      ctx.arc(l.ox, l.oy, orbR * 1.45, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(l.ox, l.oy, orbR * 0.5, 0, TWO_PI);
      ctx.fill();
    } else {
      const flicker = 0.92 + 0.14 * Math.sin(nowSec * 55);
      const w = l.width * flicker;

      ctx.strokeStyle = 'rgba(2, 6, 23, 0.55)';
      ctx.lineWidth = w * 1.68;
      ctx.beginPath();
      ctx.moveTo(l.ox, l.oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.globalAlpha = 0.32;
      ctx.strokeStyle = l.color || '#f43f5e';
      ctx.lineWidth = w * 1.45;
      ctx.beginPath();
      ctx.moveTo(l.ox, l.oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = l.color || '#f43f5e';
      ctx.lineWidth = w * 0.88;
      ctx.beginPath();
      ctx.moveTo(l.ox, l.oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.strokeStyle = l.coreColor || '#ffffff';
      ctx.lineWidth = w * 0.38;
      ctx.beginPath();
      ctx.moveTo(l.ox, l.oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.fillStyle = l.color || '#f43f5e';
      ctx.beginPath();
      ctx.arc(l.ox, l.oy, w * 0.85, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(l.ox, l.oy, w * 0.42, 0, TWO_PI);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---------- BOSS 1: SKYRAIDER CARRIER (2-Tone Shaded Metallic Catamaran) ----------
function drawCarrierBoss(ctx, en, nowSec, bodyCol) {
  const r = en.radius;
  const isP2 = en.phase >= 2;
  const pulse = 0.5 + 0.5 * Math.sin(nowSec * (isP2 ? 12 : 6));
  const bayColor = en.bayGlow > 0.05 || isP2 ? '#fb923c' : '#38bdf8';
  const t = getArmorTones(en, bodyCol);

  ctx.save();
  ctx.translate(en.x, en.y);
  ctx.rotate(en.angle);

  if (isP2) {
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.36)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * (1.22 + pulse * 0.06), 0, TWO_PI);
    ctx.stroke();
  }

  // Twin rear metallic engine bells + plasma plumes
  const flameLen = r * (0.58 + pulse * 0.25 + (isP2 ? 0.22 : 0));
  for (const side of [-1, 1]) {
    drawThrusterNozzle(
      ctx,
      -r * 0.92,
      side * r * 0.44,
      10,
      flameLen,
      isP2 ? 'rgba(251, 146, 60, 0.62)' : 'rgba(56, 189, 248, 0.55)',
      '#ffffff'
    );
  }

  // Side Launch Bays
  for (const side of [-1, 1]) {
    const by = side * r * 0.84;
    const bayExpand = en.bayGlow * 5 + (isP2 ? 3 : 0);
    ctx.fillStyle = ARMOR_DARK;
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.rect(-r * 0.48, side > 0 ? by - 12 : by - 4 - bayExpand, r * 0.68, 16 + bayExpand);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = bayColor;
    ctx.globalAlpha = 0.45 + en.bayGlow * 0.55;
    ctx.fillRect(-r * 0.38, side > 0 ? by - 5 : by - 1 - bayExpand * 0.6, r * 0.48, 6);
    ctx.globalAlpha = 1;
  }

  // Base Twin-Hull Armored Chassis (shaded lower half)
  ctx.fillStyle = t.dark;
  ctx.strokeStyle = DARK_EDGE;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(r * 1.18, -r * 0.44);
  ctx.lineTo(r * 0.82, -r * 0.86);
  ctx.lineTo(-r * 0.78, -r * 0.82);
  ctx.lineTo(-r * 0.98, -r * 0.52);
  ctx.lineTo(-r * 0.86, -r * 0.2);
  ctx.lineTo(-r * 0.86, r * 0.2);
  ctx.lineTo(-r * 0.98, r * 0.52);
  ctx.lineTo(-r * 0.78, r * 0.82);
  ctx.lineTo(r * 0.82, r * 0.86);
  ctx.lineTo(r * 1.18, r * 0.44);
  ctx.lineTo(r * 0.95, r * 0.22);
  ctx.lineTo(r * 0.32, r * 0.22);
  ctx.lineTo(r * 0.48, 0);
  ctx.lineTo(r * 0.32, -r * 0.22);
  ctx.lineTo(r * 0.95, -r * 0.22);
  ctx.closePath();
  ctx.fill();

  // Lit Upper-Port Beveled Armor Facet
  ctx.fillStyle = t.lit;
  ctx.beginPath();
  ctx.moveTo(r * 1.18, -r * 0.44);
  ctx.lineTo(r * 0.82, -r * 0.86);
  ctx.lineTo(-r * 0.78, -r * 0.82);
  ctx.lineTo(-r * 0.98, -r * 0.52);
  ctx.lineTo(-r * 0.86, -r * 0.2);
  ctx.lineTo(-r * 0.86, 0);
  ctx.lineTo(r * 0.48, 0);
  ctx.lineTo(r * 0.32, -r * 0.22);
  ctx.lineTo(r * 0.95, -r * 0.22);
  ctx.closePath();
  ctx.fill();

  // Re-stroke crisp dark outer armor edge
  ctx.beginPath();
  ctx.moveTo(r * 1.18, -r * 0.44);
  ctx.lineTo(r * 0.82, -r * 0.86);
  ctx.lineTo(-r * 0.78, -r * 0.82);
  ctx.lineTo(-r * 0.98, -r * 0.52);
  ctx.lineTo(-r * 0.86, -r * 0.2);
  ctx.lineTo(-r * 0.86, r * 0.2);
  ctx.lineTo(-r * 0.98, r * 0.52);
  ctx.lineTo(-r * 0.78, r * 0.82);
  ctx.lineTo(r * 0.82, r * 0.86);
  ctx.lineTo(r * 1.18, r * 0.44);
  ctx.lineTo(r * 0.95, r * 0.22);
  ctx.lineTo(r * 0.32, r * 0.22);
  ctx.lineTo(r * 0.48, 0);
  ctx.lineTo(r * 0.32, -r * 0.22);
  ctx.lineTo(r * 0.95, -r * 0.22);
  ctx.closePath();
  ctx.stroke();

  // Dark Inner Armored Deck Plating + Panel Seams
  ctx.fillStyle = en.hitFlash > 0 ? '#fecdd3' : ARMOR_DARK;
  ctx.strokeStyle = en.accentColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(r * 0.78, -r * 0.48);
  ctx.lineTo(-r * 0.64, -r * 0.58);
  ctx.lineTo(-r * 0.64, r * 0.58);
  ctx.lineTo(r * 0.78, r * 0.48);
  ctx.lineTo(r * 0.14, r * 0.16);
  ctx.lineTo(r * 0.14, -r * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Recessed armored vent grilles on forward prows
  ctx.fillStyle = DARK_EDGE;
  for (const side of [-1, 1]) {
    ctx.fillRect(r * 0.44, side * r * 0.44 - 3, r * 0.32, 6);
  }

  // Command Bridge & Glowing Reactor Core
  ctx.fillStyle = ARMOR_MID;
  ctx.strokeStyle = DARK_EDGE;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(r * 0.26, 0);
  ctx.lineTo(-r * 0.18, -r * 0.24);
  ctx.lineTo(-r * 0.52, -r * 0.18);
  ctx.lineTo(-r * 0.52, r * 0.18);
  ctx.lineTo(-r * 0.18, r * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isP2 ? '#fb923c' : en.coreColor;
  ctx.beginPath();
  ctx.arc(-r * 0.16, 0, r * (0.16 + pulse * 0.03), 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-r * 0.16, 0, r * 0.08, 0, TWO_PI);
  ctx.fill();

  // Twin Rotating Deck Turrets
  const relTurret = en.turretAngle - en.angle;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(10, side * 34);
    ctx.rotate(relTurret);
    ctx.fillStyle = DARK_EDGE;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 1.6;
    ctx.fillRect(2, -5, 13, 3.5);
    ctx.strokeRect(2, -5, 13, 3.5);
    ctx.fillRect(2, 1.5, 13, 3.5);
    ctx.strokeRect(2, 1.5, 13, 3.5);
    ctx.fillStyle = isP2 ? '#fb923c' : '#fda4af';
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// ---------- BOSS 2: OMEGA MOTHERSHIP (Shaded Armored Orbital Saucer) ----------
function drawMothershipBoss(ctx, en, nowSec, bodyCol) {
  const r = en.radius;
  const isP2 = en.phase >= 2;
  const pulse = 0.5 + 0.5 * Math.sin(nowSec * 8);
  const t = getArmorTones(en, bodyCol);

  ctx.save();
  ctx.translate(en.x, en.y);

  const podOrbitR = r * 1.46;
  ctx.strokeStyle = isP2 ? 'rgba(232, 121, 249, 0.34)' : 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, podOrbitR, 0, TWO_PI);
  ctx.stroke();

  // 3 Orbiting Energy Shield Pods
  for (let i = 0; i < 3; i++) {
    const a = en.orbitAngle + (i * TWO_PI) / 3;
    const px = Math.cos(a) * podOrbitR;
    const py = Math.sin(a) * podOrbitR;

    ctx.strokeStyle = isP2 ? 'rgba(244, 63, 94, 0.45)' : 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
    ctx.lineTo(px, py);
    ctx.stroke();

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(a + Math.PI * 0.5);
    ctx.strokeStyle = isP2 ? '#f43f5e' : '#38bdf8';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, 14, -Math.PI * 0.8, -Math.PI * 0.2);
    ctx.stroke();
    ctx.fillStyle = isP2 ? '#f43f5e' : '#38bdf8';
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  ctx.rotate(en.angle);

  // Outer contrast rim halo
  ctx.fillStyle = 'rgba(168, 85, 247, 0.2)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.11, 0, TWO_PI);
  ctx.fill();

  // 2-Tone Shaded Metallic Saucer Disc
  ctx.fillStyle = t.dark;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TWO_PI);
  ctx.fill();

  // Lit upper-left beveled crescent
  ctx.fillStyle = t.lit;
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI * 0.85, Math.PI * 0.15);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = DARK_EDGE;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TWO_PI);
  ctx.stroke();

  // Mid armored recessed ring
  ctx.fillStyle = en.hitFlash > 0 ? '#f5d0fe' : ARMOR_DARK;
  ctx.strokeStyle = '#e879f9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.74, 0, TWO_PI);
  ctx.fill();
  ctx.stroke();

  // Radial armor seam struts
  ctx.strokeStyle = ARMOR_STEEL;
  ctx.lineWidth = 2.4;
  for (let s = 0; s < 6; s++) {
    const a = (s * TWO_PI) / 6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42);
    ctx.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
    ctx.stroke();
  }

  // 12 Blinking Rim Lights
  const litIdx = Math.floor(nowSec * 12) % 12;
  for (let k = 0; k < 12; k++) {
    const a = (k * TWO_PI) / 12;
    const lx = Math.cos(a) * r * 0.86;
    const ly = Math.sin(a) * r * 0.86;
    const active = k === litIdx || k === (litIdx + 4) % 12 || k === (litIdx + 8) % 12;
    ctx.fillStyle = DARK_EDGE;
    ctx.beginPath();
    ctx.arc(lx, ly, 4.6, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = active ? '#ffffff' : isP2 ? '#fb7185' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(lx, ly, active ? 3.2 : 2.3, 0, TWO_PI);
    ctx.fill();
  }

  // Central Shaded Hyper-Laser Dome
  ctx.fillStyle = isP2 ? '#f43f5e' : '#38bdf8';
  ctx.strokeStyle = DARK_EDGE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.42, 0, TWO_PI);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = ARMOR_DARK;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.25, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, r * (0.14 + pulse * 0.04), 0, TWO_PI);
  ctx.fill();

  ctx.restore();
}

// ---------- BOSS 3: VOID LEVIATHAN (2-Tone Articulated 8-Segment Serpent) ----------
function drawLeviathanBoss(ctx, en, nowSec, bodyCol) {
  const isP2 = en.phase >= 2;
  const pulse = 0.5 + 0.5 * Math.sin(nowSec * 10);
  const headTones = getArmorTones(en, bodyCol);

  if (en.lungeState === 'telegraph') {
    const progress = clamp(1 - en.lungeTimer / (isP2 ? 0.65 : 0.76), 0, 1);
    const len = 560;
    const tx = en.x + Math.cos(en.lungeAngle) * len;
    const ty = en.y + Math.sin(en.lungeAngle) * len;

    ctx.save();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.2)';
    ctx.lineWidth = 22 * (0.5 + progress * 0.5);
    ctx.beginPath();
    ctx.moveTo(en.x, en.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    ctx.strokeStyle = progress > 0.7 ? '#fef08a' : '#f43f5e';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.lineDashOffset = -nowSec * 160;
    ctx.beginPath();
    ctx.moveTo(en.x, en.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Armored Spine Links
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = en.segments.length - 1; i >= 0; i--) {
    const seg = en.segments[i];
    const prev = i === 0 ? en : en.segments[i - 1];
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(seg.x, seg.y);
    ctx.lineTo(prev.x, prev.y);
    ctx.stroke();
    ctx.strokeStyle = isP2 ? '#fb7185' : '#22d3ee';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(seg.x, seg.y);
    ctx.lineTo(prev.x, prev.y);
    ctx.stroke();
  }
  ctx.restore();

  // 7 Trailing Shaded Armor Segments
  for (let i = en.segments.length - 1; i >= 0; i--) {
    const seg = en.segments[i];
    const sr = seg.radius;
    const isTail = i === en.segments.length - 1;
    const segBase =
      en.hitFlash > 0
        ? '#ffffff'
        : seg.fireFlash > 0
        ? '#fde047'
        : en.slowTimer > 0
        ? '#67e8f9'
        : i % 2 === 0
        ? '#10b981'
        : '#059669';
    const st = getArmorTones(en, segBase);

    ctx.save();
    ctx.translate(seg.x, seg.y);
    ctx.rotate(seg.angle);

    if (isTail) {
      ctx.fillStyle = isP2 ? '#f43f5e' : '#34d399';
      ctx.strokeStyle = DARK_EDGE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sr * 0.9, 0);
      ctx.lineTo(-sr * 0.4, -sr * 0.85);
      ctx.lineTo(-sr * 1.9, -sr * 0.5);
      ctx.lineTo(-sr * 1.0, 0);
      ctx.lineTo(-sr * 1.9, sr * 0.5);
      ctx.lineTo(-sr * 0.4, sr * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Side Flank Emitter Fins
      ctx.fillStyle = seg.fireFlash > 0 ? '#fb7185' : ARMOR_DARK;
      ctx.strokeStyle = DARK_EDGE;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(sr * 0.35, -sr * 0.7);
      ctx.lineTo(-sr * 0.45, -sr * 1.32);
      ctx.lineTo(-sr * 0.72, -sr * 0.65);
      ctx.lineTo(-sr * 0.72, sr * 0.65);
      ctx.lineTo(-sr * 0.45, sr * 1.32);
      ctx.lineTo(sr * 0.35, sr * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 2-Tone Shaded Octagonal Armor Plate
      ctx.fillStyle = st.dark;
      ctx.beginPath();
      ctx.moveTo(sr * 1.05, 0);
      ctx.lineTo(sr * 0.45, -sr * 0.92);
      ctx.lineTo(-sr * 0.68, -sr * 0.82);
      ctx.lineTo(-sr * 0.96, 0);
      ctx.lineTo(-sr * 0.68, sr * 0.82);
      ctx.lineTo(sr * 0.45, sr * 0.92);
      ctx.closePath();
      ctx.fill();

      // Lit upper-port half
      ctx.fillStyle = st.lit;
      ctx.beginPath();
      ctx.moveTo(sr * 1.05, 0);
      ctx.lineTo(sr * 0.45, -sr * 0.92);
      ctx.lineTo(-sr * 0.68, -sr * 0.82);
      ctx.lineTo(-sr * 0.96, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = DARK_EDGE;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(sr * 1.05, 0);
      ctx.lineTo(sr * 0.45, -sr * 0.92);
      ctx.lineTo(-sr * 0.68, -sr * 0.82);
      ctx.lineTo(-sr * 0.96, 0);
      ctx.lineTo(-sr * 0.68, sr * 0.82);
      ctx.lineTo(sr * 0.45, sr * 0.92);
      ctx.closePath();
      ctx.stroke();

      // Dorsal Core
      ctx.fillStyle = ARMOR_DARK;
      ctx.beginPath();
      ctx.arc(0, 0, sr * 0.45, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = seg.fireFlash > 0 ? '#ffffff' : isP2 ? '#fb7185' : '#67e8f9';
      ctx.beginPath();
      ctx.arc(0, 0, sr * 0.25, 0, TWO_PI);
      ctx.fill();
    }

    ctx.restore();
  }

  // Horned Armored Head
  const hr = en.radius;
  ctx.save();
  ctx.translate(en.x, en.y);
  ctx.rotate(en.angle);

  if (en.lungeState === 'dashing') {
    ctx.fillStyle = 'rgba(244, 63, 94, 0.34)';
    ctx.beginPath();
    ctx.moveTo(hr * 1.6, 0);
    ctx.lineTo(-hr * 1.1, -hr * 1.25);
    ctx.lineTo(-hr * 0.6, 0);
    ctx.lineTo(-hr * 1.1, hr * 1.25);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = isP2 || en.lungeState !== 'slither' ? '#f43f5e' : '#fb7185';
  ctx.strokeStyle = DARK_EDGE;
  ctx.lineWidth = 3.6;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(hr * 0.25, side * hr * 0.52);
    ctx.lineTo(hr * 1.58, side * hr * 0.68);
    ctx.lineTo(hr * 1.15, side * hr * 0.28);
    ctx.lineTo(hr * 0.55, side * hr * 0.26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 2-Tone Cranium
  ctx.fillStyle = headTones.dark;
  ctx.beginPath();
  ctx.moveTo(hr * 1.22, 0);
  ctx.lineTo(hr * 0.42, -hr * 0.88);
  ctx.lineTo(-hr * 0.65, -hr * 1.05);
  ctx.lineTo(-hr * 0.98, -hr * 0.48);
  ctx.lineTo(-hr * 0.82, 0);
  ctx.lineTo(-hr * 0.98, hr * 0.48);
  ctx.lineTo(-hr * 0.65, hr * 1.05);
  ctx.lineTo(hr * 0.42, hr * 0.88);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = headTones.lit;
  ctx.beginPath();
  ctx.moveTo(hr * 1.22, 0);
  ctx.lineTo(hr * 0.42, -hr * 0.88);
  ctx.lineTo(-hr * 0.65, -hr * 1.05);
  ctx.lineTo(-hr * 0.98, -hr * 0.48);
  ctx.lineTo(-hr * 0.82, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = DARK_EDGE;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(hr * 1.22, 0);
  ctx.lineTo(hr * 0.42, -hr * 0.88);
  ctx.lineTo(-hr * 0.65, -hr * 1.05);
  ctx.lineTo(-hr * 0.98, -hr * 0.48);
  ctx.lineTo(-hr * 0.82, 0);
  ctx.lineTo(-hr * 0.98, hr * 0.48);
  ctx.lineTo(-hr * 0.65, hr * 1.05);
  ctx.lineTo(hr * 0.42, hr * 0.88);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = ARMOR_DARK;
  ctx.beginPath();
  ctx.moveTo(hr * 0.78, 0);
  ctx.lineTo(hr * 0.15, -hr * 0.55);
  ctx.lineTo(-hr * 0.5, -hr * 0.45);
  ctx.lineTo(-hr * 0.5, hr * 0.45);
  ctx.lineTo(hr * 0.15, hr * 0.55);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = en.lungeState !== 'slither' || isP2 ? '#fde047' : '#f43f5e';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(hr * 0.48, side * hr * 0.16);
    ctx.lineTo(hr * 0.08, side * hr * 0.44);
    ctx.lineTo(-hr * 0.04, side * hr * 0.22);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(hr * 0.62, 0, 4.2 + pulse * 1.6, 0, TWO_PI);
  ctx.fill();

  ctx.restore();
}

// ---------- BOSS 4: AEGIS DREADNOUGHT (2-Tone Tri-Wing Heavy Battleship) ----------
function drawBattleshipBoss(ctx, en, nowSec, bodyCol) {
  const r = en.radius;
  const isP2 = en.phase >= 2;
  const pulse = 0.5 + 0.5 * Math.sin(nowSec * 9);
  const charging = en.lasers.some((l) => l.state === 'telegraph');
  const t = getArmorTones(en, bodyCol);

  ctx.save();
  ctx.translate(en.x, en.y);
  ctx.rotate(en.angle);

  // Triple Rear Heavy Thruster Nozzles
  const flare = r * (0.46 + pulse * 0.22);
  for (const ty of [-r * 0.42, 0, r * 0.42]) {
    drawThrusterNozzle(
      ctx,
      -r * 0.9,
      ty,
      7.5,
      flare,
      isP2 ? 'rgba(244, 63, 94, 0.55)' : 'rgba(56, 189, 248, 0.5)',
      '#ffffff'
    );
  }

  // 2-Tone Swept Tri-Wing Battleship Frame
  ctx.fillStyle = t.dark;
  ctx.beginPath();
  ctx.moveTo(r * 1.24, 0);
  ctx.lineTo(r * 0.72, -r * 0.34);
  ctx.lineTo(r * 0.64, -r * 0.76);
  ctx.lineTo(r * 0.25, -r * 1.18);
  ctx.lineTo(-r * 0.32, -r * 1.12);
  ctx.lineTo(-r * 0.56, -r * 0.62);
  ctx.lineTo(-r * 0.96, -r * 0.74);
  ctx.lineTo(-r * 0.96, r * 0.74);
  ctx.lineTo(-r * 0.56, r * 0.62);
  ctx.lineTo(-r * 0.32, r * 1.12);
  ctx.lineTo(r * 0.25, r * 1.18);
  ctx.lineTo(r * 0.64, r * 0.76);
  ctx.lineTo(r * 0.72, r * 0.34);
  ctx.closePath();
  ctx.fill();

  // Lit upper-port bevel
  ctx.fillStyle = t.lit;
  ctx.beginPath();
  ctx.moveTo(r * 1.24, 0);
  ctx.lineTo(r * 0.72, -r * 0.34);
  ctx.lineTo(r * 0.64, -r * 0.76);
  ctx.lineTo(r * 0.25, -r * 1.18);
  ctx.lineTo(-r * 0.32, -r * 1.12);
  ctx.lineTo(-r * 0.56, -r * 0.62);
  ctx.lineTo(-r * 0.96, -r * 0.74);
  ctx.lineTo(-r * 0.96, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = DARK_EDGE;
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(r * 1.24, 0);
  ctx.lineTo(r * 0.72, -r * 0.34);
  ctx.lineTo(r * 0.64, -r * 0.76);
  ctx.lineTo(r * 0.25, -r * 1.18);
  ctx.lineTo(-r * 0.32, -r * 1.12);
  ctx.lineTo(-r * 0.56, -r * 0.62);
  ctx.lineTo(-r * 0.96, -r * 0.74);
  ctx.lineTo(-r * 0.96, r * 0.74);
  ctx.lineTo(-r * 0.56, r * 0.62);
  ctx.lineTo(-r * 0.32, r * 1.12);
  ctx.lineTo(r * 0.25, r * 1.18);
  ctx.lineTo(r * 0.64, r * 0.76);
  ctx.lineTo(r * 0.72, r * 0.34);
  ctx.closePath();
  ctx.stroke();

  // Dark Armored Hull Decking
  ctx.fillStyle = en.hitFlash > 0 ? '#bae6fd' : ARMOR_DARK;
  ctx.strokeStyle = en.accentColor;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(r * 0.92, 0);
  ctx.lineTo(r * 0.38, -r * 0.36);
  ctx.lineTo(-r * 0.68, -r * 0.44);
  ctx.lineTo(-r * 0.68, r * 0.44);
  ctx.lineTo(r * 0.38, r * 0.36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Heavy Wing-Mounted Twin Rail-Cannon Barrels
  for (const side of [-1, 1]) {
    const wy = side * 38;
    ctx.fillStyle = ARMOR_MID;
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3;
    ctx.fillRect(-10, wy - 8, 38, 16);
    ctx.strokeRect(-10, wy - 8, 38, 16);

    ctx.fillStyle = charging || isP2 ? '#f43f5e' : '#f59e0b';
    ctx.fillRect(-2, wy - 3, 28, 6);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(26, wy, charging ? 5.5 + pulse * 2 : 3.4, 0, TWO_PI);
    ctx.fill();
  }

  // Central Dorsal Dreadnought Reactor Core
  ctx.fillStyle = isP2 ? '#f43f5e' : '#f59e0b';
  ctx.strokeStyle = DARK_EDGE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(r * 0.32, 0);
  ctx.lineTo(0, -r * 0.24);
  ctx.lineTo(-r * 0.32, 0);
  ctx.lineTo(0, r * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, r * (0.12 + pulse * 0.03), 0, TWO_PI);
  ctx.fill();

  ctx.restore();
}

// ---------- BOSS 5: ASTRAL OVERLORD (Shaded 6-Pointed Star-Prism + Razor Blades) ----------
function drawOverlordBoss(ctx, en, nowSec, bodyCol) {
  const r = en.radius;
  const isP2 = en.phase >= 2;
  const pulse = 0.5 + 0.5 * Math.sin(nowSec * 11);
  const t = getArmorTones(en, bodyCol);

  ctx.save();
  ctx.translate(en.x, en.y);

  const bladeDist = r * (1.36 + en.bladeExpand * 0.38);
  ctx.strokeStyle = isP2 ? 'rgba(250, 204, 21, 0.3)' : 'rgba(236, 72, 153, 0.26)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, bladeDist, 0, TWO_PI);
  ctx.stroke();

  for (let i = 0; i < 6; i++) {
    const a = en.orbitAngle + (i * TWO_PI) / 6;
    ctx.save();
    ctx.translate(Math.cos(a) * bladeDist, Math.sin(a) * bladeDist);
    ctx.rotate(a + Math.PI * 0.5);

    ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#22d3ee';
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-2, -7);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-2, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  ctx.rotate(en.angle);

  ctx.fillStyle = 'rgba(236, 72, 153, 0.2)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.15, 0, TWO_PI);
  ctx.fill();

  for (let idx = 0; idx < 2; idx++) {
    const rot = idx === 0 ? 0 : Math.PI;
    const triCol = idx === 0 ? t.lit : en.hitFlash > 0 ? '#ffffff' : isP2 ? '#facc15' : '#9333ea';
    ctx.fillStyle = triCol;
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let v = 0; v < 3; v++) {
      const a = rot + (v * TWO_PI) / 3;
      const vx = Math.cos(a) * r * 1.12;
      const vy = Math.sin(a) * r * 1.12;
      if (v === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Counter-rotating Armored Hexagon Facet
  ctx.rotate(-en.angle * 2);
  ctx.fillStyle = ARMOR_DARK;
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let s = 0; s < 6; s++) {
    const a = (s * TWO_PI) / 6;
    const vx = Math.cos(a) * r * 0.58;
    const vy = Math.sin(a) * r * 0.58;
    if (s === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isP2 ? '#facc15' : '#22d3ee';
  ctx.beginPath();
  ctx.arc(0, 0, r * (0.3 + pulse * 0.05), 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.16, 0, TWO_PI);
  ctx.fill();

  ctx.restore();
}

// ============================================================================
// 5B. FUSED SUPER-SHIP RENDERERS (4 Composite Armored Super-Ships)
// ============================================================================

function drawFusionAura(ctx, r, en, nowSec) {
  const pulse = 0.5 + 0.5 * Math.sin(nowSec * 9);
  const c1 = en.sourceColors?.[0] || en.color;
  const c2 = en.sourceColors?.[1] || en.accentColor;

  ctx.save();
  // Dark silhouette contrast backplate so fused mini-bosses pop over dense FX
  drawSilhouetteBackplate(ctx, r, 0.5);

  // Entry shock flare
  if (en.fusePulse > 0) {
    ctx.globalAlpha = en.fusePulse * 0.7;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * (1.2 + (1 - en.fusePulse) * 1.2), 0, TWO_PI);
    ctx.stroke();
  }

  // Rotating crackling composite fusion energy arcs + diamond anchor nodes
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 2.6;
  const spin = nowSec * 2.8;
  const auraR = r * (1.22 + pulse * 0.06);
  for (let i = 0; i < 3; i++) {
    const a0 = spin + (i * TWO_PI) / 3;
    ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, a0, a0 + 0.95);
    ctx.stroke();

    // Crisp specular fusion pip at arc leading tip
    const tipX = Math.cos(a0 + 0.95) * auraR;
    const tipY = Math.sin(a0 + 0.95) * auraR;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 2.5, 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();
}

function drawFusedEnemy(ctx, en, nowSec, bodyCol) {
  const r = en.radius;
  const t = getArmorTones(en, bodyCol);
  const pulse = 0.5 + 0.5 * Math.sin(nowSec * 10);

  // World-space Sniper Sightline for Prism Matrix
  if (en.fusedType === 'prism_matrix' && en.sniperState === 'aiming') {
    drawSniperSightline(ctx, en, nowSec, r);
  }

  ctx.save();
  ctx.translate(en.x, en.y);

  // Composite Fusion Ring Aura
  drawFusionAura(ctx, r, en, nowSec);

  if (en.fusedType === 'chimera') {
    // SWARM CHIMERA: Sleek twin-fuselage hunter with central fusion core & dual guns
    ctx.rotate(en.angle);

    // Twin engine thruster nozzles
    const flame = r * (0.45 + pulse * 0.22 + (en.dashTimer > 0 ? 0.5 : 0));
    for (const side of [-1, 1]) {
      drawThrusterNozzle(ctx, -r * 0.85, side * r * 0.48, 5.5, flame, 'rgba(251, 146, 60, 0.7)', '#fef08a');
    }

    // Connecting Armored Bridge Strut
    ctx.fillStyle = ARMOR_DARK;
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3;
    ctx.fillRect(-r * 0.42, -r * 0.56, r * 0.72, r * 1.12);
    ctx.strokeRect(-r * 0.42, -r * 0.56, r * 0.72, r * 1.12);

    // Twin Parallel Razor Fuselages (2-Tone Beveled)
    for (const side of [-1, 1]) {
      const fy = side * r * 0.52;
      // Forward gun barrel
      ctx.fillStyle = ARMOR_STEEL;
      ctx.strokeStyle = DARK_EDGE;
      ctx.lineWidth = 1.8;
      ctx.fillRect(r * 0.72, fy - 2.4, r * 0.52, 4.8);
      ctx.strokeRect(r * 0.72, fy - 2.4, r * 0.52, 4.8);

      // Fuselage hull (dark lower / lit upper)
      ctx.fillStyle = side < 0 ? t.lit : t.dark;
      ctx.strokeStyle = DARK_EDGE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(r * 1.14, fy);
      ctx.lineTo(r * 0.2, fy + side * r * 0.48);
      ctx.lineTo(-r * 0.96, fy + side * r * 0.52);
      ctx.lineTo(-r * 0.74, fy);
      ctx.lineTo(-r * 0.9, fy - side * r * 0.24);
      ctx.lineTo(r * 0.45, fy - side * r * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner bevel highlight stripe
      ctx.fillStyle = en.accentColor;
      ctx.fillRect(-r * 0.4, fy - 2, r * 0.9, 4);
    }

    // Central Crackling Fusion Reactor Core
    ctx.fillStyle = ARMOR_DARK;
    ctx.strokeStyle = en.coreColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-r * 0.04, 0, r * 0.34, 0, TWO_PI);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = en.coreColor;
    ctx.beginPath();
    ctx.arc(-r * 0.04, 0, r * (0.18 + pulse * 0.05), 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-r * 0.04, 0, r * 0.09, 0, TWO_PI);
    ctx.fill();
  } else if (en.fusedType === 'prism_matrix') {
    // PRISM MATRIX: Tri-Core Heavy Artillery Saucer + Sniper Rail Turret
    ctx.save();
    ctx.rotate(en.wobble * 0.7);

    // 2-Tone Shaded Outer Armored Disc
    ctx.fillStyle = t.dark;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TWO_PI);
    ctx.fill();

    ctx.fillStyle = t.lit;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI * 0.85, Math.PI * 0.15);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TWO_PI);
    ctx.stroke();

    // Inner dark armored ring
    ctx.fillStyle = ARMOR_DARK;
    ctx.strokeStyle = en.accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, 0, TWO_PI);
    ctx.fill();
    ctx.stroke();

    // 3 Equilateral Armored Emitter Cores
    for (let k = 0; k < 3; k++) {
      const a = (k * TWO_PI) / 3;
      const px = Math.cos(a) * r * 0.76;
      const py = Math.sin(a) * r * 0.76;
      ctx.fillStyle = ARMOR_MID;
      ctx.strokeStyle = DARK_EDGE;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(px, py, r * 0.24, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = k === 0 ? '#22d3ee' : '#e879f9';
      ctx.beginPath();
      ctx.arc(px, py, r * 0.12, 0, TWO_PI);
      ctx.fill();
    }
    ctx.restore();

    // Aiming Central Sniper Rail Turret
    ctx.rotate(en.angle);
    ctx.fillStyle = en.sniperState === 'aiming' ? '#f43f5e' : ARMOR_STEEL;
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 2.6;
    ctx.fillRect(r * 0.12, -4.2, r * 1.12, 8.4);
    ctx.strokeRect(r * 0.12, -4.2, r * 1.12, 8.4);

    ctx.fillStyle = en.sniperState === 'aiming' ? '#fef08a' : '#22d3ee';
    ctx.fillRect(r * 0.25, -1.6, r * 0.9, 3.2);

    drawArmoredCockpit(ctx, 0, 0, r * 0.34, r * 0.34, en.sniperState === 'aiming' ? '#f43f5e' : '#38bdf8');
  } else if (en.fusedType === 'juggernaut') {
    // TITAN JUGGERNAUT: Massive Armored Twin-Hull Behemoth with Frontal Shield Arc
    ctx.rotate(en.angle);

    // Charge / Dash VFX
    if (en.lancerState === 'charging') {
      const pct = clamp(en.chargeTimer / 0.68, 0, 1);
      ctx.strokeStyle = pct > 0.65 ? '#fde047' : '#f43f5e';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(r * 1.38, -12);
      ctx.lineTo(r * 1.88, 0);
      ctx.lineTo(r * 1.38, 12);
      ctx.stroke();
    } else if (en.lancerState === 'dashing') {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, -r * 0.85);
      ctx.lineTo(-r * 2.5, 0);
      ctx.lineTo(-r * 0.4, r * 0.85);
      ctx.closePath();
      ctx.fill();
    }

    // Frontal Holographic Shield Arc (while shieldHp > 0)
    if (en.shieldHp > 0) {
      drawFrontShieldArc(ctx, r * 1.32, '#38bdf8', Math.PI * 0.44, nowSec, en.shieldFlash);
    }

    // Heavy Dual Rear Thruster Nozzles
    const flame = r * (0.45 + pulse * 0.22 + (en.lancerState === 'dashing' ? 0.65 : 0));
    for (const side of [-1, 1]) {
      drawThrusterNozzle(ctx, -r * 0.86, side * r * 0.46, 7.5, flame, 'rgba(251, 146, 60, 0.68)', '#ffffff');
    }

    // Heavy Twin-Hull Beveled Fortress Silhouette
    ctx.fillStyle = t.dark;
    ctx.beginPath();
    ctx.moveTo(r * 1.24, -r * 0.34);
    ctx.lineTo(r * 0.62, -r * 0.96);
    ctx.lineTo(-r * 0.68, -r * 0.92);
    ctx.lineTo(-r * 0.98, -r * 0.46);
    ctx.lineTo(-r * 0.78, 0);
    ctx.lineTo(-r * 0.98, r * 0.46);
    ctx.lineTo(-r * 0.68, r * 0.92);
    ctx.lineTo(r * 0.62, r * 0.96);
    ctx.lineTo(r * 1.24, r * 0.34);
    ctx.lineTo(r * 0.72, r * 0.16);
    ctx.lineTo(r * 0.72, -r * 0.16);
    ctx.closePath();
    ctx.fill();

    // Lit Upper-Port Bevel
    ctx.fillStyle = t.lit;
    ctx.beginPath();
    ctx.moveTo(r * 1.24, -r * 0.34);
    ctx.lineTo(r * 0.62, -r * 0.96);
    ctx.lineTo(-r * 0.68, -r * 0.92);
    ctx.lineTo(-r * 0.98, -r * 0.46);
    ctx.lineTo(-r * 0.78, 0);
    ctx.lineTo(r * 0.72, 0);
    ctx.lineTo(r * 0.72, -r * 0.16);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(r * 1.24, -r * 0.34);
    ctx.lineTo(r * 0.62, -r * 0.96);
    ctx.lineTo(-r * 0.68, -r * 0.92);
    ctx.lineTo(-r * 0.98, -r * 0.46);
    ctx.lineTo(-r * 0.78, 0);
    ctx.lineTo(-r * 0.98, r * 0.46);
    ctx.lineTo(-r * 0.68, r * 0.92);
    ctx.lineTo(r * 0.62, r * 0.96);
    ctx.lineTo(r * 1.24, r * 0.34);
    ctx.lineTo(r * 0.72, r * 0.16);
    ctx.lineTo(r * 0.72, -r * 0.16);
    ctx.closePath();
    ctx.stroke();

    // Dark Recessed Inner Armor Deck + Golden Reactor Furnace
    ctx.fillStyle = ARMOR_DARK;
    ctx.strokeStyle = en.accentColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(r * 0.56, -r * 0.42);
    ctx.lineTo(-r * 0.54, -r * 0.56);
    ctx.lineTo(-r * 0.54, r * 0.56);
    ctx.lineTo(r * 0.56, r * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = en.coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, r * (0.25 + pulse * 0.04), 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.12, 0, TWO_PI);
    ctx.fill();
  } else {
    // APEX HYBRID: Composite Multi-Wing Super-Craft
    ctx.rotate(en.angle);

    if (en.shieldHp > 0) {
      drawFrontShieldArc(ctx, r * 1.28, '#22d3ee', Math.PI * 0.36, nowSec, en.shieldFlash);
    }

    // Twin Rear Afterburners
    const flame = r * (0.48 + pulse * 0.22 + (en.dashTimer > 0 ? 0.55 : 0));
    for (const side of [-1, 1]) {
      drawThrusterNozzle(ctx, -r * 0.8, side * r * 0.36, 5.5, flame, 'rgba(236, 72, 153, 0.68)', '#ffffff');
    }

    // Secondary Swept Outer Wing Blades (Accent Metal)
    ctx.fillStyle = shadeHex(en.accentColor, -0.25);
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(r * 0.35, -r * 0.35);
    ctx.lineTo(r * 0.72, -r * 1.18);
    ctx.lineTo(-r * 0.18, -r * 1.08);
    ctx.lineTo(-r * 0.85, -r * 0.72);
    ctx.lineTo(-r * 0.85, r * 0.72);
    ctx.lineTo(-r * 0.18, r * 1.08);
    ctx.lineTo(r * 0.72, r * 1.18);
    ctx.lineTo(r * 0.35, r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Primary 2-Tone Shaded Core Fuselage
    ctx.fillStyle = t.dark;
    ctx.beginPath();
    ctx.moveTo(r * 1.26, 0);
    ctx.lineTo(r * 0.36, -r * 0.62);
    ctx.lineTo(-r * 0.92, -r * 0.56);
    ctx.lineTo(-r * 0.62, 0);
    ctx.lineTo(-r * 0.92, r * 0.56);
    ctx.lineTo(r * 0.36, r * 0.62);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = t.lit;
    ctx.beginPath();
    ctx.moveTo(r * 1.26, 0);
    ctx.lineTo(r * 0.36, -r * 0.62);
    ctx.lineTo(-r * 0.92, -r * 0.56);
    ctx.lineTo(-r * 0.62, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(r * 1.26, 0);
    ctx.lineTo(r * 0.36, -r * 0.62);
    ctx.lineTo(-r * 0.92, -r * 0.56);
    ctx.lineTo(-r * 0.62, 0);
    ctx.lineTo(-r * 0.92, r * 0.56);
    ctx.lineTo(r * 0.36, r * 0.62);
    ctx.closePath();
    ctx.stroke();

    // Armored Cockpit & Golden Fusion Core
    drawArmoredCockpit(ctx, r * 0.12, 0, r * 0.32, r * 0.22, en.coreColor);
  }

  ctx.restore();

  // Fused Shield & HP Bars
  drawEnemyStatusBars(ctx, en);
}

// ============================================================================
// 5C. AI-EVOLVED SPECIES RENDERERS (5 Procedural Armored Hull Archetypes)
// ============================================================================

function drawAiEvolvedEnemy(ctx, en, nowSec, bodyCol) {
  const r = en.radius;
  const t = getArmorTones(en, bodyCol);
  const pulse = 0.5 + 0.5 * Math.sin(nowSec * 10);

  // World-space Phase-Blink Afterimage Streak
  if (en.blinkFlash > 0 && Number.isFinite(en.blinkFromX)) {
    ctx.save();
    ctx.globalAlpha = clamp(en.blinkFlash / 0.36, 0, 1) * 0.72;
    ctx.strokeStyle = en.coreColor || '#38bdf8';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(en.blinkFromX, en.blinkFromY);
    ctx.lineTo(en.x, en.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = en.accentColor || '#a855f7';
    ctx.beginPath();
    ctx.arc(en.blinkFromX, en.blinkFromY, r * 0.55, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(en.x, en.y);

  // Dark silhouette contrast backplate so AI-Evolved species cut cleanly through intense FX
  drawSilhouetteBackplate(ctx, r, 0.48);

  // Distinct rotating hexagonal AI-Evolved tech halo
  const haloR = r * (1.24 + pulse * 0.06);
  const haloSpin = nowSec * (en.berserkActive ? 2.4 : 1.1) * en.orbitDir;
  ctx.strokeStyle = en.berserkActive ? '#f43f5e' : en.accentColor || '#a855f7';
  ctx.globalAlpha = en.berserkActive ? 0.8 : 0.52;
  ctx.lineWidth = en.berserkActive ? 2.6 : 1.8;
  ctx.beginPath();
  for (let s = 0; s < 6; s++) {
    const a = haloSpin + (s * TWO_PI) / 6;
    const hx = Math.cos(a) * haloR;
    const hy = Math.sin(a) * haloR;
    if (s === 0) ctx.moveTo(hx, hy);
    else ctx.lineTo(hx, hy);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Mortar launch glow pulse
  if (en.mortarFlash > 0) {
    ctx.strokeStyle = '#f43f5e';
    ctx.globalAlpha = clamp(en.mortarFlash / 0.42, 0, 1) * 0.85;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * (1.35 + (1 - en.mortarFlash / 0.42) * 0.45), 0, TWO_PI);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.rotate(en.angle);

  // Shielded Mutation Frontal Energy Barrier
  if (en.shieldHp > 0) {
    drawFrontShieldArc(ctx, r * 1.3, '#38bdf8', Math.PI * 0.46, nowSec, en.shieldFlash);
  }

  const arch = en.hullArchetype || 'trident';

  if (arch === 'trident') {
    // TRIDENT: Three-Pronged Armored Lance Fighter
    drawThrusterNozzle(ctx, -r * 0.78, -r * 0.34, 4, r * (0.48 + pulse * 0.2), en.accentColor);
    drawThrusterNozzle(ctx, -r * 0.78, r * 0.34, 4, r * (0.48 + pulse * 0.2), en.accentColor);

    ctx.fillStyle = t.dark;
    ctx.beginPath();
    ctx.moveTo(r * 1.28, 0);
    ctx.lineTo(r * 0.22, -r * 0.26);
    ctx.lineTo(r * 1.12, -r * 0.62);
    ctx.lineTo(r * 0.15, -r * 0.94);
    ctx.lineTo(-r * 0.88, -r * 0.72);
    ctx.lineTo(-r * 0.62, 0);
    ctx.lineTo(-r * 0.88, r * 0.72);
    ctx.lineTo(r * 0.15, r * 0.94);
    ctx.lineTo(r * 1.12, r * 0.62);
    ctx.lineTo(r * 0.22, r * 0.26);
    ctx.closePath();
    ctx.fill();

    // Lit upper half
    ctx.fillStyle = t.lit;
    ctx.beginPath();
    ctx.moveTo(r * 1.28, 0);
    ctx.lineTo(r * 0.22, -r * 0.26);
    ctx.lineTo(r * 1.12, -r * 0.62);
    ctx.lineTo(r * 0.15, -r * 0.94);
    ctx.lineTo(-r * 0.88, -r * 0.72);
    ctx.lineTo(-r * 0.62, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(r * 1.28, 0);
    ctx.lineTo(r * 0.22, -r * 0.26);
    ctx.lineTo(r * 1.12, -r * 0.62);
    ctx.lineTo(r * 0.15, -r * 0.94);
    ctx.lineTo(-r * 0.88, -r * 0.72);
    ctx.lineTo(-r * 0.62, 0);
    ctx.lineTo(-r * 0.88, r * 0.72);
    ctx.lineTo(r * 0.15, r * 0.94);
    ctx.lineTo(r * 1.12, r * 0.62);
    ctx.lineTo(r * 0.22, r * 0.26);
    ctx.closePath();
    ctx.stroke();

    drawArmoredCockpit(ctx, -r * 0.05, 0, r * 0.34, r * 0.2, en.coreColor);
  } else if (arch === 'mantis') {
    // MANTIS: Predatory Forward-Hooked Scythe-Wing Craft
    drawThrusterNozzle(ctx, -r * 0.84, 0, 5, r * (0.52 + pulse * 0.22), en.accentColor);

    ctx.fillStyle = t.dark;
    ctx.beginPath();
    ctx.moveTo(r * 0.78, 0);
    ctx.lineTo(r * 0.18, -r * 0.42);
    ctx.quadraticCurveTo(r * 0.95, -r * 0.92, r * 1.28, -r * 0.56);
    ctx.quadraticCurveTo(r * 0.55, -r * 1.28, -r * 0.78, -r * 0.84);
    ctx.lineTo(-r * 0.92, 0);
    ctx.lineTo(-r * 0.78, r * 0.84);
    ctx.quadraticCurveTo(r * 0.55, r * 1.28, r * 1.28, r * 0.56);
    ctx.quadraticCurveTo(r * 0.95, r * 0.92, r * 0.18, r * 0.42);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = t.lit;
    ctx.beginPath();
    ctx.moveTo(r * 0.78, 0);
    ctx.lineTo(r * 0.18, -r * 0.42);
    ctx.quadraticCurveTo(r * 0.95, -r * 0.92, r * 1.28, -r * 0.56);
    ctx.quadraticCurveTo(r * 0.55, -r * 1.28, -r * 0.78, -r * 0.84);
    ctx.lineTo(-r * 0.92, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(r * 0.78, 0);
    ctx.lineTo(r * 0.18, -r * 0.42);
    ctx.quadraticCurveTo(r * 0.95, -r * 0.92, r * 1.28, -r * 0.56);
    ctx.quadraticCurveTo(r * 0.55, -r * 1.28, -r * 0.78, -r * 0.84);
    ctx.lineTo(-r * 0.92, 0);
    ctx.lineTo(-r * 0.78, r * 0.84);
    ctx.quadraticCurveTo(r * 0.55, r * 1.28, r * 1.28, r * 0.56);
    ctx.quadraticCurveTo(r * 0.95, r * 0.92, r * 0.18, r * 0.42);
    ctx.closePath();
    ctx.stroke();

    drawArmoredCockpit(ctx, r * 0.05, 0, r * 0.3, r * 0.24, en.coreColor);
  } else if (arch === 'monolith') {
    // MONOLITH: Heavy Beveled Obsidian-Metallic Obelisk Dreadnought
    drawThrusterNozzle(ctx, -r * 0.94, -r * 0.36, 4.5, r * (0.44 + pulse * 0.18), en.accentColor);
    drawThrusterNozzle(ctx, -r * 0.94, r * 0.36, 4.5, r * (0.44 + pulse * 0.18), en.accentColor);

    ctx.fillStyle = t.dark;
    ctx.beginPath();
    ctx.moveTo(r * 1.12, -r * 0.56);
    ctx.lineTo(r * 0.85, -r * 0.88);
    ctx.lineTo(-r * 0.85, -r * 0.88);
    ctx.lineTo(-r * 1.0, -r * 0.56);
    ctx.lineTo(-r * 1.0, r * 0.56);
    ctx.lineTo(-r * 0.85, r * 0.88);
    ctx.lineTo(r * 0.85, r * 0.88);
    ctx.lineTo(r * 1.12, r * 0.56);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = t.lit;
    ctx.beginPath();
    ctx.moveTo(r * 1.12, -r * 0.56);
    ctx.lineTo(r * 0.85, -r * 0.88);
    ctx.lineTo(-r * 0.85, -r * 0.88);
    ctx.lineTo(-r * 1.0, -r * 0.56);
    ctx.lineTo(-r * 1.0, 0);
    ctx.lineTo(r * 1.12, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(r * 1.12, -r * 0.56);
    ctx.lineTo(r * 0.85, -r * 0.88);
    ctx.lineTo(-r * 0.85, -r * 0.88);
    ctx.lineTo(-r * 1.0, -r * 0.56);
    ctx.lineTo(-r * 1.0, r * 0.56);
    ctx.lineTo(-r * 0.85, r * 0.88);
    ctx.lineTo(r * 0.85, r * 0.88);
    ctx.lineTo(r * 1.12, r * 0.56);
    ctx.closePath();
    ctx.stroke();

    // Recessed armored energy conduit channel
    ctx.fillStyle = ARMOR_DARK;
    ctx.fillRect(-r * 0.62, -r * 0.32, r * 1.32, r * 0.64);
    ctx.fillStyle = en.coreColor;
    ctx.fillRect(-r * 0.45, -r * 0.14, r * 1.05, r * 0.28);
  } else if (arch === 'orbiter') {
    // ORBITER: Segmented Armored Gyro-Ring Craft
    ctx.fillStyle = t.dark;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TWO_PI);
    ctx.fill();

    ctx.fillStyle = t.lit;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI * 0.8, Math.PI * 0.2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TWO_PI);
    ctx.stroke();

    // Recessed inner channel
    ctx.fillStyle = ARMOR_DARK;
    ctx.strokeStyle = en.accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.66, 0, TWO_PI);
    ctx.fill();
    ctx.stroke();

    // 4 Mounted Ring Emitter Nodes
    for (let k = 0; k < 4; k++) {
      const a = (k * TWO_PI) / 4;
      const nx = Math.cos(a) * r * 0.86;
      const ny = Math.sin(a) * r * 0.86;
      ctx.fillStyle = DARK_EDGE;
      ctx.beginPath();
      ctx.arc(nx, ny, 4.2, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = k % 2 === 0 ? en.coreColor : '#ffffff';
      ctx.beginPath();
      ctx.arc(nx, ny, 2.4, 0, TWO_PI);
      ctx.fill();
    }

    drawArmoredCockpit(ctx, 0, 0, r * 0.38, r * 0.38, en.coreColor);
  } else {
    // SAWBLADE: 6-Tooth Spinning Armored Buzzsaw Hull
    const teeth = 6;
    ctx.fillStyle = t.dark;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i * TWO_PI) / teeth;
      const aTip = a0 + 0.34;
      const aVal = a0 + TWO_PI / teeth;
      const x0 = Math.cos(a0) * r * 0.72;
      const y0 = Math.sin(a0) * r * 0.72;
      const xt = Math.cos(aTip) * r * 1.16;
      const yt = Math.sin(aTip) * r * 1.16;
      const xv = Math.cos(aVal) * r * 0.72;
      const yv = Math.sin(aVal) * r * 0.72;
      if (i === 0) ctx.moveTo(x0, y0);
      ctx.lineTo(xt, yt);
      ctx.lineTo(xv, yv);
    }
    ctx.closePath();
    ctx.fill();

    // Lit blade tooth edges
    ctx.fillStyle = t.lit;
    for (let i = 0; i < teeth; i++) {
      const a0 = (i * TWO_PI) / teeth;
      const aTip = a0 + 0.34;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a0) * r * 0.72, Math.sin(a0) * r * 0.72);
      ctx.lineTo(Math.cos(aTip) * r * 1.16, Math.sin(aTip) * r * 1.16);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i * TWO_PI) / teeth;
      const aTip = a0 + 0.34;
      const aVal = a0 + TWO_PI / teeth;
      if (i === 0) ctx.moveTo(Math.cos(a0) * r * 0.72, Math.sin(a0) * r * 0.72);
      ctx.lineTo(Math.cos(aTip) * r * 1.16, Math.sin(aTip) * r * 1.16);
      ctx.lineTo(Math.cos(aVal) * r * 0.72, Math.sin(aVal) * r * 0.72);
    }
    ctx.closePath();
    ctx.stroke();

    // Dark riveted hub + blazing core eye
    ctx.fillStyle = ARMOR_DARK;
    ctx.strokeStyle = en.accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.5, 0, TWO_PI);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = en.berserkActive ? '#f43f5e' : en.coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, r * (0.26 + pulse * 0.04), 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.12, 0, TWO_PI);
    ctx.fill();
  }

  ctx.restore();

  drawEnemyStatusBars(ctx, en);
}

// ============================================================================
// 5D. REGULAR ENEMY RENDERERS (8 Shaded 2-Tone Metallic-Neon Silhouettes)
// ============================================================================

function drawEnemyStatusBars(ctx, en) {
  const r = en.radius;
  const showHp = en.hp < en.maxHp && en.hp > 0;
  const showShield = en.shieldMax > 0 && en.shieldHp > 0;
  if (!showHp && !showShield) return;

  const bw = Math.max(24, r * 2.05);
  const bx = en.x - bw * 0.5;
  let by = en.y - r - 10;

  if (showHp) {
    const ratio = clamp(en.hp / en.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
    ctx.fillStyle = en.isFused ? '#fb923c' : en.isAiEvolved ? '#c084fc' : '#fb7185';
    ctx.fillRect(bx, by, bw * ratio, 3);
    by -= 6;
  }

  if (showShield) {
    const sRatio = clamp(en.shieldHp / en.shieldMax, 0, 1);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, 4.5);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(bx, by, bw * sRatio, 2.5);
  }
}

function drawRegularEnemy(ctx, en, nowSec, bodyCol) {
  const r = en.radius;
  const t = getArmorTones(en, bodyCol);
  const pulse = 0.5 + 0.5 * Math.sin(nowSec * 9 + en.wobble);

  if (en.type === 'sniper' && en.sniperState === 'aiming') {
    drawSniperSightline(ctx, en, nowSec, r);
  }

  ctx.save();
  ctx.translate(en.x, en.y);

  // Subtle dark silhouette contrast backplate (zero blur) so every enemy reads sharply over heavy FX
  if (en.type !== 'mini') {
    drawSilhouetteBackplate(ctx, r, 0.38);
  }

  if (en.type === 'scout') {
    // Sleek 2-Tone Shaded Metallic Crimson Dart
    ctx.rotate(en.angle);
    drawThrusterNozzle(ctx, -r * 0.52, 0, 3.6, r * (0.72 + pulse * 0.25), 'rgba(251, 113, 133, 0.65)');

    // Lower shaded wing half
    ctx.fillStyle = t.dark;
    ctx.beginPath();
    ctx.moveTo(r * 1.26, 0);
    ctx.lineTo(-r * 0.88, -r * 0.86);
    ctx.lineTo(-r * 0.45, 0);
    ctx.lineTo(-r * 0.88, r * 0.86);
    ctx.closePath();
    ctx.fill();

    // Upper-port lit bevel facet
    ctx.fillStyle = t.lit;
    ctx.beginPath();
    ctx.moveTo(r * 1.26, 0);
    ctx.lineTo(-r * 0.88, -r * 0.86);
    ctx.lineTo(-r * 0.45, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(r * 1.26, 0);
    ctx.lineTo(-r * 0.88, -r * 0.86);
    ctx.lineTo(-r * 0.45, 0);
    ctx.lineTo(-r * 0.88, r * 0.86);
    ctx.closePath();
    ctx.stroke();

    // Crisp leading-edge rim highlight for high-speed silhouette legibility
    ctx.strokeStyle = t.rim;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(r * 1.12, 0);
    ctx.lineTo(-r * 0.68, -r * 0.66);
    ctx.stroke();

    // Recessed center chassis seam + tinted armored cockpit
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(r * 0.9, 0);
    ctx.lineTo(-r * 0.42, 0);
    ctx.stroke();
    drawArmoredCockpit(ctx, r * 0.16, 0, r * 0.34, r * 0.18, '#fde047');
  } else if (en.type === 'viper') {
    // Sculpted 2-Tone Curved Solar Viper
    ctx.rotate(en.angle);
    drawThrusterNozzle(ctx, -r * 0.62, -r * 0.25, 2.8, r * (0.55 + pulse * 0.2), 'rgba(249, 115, 22, 0.65)');
    drawThrusterNozzle(ctx, -r * 0.62, r * 0.25, 2.8, r * (0.55 + pulse * 0.2), 'rgba(249, 115, 22, 0.65)');

    ctx.fillStyle = t.dark;
    ctx.beginPath();
    ctx.moveTo(r * 1.18, 0);
    ctx.quadraticCurveTo(r * 0.2, -r * 1.25, -r * 1.05, -r * 0.95);
    ctx.lineTo(-r * 0.35, -r * 0.25);
    ctx.lineTo(-r * 0.85, 0);
    ctx.lineTo(-r * 0.35, r * 0.25);
    ctx.lineTo(-r * 1.05, r * 0.95);
    ctx.quadraticCurveTo(r * 0.2, r * 1.25, r * 1.18, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = t.lit;
    ctx.beginPath();
    ctx.moveTo(r * 1.18, 0);
    ctx.quadraticCurveTo(r * 0.2, -r * 1.25, -r * 1.05, -r * 0.95);
    ctx.lineTo(-r * 0.35, -r * 0.25);
    ctx.lineTo(-r * 0.85, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(r * 1.18, 0);
    ctx.quadraticCurveTo(r * 0.2, -r * 1.25, -r * 1.05, -r * 0.95);
    ctx.lineTo(-r * 0.35, -r * 0.25);
    ctx.lineTo(-r * 0.85, 0);
    ctx.lineTo(-r * 0.35, r * 0.25);
    ctx.lineTo(-r * 1.05, r * 0.95);
    ctx.quadraticCurveTo(r * 0.2, r * 1.25, r * 1.18, 0);
    ctx.closePath();
    ctx.stroke();

    // Specular leading-edge curve highlight
    ctx.strokeStyle = t.rim;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(r * 1.04, 0);
    ctx.quadraticCurveTo(r * 0.16, -r * 1.04, -r * 0.82, -r * 0.82);
    ctx.stroke();

    drawArmoredCockpit(ctx, r * 0.14, 0, r * 0.34, r * 0.2, '#fde047');
  } else if (en.type === 'saucer') {
    // 2-Tone Shaded Metallic Plasma Saucer
    ctx.rotate(nowSec * 2.2 * en.orbitDir);
    ctx.fillStyle = 'rgba(192, 132, 252, 0.2)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.18, 0, TWO_PI);
    ctx.fill();

    ctx.fillStyle = t.dark;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TWO_PI);
    ctx.fill();

    ctx.fillStyle = t.lit;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI * 0.85, Math.PI * 0.15);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TWO_PI);
    ctx.stroke();

    // Specular upper rim arc
    ctx.strokeStyle = t.rim;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.91, -Math.PI * 0.82, -Math.PI * 0.05);
    ctx.stroke();

    // Panel seam lines
    ctx.strokeStyle = ARMOR_DARK;
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 6; k++) {
      const a = (k * TWO_PI) / 6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48);
      ctx.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
      ctx.stroke();
    }

    // Rim emitter bezels
    for (let k = 0; k < 6; k++) {
      const a = (k * TWO_PI) / 6 + Math.PI / 6;
      ctx.fillStyle = DARK_EDGE;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74, 3.2, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = k % 2 === 0 ? '#ffffff' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74, 1.9, 0, TWO_PI);
      ctx.fill();
    }

    drawArmoredCockpit(ctx, 0, 0, r * 0.42, r * 0.42, '#e879f9');
  } else if (en.type === 'cruiser') {
    // 2-Tone Shaded Hexagonal Armored Dreadnought (Wave 6+ shows amber Shield-Breaker emitter arc!)
    const isShieldBreakerCruiser = (en.wave || 1) >= 6 || !!en.hasShieldBreaker;
    ctx.rotate(en.angle);
    drawThrusterNozzle(ctx, -r * 0.88, -r * 0.34, 4, r * (0.42 + pulse * 0.15), 'rgba(239, 68, 68, 0.6)');
    drawThrusterNozzle(ctx, -r * 0.88, r * 0.34, 4, r * (0.42 + pulse * 0.15), 'rgba(239, 68, 68, 0.6)');
    drawFrontShieldArc(ctx, r * 1.22, isShieldBreakerCruiser ? '#f59e0b' : '#38bdf8', Math.PI * 0.36, nowSec, 0);

    // Lower shaded hex
    ctx.fillStyle = t.dark;
    ctx.beginPath();
    for (let s = 0; s < 6; s++) {
      const a = (s * TWO_PI) / 6;
      const vx = Math.cos(a) * r;
      const vy = Math.sin(a) * r;
      if (s === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();

    // Lit upper-port hex half
    ctx.fillStyle = t.lit;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(Math.cos(-TWO_PI / 6) * r, Math.sin(-TWO_PI / 6) * r);
    ctx.lineTo(Math.cos(-TWO_PI / 3) * r, Math.sin(-TWO_PI / 3) * r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    for (let s = 0; s < 6; s++) {
      const a = (s * TWO_PI) / 6;
      const vx = Math.cos(a) * r;
      const vy = Math.sin(a) * r;
      if (s === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.stroke();

    // Inner recessed dark armor core + reactor
    ctx.fillStyle = ARMOR_DARK;
    ctx.strokeStyle = isShieldBreakerCruiser ? '#f59e0b' : '#fca5a5';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let s = 0; s < 6; s++) {
      const a = (s * TWO_PI) / 6;
      const vx = Math.cos(a) * r * 0.58;
      const vy = Math.sin(a) * r * 0.58;
      if (s === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isShieldBreakerCruiser ? '#f59e0b' : '#fde047';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.26, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.12, 0, TWO_PI);
    ctx.fill();
  } else if (en.type === 'splitter') {
    // 4-Quadrant Faceted 3D Bevel Amber Prism
    const throb = 1 + Math.sin(nowSec * 9 + en.wobble) * 0.1;
    ctx.rotate(nowSec * 1.2);
    ctx.scale(throb, throb);

    const quads = [
      [r * 1.06, 0, 0, -r * 0.9, t.lit],
      [0, -r * 0.9, -r * 1.06, 0, t.base],
      [-r * 1.06, 0, 0, r * 0.9, t.dark],
      [0, r * 0.9, r * 1.06, 0, t.base]
    ];
    for (const [x1, y1, x2, y2, col] of quads) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(r * 1.06, 0);
    ctx.lineTo(0, -r * 0.9);
    ctx.lineTo(-r * 1.06, 0);
    ctx.lineTo(0, r * 0.9);
    ctx.closePath();
    ctx.stroke();

    // Inner titanium fracture ribs
    ctx.strokeStyle = ARMOR_DARK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-r * 0.68, 0);
    ctx.lineTo(r * 0.68, 0);
    ctx.moveTo(0, -r * 0.58);
    ctx.lineTo(0, r * 0.58);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, TWO_PI);
    ctx.fill();
  } else if (en.type === 'mini') {
    // Compact 2-Tone Beveled Shard Swarmer
    ctx.rotate(en.angle);
    ctx.fillStyle = t.dark;
    ctx.beginPath();
    ctx.moveTo(r * 1.35, 0);
    ctx.lineTo(-r * 0.85, -r * 0.85);
    ctx.lineTo(-r * 0.5, 0);
    ctx.lineTo(-r * 0.85, r * 0.85);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = t.lit;
    ctx.beginPath();
    ctx.moveTo(r * 1.35, 0);
    ctx.lineTo(-r * 0.85, -r * 0.85);
    ctx.lineTo(-r * 0.5, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(r * 1.35, 0);
    ctx.lineTo(-r * 0.85, -r * 0.85);
    ctx.lineTo(-r * 0.5, 0);
    ctx.lineTo(-r * 0.85, r * 0.85);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(r * 0.15, 0, r * 0.26, 0, TWO_PI);
    ctx.fill();
  } else if (en.type === 'sniper') {
    // 2-Tone Armored Cyan-Magenta Rail Needle (Shield-Breaker Rail Cannon)
    ctx.rotate(en.angle);
    drawThrusterNozzle(ctx, -r * 0.85, 0, 3.2, r * (0.48 + pulse * 0.18), 'rgba(34, 211, 238, 0.65)');

    // Metallic Magnetic Rail Barrel + Glowing Shield-Breaker Accelerator Strip
    ctx.fillStyle = ARMOR_MID;
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 2.5;
    ctx.fillRect(r * 0.18, -3.5, r * 1.38, 7);
    ctx.strokeRect(r * 0.18, -3.5, r * 1.38, 7);

    ctx.fillStyle = en.sniperState === 'aiming' ? '#f43f5e' : '#e879f9';
    ctx.fillRect(r * 0.25, -1.5, r * 1.24, 3);

    // High-contrast Shield-Breaker rail muzzle tip spark
    ctx.fillStyle = en.sniperState === 'aiming' ? '#fef08a' : '#f43f5e';
    ctx.beginPath();
    ctx.arc(r * 1.56, 0, en.sniperState === 'aiming' ? 3.4 + pulse * 1.2 : 2.3, 0, TWO_PI);
    ctx.fill();

    // Swept 2-Tone Needle Wings
    ctx.fillStyle = t.dark;
    ctx.beginPath();
    ctx.moveTo(r * 1.0, 0);
    ctx.lineTo(-r * 0.25, -r * 0.42);
    ctx.lineTo(-r * 1.15, -r * 0.92);
    ctx.lineTo(-r * 0.68, -r * 0.2);
    ctx.lineTo(-r * 0.95, 0);
    ctx.lineTo(-r * 0.68, r * 0.2);
    ctx.lineTo(-r * 1.15, r * 0.92);
    ctx.lineTo(-r * 0.25, r * 0.42);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = t.lit;
    ctx.beginPath();
    ctx.moveTo(r * 1.0, 0);
    ctx.lineTo(-r * 0.25, -r * 0.42);
    ctx.lineTo(-r * 1.15, -r * 0.92);
    ctx.lineTo(-r * 0.68, -r * 0.2);
    ctx.lineTo(-r * 0.95, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(r * 1.0, 0);
    ctx.lineTo(-r * 0.25, -r * 0.42);
    ctx.lineTo(-r * 1.15, -r * 0.92);
    ctx.lineTo(-r * 0.68, -r * 0.2);
    ctx.lineTo(-r * 0.95, 0);
    ctx.lineTo(-r * 0.68, r * 0.2);
    ctx.lineTo(-r * 1.15, r * 0.92);
    ctx.lineTo(-r * 0.25, r * 0.42);
    ctx.closePath();
    ctx.stroke();

    // Specular wing edge highlight
    ctx.strokeStyle = t.rim;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(r * 0.85, 0);
    ctx.lineTo(-r * 0.95, -r * 0.78);
    ctx.stroke();

    drawArmoredCockpit(ctx, r * 0.1, 0, r * 0.28, r * 0.22, en.sniperState === 'aiming' ? '#f43f5e' : '#e879f9');
  } else if (en.type === 'lancer') {
    // 2-Tone Heavy Armored Emerald-Crimson Vanguard Rammer
    ctx.rotate(en.angle);

    if (en.lancerState === 'charging') {
      const pct = clamp(en.chargeTimer / 0.62, 0, 1);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.65)';
      ctx.lineWidth = 3 + pct * 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * (1.45 - pct * 0.28), 0, TWO_PI);
      ctx.stroke();

      ctx.strokeStyle = pct > 0.65 ? '#fde047' : '#f43f5e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(r * 1.45, -8);
      ctx.lineTo(r * 1.95, 0);
      ctx.lineTo(r * 1.45, 8);
      ctx.stroke();
    } else if (en.lancerState === 'dashing') {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.5)';
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, -r * 0.72);
      ctx.lineTo(-r * 2.55, 0);
      ctx.lineTo(-r * 0.4, r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, -r * 0.35);
      ctx.lineTo(-r * 1.65, 0);
      ctx.lineTo(-r * 0.4, r * 0.35);
      ctx.closePath();
      ctx.fill();
    }

    drawThrusterNozzle(ctx, -r * 0.56, -r * 0.44, 4.2, r * (0.5 + pulse * 0.16), 'rgba(244, 63, 94, 0.65)');
    drawThrusterNozzle(ctx, -r * 0.56, r * 0.44, 4.2, r * (0.5 + pulse * 0.16), 'rgba(244, 63, 94, 0.65)');

    // 2-Tone Heavy Armored Chevron Hull
    ctx.fillStyle = t.dark;
    ctx.beginPath();
    ctx.moveTo(r * 1.32, 0);
    ctx.lineTo(r * 0.12, -r * 1.02);
    ctx.lineTo(-r * 0.92, -r * 0.95);
    ctx.lineTo(-r * 0.35, 0);
    ctx.lineTo(-r * 0.92, r * 0.95);
    ctx.lineTo(r * 0.12, r * 1.02);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = t.lit;
    ctx.beginPath();
    ctx.moveTo(r * 1.32, 0);
    ctx.lineTo(r * 0.12, -r * 1.02);
    ctx.lineTo(-r * 0.92, -r * 0.95);
    ctx.lineTo(-r * 0.35, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(r * 1.32, 0);
    ctx.lineTo(r * 0.12, -r * 1.02);
    ctx.lineTo(-r * 0.92, -r * 0.95);
    ctx.lineTo(-r * 0.35, 0);
    ctx.lineTo(-r * 0.92, r * 0.95);
    ctx.lineTo(r * 0.12, r * 1.02);
    ctx.closePath();
    ctx.stroke();

    // Reinforced Crimson Ramming Prow Blade
    ctx.fillStyle = en.lancerState !== 'stalk' ? '#fde047' : '#f43f5e';
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(r * 1.24, 0);
    ctx.lineTo(r * 0.25, -r * 0.56);
    ctx.lineTo(r * 0.52, 0);
    ctx.lineTo(r * 0.25, r * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawArmoredCockpit(ctx, -r * 0.05, 0, r * 0.26, r * 0.18, '#38bdf8');
  }

  ctx.restore();

  drawEnemyStatusBars(ctx, en);
}

export function drawEnemy(ctx, en, nowSec = 0) {
  const bodyCol = getBodyColor(en);

  if (en.isBoss) {
    drawBossLasers(ctx, en, nowSec);
    drawBossThreatFrame(ctx, en, nowSec);

    switch (en.bossType) {
      case 'carrier':
        drawCarrierBoss(ctx, en, nowSec, bodyCol);
        break;
      case 'mothership':
        drawMothershipBoss(ctx, en, nowSec, bodyCol);
        break;
      case 'leviathan':
        drawLeviathanBoss(ctx, en, nowSec, bodyCol);
        break;
      case 'battleship':
        drawBattleshipBoss(ctx, en, nowSec, bodyCol);
        break;
      case 'overlord':
      default:
        drawOverlordBoss(ctx, en, nowSec, bodyCol);
        break;
    }

    if (en.phaseFlash > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(en.phaseFlash, 0, 1) * 0.7;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(en.x, en.y, en.radius * (1.2 + (1 - en.phaseFlash) * 0.9), 0, TWO_PI);
      ctx.stroke();
      ctx.restore();
    }
    drawTimeSlowAura(ctx, en, nowSec);
    return;
  }

  if (en.isFused) {
    drawFusedEnemy(ctx, en, nowSec, bodyCol);
    drawTimeSlowAura(ctx, en, nowSec);
    return;
  }

  if (en.isAiEvolved) {
    drawAiEvolvedEnemy(ctx, en, nowSec, bodyCol);
    drawTimeSlowAura(ctx, en, nowSec);
    return;
  }

  drawRegularEnemy(ctx, en, nowSec, bodyCol);
  drawTimeSlowAura(ctx, en, nowSec);
}
