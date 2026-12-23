// Neon Vanguard v4 — Ship Catalog, Customization & Metallic-Neon Zero-Blur Vector Renderer

/* =========================================================
   1. WING STYLES & COLOR CUSTOMIZATION PALETTES
   ========================================================= */
export const WING_STYLES = [
  {
    id: 'swept',
    name: 'Swept Ace',
    desc: 'Balanced twin swept fighter wings with winglets',
    exotic: false,
  },
  {
    id: 'delta',
    name: 'Stealth Delta',
    desc: 'Razor-sharp wide stealth delta wings',
    exotic: false,
  },
  {
    id: 'forward',
    name: 'Forward-Swept',
    desc: 'Aggressive forward-cant interceptor wings',
    exotic: false,
  },
  {
    id: 'xwing',
    name: 'Quad Strike',
    desc: 'Split quad-foil S-wings with cannon pods',
    exotic: false,
  },
  {
    id: 'saucer',
    name: 'Halo Ring',
    desc: 'Orbital UFO energy ring with rotating beacons',
    exotic: false,
  },
  {
    id: 'vtol',
    name: 'Heavy VTOL',
    desc: 'Armored gunship wings with twin spinning rotors',
    exotic: false,
  },
  {
    id: 'seraphim',
    name: 'Seraphim',
    desc: 'Angelic layered neon energy feathers',
    exotic: true,
    shopItemId: 'wing_seraphim',
  },
  {
    id: 'scythe',
    name: 'Reaper Scythe',
    desc: 'Swept twin obsidian-plasma razor blades',
    exotic: true,
    shopItemId: 'wing_scythe',
  },
  {
    id: 'quantum_crown',
    name: 'Quantum Crown',
    desc: 'Floating segmented holographic wing-arcs',
    exotic: true,
    shopItemId: 'wing_quantum_crown',
  },
];

export const COLOR_PRESETS = [
  {
    id: 'cyber_cyan',
    name: 'Cyber Cyan',
    colors: {
      hull: '#0284c7',
      wings: '#38bdf8',
      cockpit: '#e0f2fe',
      glow: '#22d3ee',
    },
  },
  {
    id: 'crimson_ace',
    name: 'Crimson Ace',
    colors: {
      hull: '#be123c',
      wings: '#fb7185',
      cockpit: '#fef08a',
      glow: '#fb923c',
    },
  },
  {
    id: 'stealth_gold',
    name: 'Stealth Gold',
    colors: {
      hull: '#1e293b',
      wings: '#f59e0b',
      cockpit: '#fef08a',
      glow: '#fbbf24',
    },
  },
  {
    id: 'plasma_violet',
    name: 'Plasma Violet',
    colors: {
      hull: '#7e22ce',
      wings: '#e879f9',
      cockpit: '#38bdf8',
      glow: '#f472b6',
    },
  },
  {
    id: 'emerald_ufo',
    name: 'Emerald UFO',
    colors: {
      hull: '#059669',
      wings: '#34d399',
      cockpit: '#bef264',
      glow: '#4ade80',
    },
  },
  {
    id: 'arctic_ghost',
    name: 'Arctic Ghost',
    colors: {
      hull: '#e2e8f0',
      wings: '#94a3b8',
      cockpit: '#38bdf8',
      glow: '#67e8f9',
    },
  },
];

export const COLOR_SWATCHES = [
  '#38bdf8', // Sky Cyan
  '#22d3ee', // Electric Aqua
  '#3b82f6', // Cobalt Blue
  '#818cf8', // Neon Indigo
  '#c084fc', // Plasma Violet
  '#f472b6', // Synthwave Pink
  '#f43f5e', // Crimson Red
  '#fb923c', // Afterburner Orange
  '#fbbf24', // Solar Gold
  '#a3e635', // Acid Lime
  '#34d399', // Emerald Mint
  '#f8fafc', // Arctic White
];

/* =========================================================
   2. SHIP CATALOG (Backwards-compatible IDs + v4 Unique Kits)
   ========================================================= */
export const SHIPS = [
  {
    id: 'star_dart',
    name: 'Star Dart',
    category: 'Spaceship',
    color: '#38bdf8',
    accent: '#e0f2fe',
    glow: 'rgba(56, 189, 248, 0.72)',
    defaultWing: 'swept',
    defaultColors: {
      hull: '#0284c7',
      wings: '#38bdf8',
      cockpit: '#e0f2fe',
      glow: '#22d3ee',
    },
    weaponType: 'pulse',
    weaponName: 'Twin Pulse Blasters',
    abilityMode: 'nitro',
    isNitro: true,
    abilityName: 'NITRO',
    abilityDesc: 'Hold to continuously afterburn; release to refill tank',
    hasHealerDrone: false,
    waveAoeInterval: 0,
    passive: 'Hold-to-Nitro Thruster & +10% XP',
    shopOnly: false,
    cost: 0,
    milestoneText: 'Starter Craft',
    hp: 110,
    speed: 248,
    fireRate: 3.9,
    damage: 20,
    projSpeed: 610,
    projCount: 2,
    spread: 0.11,
    pierce: 0,
    splash: 0,
    range: 445,
    magnet: 100,
    dashCd: 2.9,
    critChance: 0.08,
    armor: 0,
    xpMult: 1.1,
    startDrones: 0,
    bars: { hp: 66, spd: 80, pwr: 70 },
  },
  {
    id: 'aero_viper',
    name: 'Aero Viper',
    category: 'Stealth Jet',
    color: '#fb923c',
    accent: '#fef3c7',
    glow: 'rgba(251, 146, 60, 0.75)',
    defaultWing: 'delta',
    defaultColors: {
      hull: '#ea580c',
      wings: '#fb923c',
      cockpit: '#fef08a',
      glow: '#fbbf24',
    },
    weaponType: 'autolock',
    weaponName: 'Auto-Lock Seeker Missiles',
    abilityMode: 'nitro_flame',
    isNitro: true,
    abilityName: 'NITRO',
    abilityDesc: 'Hold for scorching Flame Nitro wake; instant refill on release',
    hasHealerDrone: false,
    waveAoeInterval: 0,
    passive: 'Locks onto 3 targets with homing missiles & Flame Nitro',
    shopOnly: false,
    cost: 160,
    milestoneText: 'Or reach Wave 3 in any run',
    hp: 94,
    speed: 290,
    fireRate: 3.3,
    damage: 18,
    projSpeed: 630,
    projCount: 3,
    spread: 0.22,
    pierce: 0,
    splash: 16,
    range: 485,
    magnet: 100,
    dashCd: 2.0,
    critChance: 0.14,
    armor: 0,
    xpMult: 1.0,
    startDrones: 0,
    bars: { hp: 54, spd: 98, pwr: 82 },
  },
  {
    id: 'saucer_x9',
    name: 'Saucer X-9',
    category: 'UFO',
    color: '#34d399',
    accent: '#d1fae5',
    glow: 'rgba(52, 211, 153, 0.78)',
    defaultWing: 'saucer',
    defaultColors: {
      hull: '#059669',
      wings: '#34d399',
      cockpit: '#bef264',
      glow: '#4ade80',
    },
    weaponType: 'laser',
    weaponName: 'Continuous Plasma Beam',
    abilityMode: 'warp_dash',
    isNitro: false,
    abilityName: 'WARP',
    abilityDesc: 'Instant phase-blink teleport + shock burst',
    hasHealerDrone: false,
    waveAoeInterval: 3.6,
    passive: 'Lock-on Plasma Laser, 3.6s Gravity Wave AoE & Tractor Field',
    shopOnly: false,
    cost: 280,
    milestoneText: 'Or reach Level 7 in a single run',
    hp: 122,
    speed: 234,
    fireRate: 3.4,
    damage: 24,
    projSpeed: 600,
    projCount: 1,
    spread: 0.12,
    pierce: 1,
    splash: 0,
    range: 455,
    magnet: 165,
    dashCd: 2.8,
    critChance: 0.11,
    armor: 0.06,
    xpMult: 1.08,
    startDrones: 0,
    bars: { hp: 76, spd: 74, pwr: 85 },
  },
  {
    id: 'sky_fortress',
    name: 'Sky Fortress',
    category: 'Gunship Aircraft',
    color: '#f43f5e',
    accent: '#ffe4e6',
    glow: 'rgba(244, 63, 94, 0.78)',
    defaultWing: 'vtol',
    defaultColors: {
      hull: '#be123c',
      wings: '#f43f5e',
      cockpit: '#fde047',
      glow: '#fb7185',
    },
    weaponType: 'flak_healer',
    weaponName: 'Explosive Flak + Medic Drone',
    abilityMode: 'emp_pulse',
    isNitro: false,
    abilityName: 'PULSE',
    abilityDesc: 'Massive EMP shockwave clearing enemy bullets & stunning foes',
    hasHealerDrone: true,
    waveAoeInterval: 0,
    passive: 'Built-in Healer Drone, Titanium Armor & Bullet-Clearing Pulse',
    shopOnly: false,
    cost: 440,
    milestoneText: 'Or defeat 1 Wave Boss',
    hp: 175,
    speed: 206,
    fireRate: 2.35,
    damage: 38,
    projSpeed: 515,
    projCount: 1,
    spread: 0.08,
    pierce: 0,
    splash: 66,
    range: 450,
    magnet: 105,
    dashCd: 3.2,
    critChance: 0.09,
    armor: 0.2,
    xpMult: 1.0,
    startDrones: 0,
    bars: { hp: 98, spd: 58, pwr: 90 },
  },
  {
    id: 'phantom_jet',
    name: 'Phantom X',
    category: 'Hyper Jet',
    color: '#e879f9',
    accent: '#fae8ff',
    glow: 'rgba(232, 121, 249, 0.82)',
    defaultWing: 'forward',
    defaultColors: {
      hull: '#a21caf',
      wings: '#e879f9',
      cockpit: '#38bdf8',
      glow: '#f472b6',
    },
    weaponType: 'rail_laser',
    weaponName: 'Piercing Hyper-Rail Lance',
    abilityMode: 'nitro_phase',
    isNitro: true,
    abilityName: 'NITRO',
    abilityDesc: 'Hold for Phase-Shift Nitro (reduced damage + plasma wake)',
    hasHealerDrone: false,
    waveAoeInterval: 0,
    passive: 'Instant Piercing Rail Beam, +25% Crit & Phase Nitro',
    shopOnly: false,
    cost: 680,
    milestoneText: 'Or score 6,500+ in a run',
    hp: 102,
    speed: 278,
    fireRate: 2.95,
    damage: 46,
    projSpeed: 880,
    projCount: 1,
    spread: 0.035,
    pierce: 5,
    splash: 0,
    range: 545,
    magnet: 110,
    dashCd: 2.3,
    critChance: 0.25,
    armor: 0.04,
    xpMult: 1.0,
    startDrones: 0,
    bars: { hp: 62, spd: 94, pwr: 96 },
  },
  {
    id: 'astral_mothership',
    name: 'Astral Dreadnought',
    category: 'Mythic UFO-Cruiser',
    color: '#fbbf24',
    accent: '#fef9c3',
    glow: 'rgba(251, 191, 36, 0.85)',
    defaultWing: 'xwing',
    defaultColors: {
      hull: '#d97706',
      wings: '#fbbf24',
      cockpit: '#e0f2fe',
      glow: '#fde047',
    },
    weaponType: 'nova_wave',
    weaponName: 'Tri-Nova + Cosmic Wave AoE',
    abilityMode: 'nova_surge',
    isNitro: false,
    abilityName: 'SURGE',
    abilityDesc: 'Unleashes an expanding radial Nova Barrage + brief invuln',
    hasHealerDrone: false,
    waveAoeInterval: 4.0,
    passive: 'Periodic 4s Cosmic Wave AoE + Starts with Orbital Saw Drone',
    shopOnly: false,
    cost: 980,
    milestoneText: 'Or reach Wave 7 in a run',
    hp: 150,
    speed: 240,
    fireRate: 3.65,
    damage: 27,
    projSpeed: 620,
    projCount: 3,
    spread: 0.22,
    pierce: 1,
    splash: 24,
    range: 480,
    magnet: 138,
    dashCd: 2.5,
    critChance: 0.15,
    armor: 0.14,
    xpMult: 1.18,
    startDrones: 1,
    bars: { hp: 90, spd: 78, pwr: 99 },
  },
  {
    id: 'solaris_apex',
    name: 'Solaris Apex',
    category: 'Solar Striker',
    color: '#fbbf24',
    accent: '#fffbeb',
    glow: 'rgba(251, 146, 60, 0.88)',
    defaultWing: 'seraphim',
    defaultColors: {
      hull: '#f59e0b',
      wings: '#fde047',
      cockpit: '#fffbeb',
      glow: '#fb923c',
    },
    weaponType: 'twin_laser_healer',
    weaponName: 'Twin Prismatic Lasers + Healer',
    abilityMode: 'nitro_solar',
    isNitro: true,
    abilityName: 'SOLAR',
    abilityDesc: 'Hold for blazing Solar Flare Nitro leaving burning star trails',
    hasHealerDrone: true,
    waveAoeInterval: 0,
    passive: 'Twin Prismatic Lasers, Built-in Solar Healer Drone & Solar Flare Nitro',
    shopOnly: true,
    cost: 500000,
    milestoneText: 'Shop Mythic Vault (500K ✦)',
    hp: 155,
    speed: 266,
    fireRate: 4.0,
    damage: 34,
    projSpeed: 720,
    projCount: 2,
    spread: 0.08,
    pierce: 2,
    splash: 18,
    range: 490,
    magnet: 145,
    dashCd: 2.2,
    critChance: 0.18,
    armor: 0.16,
    xpMult: 1.15,
    startDrones: 0,
    bars: { hp: 92, spd: 88, pwr: 98 },
  },
  {
    id: 'chronos_sovereign',
    name: 'Chronos Sovereign',
    category: 'Relic Super-Fighter',
    color: '#e879f9',
    accent: '#fef08a',
    glow: 'rgba(232, 121, 249, 0.90)',
    defaultWing: 'quantum_crown',
    defaultColors: {
      hull: '#1e1b4b',
      wings: '#22d3ee',
      cockpit: '#fef08a',
      glow: '#e879f9',
    },
    weaponType: 'void_lance',
    weaponName: 'Auto-Lock Void Lance + Dual Beams',
    abilityMode: 'nitro_chronos',
    isNitro: true,
    abilityName: 'CHRONO',
    abilityDesc: 'Hold to bend time (slows nearby enemies & bullets while boosting!)',
    hasHealerDrone: true,
    waveAoeInterval: 3.2,
    passive: 'Auto-Lock Void Lance, Dual Beams, 3.2s Rift Wave, 2 Drones & Time-Slow Nitro',
    shopOnly: true,
    cost: 2500000,
    milestoneText: 'Shop Mythic Vault (2.5M ✦)',
    hp: 185,
    speed: 280,
    fireRate: 4.4,
    damage: 44,
    projSpeed: 760,
    projCount: 2,
    spread: 0.06,
    pierce: 3,
    splash: 24,
    range: 530,
    magnet: 165,
    dashCd: 2.0,
    critChance: 0.24,
    armor: 0.22,
    xpMult: 1.2,
    startDrones: 2,
    bars: { hp: 100, spd: 96, pwr: 100 },
  },
];

const SHIP_BY_ID = new Map(SHIPS.map((s) => [s.id, s]));
const VALID_WING_IDS = new Set(WING_STYLES.map((w) => w.id));

export function getShipCustomization(saveData, shipId) {
  const ship = SHIP_BY_ID.get(shipId) || SHIPS[0];
  const saved = saveData?.shipCustomizations?.[ship.id];
  const savedColors = saved?.colors || {};
  const wingStyle = VALID_WING_IDS.has(saved?.wingStyle)
    ? saved.wingStyle
    : ship.defaultWing;

  return {
    wingStyle,
    colors: {
      hull: savedColors.hull || ship.defaultColors.hull,
      wings: savedColors.wings || ship.defaultColors.wings,
      cockpit: savedColors.cockpit || ship.defaultColors.cockpit,
      glow: savedColors.glow || ship.defaultColors.glow,
    },
  };
}

/* =========================================================
   3. FAST CACHED METALLIC SHADING UTILITIES (120 FPS safe)
   ========================================================= */
const rgbCache = new Map();
const shadeCache = new Map();
const rgbaCache = new Map();

const STEEL_SHADOW = '#0b1120';
const STEEL_DARK = '#162033';
const STEEL_MID = '#334155';
const STEEL_LIGHT = '#64748b';
const STEEL_SPEC = '#cbd5e1';
const VENT_RECESS = '#060a14';

function parseHexRgb(hex) {
  if (typeof hex !== 'string') return [56, 189, 248];
  const cached = rgbCache.get(hex);
  if (cached) return cached;

  let clean = hex.trim();
  if (clean[0] === '#') clean = clean.slice(1);
  let r = 56;
  let g = 189;
  let b = 248;

  if (clean.length === 3) {
    r = parseInt(clean[0] + clean[0], 16) || 0;
    g = parseInt(clean[1] + clean[1], 16) || 0;
    b = parseInt(clean[2] + clean[2], 16) || 0;
  } else if (clean.length >= 6) {
    r = parseInt(clean.slice(0, 2), 16) || 0;
    g = parseInt(clean.slice(2, 4), 16) || 0;
    b = parseInt(clean.slice(4, 6), 16) || 0;
  }

  const out = [r, g, b];
  rgbCache.set(hex, out);
  return out;
}

function rgba(hex, alpha) {
  const q = Math.round(alpha * 100);
  const key = `${hex}|${q}`;
  const cached = rgbaCache.get(key);
  if (cached) return cached;
  const [r, g, b] = parseHexRgb(hex);
  const out = `rgba(${r},${g},${b},${(q / 100).toFixed(2)})`;
  if (rgbaCache.size < 800) rgbaCache.set(key, out);
  return out;
}

function shadeHex(hex, factor) {
  const key = `${hex}|${factor}`;
  const cached = shadeCache.get(key);
  if (cached) return cached;

  const [r, g, b] = parseHexRgb(hex);
  let nr;
  let ng;
  let nb;
  if (factor >= 1) {
    const t = Math.min(1, factor - 1);
    nr = Math.round(r + (255 - r) * t);
    ng = Math.round(g + (255 - g) * t);
    nb = Math.round(b + (255 - b) * t);
  } else {
    const f = Math.max(0, factor);
    nr = Math.round(r * f);
    ng = Math.round(g * f);
    nb = Math.round(b * f);
  }
  const out = `rgb(${nr},${ng},${nb})`;
  shadeCache.set(key, out);
  return out;
}

// Blend a paint hex with metallic titanium cool-slate for authentic painted-alloy look
function alloyTone(hex, metallicBias = 0.16, lightShift = 1.0) {
  const key = `alloy|${hex}|${metallicBias}|${lightShift}`;
  const cached = shadeCache.get(key);
  if (cached) return cached;

  const [r, g, b] = parseHexRgb(hex);
  // Cool titanium slate target (148, 163, 184)
  let mr = r * (1 - metallicBias) + 148 * metallicBias;
  let mg = g * (1 - metallicBias) + 163 * metallicBias;
  let mb = b * (1 - metallicBias) + 184 * metallicBias;

  if (lightShift >= 1) {
    const t = Math.min(1, lightShift - 1);
    mr = mr + (248 - mr) * t;
    mg = mg + (252 - mg) * t;
    mb = mb + (255 - mb) * t;
  } else {
    const f = Math.max(0, lightShift);
    mr *= f;
    mg *= f;
    mb *= f;
  }
  const out = `rgb(${Math.round(mr)},${Math.round(mg)},${Math.round(mb)})`;
  shadeCache.set(key, out);
  return out;
}

/* =========================================================
   4. MECHANICAL DETAILS, ENGINE NOZZLES, GUN BARRELS & VFX
   ========================================================= */

function drawIntakeVent(ctx, x, y, w, h, slats = 3) {
  // Recessed dark mechanical housing
  ctx.fillStyle = VENT_RECESS;
  ctx.fillRect(x, y, w, h);

  // Metallic inner bevel rim
  ctx.strokeStyle = STEEL_MID;
  ctx.lineWidth = Math.max(0.55, Math.min(w, h) * 0.14);
  ctx.strokeRect(x, y, w, h);

  // Louvered radiator slats
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.52)';
  ctx.lineWidth = Math.max(0.5, w * 0.06);
  const step = w / (slats + 1);
  ctx.beginPath();
  for (let i = 1; i <= slats; i++) {
    const sx = x + step * i;
    ctx.moveTo(sx, y + h * 0.12);
    ctx.lineTo(sx, y + h * 0.88);
  }
  ctx.stroke();
}

function drawRivetDots(ctx, coords, rad) {
  ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
  for (let i = 0; i < coords.length; i++) {
    const [rx, ry] = coords[i];
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGunBarrelPod(ctx, x, y, len, halfH, glowColor, isUpperPort) {
  // Under-chassis gun mount shadow
  ctx.fillStyle = STEEL_SHADOW;
  ctx.fillRect(x - len * 0.08, y - halfH * 1.15, len * 0.72, halfH * 2.3);

  // Armored gun pod body (2-tone metallic)
  ctx.fillStyle = isUpperPort ? STEEL_MID : STEEL_DARK;
  ctx.fillRect(x, y - halfH, len * 0.64, halfH * 2);

  // Lit upper-port bevel strip on pod
  ctx.fillStyle = isUpperPort ? STEEL_LIGHT : STEEL_MID;
  ctx.fillRect(x + len * 0.04, y - halfH, len * 0.56, halfH * 0.78);

  // Extended dark rifled gun barrel
  const bx = x + len * 0.58;
  const bLen = len * 0.44;
  const bH = halfH * 0.58;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(bx, y - bH, bLen, bH * 2);

  // Specular metallic highlight along top of barrel
  ctx.fillStyle = STEEL_SPEC;
  ctx.fillRect(bx, y - bH, bLen * 0.88, bH * 0.46);

  // Muzzle brake collar + cooling coil accent
  ctx.fillStyle = STEEL_MID;
  ctx.fillRect(bx + bLen * 0.68, y - bH * 1.25, bLen * 0.22, bH * 2.5);

  ctx.fillStyle = rgba(glowColor, 0.85);
  ctx.fillRect(x + len * 0.16, y - halfH * 0.28, len * 0.24, halfH * 0.56);

  // Return exact barrel tip coordinate for muzzle flash
  return [bx + bLen, y];
}

function drawMuzzleFlash(ctx, x, y, r, glowColor, intensity, time, idx) {
  if (intensity <= 0.01) return;
  const jitter = 0.86 + 0.28 * Math.sin(time * 95 + idx * 2.7);
  const scale = r * (0.48 + 0.42 * intensity) * jitter;

  // 1. Soft colored outer flash bloom
  ctx.fillStyle = rgba(glowColor, 0.34 * intensity);
  ctx.beginPath();
  ctx.ellipse(x + scale * 0.38, y, scale * 0.95, scale * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Crisp yellow-amber directional star burst
  ctx.fillStyle = rgba('#fde047', 0.9 * intensity);
  ctx.beginPath();
  ctx.moveTo(x + scale * 1.38, y);
  ctx.lineTo(x + scale * 0.36, y - scale * 0.22);
  ctx.lineTo(x + scale * 0.18, y - scale * 0.68);
  ctx.lineTo(x + scale * 0.05, y - scale * 0.18);
  ctx.lineTo(x - scale * 0.12, y);
  ctx.lineTo(x + scale * 0.05, y + scale * 0.18);
  ctx.lineTo(x + scale * 0.18, y + scale * 0.68);
  ctx.lineTo(x + scale * 0.36, y + scale * 0.22);
  ctx.closePath();
  ctx.fill();

  // 3. Hot white incandescent core burst
  ctx.fillStyle = rgba('#ffffff', 0.96 * intensity);
  ctx.beginPath();
  ctx.moveTo(x + scale * 0.86, y);
  ctx.lineTo(x + scale * 0.22, y - scale * 0.28);
  ctx.lineTo(x - scale * 0.04, y);
  ctx.lineTo(x + scale * 0.22, y + scale * 0.28);
  ctx.closePath();
  ctx.fill();

  // 4. Tiny forward spark needle
  ctx.strokeStyle = rgba('#fef08a', 0.8 * intensity);
  ctx.lineWidth = Math.max(0.8, r * 0.055);
  ctx.beginPath();
  ctx.moveTo(x + scale * 0.72, y);
  ctx.lineTo(x + scale * 1.65, y + (idx % 2 === 0 ? -1 : 1) * scale * 0.08);
  ctx.stroke();
}

function drawThrusterPlume(ctx, x, y, len, halfW, glowColor, boostScale, time, seed, nitroActive = false) {
  const freqMul = nitroActive ? 1.45 : 1.0;
  const flicker =
    0.92 +
    0.1 * Math.sin(time * 54 * freqMul + seed * 3.1) +
    0.06 * Math.cos(time * 83 * freqMul + seed);
  const lateralJitter = Math.sin(time * 67 * freqMul + seed * 5.2) * halfW * 0.08 * boostScale;
  const l = len * boostScale * flicker;
  const w = halfW * (nitroActive ? 1.32 : boostScale > 1.1 ? 1.18 : 1.0);
  const nozzleExitX = x - halfW * 0.38;

  // 1. Wide soft thermal glow halo (replaces blur cleanly)
  ctx.fillStyle = rgba(glowColor, nitroActive ? 0.32 : boostScale > 1.1 ? 0.24 : 0.15);
  ctx.beginPath();
  ctx.moveTo(nozzleExitX + w * 0.2, y - w * (nitroActive ? 1.56 : 1.38));
  ctx.lineTo(nozzleExitX - l * (nitroActive ? 1.44 : 1.35), y + lateralJitter);
  ctx.lineTo(nozzleExitX + w * 0.2, y + w * (nitroActive ? 1.56 : 1.38));
  ctx.closePath();
  ctx.fill();

  // 2. Colored outer plasma plume
  ctx.fillStyle = rgba(glowColor, nitroActive ? 0.88 : 0.76);
  ctx.beginPath();
  ctx.moveTo(nozzleExitX + w * 0.1, y - w * 0.88);
  ctx.quadraticCurveTo(nozzleExitX - l * 0.45, y - w * 0.62, nozzleExitX - l, y + lateralJitter);
  ctx.quadraticCurveTo(nozzleExitX - l * 0.45, y + w * 0.62, nozzleExitX + w * 0.1, y + w * 0.88);
  ctx.closePath();
  ctx.fill();

  // 3. Realistic amber-gold inner combustion plasma sheath
  ctx.fillStyle = rgba('#fbbf24', nitroActive ? 0.94 : boostScale > 1.1 ? 0.88 : 0.76);
  ctx.beginPath();
  ctx.moveTo(nozzleExitX + w * 0.06, y - w * 0.56);
  ctx.quadraticCurveTo(nozzleExitX - l * 0.35, y - w * 0.34, nozzleExitX - l * (nitroActive ? 0.76 : 0.68), y + lateralJitter * 0.6);
  ctx.quadraticCurveTo(nozzleExitX - l * 0.35, y + w * 0.34, nozzleExitX + w * 0.06, y + w * 0.56);
  ctx.closePath();
  ctx.fill();

  // 4. White-amber blazing core flame
  ctx.fillStyle = nitroActive ? 'rgba(255, 255, 255, 0.98)' : 'rgba(255, 251, 235, 0.96)';
  ctx.beginPath();
  ctx.moveTo(nozzleExitX + w * 0.04, y - w * (nitroActive ? 0.38 : 0.32));
  ctx.lineTo(nozzleExitX - l * (nitroActive ? 0.54 : 0.42), y + lateralJitter * 0.3);
  ctx.lineTo(nozzleExitX + w * 0.04, y + w * (nitroActive ? 0.38 : 0.32));
  ctx.closePath();
  ctx.fill();

  // 5. Mach shock diamonds (extra vivid on boost / blazing 3-ring chain on Nitro)
  const diamondCount = nitroActive ? 3 : boostScale > 1.1 ? 2 : 1;
  ctx.fillStyle = nitroActive ? 'rgba(255, 255, 255, 0.92)' : 'rgba(255, 255, 255, 0.82)';
  for (let d = 0; d < diamondCount; d++) {
    const dx = nozzleExitX - l * (0.24 + d * (nitroActive ? 0.21 : 0.24));
    const drx = w * Math.max(0.12, 0.3 - d * 0.065);
    const dry = w * Math.max(0.08, 0.2 - d * 0.042);
    ctx.beginPath();
    ctx.ellipse(dx, y + lateralJitter * (0.3 + d * 0.22), drx, dry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 6. Detailed Mechanical Engine Housing & Flared Nozzle Bell
  // Outer nacelle shroud (titanium shadow + lit upper bevel)
  const houseX = x - halfW * 0.08;
  const houseW = halfW * 1.18;
  ctx.fillStyle = STEEL_SHADOW;
  ctx.fillRect(houseX, y - halfW * 0.92, houseW, halfW * 1.84);
  ctx.fillStyle = STEEL_DARK;
  ctx.fillRect(houseX + halfW * 0.08, y - halfW * 0.82, houseW * 0.88, halfW * 1.64);
  // Upper-port specular metal highlight on engine shroud
  ctx.fillStyle = STEEL_MID;
  ctx.fillRect(houseX + halfW * 0.08, y - halfW * 0.82, houseW * 0.86, halfW * 0.62);
  ctx.fillStyle = STEEL_LIGHT;
  ctx.fillRect(houseX + halfW * 0.14, y - halfW * 0.78, houseW * 0.72, halfW * 0.18);

  // Flared metallic exhaust nozzle bell (trapezoid tapering into housing)
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(x + halfW * 0.08, y - halfW * 0.68);
  ctx.lineTo(nozzleExitX, y - halfW * 0.86);
  ctx.lineTo(nozzleExitX, y + halfW * 0.86);
  ctx.lineTo(x + halfW * 0.08, y + halfW * 0.68);
  ctx.closePath();
  ctx.fill();

  // Nozzle bell metallic upper bevel & hot rim glow
  ctx.fillStyle = STEEL_LIGHT;
  ctx.beginPath();
  ctx.moveTo(x + halfW * 0.06, y - halfW * 0.66);
  ctx.lineTo(nozzleExitX, y - halfW * 0.84);
  ctx.lineTo(nozzleExitX, y - halfW * 0.24);
  ctx.lineTo(x + halfW * 0.06, y - halfW * 0.2);
  ctx.closePath();
  ctx.fill();

  // Glowing inner nozzle throat lip
  ctx.fillStyle = nitroActive ? '#ffffff' : boostScale > 1.1 ? '#fef08a' : rgba(glowColor, 0.82);
  ctx.fillRect(nozzleExitX - halfW * 0.06, y - halfW * 0.56, halfW * 0.14, halfW * 1.12);
}

function drawThrusters(ctx, shipId, wingStyle, colors, time, r, boostScale, nitroActive = false) {
  const pulseA = 0.86 + 0.14 * Math.sin(time * 30) + 0.06 * Math.cos(time * 47);
  const pulseB = 0.86 + 0.14 * Math.cos(time * 27) + 0.06 * Math.sin(time * 41);

  if (shipId === 'chronos_sovereign') {
    // Quad hyper-dimensional chrono thruster bank (twin inner mains + twin outboard verniers)
    drawThrusterPlume(ctx, -r * 0.96, -r * 0.16, r * 0.84 * pulseA, r * 0.16, colors.glow, boostScale, time, 11, nitroActive);
    drawThrusterPlume(ctx, -r * 0.96, r * 0.16, r * 0.84 * pulseB, r * 0.16, colors.glow, boostScale, time, 12, nitroActive);
    drawThrusterPlume(ctx, -r * 0.82, -r * 0.42, r * 0.6 * pulseB, r * 0.125, colors.wings, boostScale, time, 13, nitroActive);
    drawThrusterPlume(ctx, -r * 0.82, r * 0.42, r * 0.6 * pulseA, r * 0.125, colors.wings, boostScale, time, 14, nitroActive);
  } else if (shipId === 'solaris_apex') {
    // Triple radiant solar-flare thruster bank
    drawThrusterPlume(ctx, -r * 0.96, 0, r * 0.86 * pulseA, r * 0.195, colors.glow, boostScale, time, 15, nitroActive);
    drawThrusterPlume(ctx, -r * 0.86, -r * 0.3, r * 0.64 * pulseB, r * 0.14, colors.wings, boostScale, time, 16, nitroActive);
    drawThrusterPlume(ctx, -r * 0.86, r * 0.3, r * 0.64 * pulseA, r * 0.14, colors.wings, boostScale, time, 17, nitroActive);
  } else if (shipId === 'sky_fortress' || shipId === 'astral_mothership') {
    // Triple heavy engine bank (center main + twin outboard nacelles)
    drawThrusterPlume(ctx, -r * 0.94, 0, r * 0.74 * pulseA, r * 0.21, colors.glow, boostScale, time, 1, nitroActive);
    drawThrusterPlume(ctx, -r * 0.84, -r * 0.36, r * 0.56 * pulseB, r * 0.155, colors.glow, boostScale, time, 2, nitroActive);
    drawThrusterPlume(ctx, -r * 0.84, r * 0.36, r * 0.56 * pulseB, r * 0.155, colors.glow, boostScale, time, 3, nitroActive);
  } else if (shipId === 'saucer_x9' && wingStyle === 'saucer') {
    // Twin vectoring ion engine bells behind the armored saucer ring
    drawThrusterPlume(ctx, -r * 0.9, -r * 0.27, r * 0.54 * pulseA, r * 0.16, colors.glow, boostScale, time, 4, nitroActive);
    drawThrusterPlume(ctx, -r * 0.9, r * 0.27, r * 0.54 * pulseB, r * 0.16, colors.glow, boostScale, time, 5, nitroActive);
  } else if (shipId === 'phantom_jet') {
    // Long high-velocity twin vectoring afterburners
    drawThrusterPlume(ctx, -r * 0.92, -r * 0.21, r * 0.86 * pulseA, r * 0.155, colors.glow, boostScale, time, 6, nitroActive);
    drawThrusterPlume(ctx, -r * 0.92, r * 0.21, r * 0.86 * pulseB, r * 0.155, colors.glow, boostScale, time, 7, nitroActive);
  } else {
    // Twin fighter jet afterburner housings
    drawThrusterPlume(ctx, -r * 0.82, -r * 0.23, r * 0.7 * pulseA, r * 0.165, colors.glow, boostScale, time, 8, nitroActive);
    drawThrusterPlume(ctx, -r * 0.82, r * 0.23, r * 0.7 * pulseB, r * 0.165, colors.glow, boostScale, time, 9, nitroActive);
  }
}

function drawNavStrobe(ctx, x, y, r, color, blinkOn) {
  if (blinkOn) {
    ctx.fillStyle = rgba(color, 0.34);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = blinkOn ? '#ffffff' : rgba(color, 0.55);
  ctx.beginPath();
  ctx.arc(x, y, r * (blinkOn ? 0.08 : 0.055), 0, Math.PI * 2);
  ctx.fill();
}

/* =========================================================
   5. BEVELED METALLIC WINGS + MOUNTED GUN BARRELS (ALL 9)
   Returns array of [gunTipX, gunTipY] for muzzle flashes.
   ========================================================= */
function drawWings(ctx, wingStyle, colors, time, r) {
  const wingBase = alloyTone(colors.wings, 0.14, 1.0);
  const wingLit = alloyTone(colors.wings, 0.16, 1.24);
  const wingShadow = alloyTone(colors.wings, 0.18, 0.56);
  const wingDeep = alloyTone(colors.wings, 0.2, 0.4);
  const wingSpec = alloyTone(colors.wings, 0.22, 1.48);
  const seamDark = 'rgba(6, 10, 22, 0.68)';
  const seamSpec = 'rgba(255, 255, 255, 0.34)';
  const strobeOn = Math.sin(time * 9.5) > 0.35;
  const altStrobe = Math.sin(time * 9.5 + Math.PI) > 0.35;
  const gunTips = [];

  if (wingStyle === 'seraphim') {
    // Exotic: Angelic layered neon energy feathers fanning from armored celestial shoulder pylons
    const breathe = Math.sin(time * 4.2) * 0.035;
    for (const s of [-1, 1]) {
      const isPort = s < 0;
      const featherMain = isPort ? wingLit : wingBase;
      const featherInner = isPort ? wingBase : wingShadow;
      const edgeSpec = isPort ? wingSpec : wingLit;

      // 3 tiered layered energy pinion feathers (inner -> mid -> primary outer)
      const tiers = [
        { rx: -r * 0.22, ry: s * r * 0.28, cx: -r * 0.48, cy: s * r * 0.88, tx: -r * 1.12, ty: s * r * 0.82, w: r * 0.16, alpha: 0.72 },
        { rx: r * 0.04, ry: s * r * 0.24, cx: -r * 0.16, cy: s * r * 1.18, tx: -r * 1.04, ty: s * r * 1.18, w: r * 0.19, alpha: 0.84 },
        { rx: r * 0.34, ry: s * r * 0.2, cx: r * 0.18, cy: s * r * 1.42, tx: -r * 0.86, ty: s * r * 1.48, w: r * 0.21, alpha: 0.96 },
      ];

      for (let t = 0; t < tiers.length; t++) {
        const f = tiers[t];
        const flex = breathe * (t + 1) * r * s;
        const tipX = f.tx;
        const tipY = f.ty + flex;
        const ctrlY = f.cy + flex * 0.65;

        // Soft radiant outer neon aura around each feather (zero blur)
        ctx.fillStyle = rgba(colors.glow, 0.18 + t * 0.04);
        ctx.beginPath();
        ctx.moveTo(f.rx + r * 0.06, f.ry);
        ctx.quadraticCurveTo(f.cx + r * 0.14, ctrlY + s * f.w * 0.45, tipX - r * 0.08, tipY + s * f.w * 0.18);
        ctx.quadraticCurveTo(f.cx - r * 0.28, ctrlY - s * f.w * 0.65, f.rx - r * 0.26, f.ry + s * r * 0.08);
        ctx.closePath();
        ctx.fill();

        // Dark titanium structural rib under-shadow
        ctx.fillStyle = STEEL_SHADOW;
        ctx.beginPath();
        ctx.moveTo(f.rx + r * 0.03, f.ry);
        ctx.quadraticCurveTo(f.cx + r * 0.07, ctrlY + s * f.w * 0.18, tipX, tipY);
        ctx.quadraticCurveTo(f.cx - r * 0.22, ctrlY - s * f.w * 0.48, f.rx - r * 0.24, f.ry + s * r * 0.06);
        ctx.closePath();
        ctx.fill();

        // Main painted metallic-neon feather blade
        ctx.fillStyle = t === 2 ? featherMain : featherInner;
        ctx.beginPath();
        ctx.moveTo(f.rx, f.ry);
        ctx.quadraticCurveTo(f.cx + r * 0.05, ctrlY + s * f.w * 0.12, tipX, tipY);
        ctx.quadraticCurveTo(f.cx - r * 0.18, ctrlY - s * f.w * 0.36, f.rx - r * 0.2, f.ry + s * r * 0.05);
        ctx.closePath();
        ctx.fill();

        // Glowing translucent plasma feather vane along trailing edge
        ctx.fillStyle = rgba(colors.glow, 0.44 * f.alpha);
        ctx.beginPath();
        ctx.moveTo(f.rx - r * 0.08, f.ry + s * r * 0.03);
        ctx.quadraticCurveTo(f.cx - r * 0.05, ctrlY - s * f.w * 0.06, tipX, tipY);
        ctx.quadraticCurveTo(f.cx - r * 0.18, ctrlY - s * f.w * 0.34, f.rx - r * 0.2, f.ry + s * r * 0.05);
        ctx.closePath();
        ctx.fill();

        // Crisp leading-edge specular quill & incandescent white feather spine
        ctx.strokeStyle = edgeSpec;
        ctx.lineWidth = Math.max(0.9, r * (0.045 + t * 0.01));
        ctx.beginPath();
        ctx.moveTo(f.rx, f.ry);
        ctx.quadraticCurveTo(f.cx + r * 0.05, ctrlY + s * f.w * 0.12, tipX, tipY);
        ctx.stroke();

        ctx.strokeStyle = rgba('#ffffff', 0.55 + t * 0.14);
        ctx.lineWidth = Math.max(0.65, r * 0.032);
        ctx.beginPath();
        ctx.moveTo(f.rx - r * 0.04, f.ry + s * r * 0.02);
        ctx.quadraticCurveTo(f.cx - r * 0.04, ctrlY - s * f.w * 0.05, tipX, tipY);
        ctx.stroke();
      }

      // Armored angelic shoulder harness + emitter core anchoring the feathers to hull
      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.moveTo(r * 0.44, s * r * 0.16);
      ctx.lineTo(r * 0.22, s * r * 0.64);
      ctx.lineTo(-r * 0.44, s * r * 0.56);
      ctx.lineTo(-r * 0.58, s * r * 0.22);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isPort ? wingLit : wingBase;
      ctx.beginPath();
      ctx.moveTo(r * 0.4, s * r * 0.18);
      ctx.lineTo(r * 0.2, s * r * 0.6);
      ctx.lineTo(-r * 0.4, s * r * 0.52);
      ctx.lineTo(-r * 0.54, s * r * 0.24);
      ctx.closePath();
      ctx.fill();

      // Recessed luminous feather-projector core inside shoulder spar
      ctx.fillStyle = VENT_RECESS;
      ctx.fillRect(-r * 0.2, s > 0 ? r * 0.3 : -r * 0.42, r * 0.34, r * 0.12);
      ctx.fillStyle = rgba(colors.glow, 0.9);
      ctx.fillRect(-r * 0.16, s > 0 ? r * 0.33 : -r * 0.39, r * 0.26, r * 0.06);

      ctx.strokeStyle = edgeSpec;
      ctx.lineWidth = Math.max(0.95, r * 0.055);
      ctx.beginPath();
      ctx.moveTo(r * 0.4, s * r * 0.18);
      ctx.lineTo(r * 0.2, s * r * 0.6);
      ctx.stroke();

      // Celestial forward gun emitter pod
      gunTips.push(
        drawGunBarrelPod(ctx, r * 0.02, s * r * 0.58, r * 0.66, r * 0.082, colors.glow, isPort)
      );

      // Luminous wingtip angelic diamond sparkle
      const tipSparkX = -r * 0.86;
      const tipSparkY = s * r * 1.48 + breathe * 3 * r * s;
      drawNavStrobe(ctx, tipSparkX, tipSparkY, r, '#fef08a', isPort ? strobeOn : altStrobe);
    }
    return gunTips;
  }

  if (wingStyle === 'scythe') {
    // Exotic: Swept twin obsidian-plasma razor reaper blades curving aggressively forward
    const edgePulse = 0.78 + 0.22 * Math.sin(time * 7.5);
    const obsidianLit = alloyTone('#1e293b', 0.24, 1.12);
    const obsidianDark = alloyTone('#0f172a', 0.22, 0.65);

    for (const s of [-1, 1]) {
      const isPort = s < 0;
      const bodyObsidian = isPort ? obsidianLit : obsidianDark;
      const trimTone = isPort ? wingLit : wingBase;
      const trimShadow = isPort ? wingBase : wingShadow;

      // Secondary aft serrated reaper stabilizer fin
      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, s * r * 0.2);
      ctx.lineTo(-r * 1.08, s * r * 0.82);
      ctx.lineTo(-r * 1.18, s * r * 0.56);
      ctx.lineTo(-r * 0.78, s * r * 0.18);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = trimShadow;
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, s * r * 0.22);
      ctx.lineTo(-r * 1.04, s * r * 0.78);
      ctx.lineTo(-r * 1.13, s * r * 0.56);
      ctx.lineTo(-r * 0.76, s * r * 0.2);
      ctx.closePath();
      ctx.fill();

      // Skeletal obsidian pivot pylon extending from hull to scythe elbow
      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.moveTo(r * 0.22, s * r * 0.16);
      ctx.lineTo(-r * 0.36, s * r * 0.78);
      ctx.lineTo(-r * 0.74, s * r * 0.62);
      ctx.lineTo(-r * 0.46, s * r * 0.2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = bodyObsidian;
      ctx.beginPath();
      ctx.moveTo(r * 0.18, s * r * 0.18);
      ctx.lineTo(-r * 0.34, s * r * 0.74);
      ctx.lineTo(-r * 0.68, s * r * 0.6);
      ctx.lineTo(-r * 0.42, s * r * 0.22);
      ctx.closePath();
      ctx.fill();

      // Soft outer plasma heat bloom along the razor crescent arc (zero blur)
      ctx.strokeStyle = rgba(colors.glow, 0.26 * edgePulse);
      ctx.lineWidth = Math.max(2.6, r * 0.22);
      ctx.beginPath();
      ctx.moveTo(-r * 0.74, s * r * 0.72);
      ctx.quadraticCurveTo(-r * 0.18, s * r * 1.46, r * 0.88, s * r * 0.94);
      ctx.stroke();

      // Main curved obsidian reaper blade silhouette
      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, s * r * 0.7);
      ctx.quadraticCurveTo(-r * 0.2, s * r * 1.44, r * 0.92, s * r * 0.92);
      ctx.quadraticCurveTo(r * 0.1, s * r * 1.06, -r * 0.32, s * r * 0.64);
      ctx.closePath();
      ctx.fill();

      // Inner faceted obsidian body + painted bevel crest
      ctx.fillStyle = bodyObsidian;
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, s * r * 0.68);
      ctx.quadraticCurveTo(-r * 0.18, s * r * 1.34, r * 0.84, s * r * 0.92);
      ctx.quadraticCurveTo(r * 0.12, s * r * 1.02, -r * 0.32, s * r * 0.66);
      ctx.closePath();
      ctx.fill();

      // Painted alloy bevel strip along blade mid-spine
      ctx.fillStyle = trimTone;
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, s * r * 0.74);
      ctx.quadraticCurveTo(-r * 0.12, s * r * 1.18, r * 0.62, s * r * 0.94);
      ctx.quadraticCurveTo(r * 0.04, s * r * 1.04, -r * 0.38, s * r * 0.72);
      ctx.closePath();
      ctx.fill();

      // Recessed plasma conduit slit along concave curve
      ctx.strokeStyle = rgba(colors.glow, 0.85 * edgePulse);
      ctx.lineWidth = Math.max(1.0, r * 0.062);
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, s * r * 0.72);
      ctx.quadraticCurveTo(r * 0.04, s * r * 1.02, r * 0.54, s * r * 0.93);
      ctx.stroke();

      // Superheated razor outer plasma cutting edge + incandescent white filament
      ctx.strokeStyle = rgba(colors.glow, 0.96);
      ctx.lineWidth = Math.max(1.35, r * 0.09);
      ctx.beginPath();
      ctx.moveTo(-r * 0.74, s * r * 0.72);
      ctx.quadraticCurveTo(-r * 0.18, s * r * 1.42, r * 0.88, s * r * 0.94);
      ctx.stroke();

      ctx.strokeStyle = rgba('#ffffff', 0.9 * edgePulse);
      ctx.lineWidth = Math.max(0.75, r * 0.042);
      ctx.beginPath();
      ctx.moveTo(-r * 0.66, s * r * 0.76);
      ctx.quadraticCurveTo(-r * 0.16, s * r * 1.4, r * 0.88, s * r * 0.94);
      ctx.stroke();

      // Panel seam & recessed cooling vent on pivot mount
      drawIntakeVent(ctx, -r * 0.42, s > 0 ? r * 0.32 : -r * 0.44, r * 0.24, r * 0.12, 3);

      // Blade-shoulder twin plasma lance pod
      gunTips.push(
        drawGunBarrelPod(ctx, -r * 0.04, s * r * 0.64, r * 0.68, r * 0.082, colors.glow, isPort)
      );

      drawNavStrobe(ctx, -r * 0.74, s * r * 0.72, r, isPort ? '#fb7185' : '#34d399', isPort ? strobeOn : altStrobe);
    }
    return gunTips;
  }

  if (wingStyle === 'quantum_crown') {
    // Exotic: Floating segmented holographic wing-arcs tethered by gravitic filaments
    const shimmer = 0.75 + 0.25 * Math.sin(time * 6.4);
    for (const s of [-1, 1]) {
      const isPort = s < 0;
      const hover = Math.sin(time * 3.8 + s * 1.1) * r * 0.045;
      const mainTone = isPort ? wingLit : wingBase;
      const darkTone = isPort ? wingBase : wingShadow;
      const edgeSpec = isPort ? wingSpec : wingLit;

      // 1. Compact gravitic pylon stub anchored to hull
      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.moveTo(r * 0.24, s * r * 0.18);
      ctx.lineTo(r * 0.02, s * r * 0.48);
      ctx.lineTo(-r * 0.38, s * r * 0.44);
      ctx.lineTo(-r * 0.46, s * r * 0.2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = mainTone;
      ctx.beginPath();
      ctx.moveTo(r * 0.2, s * r * 0.2);
      ctx.lineTo(r * 0.0, s * r * 0.45);
      ctx.lineTo(-r * 0.34, s * r * 0.41);
      ctx.lineTo(-r * 0.42, s * r * 0.22);
      ctx.closePath();
      ctx.fill();

      // Gravitic projector node on stub
      const px = -r * 0.12;
      const py = s * r * 0.42;
      ctx.fillStyle = rgba(colors.glow, 0.9);
      ctx.beginPath();
      ctx.arc(px, py, r * 0.075, 0, Math.PI * 2);
      ctx.fill();

      // 2. Holographic gravitic tether filaments connecting pylon to floating arcs
      ctx.strokeStyle = rgba(colors.glow, 0.45 * shimmer);
      ctx.lineWidth = Math.max(0.75, r * 0.042);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(r * 0.18, s * r * 0.76 + hover);
      ctx.moveTo(px, py);
      ctx.lineTo(-r * 0.36, s * r * 0.8 + hover);
      ctx.moveTo(px, py);
      ctx.lineTo(-r * 0.08, s * r * 1.18 + hover * 1.35);
      ctx.stroke();

      // 3. Inner floating holographic chevron wing-arc (detached from hull!)
      const h1 = hover;
      ctx.fillStyle = rgba(colors.glow, 0.24 * shimmer);
      ctx.beginPath();
      ctx.moveTo(r * 0.44, s * r * 0.62 + h1);
      ctx.lineTo(-r * 0.06, s * r * 0.96 + h1);
      ctx.lineTo(-r * 0.66, s * r * 0.84 + h1);
      ctx.lineTo(-r * 0.24, s * r * 0.56 + h1);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.moveTo(r * 0.4, s * r * 0.64 + h1);
      ctx.lineTo(-r * 0.06, s * r * 0.93 + h1);
      ctx.lineTo(-r * 0.58, s * r * 0.82 + h1);
      ctx.lineTo(-r * 0.24, s * r * 0.6 + h1);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = mainTone;
      ctx.beginPath();
      ctx.moveTo(r * 0.36, s * r * 0.65 + h1);
      ctx.lineTo(-r * 0.06, s * r * 0.9 + h1);
      ctx.lineTo(-r * 0.52, s * r * 0.81 + h1);
      ctx.lineTo(-r * 0.22, s * r * 0.62 + h1);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = edgeSpec;
      ctx.lineWidth = Math.max(0.95, r * 0.055);
      ctx.beginPath();
      ctx.moveTo(r * 0.36, s * r * 0.65 + h1);
      ctx.lineTo(-r * 0.06, s * r * 0.9 + h1);
      ctx.stroke();

      // 4. Outer split floating quantum crown wing-arc (2 articulated segments with plasma gap)
      const h2 = hover * 1.45;
      // Forward outer crown segment
      ctx.fillStyle = rgba(colors.glow, 0.22 * shimmer);
      ctx.beginPath();
      ctx.moveTo(r * 0.66, s * r * 0.98 + h2);
      ctx.lineTo(r * 0.02, s * r * 1.38 + h2);
      ctx.lineTo(-r * 0.14, s * r * 1.2 + h2);
      ctx.lineTo(r * 0.28, s * r * 0.96 + h2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.moveTo(r * 0.62, s * r * 1.0 + h2);
      ctx.lineTo(r * 0.02, s * r * 1.35 + h2);
      ctx.lineTo(-r * 0.12, s * r * 1.2 + h2);
      ctx.lineTo(r * 0.28, s * r * 0.98 + h2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = mainTone;
      ctx.beginPath();
      ctx.moveTo(r * 0.58, s * r * 1.01 + h2);
      ctx.lineTo(r * 0.03, s * r * 1.32 + h2);
      ctx.lineTo(-r * 0.09, s * r * 1.2 + h2);
      ctx.lineTo(r * 0.26, s * r * 1.0 + h2);
      ctx.closePath();
      ctx.fill();

      // Aft outer crown segment
      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.moveTo(-r * 0.24, s * r * 1.26 + h2);
      ctx.lineTo(-r * 0.88, s * r * 1.18 + h2);
      ctx.lineTo(-r * 0.72, s * r * 0.98 + h2);
      ctx.lineTo(-r * 0.22, s * r * 1.1 + h2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = darkTone;
      ctx.beginPath();
      ctx.moveTo(-r * 0.26, s * r * 1.24 + h2);
      ctx.lineTo(-r * 0.84, s * r * 1.16 + h2);
      ctx.lineTo(-r * 0.7, s * r * 1.0 + h2);
      ctx.lineTo(-r * 0.24, s * r * 1.11 + h2);
      ctx.closePath();
      ctx.fill();

      // Continuous glowing holographic energy arc bridging both detached segments
      ctx.strokeStyle = rgba(colors.glow, 0.92 * shimmer);
      ctx.lineWidth = Math.max(1.15, r * 0.07);
      ctx.beginPath();
      ctx.moveTo(r * 0.62, s * r * 1.0 + h2);
      ctx.quadraticCurveTo(-r * 0.14, s * r * 1.38 + h2, -r * 0.86, s * r * 1.16 + h2);
      ctx.stroke();

      ctx.strokeStyle = rgba('#ffffff', 0.82 * shimmer);
      ctx.lineWidth = Math.max(0.6, r * 0.034);
      ctx.beginPath();
      ctx.moveTo(r * 0.52, s * r * 1.04 + h2);
      ctx.quadraticCurveTo(-r * 0.14, s * r * 1.34 + h2, -r * 0.74, s * r * 1.16 + h2);
      ctx.stroke();

      // Floating quantum prism crystal hovering at the crown crest gap
      const qx = -r * 0.14;
      const qy = s * r * 1.44 + h2;
      ctx.fillStyle = rgba(colors.glow, 0.36);
      ctx.beginPath();
      ctx.arc(qx, qy, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(qx + r * 0.11, qy);
      ctx.lineTo(qx, qy - r * 0.09);
      ctx.lineTo(qx - r * 0.11, qy);
      ctx.lineTo(qx, qy + r * 0.09);
      ctx.closePath();
      ctx.fill();

      // Floating forward quantum emitter pod
      gunTips.push(
        drawGunBarrelPod(ctx, r * 0.16, s * r * 0.76 + h1, r * 0.62, r * 0.078, colors.glow, isPort)
      );
    }
    return gunTips;
  }

  if (wingStyle === 'saucer') {
    // Armored rotating UFO saucer ring with 2-tone beveled segments, recessed emitter vents & twin prow gun pods
    // Under-chassis dark titanium shadow rim
    ctx.fillStyle = STEEL_SHADOW;
    ctx.beginPath();
    ctx.arc(-r * 0.03, r * 0.04, r * 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Subtle outer energy ring aura (restrained, zero blur)
    ctx.strokeStyle = rgba(colors.glow, 0.18);
    ctx.lineWidth = r * 0.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.06, 0, Math.PI * 2);
    ctx.stroke();

    // Segmented armored rotating hull ring (8 beveled titanium armor plates)
    const segRot = time * 0.55;
    for (let i = 0; i < 8; i++) {
      const a0 = segRot + (i * Math.PI) / 4;
      const a1 = a0 + Math.PI / 4;
      const midA = (a0 + a1) * 0.5;
      // Upper-port (-Y) segments catch top-left metallic light; lower-starboard (+Y) fall into shadow
      const lightFactor = -Math.sin(midA) * 0.65 + Math.cos(midA) * 0.35;
      ctx.fillStyle = lightFactor > 0.2 ? wingLit : lightFactor > -0.25 ? wingBase : wingShadow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.05, a0, a1);
      ctx.arc(0, 0, r * 0.64, a1, a0, true);
      ctx.closePath();
      ctx.fill();

      // Recessed dark mechanical emitter vent inside every alternating plate
      if (i % 2 === 0) {
        ctx.save();
        ctx.rotate(midA);
        ctx.fillStyle = VENT_RECESS;
        ctx.fillRect(r * 0.72, -r * 0.085, r * 0.14, r * 0.17);
        ctx.fillStyle = rgba(colors.glow, 0.75);
        ctx.fillRect(r * 0.75, -r * 0.045, r * 0.06, r * 0.09);
        ctx.restore();
      }
    }

    // Inner recessed mechanical trench
    ctx.fillStyle = STEEL_SHADOW;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
    ctx.fill();

    // Glowing plasma conduit ring inside recessed trench
    ctx.strokeStyle = rgba(colors.glow, 0.82);
    ctx.lineWidth = Math.max(1.1, r * 0.075);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.87, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp radial armor seam lines
    ctx.strokeStyle = seamDark;
    ctx.lineWidth = Math.max(0.85, r * 0.052);
    for (let i = 0; i < 8; i++) {
      const a = segRot + (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.64, Math.sin(a) * r * 0.64);
      ctx.lineTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05);
      ctx.stroke();
    }

    // Outer metallic bevel rim (lit upper-port arc + shadowed lower arc)
    ctx.strokeStyle = wingSpec;
    ctx.lineWidth = Math.max(1.1, r * 0.068);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.05, Math.PI * 0.85, Math.PI * 2.05);
    ctx.stroke();

    ctx.strokeStyle = STEEL_MID;
    ctx.lineWidth = Math.max(1, r * 0.06);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.05, 0.05, Math.PI * 0.85);
    ctx.stroke();

    // 6 rotating armored orbital beacons
    for (let i = 0; i < 6; i++) {
      const a = time * 3.1 + (i * Math.PI * 2) / 6;
      const bx = Math.cos(a) * r * 0.87;
      const by = Math.sin(a) * r * 0.87;
      const bright = i % 2 === 0;
      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.arc(bx, by, r * 0.115, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = rgba(bright ? colors.glow : '#fde047', 0.34);
      ctx.beginPath();
      ctx.arc(bx, by, r * 0.16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = bright ? '#ffffff' : '#fef08a';
      ctx.beginPath();
      ctx.arc(bx, by, r * 0.075, 0, Math.PI * 2);
      ctx.fill();
    }

    // Twin armored forward plasma cannon pods flanking the prow
    for (const s of [-1, 1]) {
      gunTips.push(
        drawGunBarrelPod(ctx, r * 0.42, s * r * 0.56, r * 0.58, r * 0.09, colors.glow, s < 0)
      );
    }
    return gunTips;
  }

  if (wingStyle === 'vtol') {
    // Heavy VTOL armored gunship wings with riveted 2-tone armor, ducted spinning rotors & autocannons
    for (const s of [-1, 1]) {
      const isPort = s < 0;
      const mainTone = isPort ? wingLit : wingBase;
      const flapTone = isPort ? wingBase : wingShadow;
      const edgeSpec = isPort ? wingSpec : wingBase;

      // Dark titanium under-chassis frame
      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.moveTo(r * 0.46, s * r * 0.2);
      ctx.lineTo(r * 0.18, s * r * 1.2);
      ctx.lineTo(-r * 0.6, s * r * 1.16);
      ctx.lineTo(-r * 0.77, s * r * 0.28);
      ctx.closePath();
      ctx.fill();

      // Main armored stub wing body
      ctx.fillStyle = mainTone;
      ctx.beginPath();
      ctx.moveTo(r * 0.42, s * r * 0.22);
      ctx.lineTo(r * 0.14, s * r * 1.16);
      ctx.lineTo(-r * 0.56, s * r * 1.12);
      ctx.lineTo(-r * 0.72, s * r * 0.3);
      ctx.closePath();
      ctx.fill();

      // Shadowed rear armored flap & trailing bevel
      ctx.fillStyle = flapTone;
      ctx.beginPath();
      ctx.moveTo(-r * 0.24, s * r * 0.32);
      ctx.lineTo(-r * 0.26, s * r * 1.13);
      ctx.lineTo(-r * 0.56, s * r * 1.12);
      ctx.lineTo(-r * 0.72, s * r * 0.3);
      ctx.closePath();
      ctx.fill();

      // Leading-edge metallic armor chamfer strip
      ctx.fillStyle = edgeSpec;
      ctx.beginPath();
      ctx.moveTo(r * 0.42, s * r * 0.22);
      ctx.lineTo(r * 0.14, s * r * 1.16);
      ctx.lineTo(r * 0.03, s * r * 1.14);
      ctx.lineTo(r * 0.29, s * r * 0.26);
      ctx.closePath();
      ctx.fill();

      // Recessed cooling intake vent near wing root
      drawIntakeVent(ctx, -r * 0.44, s > 0 ? r * 0.38 : -r * 0.52, r * 0.3, r * 0.14, 3);

      // Panel seam lines + specular edge catch
      ctx.strokeStyle = seamDark;
      ctx.lineWidth = Math.max(0.85, r * 0.05);
      ctx.beginPath();
      ctx.moveTo(r * 0.08, s * r * 0.3);
      ctx.lineTo(-r * 0.08, s * r * 1.13);
      ctx.moveTo(-r * 0.24, s * r * 0.32);
      ctx.lineTo(-r * 0.26, s * r * 1.13);
      ctx.stroke();

      ctx.strokeStyle = seamSpec;
      ctx.lineWidth = Math.max(0.7, r * 0.04);
      ctx.beginPath();
      ctx.moveTo(r * 0.42, s * r * 0.22);
      ctx.lineTo(r * 0.14, s * r * 1.16);
      ctx.stroke();

      drawRivetDots(
        ctx,
        [
          [r * 0.18, s * r * 0.45],
          [r * 0.08, s * r * 0.72],
          [-r * 0.42, s * r * 0.96],
        ],
        Math.max(0.55, r * 0.032)
      );

      // Heavy forward wing-mounted autocannon pod
      gunTips.push(
        drawGunBarrelPod(ctx, r * 0.08, s * r * 0.52, r * 0.66, r * 0.1, colors.glow, isPort)
      );

      // VTOL Circular Ducted Rotor Housing & Spinning Metallic Blades
      const rx = -r * 0.18;
      const ry = s * r * 0.82;
      const rotorR = r * 0.35;

      // Outer armored turbine housing collar
      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.arc(rx, ry, rotorR * 1.14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = VENT_RECESS;
      ctx.beginPath();
      ctx.arc(rx, ry, rotorR, 0, Math.PI * 2);
      ctx.fill();

      // Subtle turbine downdraft glow disc
      ctx.fillStyle = rgba(colors.glow, 0.2);
      ctx.beginPath();
      ctx.arc(rx, ry, rotorR * 0.86, 0, Math.PI * 2);
      ctx.fill();

      // 3 crisp metallic spinning rotor blades
      const spin = time * 19 * s;
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.86)';
      ctx.lineWidth = Math.max(1.2, r * 0.075);
      for (let b = 0; b < 3; b++) {
        const a = spin + (b * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + Math.cos(a) * rotorR * 0.88, ry + Math.sin(a) * rotorR * 0.88);
        ctx.stroke();
      }

      // Beveled metallic rotor cowling ring & central bolted hub
      ctx.strokeStyle = isPort ? STEEL_SPEC : STEEL_LIGHT;
      ctx.lineWidth = Math.max(1.1, r * 0.07);
      ctx.beginPath();
      ctx.arc(rx, ry, rotorR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = STEEL_MID;
      ctx.beginPath();
      ctx.arc(rx, ry, r * 0.11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = colors.glow;
      ctx.beginPath();
      ctx.arc(rx, ry, r * 0.055, 0, Math.PI * 2);
      ctx.fill();

      drawNavStrobe(ctx, -r * 0.02, s * r * 1.17, r, isPort ? '#fb7185' : '#34d399', isPort ? strobeOn : altStrobe);
    }
    return gunTips;
  }

  if (wingStyle === 'delta') {
    // Stealth Delta — faceted radar-deflecting 2-tone armor plates, sawtooth trailing edge & recessed guns
    for (const s of [-1, 1]) {
      const isPort = s < 0;
      const upperPlate = isPort ? wingLit : wingBase;
      const innerChine = isPort ? wingBase : wingShadow;
      const trailFlap = isPort ? wingShadow : wingDeep;
      const edgeHighlight = isPort ? wingSpec : wingBase;

      // Dark steel under-chassis shadow
      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.moveTo(r * 0.69, s * r * 0.12);
      ctx.lineTo(-r * 0.64, s * r * 1.32);
      ctx.lineTo(-r * 1.02, s * r * 1.07);
      ctx.lineTo(-r * 0.76, s * r * 0.56);
      ctx.lineTo(-r * 0.96, s * r * 0.22);
      ctx.closePath();
      ctx.fill();

      // Main stealth delta plate
      ctx.fillStyle = upperPlate;
      ctx.beginPath();
      ctx.moveTo(r * 0.65, s * r * 0.14);
      ctx.lineTo(-r * 0.62, s * r * 1.28);
      ctx.lineTo(-r * 0.98, s * r * 1.05);
      ctx.lineTo(-r * 0.72, s * r * 0.56);
      ctx.lineTo(-r * 0.92, s * r * 0.24);
      ctx.closePath();
      ctx.fill();

      // Faceted mid-wing radar-deflection chine
      ctx.fillStyle = innerChine;
      ctx.beginPath();
      ctx.moveTo(r * 0.22, s * r * 0.24);
      ctx.lineTo(-r * 0.58, s * r * 1.02);
      ctx.lineTo(-r * 0.96, s * r * 1.02);
      ctx.lineTo(-r * 0.72, s * r * 0.56);
      ctx.lineTo(-r * 0.9, s * r * 0.24);
      ctx.closePath();
      ctx.fill();

      // Shadowed trailing control elevon
      ctx.fillStyle = trailFlap;
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, s * r * 0.96);
      ctx.lineTo(-r * 0.64, s * r * 1.24);
      ctx.lineTo(-r * 0.98, s * r * 1.05);
      ctx.lineTo(-r * 0.75, s * r * 0.64);
      ctx.closePath();
      ctx.fill();

      // Leading-edge specular metallic chamfer
      ctx.strokeStyle = edgeHighlight;
      ctx.lineWidth = Math.max(1.1, r * 0.068);
      ctx.beginPath();
      ctx.moveTo(r * 0.65, s * r * 0.14);
      ctx.lineTo(-r * 0.62, s * r * 1.28);
      ctx.lineTo(-r * 0.98, s * r * 1.05);
      ctx.stroke();

      // Crisp dark armor panel seams + subtle metallic sheen line
      ctx.strokeStyle = seamDark;
      ctx.lineWidth = Math.max(0.8, r * 0.048);
      ctx.beginPath();
      ctx.moveTo(r * 0.22, s * r * 0.24);
      ctx.lineTo(-r * 0.58, s * r * 1.02);
      ctx.moveTo(-r * 0.16, s * r * 0.28);
      ctx.lineTo(-r * 0.72, s * r * 0.56);
      ctx.stroke();

      ctx.strokeStyle = seamSpec;
      ctx.lineWidth = Math.max(0.65, r * 0.036);
      ctx.beginPath();
      ctx.moveTo(r * 0.58, s * r * 0.2);
      ctx.lineTo(-r * 0.54, s * r * 1.2);
      ctx.stroke();

      // Recessed thermal exhaust grille on inner delta root
      drawIntakeVent(ctx, -r * 0.54, s > 0 ? r * 0.34 : -r * 0.46, r * 0.26, r * 0.12, 3);

      // Mounted stealth gun barrel pod
      gunTips.push(
        drawGunBarrelPod(ctx, -r * 0.24, s * r * 0.62, r * 0.66, r * 0.085, colors.glow, isPort)
      );

      drawNavStrobe(ctx, -r * 0.65, s * r * 1.25, r, isPort ? '#fb7185' : '#34d399', isPort ? strobeOn : altStrobe);
    }
    return gunTips;
  }

  if (wingStyle === 'forward') {
    // Aggressive Forward-Swept interceptor wings + rear stabilizers + railgun wingtip pods
    for (const s of [-1, 1]) {
      const isPort = s < 0;
      const mainTone = isPort ? wingLit : wingBase;
      const rearTone = isPort ? wingBase : wingShadow;
      const edgeSpec = isPort ? wingSpec : wingBase;

      // Rear horizontal stabilizer fin with under-chassis shadow
      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, s * r * 0.19);
      ctx.lineTo(-r * 1.09, s * r * 0.61);
      ctx.lineTo(-r * 1.15, s * r * 0.35);
      ctx.lineTo(-r * 0.78, s * r * 0.13);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = rearTone;
      ctx.beginPath();
      ctx.moveTo(-r * 0.48, s * r * 0.2);
      ctx.lineTo(-r * 1.06, s * r * 0.58);
      ctx.lineTo(-r * 1.12, s * r * 0.36);
      ctx.lineTo(-r * 0.78, s * r * 0.14);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = edgeSpec;
      ctx.lineWidth = Math.max(0.85, r * 0.05);
      ctx.stroke();

      // Main forward-swept wing dark steel under-chassis
      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.moveTo(r * 0.32, s * r * 0.16);
      ctx.lineTo(r * 0.59, s * r * 1.21);
      ctx.lineTo(r * 0.03, s * r * 1.17);
      ctx.lineTo(-r * 0.48, s * r * 0.25);
      ctx.closePath();
      ctx.fill();

      // Main forward-swept wing body
      ctx.fillStyle = mainTone;
      ctx.beginPath();
      ctx.moveTo(r * 0.28, s * r * 0.18);
      ctx.lineTo(r * 0.54, s * r * 1.18);
      ctx.lineTo(r * 0.06, s * r * 1.14);
      ctx.lineTo(-r * 0.44, s * r * 0.26);
      ctx.closePath();
      ctx.fill();

      // Shaded trailing-edge armor bevel
      ctx.fillStyle = isPort ? wingBase : wingShadow;
      ctx.beginPath();
      ctx.moveTo(-r * 0.06, s * r * 0.22);
      ctx.lineTo(r * 0.26, s * r * 1.15);
      ctx.lineTo(r * 0.06, s * r * 1.14);
      ctx.lineTo(-r * 0.44, s * r * 0.26);
      ctx.closePath();
      ctx.fill();

      // Recessed mechanical air-brake vent near wing root
      drawIntakeVent(ctx, -r * 0.24, s > 0 ? r * 0.34 : -r * 0.45, r * 0.24, r * 0.11, 3);

      // Leading edge crisp metallic highlight
      ctx.strokeStyle = edgeSpec;
      ctx.lineWidth = Math.max(1.1, r * 0.065);
      ctx.beginPath();
      ctx.moveTo(r * 0.28, s * r * 0.18);
      ctx.lineTo(r * 0.54, s * r * 1.18);
      ctx.lineTo(r * 0.06, s * r * 1.14);
      ctx.stroke();

      // Structural strake seam + catch light
      ctx.strokeStyle = seamDark;
      ctx.lineWidth = Math.max(0.8, r * 0.046);
      ctx.beginPath();
      ctx.moveTo(r * 0.06, s * r * 0.24);
      ctx.lineTo(r * 0.34, s * r * 1.14);
      ctx.stroke();

      ctx.strokeStyle = seamSpec;
      ctx.lineWidth = Math.max(0.6, r * 0.032);
      ctx.beginPath();
      ctx.moveTo(r * 0.1, s * r * 0.24);
      ctx.lineTo(r * 0.38, s * r * 1.14);
      ctx.stroke();

      // Wingtip forward railgun pod
      gunTips.push(
        drawGunBarrelPod(ctx, r * 0.26, s * r * 1.09, r * 0.62, r * 0.08, colors.glow, isPort)
      );

      drawNavStrobe(ctx, r * 0.56, s * r * 1.19, r, isPort ? '#fb7185' : '#34d399', isPort ? strobeOn : altStrobe);
    }
    return gunTips;
  }

  if (wingStyle === 'xwing') {
    // Quad Strike — split quad-foil S-wings with metallic cross-struts & 4 heavy wingtip laser cannons
    for (const s of [-1, 1]) {
      const isPort = s < 0;
      const fwdTone = isPort ? wingLit : wingBase;
      const aftTone = isPort ? wingShadow : wingDeep;
      const edgeSpec = isPort ? wingSpec : wingBase;

      // Aft S-foil under-chassis shadow
      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.moveTo(-r * 0.06, s * r * 0.18);
      ctx.lineTo(-r * 0.63, s * r * 1.22);
      ctx.lineTo(-r * 0.96, s * r * 1.06);
      ctx.lineTo(-r * 0.58, s * r * 0.2);
      ctx.closePath();
      ctx.fill();

      // Lower aft S-foil (darker shadowed depth layer)
      ctx.fillStyle = aftTone;
      ctx.beginPath();
      ctx.moveTo(-r * 0.08, s * r * 0.2);
      ctx.lineTo(-r * 0.62, s * r * 1.18);
      ctx.lineTo(-r * 0.92, s * r * 1.04);
      ctx.lineTo(-r * 0.54, s * r * 0.22);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = STEEL_LIGHT;
      ctx.lineWidth = Math.max(0.85, r * 0.05);
      ctx.stroke();

      // Aft foil laser cannon barrel
      gunTips.push(
        drawGunBarrelPod(ctx, -r * 0.78, s * r * 1.1, r * 0.66, r * 0.072, colors.glow, false)
      );

      // Metallic S-foil hydraulic cross-strut brace
      ctx.strokeStyle = STEEL_MID;
      ctx.lineWidth = Math.max(1.4, r * 0.1);
      ctx.beginPath();
      ctx.moveTo(-r * 0.08, s * r * 0.64);
      ctx.lineTo(-r * 0.54, s * r * 0.68);
      ctx.stroke();
      ctx.strokeStyle = STEEL_SPEC;
      ctx.lineWidth = Math.max(0.6, r * 0.035);
      ctx.beginPath();
      ctx.moveTo(-r * 0.08, s * r * 0.62);
      ctx.lineTo(-r * 0.54, s * r * 0.66);
      ctx.stroke();

      // Upper forward S-foil dark steel under-chassis
      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.moveTo(r * 0.38, s * r * 0.16);
      ctx.lineTo(r * 0.09, s * r * 1.24);
      ctx.lineTo(-r * 0.32, s * r * 1.17);
      ctx.lineTo(-r * 0.25, s * r * 0.2);
      ctx.closePath();
      ctx.fill();

      // Upper forward S-foil main plate
      ctx.fillStyle = fwdTone;
      ctx.beginPath();
      ctx.moveTo(r * 0.34, s * r * 0.18);
      ctx.lineTo(r * 0.06, s * r * 1.2);
      ctx.lineTo(-r * 0.28, s * r * 1.14);
      ctx.lineTo(-r * 0.22, s * r * 0.22);
      ctx.closePath();
      ctx.fill();

      // Shaded rear half of upper S-foil
      ctx.fillStyle = isPort ? wingBase : wingShadow;
      ctx.beginPath();
      ctx.moveTo(r * 0.06, s * r * 0.2);
      ctx.lineTo(-r * 0.12, s * r * 1.17);
      ctx.lineTo(-r * 0.28, s * r * 1.14);
      ctx.lineTo(-r * 0.22, s * r * 0.22);
      ctx.closePath();
      ctx.fill();

      // Leading edge metallic specular rim & seam
      ctx.strokeStyle = edgeSpec;
      ctx.lineWidth = Math.max(1.05, r * 0.064);
      ctx.beginPath();
      ctx.moveTo(r * 0.34, s * r * 0.18);
      ctx.lineTo(r * 0.06, s * r * 1.2);
      ctx.lineTo(-r * 0.28, s * r * 1.14);
      ctx.stroke();

      ctx.strokeStyle = seamDark;
      ctx.lineWidth = Math.max(0.8, r * 0.045);
      ctx.beginPath();
      ctx.moveTo(r * 0.06, s * r * 0.22);
      ctx.lineTo(-r * 0.12, s * r * 1.16);
      ctx.stroke();

      // Recessed heat vent at foil root
      drawIntakeVent(ctx, -r * 0.14, s > 0 ? r * 0.36 : -r * 0.47, r * 0.2, r * 0.11, 2);

      // Primary wingtip heavy laser cannon barrel
      gunTips.push(
        drawGunBarrelPod(ctx, -r * 0.18, s * r * 1.16, r * 0.84, r * 0.085, colors.glow, isPort)
      );

      drawNavStrobe(ctx, -r * 0.28, s * r * 1.17, r, isPort ? '#fb7185' : '#34d399', isPort ? strobeOn : altStrobe);
    }
    return gunTips;
  }

  // Default: 'swept' (Swept Ace — 2-tone beveled swept fighter wings with winglets & underwing cannons)
  for (const s of [-1, 1]) {
    const isPort = s < 0;
    const upperPlate = isPort ? wingLit : wingBase;
    const flapPlate = isPort ? wingBase : wingShadow;
    const wingletTone = isPort ? wingSpec : wingBase;
    const edgeSpec = isPort ? wingSpec : wingBase;

    // Dark titanium under-chassis shadow
    ctx.fillStyle = STEEL_SHADOW;
    ctx.beginPath();
    ctx.moveTo(r * 0.4, s * r * 0.16);
    ctx.lineTo(-r * 0.45, s * r * 1.22);
    ctx.lineTo(-r * 0.92, s * r * 1.13);
    ctx.lineTo(-r * 0.66, s * r * 0.42);
    ctx.lineTo(-r * 0.88, s * r * 0.18);
    ctx.closePath();
    ctx.fill();

    // Main swept wing armor plate
    ctx.fillStyle = upperPlate;
    ctx.beginPath();
    ctx.moveTo(r * 0.36, s * r * 0.18);
    ctx.lineTo(-r * 0.44, s * r * 1.18);
    ctx.lineTo(-r * 0.88, s * r * 1.1);
    ctx.lineTo(-r * 0.62, s * r * 0.42);
    ctx.lineTo(-r * 0.84, s * r * 0.2);
    ctx.closePath();
    ctx.fill();

    // Shadowed trailing aileron flap
    ctx.fillStyle = flapPlate;
    ctx.beginPath();
    ctx.moveTo(-r * 0.14, s * r * 0.28);
    ctx.lineTo(-r * 0.64, s * r * 1.14);
    ctx.lineTo(-r * 0.88, s * r * 1.1);
    ctx.lineTo(-r * 0.62, s * r * 0.42);
    ctx.closePath();
    ctx.fill();

    // Beveled upturned outer winglet plate
    ctx.fillStyle = wingletTone;
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, s * r * 1.18);
    ctx.lineTo(-r * 0.88, s * r * 1.1);
    ctx.lineTo(-r * 0.96, s * r * 1.25);
    ctx.lineTo(-r * 0.54, s * r * 1.27);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = seamDark;
    ctx.lineWidth = Math.max(0.75, r * 0.042);
    ctx.stroke();

    // Leading-edge specular titanium bevel
    ctx.strokeStyle = edgeSpec;
    ctx.lineWidth = Math.max(1.1, r * 0.068);
    ctx.beginPath();
    ctx.moveTo(r * 0.36, s * r * 0.18);
    ctx.lineTo(-r * 0.44, s * r * 1.18);
    ctx.stroke();

    // Crisp panel seams & metallic catch line
    ctx.strokeStyle = seamDark;
    ctx.lineWidth = Math.max(0.8, r * 0.048);
    ctx.beginPath();
    ctx.moveTo(r * 0.04, s * r * 0.24);
    ctx.lineTo(-r * 0.54, s * r * 0.98);
    ctx.moveTo(-r * 0.14, s * r * 0.28);
    ctx.lineTo(-r * 0.64, s * r * 1.14);
    ctx.stroke();

    ctx.strokeStyle = seamSpec;
    ctx.lineWidth = Math.max(0.6, r * 0.034);
    ctx.beginPath();
    ctx.moveTo(r * 0.08, s * r * 0.24);
    ctx.lineTo(-r * 0.5, s * r * 0.96);
    ctx.stroke();

    // Recessed wing-root cooling vent
    drawIntakeVent(ctx, -r * 0.48, s > 0 ? r * 0.3 : -r * 0.41, r * 0.24, r * 0.11, 3);

    // Mounted under-wing twin pulse gun barrel pod
    gunTips.push(
      drawGunBarrelPod(ctx, -r * 0.14, s * r * 0.58, r * 0.64, r * 0.085, colors.glow, isPort)
    );

    drawNavStrobe(ctx, -r * 0.52, s * r * 1.23, r, isPort ? '#fb7185' : '#34d399', isPort ? strobeOn : altStrobe);
  }
  return gunTips;
}

/* =========================================================
   6. 2-TONE BEVELED METALLIC FUSELAGES (ALL 8 SHIPS)
   Returns optional extra nose gun tip coords (e.g. Sky Fortress, Mythics).
   ========================================================= */
function drawFuselage(ctx, shipId, colors, time, r) {
  const hullBase = alloyTone(colors.hull, 0.15, 1.0);
  const hullLit = alloyTone(colors.hull, 0.18, 1.26);
  const hullShadow = alloyTone(colors.hull, 0.18, 0.54);
  const hullDeep = alloyTone(colors.hull, 0.22, 0.36);
  const hullSpec = alloyTone(colors.hull, 0.24, 1.5);
  const seamDark = 'rgba(6, 10, 22, 0.72)';
  const extraGunTips = [];

  if (shipId === 'solaris_apex') {
    // Mythic Solar Striker — twin golden solar spear-prongs framing a radiant prism lens & sun-core reactor
    const corePulse = 0.74 + 0.26 * Math.sin(time * 7.2);

    // Twin forward prismatic laser prong muzzle tips
    extraGunTips.push([r * 1.48, -r * 0.14], [r * 1.48, r * 0.14]);

    // Dark titanium under-chassis silhouette
    ctx.fillStyle = STEEL_SHADOW;
    ctx.beginPath();
    ctx.moveTo(r * 1.52, -r * 0.16);
    ctx.lineTo(r * 1.04, -r * 0.05);
    ctx.lineTo(r * 1.04, r * 0.05);
    ctx.lineTo(r * 1.52, r * 0.16);
    ctx.lineTo(r * 0.64, r * 0.42);
    ctx.lineTo(-r * 0.46, r * 0.46);
    ctx.lineTo(-r * 1.02, r * 0.34);
    ctx.lineTo(-r * 0.88, 0);
    ctx.lineTo(-r * 1.02, -r * 0.34);
    ctx.lineTo(-r * 0.46, -r * 0.46);
    ctx.lineTo(r * 0.64, -r * 0.42);
    ctx.closePath();
    ctx.fill();

    // Lit upper-port golden solar armor plate (-Y)
    ctx.fillStyle = hullLit;
    ctx.beginPath();
    ctx.moveTo(r * 1.48, -r * 0.14);
    ctx.lineTo(r * 1.02, -r * 0.04);
    ctx.lineTo(r * 1.02, 0);
    ctx.lineTo(-r * 0.86, 0);
    ctx.lineTo(-r * 0.98, -r * 0.31);
    ctx.lineTo(-r * 0.44, -r * 0.42);
    ctx.lineTo(r * 0.62, -r * 0.38);
    ctx.closePath();
    ctx.fill();

    // Shadowed lower-starboard solar armor plate (+Y)
    ctx.fillStyle = hullShadow;
    ctx.beginPath();
    ctx.moveTo(r * 1.02, 0);
    ctx.lineTo(r * 1.02, r * 0.04);
    ctx.lineTo(r * 1.48, r * 0.14);
    ctx.lineTo(r * 0.62, r * 0.38);
    ctx.lineTo(-r * 0.44, r * 0.42);
    ctx.lineTo(-r * 0.98, r * 0.31);
    ctx.lineTo(-r * 0.86, 0);
    ctx.closePath();
    ctx.fill();

    // Raised sculpted dorsal solar crest plate
    ctx.fillStyle = hullBase;
    ctx.beginPath();
    ctx.moveTo(r * 0.84, 0);
    ctx.lineTo(r * 0.36, -r * 0.25);
    ctx.lineTo(-r * 0.66, -r * 0.27);
    ctx.lineTo(-r * 0.82, 0);
    ctx.lineTo(-r * 0.66, r * 0.27);
    ctx.lineTo(r * 0.36, r * 0.25);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = hullLit;
    ctx.beginPath();
    ctx.moveTo(r * 0.84, 0);
    ctx.lineTo(r * 0.36, -r * 0.25);
    ctx.lineTo(-r * 0.66, -r * 0.27);
    ctx.lineTo(-r * 0.82, 0);
    ctx.closePath();
    ctx.fill();

    // Central radiant solar prism crystal held between the twin spear-prongs
    ctx.fillStyle = rgba(colors.glow, 0.35 * corePulse);
    ctx.beginPath();
    ctx.arc(r * 1.18, 0, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(r * 1.34, 0);
    ctx.lineTo(r * 1.18, -r * 0.08);
    ctx.lineTo(r * 1.04, 0);
    ctx.lineTo(r * 1.18, r * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(r * 1.18, 0, r * 0.045, 0, Math.PI * 2);
    ctx.fill();

    // Pulsing aft miniature sun-core reactor with crisp 4-point solar flare
    ctx.fillStyle = VENT_RECESS;
    ctx.beginPath();
    ctx.arc(-r * 0.38, 0, r * 0.19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hullSpec;
    ctx.lineWidth = Math.max(0.85, r * 0.048);
    ctx.stroke();

    ctx.fillStyle = rgba(colors.glow, 0.9 * corePulse);
    ctx.beginPath();
    ctx.arc(-r * 0.38, 0, r * 0.135, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-r * 0.38 + r * 0.14, 0);
    ctx.lineTo(-r * 0.38 + r * 0.035, -r * 0.035);
    ctx.lineTo(-r * 0.38, -r * 0.14);
    ctx.lineTo(-r * 0.38 - r * 0.035, -r * 0.035);
    ctx.lineTo(-r * 0.38 - r * 0.14, 0);
    ctx.lineTo(-r * 0.38 - r * 0.035, r * 0.035);
    ctx.lineTo(-r * 0.38, r * 0.14);
    ctx.lineTo(-r * 0.38 + r * 0.035, r * 0.035);
    ctx.closePath();
    ctx.fill();

    // Prong-edge luminous laser emitter rails
    ctx.fillStyle = rgba('#fef08a', 0.92);
    ctx.fillRect(r * 1.06, -r * 0.145, r * 0.32, r * 0.045);
    ctx.fillRect(r * 1.06, r * 0.1, r * 0.32, r * 0.045);

    // Side recessed cooling grilles
    drawIntakeVent(ctx, -r * 0.24, -r * 0.37, r * 0.36, r * 0.1, 4);
    drawIntakeVent(ctx, -r * 0.24, r * 0.27, r * 0.36, r * 0.1, 4);

    // Armored seam bulkheads & razor upper-port specular rim
    ctx.strokeStyle = seamDark;
    ctx.lineWidth = Math.max(0.8, r * 0.046);
    ctx.beginPath();
    ctx.moveTo(r * 0.62, -r * 0.36);
    ctx.lineTo(r * 0.62, r * 0.36);
    ctx.moveTo(-r * 0.08, -r * 0.26);
    ctx.lineTo(-r * 0.08, r * 0.26);
    ctx.stroke();

    ctx.strokeStyle = hullSpec;
    ctx.lineWidth = Math.max(1.15, r * 0.066);
    ctx.beginPath();
    ctx.moveTo(-r * 0.98, -r * 0.31);
    ctx.lineTo(-r * 0.44, -r * 0.42);
    ctx.lineTo(r * 0.62, -r * 0.38);
    ctx.lineTo(r * 1.48, -r * 0.14);
    ctx.stroke();

    drawRivetDots(
      ctx,
      [
        [-r * 0.62, -r * 0.16],
        [-r * 0.62, r * 0.16],
        [r * 0.48, -r * 0.28],
        [r * 0.48, r * 0.28],
      ],
      Math.max(0.55, r * 0.032)
    );
    return extraGunTips;
  }

  if (shipId === 'chronos_sovereign') {
    // Mythic Relic Super-Fighter — elongated split-rail void-lance prow, cathedral shoulders & spinning astrolabe core
    const chronoPulse = 0.72 + 0.28 * Math.sin(time * 6.8);
    const goldTrim = colors.cockpit || '#fef08a';

    // Twin forward void-lance prong muzzle tips
    extraGunTips.push([r * 1.56, -r * 0.12], [r * 1.56, r * 0.12]);

    // Dark obsidian-titanium under-chassis
    ctx.fillStyle = STEEL_SHADOW;
    ctx.beginPath();
    ctx.moveTo(r * 1.6, -r * 0.14);
    ctx.lineTo(r * 0.94, -r * 0.06);
    ctx.lineTo(r * 0.94, r * 0.06);
    ctx.lineTo(r * 1.6, r * 0.14);
    ctx.lineTo(r * 0.84, r * 0.34);
    ctx.lineTo(r * 0.36, r * 0.48);
    ctx.lineTo(-r * 0.56, r * 0.52);
    ctx.lineTo(-r * 1.08, r * 0.42);
    ctx.lineTo(-r * 0.92, r * 0.14);
    ctx.lineTo(-r * 1.04, 0);
    ctx.lineTo(-r * 0.92, -r * 0.14);
    ctx.lineTo(-r * 1.08, -r * 0.42);
    ctx.lineTo(-r * 0.56, -r * 0.52);
    ctx.lineTo(r * 0.36, -r * 0.48);
    ctx.lineTo(r * 0.84, -r * 0.34);
    ctx.closePath();
    ctx.fill();

    // Lit upper-port imperial bevel hull (-Y)
    ctx.fillStyle = hullLit;
    ctx.beginPath();
    ctx.moveTo(r * 1.56, -r * 0.12);
    ctx.lineTo(r * 0.92, -r * 0.05);
    ctx.lineTo(r * 0.92, 0);
    ctx.lineTo(-r * 1.0, 0);
    ctx.lineTo(-r * 0.9, -r * 0.13);
    ctx.lineTo(-r * 1.04, -r * 0.39);
    ctx.lineTo(-r * 0.54, -r * 0.48);
    ctx.lineTo(r * 0.34, -r * 0.44);
    ctx.lineTo(r * 0.82, -r * 0.31);
    ctx.closePath();
    ctx.fill();

    // Shadowed lower-starboard hull (+Y)
    ctx.fillStyle = hullShadow;
    ctx.beginPath();
    ctx.moveTo(r * 0.92, 0);
    ctx.lineTo(r * 0.92, r * 0.05);
    ctx.lineTo(r * 1.56, r * 0.12);
    ctx.lineTo(r * 0.82, r * 0.31);
    ctx.lineTo(r * 0.34, r * 0.44);
    ctx.lineTo(-r * 0.54, r * 0.48);
    ctx.lineTo(-r * 1.04, r * 0.39);
    ctx.lineTo(-r * 0.9, r * 0.13);
    ctx.lineTo(-r * 1.0, 0);
    ctx.closePath();
    ctx.fill();

    // Raised sovereign dorsal citadel carapace
    ctx.fillStyle = hullBase;
    ctx.beginPath();
    ctx.moveTo(r * 0.78, 0);
    ctx.lineTo(r * 0.24, -r * 0.31);
    ctx.lineTo(-r * 0.68, -r * 0.34);
    ctx.lineTo(-r * 0.86, 0);
    ctx.lineTo(-r * 0.68, r * 0.34);
    ctx.lineTo(r * 0.24, r * 0.31);
    ctx.closePath();
    ctx.fill();

    // Open temporal resonance gap down the split void-lance nose with oscillating energy rungs
    ctx.fillStyle = rgba(colors.glow, 0.26 * chronoPulse);
    ctx.fillRect(r * 0.92, -r * 0.06, r * 0.58, r * 0.12);
    ctx.strokeStyle = rgba(colors.glow, 0.92);
    ctx.lineWidth = Math.max(0.85, r * 0.048);
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const rx = r * (1.02 + i * 0.16) + Math.sin(time * 9 + i) * r * 0.025;
      ctx.moveTo(rx, -r * 0.075);
      ctx.lineTo(rx, r * 0.075);
    }
    ctx.stroke();

    // Recessed rotating Chronos Astrolabe Reactor Core on aft dorsal deck
    const ax = -r * 0.38;
    ctx.fillStyle = VENT_RECESS;
    ctx.beginPath();
    ctx.arc(ax, 0, r * 0.24, 0, Math.PI * 2);
    ctx.fill();

    // Outer clockwise astrolabe ring
    const rot1 = time * 1.9;
    ctx.strokeStyle = rgba(goldTrim, 0.85);
    ctx.lineWidth = Math.max(0.9, r * 0.05);
    ctx.beginPath();
    ctx.arc(ax, 0, r * 0.22, rot1, rot1 + Math.PI * 1.45);
    ctx.stroke();

    // Inner counter-clockwise temporal dial with 4 cardinal ticks
    const rot2 = -time * 2.8;
    ctx.strokeStyle = rgba(colors.wings, 0.9);
    ctx.lineWidth = Math.max(0.75, r * 0.042);
    ctx.beginPath();
    ctx.arc(ax, 0, r * 0.15, 0, Math.PI * 2);
    for (let k = 0; k < 4; k++) {
      const ka = rot2 + (k * Math.PI) / 2;
      ctx.moveTo(ax + Math.cos(ka) * r * 0.12, Math.sin(ka) * r * 0.12);
      ctx.lineTo(ax + Math.cos(ka) * r * 0.23, Math.sin(ka) * r * 0.23);
    }
    ctx.stroke();

    // Singularity heart
    ctx.fillStyle = rgba(colors.glow, 0.95 * chronoPulse);
    ctx.beginPath();
    ctx.arc(ax, 0, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ax, 0, r * 0.045, 0, Math.PI * 2);
    ctx.fill();

    // Recessed armored side vents
    drawIntakeVent(ctx, -r * 0.2, -r * 0.43, r * 0.34, r * 0.1, 4);
    drawIntakeVent(ctx, -r * 0.2, r * 0.33, r * 0.34, r * 0.1, 4);

    // Imperial inlaid golden filigree trim lines + specular port bevel
    ctx.strokeStyle = rgba(goldTrim, 0.78);
    ctx.lineWidth = Math.max(0.85, r * 0.046);
    ctx.beginPath();
    ctx.moveTo(r * 0.82, -r * 0.24);
    ctx.lineTo(r * 0.28, -r * 0.34);
    ctx.lineTo(-r * 0.64, -r * 0.36);
    ctx.moveTo(r * 0.82, r * 0.24);
    ctx.lineTo(r * 0.28, r * 0.34);
    ctx.lineTo(-r * 0.64, r * 0.36);
    ctx.stroke();

    ctx.strokeStyle = hullSpec;
    ctx.lineWidth = Math.max(1.15, r * 0.066);
    ctx.beginPath();
    ctx.moveTo(-r * 1.04, -r * 0.39);
    ctx.lineTo(-r * 0.54, -r * 0.48);
    ctx.lineTo(r * 0.34, -r * 0.44);
    ctx.lineTo(r * 0.82, -r * 0.31);
    ctx.lineTo(r * 1.56, -r * 0.12);
    ctx.stroke();

    return extraGunTips;
  }

  if (shipId === 'saucer_x9') {
    // Compact armored UFO core chassis with 2-tone metallic dome deck & recessed vents
    ctx.fillStyle = STEEL_SHADOW;
    ctx.beginPath();
    ctx.arc(-r * 0.02, r * 0.03, r * 0.69, 0, Math.PI * 2);
    ctx.fill();

    // Lower-starboard shadowed hull half
    ctx.fillStyle = hullShadow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
    ctx.fill();

    // Upper-port lit armored hemisphere
    ctx.fillStyle = hullLit;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, Math.PI * 0.9, Math.PI * 2.05);
    ctx.closePath();
    ctx.fill();

    // Central raised brushed-metal deck plate
    ctx.fillStyle = hullBase;
    ctx.beginPath();
    ctx.arc(r * 0.02, 0, r * 0.53, 0, Math.PI * 2);
    ctx.fill();

    // Outer metallic bevel ring
    ctx.strokeStyle = hullSpec;
    ctx.lineWidth = Math.max(1.1, r * 0.068);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.63, Math.PI * 0.85, Math.PI * 2.05);
    ctx.stroke();

    ctx.strokeStyle = seamDark;
    ctx.lineWidth = Math.max(0.8, r * 0.045);
    ctx.beginPath();
    ctx.moveTo(-r * 0.62, 0);
    ctx.lineTo(r * 0.62, 0);
    ctx.stroke();

    // Forward armored prow chevron with specular highlight
    ctx.fillStyle = STEEL_SHADOW;
    ctx.beginPath();
    ctx.moveTo(r * 0.78, 0);
    ctx.lineTo(r * 0.42, -r * 0.24);
    ctx.lineTo(r * 0.5, 0);
    ctx.lineTo(r * 0.42, r * 0.24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = hullSpec;
    ctx.beginPath();
    ctx.moveTo(r * 0.74, 0);
    ctx.lineTo(r * 0.44, -r * 0.2);
    ctx.lineTo(r * 0.51, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = hullBase;
    ctx.beginPath();
    ctx.moveTo(r * 0.74, 0);
    ctx.lineTo(r * 0.51, 0);
    ctx.lineTo(r * 0.44, r * 0.2);
    ctx.closePath();
    ctx.fill();

    // Recessed twin aft radiator vents
    drawIntakeVent(ctx, -r * 0.54, -r * 0.28, r * 0.22, r * 0.12, 3);
    drawIntakeVent(ctx, -r * 0.54, r * 0.16, r * 0.22, r * 0.12, 3);
    return extraGunTips;
  }

  if (shipId === 'sky_fortress') {
    // Heavy squared-off armored gunship chassis with twin chin autocannons & riveted 2-tone armor
    extraGunTips.push(
      drawGunBarrelPod(ctx, r * 0.64, -r * 0.22, r * 0.58, r * 0.075, colors.glow, true),
      drawGunBarrelPod(ctx, r * 0.64, r * 0.22, r * 0.58, r * 0.075, colors.glow, false)
    );

    // Dark steel under-chassis silhouette
    ctx.fillStyle = STEEL_SHADOW;
    ctx.beginPath();
    ctx.moveTo(r * 1.09, -r * 0.27);
    ctx.lineTo(r * 1.09, r * 0.27);
    ctx.lineTo(r * 0.54, r * 0.5);
    ctx.lineTo(-r * 0.58, r * 0.48);
    ctx.lineTo(-r * 1.06, r * 0.38);
    ctx.lineTo(-r * 1.06, -r * 0.38);
    ctx.lineTo(-r * 0.58, -r * 0.48);
    ctx.lineTo(r * 0.54, -r * 0.5);
    ctx.closePath();
    ctx.fill();

    // Upper-port lit armor half (-Y)
    ctx.fillStyle = hullLit;
    ctx.beginPath();
    ctx.moveTo(r * 1.04, -r * 0.24);
    ctx.lineTo(r * 1.04, 0);
    ctx.lineTo(-r * 1.02, 0);
    ctx.lineTo(-r * 1.02, -r * 0.34);
    ctx.lineTo(-r * 0.56, -r * 0.44);
    ctx.lineTo(r * 0.52, -r * 0.46);
    ctx.closePath();
    ctx.fill();

    // Lower-starboard shadowed armor half (+Y)
    ctx.fillStyle = hullShadow;
    ctx.beginPath();
    ctx.moveTo(r * 1.04, 0);
    ctx.lineTo(r * 1.04, r * 0.24);
    ctx.lineTo(r * 0.52, r * 0.46);
    ctx.lineTo(-r * 0.56, r * 0.44);
    ctx.lineTo(-r * 1.02, r * 0.34);
    ctx.lineTo(-r * 1.02, 0);
    ctx.closePath();
    ctx.fill();

    // Central raised armored dorsal deck
    ctx.fillStyle = hullBase;
    ctx.fillRect(-r * 0.84, -r * 0.24, r * 1.66, r * 0.48);
    ctx.fillStyle = hullLit;
    ctx.fillRect(-r * 0.84, -r * 0.24, r * 1.66, r * 0.14);

    // Heavy titanium cheek bumpers
    ctx.fillStyle = STEEL_MID;
    ctx.fillRect(-r * 0.72, -r * 0.43, r * 1.18, r * 0.12);
    ctx.fillStyle = STEEL_DARK;
    ctx.fillRect(-r * 0.72, r * 0.31, r * 1.18, r * 0.12);

    // Armored nose ram bumper plate
    ctx.fillStyle = STEEL_MID;
    ctx.fillRect(r * 0.9, -r * 0.23, r * 0.14, r * 0.46);

    // Recessed louvered intake vents
    drawIntakeVent(ctx, -r * 0.04, -r * 0.4, r * 0.3, r * 0.13, 4);
    drawIntakeVent(ctx, -r * 0.04, r * 0.27, r * 0.3, r * 0.13, 4);
    drawIntakeVent(ctx, -r * 0.76, -r * 0.14, r * 0.28, r * 0.28, 3);

    // Panel bulkheads & dorsal spine specular highlight
    ctx.strokeStyle = seamDark;
    ctx.lineWidth = Math.max(0.85, r * 0.05);
    ctx.beginPath();
    ctx.moveTo(r * 0.14, -r * 0.44);
    ctx.lineTo(r * 0.14, r * 0.44);
    ctx.moveTo(-r * 0.42, -r * 0.44);
    ctx.lineTo(-r * 0.42, r * 0.44);
    ctx.stroke();

    // Lit upper-port perimeter edge
    ctx.strokeStyle = hullSpec;
    ctx.lineWidth = Math.max(1.15, r * 0.07);
    ctx.beginPath();
    ctx.moveTo(-r * 1.02, -r * 0.34);
    ctx.lineTo(-r * 0.56, -r * 0.44);
    ctx.lineTo(r * 0.52, -r * 0.46);
    ctx.lineTo(r * 1.04, -r * 0.24);
    ctx.lineTo(r * 1.04, r * 0.24);
    ctx.stroke();

    // Subtle metallic dorsal spine
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(0.95, r * 0.055);
    ctx.beginPath();
    ctx.moveTo(-r * 0.88, 0);
    ctx.lineTo(r * 0.22, 0);
    ctx.stroke();

    drawRivetDots(
      ctx,
      [
        [-r * 0.26, -r * 0.18],
        [-r * 0.26, r * 0.18],
        [r * 0.78, -r * 0.16],
        [r * 0.78, r * 0.16],
      ],
      Math.max(0.55, r * 0.032)
    );
    return extraGunTips;
  }

  if (shipId === 'aero_viper') {
    // Sleek stealth jet chassis with chiseled 2-tone faceted nose, metallic radome & twin tail fins
    ctx.fillStyle = STEEL_SHADOW;
    ctx.beginPath();
    ctx.moveTo(r * 1.48, 0);
    ctx.lineTo(r * 0.58, -r * 0.32);
    ctx.lineTo(-r * 0.54, -r * 0.38);
    ctx.lineTo(-r * 1.08, -r * 0.46);
    ctx.lineTo(-r * 0.88, 0);
    ctx.lineTo(-r * 1.08, r * 0.46);
    ctx.lineTo(-r * 0.54, r * 0.38);
    ctx.lineTo(r * 0.58, r * 0.32);
    ctx.closePath();
    ctx.fill();

    // Lit upper-port faceted half (-Y)
    ctx.fillStyle = hullLit;
    ctx.beginPath();
    ctx.moveTo(r * 1.42, 0);
    ctx.lineTo(r * 0.56, -r * 0.28);
    ctx.lineTo(-r * 0.52, -r * 0.34);
    ctx.lineTo(-r * 1.04, -r * 0.42);
    ctx.lineTo(-r * 0.86, 0);
    ctx.closePath();
    ctx.fill();

    // Shadowed lower-starboard faceted half (+Y)
    ctx.fillStyle = hullShadow;
    ctx.beginPath();
    ctx.moveTo(r * 1.42, 0);
    ctx.lineTo(r * 0.56, r * 0.28);
    ctx.lineTo(-r * 0.52, r * 0.34);
    ctx.lineTo(-r * 1.04, r * 0.42);
    ctx.lineTo(-r * 0.86, 0);
    ctx.closePath();
    ctx.fill();

    // Dark metallic stealth nose radome cone
    ctx.fillStyle = STEEL_DARK;
    ctx.beginPath();
    ctx.moveTo(r * 1.42, 0);
    ctx.lineTo(r * 0.96, -r * 0.14);
    ctx.lineTo(r * 0.96, r * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = STEEL_MID;
    ctx.beginPath();
    ctx.moveTo(r * 1.42, 0);
    ctx.lineTo(r * 0.96, -r * 0.14);
    ctx.lineTo(r * 0.96, 0);
    ctx.closePath();
    ctx.fill();

    // Recessed stealth intake scoops with metallic cowling lip
    for (const s of [-1, 1]) {
      ctx.fillStyle = VENT_RECESS;
      ctx.beginPath();
      ctx.moveTo(r * 0.46, s * r * 0.23);
      ctx.lineTo(r * 0.04, s * r * 0.32);
      ctx.lineTo(r * 0.04, s * r * 0.17);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = s < 0 ? STEEL_LIGHT : STEEL_MID;
      ctx.lineWidth = Math.max(0.7, r * 0.04);
      ctx.stroke();
    }

    // Twin angled canted tail stabilizers (shaded metallic fins)
    for (const s of [-1, 1]) {
      ctx.fillStyle = s < 0 ? hullSpec : hullDeep;
      ctx.beginPath();
      ctx.moveTo(-r * 0.36, s * r * 0.18);
      ctx.lineTo(-r * 0.98, s * r * 0.38);
      ctx.lineTo(-r * 1.02, s * r * 0.26);
      ctx.lineTo(-r * 0.48, s * r * 0.12);
      ctx.closePath();
      ctx.fill();
    }

    // Panel bulkhead seams
    ctx.strokeStyle = seamDark;
    ctx.lineWidth = Math.max(0.75, r * 0.044);
    ctx.beginPath();
    ctx.moveTo(r * 0.96, -r * 0.14);
    ctx.lineTo(r * 0.96, r * 0.14);
    ctx.moveTo(-r * 0.14, -r * 0.32);
    ctx.lineTo(-r * 0.14, r * 0.32);
    ctx.moveTo(-r * 0.56, -r * 0.34);
    ctx.lineTo(-r * 0.56, r * 0.34);
    ctx.stroke();

    // Lit port edge specular + sharp dorsal chine highlight
    ctx.strokeStyle = hullSpec;
    ctx.lineWidth = Math.max(1.1, r * 0.064);
    ctx.beginPath();
    ctx.moveTo(r * 1.42, 0);
    ctx.lineTo(r * 0.56, -r * 0.28);
    ctx.lineTo(-r * 0.52, -r * 0.34);
    ctx.lineTo(-r * 1.04, -r * 0.42);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.58)';
    ctx.lineWidth = Math.max(0.85, r * 0.05);
    ctx.beginPath();
    ctx.moveTo(-r * 0.78, 0);
    ctx.lineTo(r * 1.32, 0);
    ctx.stroke();
    return extraGunTips;
  }

  if (shipId === 'phantom_jet') {
    // Needle-lance hypersonic interceptor with metallic chin canards, 2-tone bevel & glowing rail coils
    for (const s of [-1, 1]) {
      ctx.fillStyle = STEEL_SHADOW;
      ctx.beginPath();
      ctx.moveTo(r * 0.98, s * r * 0.1);
      ctx.lineTo(r * 0.62, s * r * 0.52);
      ctx.lineTo(r * 0.46, s * r * 0.44);
      ctx.lineTo(r * 0.58, s * r * 0.14);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = s < 0 ? hullBase : hullDeep;
      ctx.beginPath();
      ctx.moveTo(r * 0.95, s * r * 0.12);
      ctx.lineTo(r * 0.62, s * r * 0.48);
      ctx.lineTo(r * 0.48, s * r * 0.42);
      ctx.lineTo(r * 0.6, s * r * 0.14);
      ctx.closePath();
      ctx.fill();
    }

    // Dark steel under-chassis
    ctx.fillStyle = STEEL_SHADOW;
    ctx.beginPath();
    ctx.moveTo(r * 1.54, 0);
    ctx.lineTo(r * 0.7, -r * 0.28);
    ctx.lineTo(-r * 0.6, -r * 0.34);
    ctx.lineTo(-r * 1.06, -r * 0.28);
    ctx.lineTo(-r * 0.9, 0);
    ctx.lineTo(-r * 1.06, r * 0.28);
    ctx.lineTo(-r * 0.6, r * 0.34);
    ctx.lineTo(r * 0.7, r * 0.28);
    ctx.closePath();
    ctx.fill();

    // Lit upper-port bevel (-Y)
    ctx.fillStyle = hullLit;
    ctx.beginPath();
    ctx.moveTo(r * 1.48, 0);
    ctx.lineTo(r * 0.68, -r * 0.24);
    ctx.lineTo(-r * 0.58, -r * 0.3);
    ctx.lineTo(-r * 1.02, -r * 0.24);
    ctx.lineTo(-r * 0.88, 0);
    ctx.closePath();
    ctx.fill();

    // Shadowed lower-starboard bevel (+Y)
    ctx.fillStyle = hullShadow;
    ctx.beginPath();
    ctx.moveTo(r * 1.48, 0);
    ctx.lineTo(r * 0.68, r * 0.24);
    ctx.lineTo(-r * 0.58, r * 0.3);
    ctx.lineTo(-r * 1.02, r * 0.24);
    ctx.lineTo(-r * 0.88, 0);
    ctx.closePath();
    ctx.fill();

    // Metallic railgun nose fork tip
    ctx.fillStyle = STEEL_MID;
    ctx.beginPath();
    ctx.moveTo(r * 1.48, 0);
    ctx.lineTo(r * 1.02, -r * 0.11);
    ctx.lineTo(r * 1.02, r * 0.11);
    ctx.closePath();
    ctx.fill();

    // Recessed electromagnetic rail-capacitor conduits
    for (const s of [-1, 1]) {
      ctx.fillStyle = VENT_RECESS;
      ctx.fillRect(r * 0.12, s > 0 ? r * 0.15 : -r * 0.24, r * 0.56, r * 0.09);
      ctx.fillStyle = rgba(colors.glow, 0.86);
      ctx.fillRect(r * 0.15, s > 0 ? r * 0.175 : -r * 0.215, r * 0.5, r * 0.04);
    }

    // Recessed turbine cooling intakes
    drawIntakeVent(ctx, -r * 0.44, -r * 0.25, r * 0.3, r * 0.1, 3);
    drawIntakeVent(ctx, -r * 0.44, r * 0.15, r * 0.3, r * 0.1, 3);

    // Panel seam lines
    ctx.strokeStyle = seamDark;
    ctx.lineWidth = Math.max(0.75, r * 0.045);
    ctx.beginPath();
    ctx.moveTo(r * 1.0, -r * 0.12);
    ctx.lineTo(r * 1.0, r * 0.12);
    ctx.moveTo(-r * 0.06, -r * 0.28);
    ctx.lineTo(-r * 0.06, r * 0.28);
    ctx.stroke();

    // Metallic specular edge & razor center spine
    ctx.strokeStyle = hullSpec;
    ctx.lineWidth = Math.max(1.05, r * 0.062);
    ctx.beginPath();
    ctx.moveTo(r * 1.48, 0);
    ctx.lineTo(r * 0.68, -r * 0.24);
    ctx.lineTo(-r * 0.58, -r * 0.3);
    ctx.lineTo(-r * 1.02, -r * 0.24);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = Math.max(0.9, r * 0.052);
    ctx.beginPath();
    ctx.moveTo(-r * 0.82, 0);
    ctx.lineTo(r * 1.38, 0);
    ctx.stroke();
    return extraGunTips;
  }

  if (shipId === 'astral_mothership') {
    // Mythic Dreadnought cruiser with twin beveled mandible prows, armored reactor deck & glowing core
    ctx.fillStyle = STEEL_SHADOW;
    ctx.beginPath();
    ctx.moveTo(r * 1.29, -r * 0.22);
    ctx.lineTo(r * 0.96, -r * 0.06);
    ctx.lineTo(r * 0.96, r * 0.06);
    ctx.lineTo(r * 1.29, r * 0.22);
    ctx.lineTo(r * 0.66, r * 0.52);
    ctx.lineTo(-r * 0.5, r * 0.56);
    ctx.lineTo(-r * 1.04, r * 0.35);
    ctx.lineTo(-r * 0.86, 0);
    ctx.lineTo(-r * 1.04, -r * 0.35);
    ctx.lineTo(-r * 0.5, -r * 0.56);
    ctx.lineTo(r * 0.66, -r * 0.52);
    ctx.closePath();
    ctx.fill();

    // Lit upper-port mandible & hull half (-Y)
    ctx.fillStyle = hullLit;
    ctx.beginPath();
    ctx.moveTo(r * 1.24, -r * 0.2);
    ctx.lineTo(r * 0.94, -r * 0.06);
    ctx.lineTo(r * 0.94, 0);
    ctx.lineTo(-r * 0.84, 0);
    ctx.lineTo(-r * 1.0, -r * 0.32);
    ctx.lineTo(-r * 0.48, -r * 0.52);
    ctx.lineTo(r * 0.64, -r * 0.48);
    ctx.closePath();
    ctx.fill();

    // Shadowed lower-starboard mandible & hull half (+Y)
    ctx.fillStyle = hullShadow;
    ctx.beginPath();
    ctx.moveTo(r * 0.94, 0);
    ctx.lineTo(r * 0.94, r * 0.06);
    ctx.lineTo(r * 1.24, r * 0.2);
    ctx.lineTo(r * 0.64, r * 0.48);
    ctx.lineTo(-r * 0.48, r * 0.52);
    ctx.lineTo(-r * 1.0, r * 0.32);
    ctx.lineTo(-r * 0.84, 0);
    ctx.closePath();
    ctx.fill();

    // Raised armored dorsal citadel plate
    ctx.fillStyle = hullBase;
    ctx.beginPath();
    ctx.moveTo(r * 0.68, -r * 0.31);
    ctx.lineTo(r * 0.68, r * 0.31);
    ctx.lineTo(-r * 0.66, r * 0.35);
    ctx.lineTo(-r * 0.66, -r * 0.35);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = hullLit;
    ctx.beginPath();
    ctx.moveTo(r * 0.68, -r * 0.31);
    ctx.lineTo(r * 0.68, 0);
    ctx.lineTo(-r * 0.66, 0);
    ctx.lineTo(-r * 0.66, -r * 0.35);
    ctx.closePath();
    ctx.fill();

    // Recessed reactor housing & pulsing central energy core
    const corePulse = 0.72 + 0.28 * Math.sin(time * 6.5);
    ctx.fillStyle = VENT_RECESS;
    ctx.beginPath();
    ctx.arc(-r * 0.42, 0, r * 0.21, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = STEEL_LIGHT;
    ctx.lineWidth = Math.max(0.85, r * 0.05);
    ctx.stroke();

    ctx.fillStyle = rgba(colors.glow, corePulse);
    ctx.beginPath();
    ctx.arc(-r * 0.42, 0, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-r * 0.42, 0, r * 0.07, 0, Math.PI * 2);
    ctx.fill();

    // Mandible tip energy emitter accents
    ctx.fillStyle = rgba(colors.glow, 0.85);
    ctx.fillRect(r * 0.98, -r * 0.2, r * 0.18, r * 0.055);
    ctx.fillRect(r * 0.98, r * 0.145, r * 0.18, r * 0.055);

    // Side mechanical cooling vents
    drawIntakeVent(ctx, -r * 0.22, -r * 0.45, r * 0.38, r * 0.11, 4);
    drawIntakeVent(ctx, -r * 0.22, r * 0.34, r * 0.38, r * 0.11, 4);

    // Armored seam lines & ornate metallic port trim
    ctx.strokeStyle = seamDark;
    ctx.lineWidth = Math.max(0.85, r * 0.05);
    ctx.beginPath();
    ctx.moveTo(r * 0.68, -r * 0.31);
    ctx.lineTo(-r * 0.66, -r * 0.35);
    ctx.moveTo(r * 0.68, r * 0.31);
    ctx.lineTo(-r * 0.66, r * 0.35);
    ctx.moveTo(-r * 0.12, -r * 0.34);
    ctx.lineTo(-r * 0.12, r * 0.34);
    ctx.stroke();

    ctx.strokeStyle = hullSpec;
    ctx.lineWidth = Math.max(1.15, r * 0.068);
    ctx.beginPath();
    ctx.moveTo(-r * 1.0, -r * 0.32);
    ctx.lineTo(-r * 0.48, -r * 0.52);
    ctx.lineTo(r * 0.64, -r * 0.48);
    ctx.lineTo(r * 1.24, -r * 0.2);
    ctx.stroke();
    return extraGunTips;
  }

  // Default: 'star_dart' — Sleek metallic starfighter fuselage with 2-tone bevel, intake cheeks & radome
  ctx.fillStyle = STEEL_SHADOW;
  ctx.beginPath();
  ctx.moveTo(r * 1.38, 0);
  ctx.lineTo(r * 0.54, -r * 0.34);
  ctx.lineTo(-r * 0.44, -r * 0.4);
  ctx.lineTo(-r * 0.96, -r * 0.3);
  ctx.lineTo(-r * 0.82, 0);
  ctx.lineTo(-r * 0.96, r * 0.3);
  ctx.lineTo(-r * 0.44, r * 0.4);
  ctx.lineTo(r * 0.54, r * 0.34);
  ctx.closePath();
  ctx.fill();

  // Lit upper-port armor plate (-Y)
  ctx.fillStyle = hullLit;
  ctx.beginPath();
  ctx.moveTo(r * 1.32, 0);
  ctx.lineTo(r * 0.52, -r * 0.3);
  ctx.lineTo(-r * 0.42, -r * 0.36);
  ctx.lineTo(-r * 0.92, -r * 0.26);
  ctx.lineTo(-r * 0.8, 0);
  ctx.closePath();
  ctx.fill();

  // Shadowed lower-starboard armor plate (+Y)
  ctx.fillStyle = hullShadow;
  ctx.beginPath();
  ctx.moveTo(r * 1.32, 0);
  ctx.lineTo(r * 0.52, r * 0.3);
  ctx.lineTo(-r * 0.42, r * 0.36);
  ctx.lineTo(-r * 0.92, r * 0.26);
  ctx.lineTo(-r * 0.8, 0);
  ctx.closePath();
  ctx.fill();

  // Metallic nose sensor cone
  ctx.fillStyle = STEEL_DARK;
  ctx.beginPath();
  ctx.moveTo(r * 1.32, 0);
  ctx.lineTo(r * 0.88, -r * 0.14);
  ctx.lineTo(r * 0.88, r * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = STEEL_LIGHT;
  ctx.beginPath();
  ctx.moveTo(r * 1.32, 0);
  ctx.lineTo(r * 0.88, -r * 0.14);
  ctx.lineTo(r * 0.88, 0);
  ctx.closePath();
  ctx.fill();

  // Recessed twin side intake vents
  drawIntakeVent(ctx, -r * 0.14, -r * 0.31, r * 0.34, r * 0.11, 3);
  drawIntakeVent(ctx, -r * 0.14, r * 0.2, r * 0.34, r * 0.11, 3);

  // Transverse armor panel seams
  ctx.strokeStyle = seamDark;
  ctx.lineWidth = Math.max(0.75, r * 0.045);
  ctx.beginPath();
  ctx.moveTo(r * 0.88, -r * 0.14);
  ctx.lineTo(r * 0.88, r * 0.14);
  ctx.moveTo(-r * 0.24, -r * 0.34);
  ctx.lineTo(-r * 0.24, r * 0.34);
  ctx.moveTo(-r * 0.58, -r * 0.32);
  ctx.lineTo(-r * 0.58, r * 0.32);
  ctx.stroke();

  // Specular metallic port bevel & dorsal spine ridge
  ctx.strokeStyle = hullSpec;
  ctx.lineWidth = Math.max(1.1, r * 0.065);
  ctx.beginPath();
  ctx.moveTo(r * 1.32, 0);
  ctx.lineTo(r * 0.52, -r * 0.3);
  ctx.lineTo(-r * 0.42, -r * 0.36);
  ctx.lineTo(-r * 0.92, -r * 0.26);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.52)';
  ctx.lineWidth = Math.max(0.9, r * 0.052);
  ctx.beginPath();
  ctx.moveTo(-r * 0.72, 0);
  ctx.lineTo(r * 1.18, 0);
  ctx.stroke();

  return extraGunTips;
}

function drawRoundedRect(ctx, x, y, w, h, rad) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, rad);
    return;
  }
  const rr = Math.min(rad, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

/* =========================================================
   7. DETAILED SHADED ARMORED CANOPY GLASS + STRUTS
   ========================================================= */
function drawCockpit(ctx, shipId, colors, time, r) {
  const glass = colors.cockpit;
  const glassDeep = shadeHex(glass, 0.32);
  const glassMid = shadeHex(glass, 0.64);

  if (shipId === 'solaris_apex') {
    // Solar Striker sculpted golden-framed teardrop prism canopy with radiant crown crest
    ctx.fillStyle = STEEL_SHADOW;
    ctx.beginPath();
    ctx.moveTo(r * 0.86, 0);
    ctx.lineTo(r * 0.32, -r * 0.23);
    ctx.lineTo(-r * 0.1, -r * 0.16);
    ctx.lineTo(-r * 0.18, 0);
    ctx.lineTo(-r * 0.1, r * 0.16);
    ctx.lineTo(r * 0.32, r * 0.23);
    ctx.closePath();
    ctx.fill();

    // Lit golden metallic bezel collar
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = Math.max(0.85, r * 0.048);
    ctx.stroke();

    // Deep amber-tinted base canopy glass
    ctx.fillStyle = glassDeep;
    ctx.beginPath();
    ctx.moveTo(r * 0.77, 0);
    ctx.lineTo(r * 0.32, -r * 0.17);
    ctx.lineTo(-r * 0.08, 0);
    ctx.lineTo(r * 0.32, r * 0.17);
    ctx.closePath();
    ctx.fill();

    // Mid radiant prism facet
    ctx.fillStyle = glassMid;
    ctx.beginPath();
    ctx.moveTo(r * 0.74, 0);
    ctx.lineTo(r * 0.32, -r * 0.15);
    ctx.lineTo(-r * 0.02, 0);
    ctx.lineTo(r * 0.32, r * 0.09);
    ctx.closePath();
    ctx.fill();

    // Upper-port sunlit facet
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.moveTo(r * 0.72, 0);
    ctx.lineTo(r * 0.32, -r * 0.14);
    ctx.lineTo(r * 0.02, 0);
    ctx.lineTo(r * 0.32, r * 0.02);
    ctx.closePath();
    ctx.fill();

    // Twin armored gold-trimmed canopy ribs
    ctx.strokeStyle = STEEL_DARK;
    ctx.lineWidth = Math.max(0.95, r * 0.052);
    ctx.beginPath();
    ctx.moveTo(r * 0.44, -r * 0.145);
    ctx.lineTo(r * 0.38, r * 0.145);
    ctx.moveTo(r * 0.18, -r * 0.12);
    ctx.lineTo(r * 0.14, r * 0.12);
    ctx.stroke();

    // Brilliant curved specular gleam
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.lineWidth = Math.max(1.0, r * 0.058);
    ctx.beginPath();
    ctx.moveTo(r * 0.62, -r * 0.035);
    ctx.quadraticCurveTo(r * 0.4, -r * 0.1, r * 0.18, -r * 0.075);
    ctx.stroke();
    return;
  }

  if (shipId === 'chronos_sovereign') {
    // Relic Super-Fighter angular sovereign diamond bridge canopy with imperial gold mullions
    ctx.fillStyle = STEEL_SHADOW;
    ctx.beginPath();
    ctx.moveTo(r * 0.88, 0);
    ctx.lineTo(r * 0.42, -r * 0.24);
    ctx.lineTo(r * 0.02, -r * 0.21);
    ctx.lineTo(-r * 0.14, 0);
    ctx.lineTo(r * 0.02, r * 0.21);
    ctx.lineTo(r * 0.42, r * 0.24);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgba(colors.glow, 0.85);
    ctx.lineWidth = Math.max(0.85, r * 0.048);
    ctx.stroke();

    // Deep tinted crystalline visor
    ctx.fillStyle = glassDeep;
    ctx.beginPath();
    ctx.moveTo(r * 0.78, 0);
    ctx.lineTo(r * 0.4, -r * 0.18);
    ctx.lineTo(r * 0.05, -r * 0.15);
    ctx.lineTo(-r * 0.06, 0);
    ctx.lineTo(r * 0.05, r * 0.15);
    ctx.lineTo(r * 0.4, r * 0.18);
    ctx.closePath();
    ctx.fill();

    // Mid-tone crown glass facet
    ctx.fillStyle = glassMid;
    ctx.beginPath();
    ctx.moveTo(r * 0.74, 0);
    ctx.lineTo(r * 0.39, -r * 0.16);
    ctx.lineTo(r * 0.07, -r * 0.12);
    ctx.lineTo(-r * 0.02, 0);
    ctx.lineTo(r * 0.35, r * 0.08);
    ctx.closePath();
    ctx.fill();

    // Lit upper-port jewel facet
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.moveTo(r * 0.72, 0);
    ctx.lineTo(r * 0.38, -r * 0.145);
    ctx.lineTo(r * 0.08, -r * 0.1);
    ctx.lineTo(r * 0.02, 0);
    ctx.closePath();
    ctx.fill();

    // Sovereign golden-steel diamond mullion frame
    ctx.strokeStyle = STEEL_DARK;
    ctx.lineWidth = Math.max(1.0, r * 0.054);
    ctx.beginPath();
    ctx.moveTo(r * 0.4, -r * 0.18);
    ctx.lineTo(r * 0.32, 0);
    ctx.lineTo(r * 0.4, r * 0.18);
    ctx.moveTo(r * 0.32, 0);
    ctx.lineTo(-r * 0.06, 0);
    ctx.stroke();

    // Crisp specular edge highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.lineWidth = Math.max(1.0, r * 0.058);
    ctx.beginPath();
    ctx.moveTo(r * 0.64, -r * 0.04);
    ctx.lineTo(r * 0.38, -r * 0.12);
    ctx.lineTo(r * 0.15, -r * 0.085);
    ctx.stroke();
    return;
  }

  if (shipId === 'saucer_x9' || shipId === 'astral_mothership') {
    // Armored UFO / Dreadnought Energy Dome with geodesic metallic frame struts & curved glass reflection
    const cx = shipId === 'astral_mothership' ? r * 0.18 : 0;
    const domeR = shipId === 'astral_mothership' ? r * 0.3 : r * 0.39;

    // Outer dark titanium mounting collar
    ctx.fillStyle = STEEL_SHADOW;
    ctx.beginPath();
    ctx.arc(cx, 0, domeR + r * 0.075, 0, Math.PI * 2);
    ctx.fill();

    // Metallic bevel collar ring
    ctx.strokeStyle = STEEL_LIGHT;
    ctx.lineWidth = Math.max(0.9, r * 0.048);
    ctx.beginPath();
    ctx.arc(cx, 0, domeR + r * 0.04, Math.PI * 0.85, Math.PI * 2.05);
    ctx.stroke();

    // Deep tinted interior dome glass
    ctx.fillStyle = glassDeep;
    ctx.beginPath();
    ctx.arc(cx, 0, domeR, 0, Math.PI * 2);
    ctx.fill();

    // Mid-tone curved glass refraction
    ctx.fillStyle = glassMid;
    ctx.beginPath();
    ctx.arc(cx - domeR * 0.06, -domeR * 0.07, domeR * 0.84, 0, Math.PI * 2);
    ctx.fill();

    // Upper-port illuminated tint
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.arc(cx - domeR * 0.12, -domeR * 0.14, domeR * 0.56, 0, Math.PI * 2);
    ctx.fill();

    // Armored metallic canopy divider struts across dome
    ctx.strokeStyle = STEEL_DARK;
    ctx.lineWidth = Math.max(1.0, r * 0.052);
    ctx.beginPath();
    ctx.moveTo(cx - domeR, 0);
    ctx.lineTo(cx + domeR, 0);
    ctx.moveTo(cx, -domeR);
    ctx.lineTo(cx, domeR);
    ctx.stroke();

    // Crisp curved glass specular arc highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = Math.max(1.1, domeR * 0.16);
    ctx.beginPath();
    ctx.arc(cx, 0, domeR * 0.68, -Math.PI * 0.84, -Math.PI * 0.24);
    ctx.stroke();

    // Secondary lower-starboard rim bounce reflection
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = Math.max(0.65, domeR * 0.08);
    ctx.beginPath();
    ctx.arc(cx, 0, domeR * 0.78, Math.PI * 0.18, Math.PI * 0.55);
    ctx.stroke();
    return;
  }

  if (shipId === 'sky_fortress') {
    // Broad armored gunship bridge viewport with recessed steel frame & twin mullion struts
    ctx.fillStyle = STEEL_SHADOW;
    drawRoundedRect(ctx, r * 0.22, -r * 0.27, r * 0.52, r * 0.54, r * 0.11);
    ctx.fill();

    ctx.strokeStyle = STEEL_LIGHT;
    ctx.lineWidth = Math.max(0.8, r * 0.045);
    ctx.stroke();

    // Deep tinted armored glass
    ctx.fillStyle = glassDeep;
    drawRoundedRect(ctx, r * 0.27, -r * 0.22, r * 0.42, r * 0.44, r * 0.08);
    ctx.fill();

    // Mid-lit glass
    ctx.fillStyle = glassMid;
    drawRoundedRect(ctx, r * 0.29, -r * 0.2, r * 0.37, r * 0.34, r * 0.06);
    ctx.fill();

    // Bright upper-port glass pane
    ctx.fillStyle = glass;
    drawRoundedRect(ctx, r * 0.31, -r * 0.19, r * 0.33, r * 0.16, r * 0.04);
    ctx.fill();

    // Crisp curved glass specular glint
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillRect(r * 0.35, -r * 0.165, r * 0.23, r * 0.065);

    // Armored cockpit frame mullion bars (centerline + cross-bow)
    ctx.strokeStyle = STEEL_DARK;
    ctx.lineWidth = Math.max(1.15, r * 0.065);
    ctx.beginPath();
    ctx.moveTo(r * 0.25, 0);
    ctx.lineTo(r * 0.71, 0);
    ctx.moveTo(r * 0.46, -r * 0.23);
    ctx.lineTo(r * 0.46, r * 0.23);
    ctx.stroke();

    ctx.strokeStyle = STEEL_LIGHT;
    ctx.lineWidth = Math.max(0.55, r * 0.028);
    ctx.beginPath();
    ctx.moveTo(r * 0.27, -r * 0.02);
    ctx.lineTo(r * 0.69, -r * 0.02);
    ctx.stroke();
    return;
  }

  if (shipId === 'phantom_jet') {
    // Sharp faceted hypersonic visor canopy with armored frame & canopy bow strut
    ctx.fillStyle = STEEL_SHADOW;
    ctx.beginPath();
    ctx.moveTo(r * 0.94, 0);
    ctx.lineTo(r * 0.3, -r * 0.22);
    ctx.lineTo(-r * 0.08, 0);
    ctx.lineTo(r * 0.3, r * 0.22);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = STEEL_MID;
    ctx.lineWidth = Math.max(0.8, r * 0.042);
    ctx.stroke();

    // Deep tinted base glass
    ctx.fillStyle = glassDeep;
    ctx.beginPath();
    ctx.moveTo(r * 0.84, 0);
    ctx.lineTo(r * 0.31, -r * 0.16);
    ctx.lineTo(0, 0);
    ctx.lineTo(r * 0.31, r * 0.16);
    ctx.closePath();
    ctx.fill();

    // Lit upper-port glass facet
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.moveTo(r * 0.82, 0);
    ctx.lineTo(r * 0.31, -r * 0.145);
    ctx.lineTo(r * 0.04, 0);
    ctx.lineTo(r * 0.31, r * 0.03);
    ctx.closePath();
    ctx.fill();

    // Armored canopy bow divider strut
    ctx.strokeStyle = STEEL_DARK;
    ctx.lineWidth = Math.max(1.0, r * 0.055);
    ctx.beginPath();
    ctx.moveTo(r * 0.44, -r * 0.14);
    ctx.lineTo(r * 0.39, r * 0.14);
    ctx.stroke();

    // Curved specular streak along upper visor
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = Math.max(1.0, r * 0.06);
    ctx.beginPath();
    ctx.moveTo(r * 0.68, -r * 0.035);
    ctx.quadraticCurveTo(r * 0.46, -r * 0.095, r * 0.26, -r * 0.085);
    ctx.stroke();
    return;
  }

  // Fighter teardrop bubble canopy (star_dart & aero_viper) with armored collar & divider bow strut
  const cx = shipId === 'aero_viper' ? r * 0.42 : r * 0.28;
  const rx = shipId === 'aero_viper' ? r * 0.38 : r * 0.36;
  const ry = shipId === 'aero_viper' ? r * 0.155 : r * 0.17;

  // Armored dark titanium frame bezel
  ctx.fillStyle = STEEL_SHADOW;
  ctx.beginPath();
  ctx.ellipse(cx, 0, rx + r * 0.06, ry + r * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle lit metallic frame bevel
  ctx.strokeStyle = STEEL_LIGHT;
  ctx.lineWidth = Math.max(0.75, r * 0.04);
  ctx.beginPath();
  ctx.ellipse(cx, 0, rx + r * 0.035, ry + r * 0.03, 0, Math.PI * 1.0, Math.PI * 2.0);
  ctx.stroke();

  // Deep tinted shadow glass
  ctx.fillStyle = glassDeep;
  ctx.beginPath();
  ctx.ellipse(cx, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mid-tone glass body
  ctx.fillStyle = glassMid;
  ctx.beginPath();
  ctx.ellipse(cx + rx * 0.03, -ry * 0.1, rx * 0.88, ry * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lit upper-port canopy glass highlight
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(cx + rx * 0.06, -ry * 0.22, rx * 0.72, ry * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Curved glass specular reflection arc
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = Math.max(1.0, ry * 0.28);
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.35, -ry * 0.34);
  ctx.quadraticCurveTo(cx + rx * 0.12, -ry * 0.56, cx + rx * 0.52, -ry * 0.26);
  ctx.stroke();

  // Armored canopy divider bow strut
  ctx.strokeStyle = STEEL_DARK;
  ctx.lineWidth = Math.max(1.05, r * 0.058);
  ctx.beginPath();
  ctx.moveTo(cx + rx * 0.16, -ry * 1.02);
  ctx.quadraticCurveTo(cx + rx * 0.04, 0, cx + rx * 0.16, ry * 1.02);
  ctx.stroke();

  ctx.strokeStyle = STEEL_LIGHT;
  ctx.lineWidth = Math.max(0.5, r * 0.025);
  ctx.beginPath();
  ctx.moveTo(cx + rx * 0.19, -ry * 0.85);
  ctx.quadraticCurveTo(cx + rx * 0.08, -ry * 0.25, cx + rx * 0.14, ry * 0.2);
  ctx.stroke();
}

/* =========================================================
   8. BATTLE DAMAGE, NITRO SLIPSTREAM, SOVEREIGN AURA & SHIELD
   ========================================================= */
function drawBattleDamage(ctx, r, time, hpRatio) {
  const severity = Math.min(1, Math.max(0, (0.38 - hpRatio) / 0.38));

  // Subtle dark charred scorch marks on armor plates
  ctx.fillStyle = rgba('#05070e', 0.38 + 0.22 * severity);
  ctx.beginPath();
  ctx.ellipse(-r * 0.26, -r * 0.22, r * 0.22, r * 0.12, -0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(r * 0.12, r * 0.24, r * 0.18, r * 0.1, 0.35, 0, Math.PI * 2);
  ctx.fill();

  // Jagged dark hull scorch cracks with hot amber inner fracture glow
  ctx.strokeStyle = 'rgba(251, 146, 60, 0.55)';
  ctx.lineWidth = Math.max(1.1, r * 0.068);
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, -r * 0.14);
  ctx.lineTo(-r * 0.25, -r * 0.26);
  ctx.lineTo(-r * 0.12, -r * 0.18);
  ctx.moveTo(r * 0.02, r * 0.18);
  ctx.lineTo(r * 0.16, r * 0.26);
  ctx.lineTo(r * 0.26, r * 0.19);
  ctx.stroke();

  ctx.strokeStyle = '#05070e';
  ctx.lineWidth = Math.max(0.75, r * 0.042);
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, -r * 0.14);
  ctx.lineTo(-r * 0.25, -r * 0.26);
  ctx.lineTo(-r * 0.12, -r * 0.18);
  ctx.moveTo(-r * 0.25, -r * 0.26);
  ctx.lineTo(-r * 0.2, -r * 0.36);
  ctx.moveTo(r * 0.02, r * 0.18);
  ctx.lineTo(r * 0.16, r * 0.26);
  ctx.lineTo(r * 0.26, r * 0.19);
  ctx.stroke();

  // Flickering amber hull warning strobe
  const strobeWave = Math.sin(time * (18 + severity * 10)) * Math.cos(time * 7.3);
  const strobeOn = strobeWave > 0.12;
  const sx = -r * 0.48;
  const sy = 0;

  if (strobeOn) {
    ctx.fillStyle = rgba('#f59e0b', 0.38 + 0.22 * severity);
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(180, 83, 9, 0.55)';
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.065, 0, Math.PI * 2);
    ctx.fill();
  }

  // Occasional micro-spark arc when critically damaged (< 22% HP)
  if (hpRatio < 0.22 && Math.sin(time * 41) > 0.72) {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
    ctx.lineWidth = Math.max(0.75, r * 0.045);
    ctx.beginPath();
    ctx.moveTo(-r * 0.25, -r * 0.26);
    ctx.lineTo(-r * 0.36, -r * 0.44);
    ctx.lineTo(-r * 0.28, -r * 0.54);
    ctx.stroke();
  }
}

function drawNitroSlipstream(ctx, colors, time, r) {
  const pulse = 0.78 + 0.22 * Math.sin(time * 28);
  const phase = (time * 9) % 1;

  // 1. Forward supersonic Mach bow shockwave cone wrapping the nose
  ctx.strokeStyle = rgba(colors.glow, 0.34 * pulse);
  ctx.lineWidth = Math.max(2.2, r * 0.18);
  ctx.beginPath();
  ctx.moveTo(-r * 0.25, -r * 1.44);
  ctx.quadraticCurveTo(r * 1.42, -r * 0.88, r * 1.66, 0);
  ctx.quadraticCurveTo(r * 1.42, r * 0.88, -r * 0.25, r * 1.44);
  ctx.stroke();

  ctx.strokeStyle = rgba('#ffffff', 0.76 * pulse);
  ctx.lineWidth = Math.max(1.0, r * 0.055);
  ctx.beginPath();
  ctx.moveTo(r * 0.06, -r * 1.28);
  ctx.quadraticCurveTo(r * 1.38, -r * 0.74, r * 1.62, 0);
  ctx.quadraticCurveTo(r * 1.38, r * 0.74, r * 0.06, r * 1.28);
  ctx.stroke();

  // 2. Wing-edge high-velocity sonic slipstream arcs & trailing plasma contrails
  for (const s of [-1, 1]) {
    const streakOffset = phase * r * 0.45;
    ctx.strokeStyle = rgba(colors.glow, 0.64 * pulse);
    ctx.lineWidth = Math.max(1.1, r * 0.068);
    ctx.beginPath();
    ctx.moveTo(r * 0.34 - streakOffset * 0.4, s * r * 1.02);
    ctx.quadraticCurveTo(-r * 0.46, s * r * 1.22, -r * 1.72 - streakOffset, s * r * 1.12);
    ctx.stroke();

    ctx.strokeStyle = rgba('#fef08a', 0.84 * pulse);
    ctx.lineWidth = Math.max(0.75, r * 0.04);
    ctx.beginPath();
    ctx.moveTo(r * 0.08, s * r * 1.16);
    ctx.lineTo(-r * 1.48 - streakOffset * 0.7, s * r * 1.2);
    ctx.stroke();

    // Inner fuselage slipstream speed line
    ctx.strokeStyle = rgba('#ffffff', 0.52 * pulse);
    ctx.lineWidth = Math.max(0.65, r * 0.032);
    ctx.beginPath();
    ctx.moveTo(r * 0.88 - streakOffset * 0.6, s * r * 0.56);
    ctx.lineTo(-r * 0.84 - streakOffset, s * r * 0.68);
    ctx.stroke();
  }
}

function drawSovereignAura(ctx, time, r) {
  const outerR = r * 1.72;
  const innerR = r * 1.42;
  const rotA = time * 0.92;
  const rotB = -time * 1.35;
  const pulse = 0.8 + 0.2 * Math.sin(time * 4.8);

  // 1. Soft radiant golden halo ring (zero blur)
  ctx.strokeStyle = rgba('#f59e0b', 0.16 * pulse);
  ctx.lineWidth = r * 0.34;
  ctx.beginPath();
  ctx.arc(0, 0, outerR * 0.96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = rgba('#fbbf24', 0.06 * pulse);
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.fill();

  // 2. Rotating dual-interlaced golden royal squares (8-point geometric crown star)
  for (let sq = 0; sq < 2; sq++) {
    const baseA = rotA + (sq * Math.PI) / 4;
    ctx.strokeStyle = sq === 0 ? rgba('#fde047', 0.74 * pulse) : rgba('#f59e0b', 0.56 * pulse);
    ctx.lineWidth = Math.max(1.05, r * 0.058);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = baseA + (i * Math.PI) / 2;
      const vx = Math.cos(a) * outerR;
      const vy = Math.sin(a) * outerR;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // 3. Counter-rotating segmented imperial crown arcs
  ctx.strokeStyle = rgba('#fef08a', 0.82 * pulse);
  ctx.lineWidth = Math.max(1.15, r * 0.064);
  for (let i = 0; i < 4; i++) {
    const a0 = rotB + (i * Math.PI) / 2 + 0.18;
    const a1 = a0 + Math.PI / 2 - 0.36;
    ctx.beginPath();
    ctx.arc(0, 0, innerR, a0, a1);
    ctx.stroke();
  }

  // 4. Eight gleaming sovereign crown diamond nodes around the perimeter
  for (let i = 0; i < 8; i++) {
    const a = rotA + (i * Math.PI) / 4;
    const nx = Math.cos(a) * outerR;
    const ny = Math.sin(a) * outerR;
    const isMajor = i % 2 === 0;
    const dSize = r * (isMajor ? 0.135 : 0.09);

    ctx.fillStyle = rgba('#fbbf24', 0.42 * pulse);
    ctx.beginPath();
    ctx.arc(nx, ny, dSize * 1.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isMajor ? '#ffffff' : '#fef08a';
    ctx.beginPath();
    ctx.moveTo(nx + Math.cos(a) * dSize, ny + Math.sin(a) * dSize);
    ctx.lineTo(nx + Math.cos(a + Math.PI / 2) * dSize * 0.65, ny + Math.sin(a + Math.PI / 2) * dSize * 0.65);
    ctx.lineTo(nx - Math.cos(a) * dSize, ny - Math.sin(a) * dSize);
    ctx.lineTo(nx - Math.cos(a + Math.PI / 2) * dSize * 0.65, ny - Math.sin(a + Math.PI / 2) * dSize * 0.65);
    ctx.closePath();
    ctx.fill();
  }
}

function drawShieldRing(ctx, colors, time, r) {
  const shieldR = r * 1.48;
  const rot = time * 0.75;
  const pulse = 0.75 + 0.25 * Math.sin(time * 5.5);
  const shieldColor = colors.glow || '#38bdf8';

  // Soft outer aura ring
  ctx.strokeStyle = rgba(shieldColor, 0.16 * pulse);
  ctx.lineWidth = r * 0.24;
  ctx.beginPath();
  ctx.arc(0, 0, shieldR, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle tinted energy dome fill
  ctx.fillStyle = rgba(shieldColor, 0.07 * pulse);
  ctx.beginPath();
  ctx.arc(0, 0, shieldR, 0, Math.PI * 2);
  ctx.fill();

  // Rotating hexagonal shield lattice
  ctx.strokeStyle = rgba(shieldColor, 0.62 * pulse);
  ctx.lineWidth = Math.max(1.2, r * 0.075);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = rot + (i * Math.PI) / 3;
    const vx = Math.cos(a) * shieldR;
    const vy = Math.sin(a) * shieldR;
    if (i === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  ctx.stroke();

  // Crisp white inner energy rim arc
  ctx.strokeStyle = rgba('#ffffff', 0.45 * pulse);
  ctx.lineWidth = Math.max(0.85, r * 0.045);
  ctx.beginPath();
  ctx.arc(0, 0, shieldR * 0.94, rot, rot + Math.PI * 1.35);
  ctx.stroke();

  // Glowing hex vertex nodes
  ctx.fillStyle = rgba('#ffffff', 0.72 * pulse);
  for (let i = 0; i < 6; i++) {
    const a = rot + (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * shieldR, Math.sin(a) * shieldR, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* =========================================================
   9. MAIN EXPORTED RENDERER (Zero blur, 120 FPS mobile-safe)
   ========================================================= */
export function drawShipDetailed(ctx, shipId, custom, time = 0, radius = 16, opts = {}) {
  const ship = SHIP_BY_ID.get(shipId) || SHIPS[0];
  const wingStyle = VALID_WING_IDS.has(custom?.wingStyle)
    ? custom.wingStyle
    : ship.defaultWing;
  const rawColors = custom?.colors || {};
  const colors = {
    hull: rawColors.hull || ship.defaultColors.hull,
    wings: rawColors.wings || ship.defaultColors.wings,
    cockpit: rawColors.cockpit || ship.defaultColors.cockpit,
    glow: rawColors.glow || ship.defaultColors.glow,
  };

  const r = radius;
  const nitroActive = Boolean(opts.nitroActive);
  const boostScale = nitroActive ? 2.08 : opts.boost || opts.dashing ? 1.52 : 1.0;
  const muzzleIntensity =
    typeof opts.muzzleFlash === 'number'
      ? Math.max(0, Math.min(1, opts.muzzleFlash))
      : opts.muzzleFlash
        ? 1
        : 0;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 0. Optional Galactic Sovereign Golden Geometric Crown Aura
  if (opts.sovereignAura) {
    drawSovereignAura(ctx, time, r);
  }

  // 1. Subtle layered under-glow aura (restrained so metallic armor reads crisply)
  const auraPulse = 0.86 + 0.14 * Math.sin(time * 5);
  ctx.fillStyle = rgba(colors.glow, (nitroActive ? 0.15 : 0.09) * auraPulse);
  ctx.beginPath();
  ctx.arc(0, 0, r * (nitroActive ? 1.48 : 1.34), 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = rgba(colors.glow, (nitroActive ? 0.11 : 0.06) * auraPulse);
  ctx.beginPath();
  ctx.arc(-r * 0.2, 0, r * 0.96, 0, Math.PI * 2);
  ctx.fill();

  // 2. Mechanical engine housings, nozzle bells & realistic plasma exhaust
  drawThrusters(ctx, ship.id, wingStyle, colors, time, r, boostScale, nitroActive);

  // 3. 2-Tone beveled metallic wings + mounted gun barrel pods
  const gunTips = drawWings(ctx, wingStyle, colors, time, r);

  // 4. 2-Tone beveled metallic fuselage + recessed intake vents
  const extraGunTips = drawFuselage(ctx, ship.id, colors, time, r);

  // 5. Shaded armored canopy glass with curved specular highlight & divider struts
  drawCockpit(ctx, ship.id, colors, time, r);

  // 5b. Blazing supersonic wing-edge slipstream & Mach bow cone during Hold-to-Nitro
  if (nitroActive) {
    drawNitroSlipstream(ctx, colors, time, r);
  }

  // 6. Crisp muzzle flash bursts directly at every mounted gun barrel tip
  if (muzzleIntensity > 0) {
    for (let i = 0; i < gunTips.length; i++) {
      const [gx, gy] = gunTips[i];
      drawMuzzleFlash(ctx, gx, gy, r, colors.glow, muzzleIntensity, time, i);
    }
    for (let i = 0; i < extraGunTips.length; i++) {
      const [gx, gy] = extraGunTips[i];
      drawMuzzleFlash(ctx, gx, gy, r * 0.9, colors.glow, muzzleIntensity, time, i + 10);
    }
  }

  // 7. Battle damage scorch cracks & flickering amber warning strobe below 38% HP
  if (opts.hpRatio !== undefined && opts.hpRatio < 0.38) {
    drawBattleDamage(ctx, r, time, opts.hpRatio);
  }

  // 8. Hit flash white impact overlay
  if (opts.hitFlash) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
    ctx.beginPath();
    ctx.ellipse(r * 0.06, 0, r * 1.18, r * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.ellipse(r * 0.1, 0, r * 0.72, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 9. Optional hexagonal energy shield lattice
  if (opts.hasShield) {
    drawShieldRing(ctx, colors, time, r);
  }

  ctx.restore();
}
