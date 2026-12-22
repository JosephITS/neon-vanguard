// Neon Vanguard v2 — Ship Catalog, Customization & Zero-ShadowBlur Vector Renderer

/* =========================================================
   1. WING STYLES & COLOR CUSTOMIZATION PALETTES
   ========================================================= */
export const WING_STYLES = [
  {
    id: 'swept',
    name: 'Swept Ace',
    desc: 'Balanced twin swept fighter wings with winglets',
  },
  {
    id: 'delta',
    name: 'Stealth Delta',
    desc: 'Razor-sharp wide stealth delta wings',
  },
  {
    id: 'forward',
    name: 'Forward-Swept',
    desc: 'Aggressive forward-cant interceptor wings',
  },
  {
    id: 'xwing',
    name: 'Quad Strike',
    desc: 'Split quad-foil S-wings with cannon pods',
  },
  {
    id: 'saucer',
    name: 'Halo Ring',
    desc: 'Orbital UFO energy ring with rotating beacons',
  },
  {
    id: 'vtol',
    name: 'Heavy VTOL',
    desc: 'Armored gunship wings with twin spinning rotors',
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
   2. SHIP CATALOG (Backwards-compatible IDs + v2 upgrades)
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
    weaponName: 'Twin Pulse Blasters',
    passive: '+12% XP gain from all shards',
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
    xpMult: 1.12,
    startDrones: 0,
    weaponType: 'pulse',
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
    weaponName: 'Vulcan Autocannon',
    passive: '+20% speed & rapid Afterburner dash',
    cost: 160,
    milestoneText: 'Or reach Wave 3 in any run',
    hp: 94,
    speed: 290,
    fireRate: 6.5,
    damage: 15,
    projSpeed: 700,
    projCount: 1,
    spread: 0.055,
    pierce: 1,
    splash: 0,
    range: 465,
    magnet: 100,
    dashCd: 2.0,
    critChance: 0.14,
    armor: 0,
    xpMult: 1.0,
    startDrones: 0,
    weaponType: 'vulcan',
    bars: { hp: 54, spd: 98, pwr: 78 },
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
    weaponName: 'Tri-Beam Plasma Arc',
    passive: 'Tractor Field (+65% XP magnet radius)',
    cost: 280,
    milestoneText: 'Or reach Level 7 in a single run',
    hp: 122,
    speed: 234,
    fireRate: 3.1,
    damage: 22,
    projSpeed: 545,
    projCount: 3,
    spread: 0.27,
    pierce: 0,
    splash: 0,
    range: 425,
    magnet: 165,
    dashCd: 2.8,
    critChance: 0.11,
    armor: 0.06,
    xpMult: 1.08,
    startDrones: 0,
    weaponType: 'plasma',
    bars: { hp: 76, spd: 74, pwr: 82 },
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
    weaponName: 'Explosive Flak Cannon',
    passive: 'Titanium Hull (High HP & 20% armor)',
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
    splash: 62,
    range: 450,
    magnet: 105,
    dashCd: 3.2,
    critChance: 0.09,
    armor: 0.20,
    xpMult: 1.0,
    startDrones: 0,
    weaponType: 'flak',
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
    weaponName: 'Piercing Rail Lance',
    passive: 'Critical Lock (+26% Crit Chance)',
    cost: 680,
    milestoneText: 'Or score 6,500+ in a run',
    hp: 102,
    speed: 278,
    fireRate: 2.95,
    damage: 44,
    projSpeed: 860,
    projCount: 1,
    spread: 0.035,
    pierce: 4,
    splash: 0,
    range: 535,
    magnet: 110,
    dashCd: 2.3,
    critChance: 0.26,
    armor: 0.04,
    xpMult: 1.0,
    startDrones: 0,
    weaponType: 'rail',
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
    weaponName: 'Nova Barrage + Drone',
    passive: 'Starts every run with 1 Orbital Saw Drone',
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
    weaponType: 'nova',
    bars: { hp: 90, spd: 78, pwr: 99 },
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
   3. FAST CACHED COLOR UTILITIES (Zero allocation per frame)
   ========================================================= */
const rgbCache = new Map();
const shadeCache = new Map();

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
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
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

/* =========================================================
   4. DETAILED MULTI-PART SHIP RENDERER (NO shadowBlur!)
   ========================================================= */

function drawThrusterPlume(ctx, x, y, len, halfW, glowColor, boostScale) {
  const l = len * boostScale;
  const w = halfW;

  // Outer soft glow halo cone
  ctx.fillStyle = rgba(glowColor, 0.22);
  ctx.beginPath();
  ctx.moveTo(x + w * 0.35, y - w * 1.45);
  ctx.lineTo(x - l * 1.32, y);
  ctx.lineTo(x + w * 0.35, y + w * 1.45);
  ctx.closePath();
  ctx.fill();

  // Mid plasma cone
  ctx.fillStyle = rgba(glowColor, 0.72);
  ctx.beginPath();
  ctx.moveTo(x + w * 0.2, y - w * 0.92);
  ctx.lineTo(x - l, y);
  ctx.lineTo(x + w * 0.2, y + w * 0.92);
  ctx.closePath();
  ctx.fill();

  // Hot white-core spike
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.1, y - w * 0.44);
  ctx.lineTo(x - l * 0.56, y);
  ctx.lineTo(x + w * 0.1, y + w * 0.44);
  ctx.closePath();
  ctx.fill();

  // Metallic exhaust nozzle collar
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x - w * 0.15, y - w * 0.78, w * 0.48, w * 1.56);
  ctx.fillStyle = rgba(glowColor, 0.6);
  ctx.fillRect(x - w * 0.15, y - w * 0.55, w * 0.16, w * 1.1);
}

function drawThrusters(ctx, shipId, wingStyle, colors, time, r, boostScale) {
  const pulseA = 0.84 + 0.16 * Math.sin(time * 30) + 0.07 * Math.cos(time * 47);
  const pulseB = 0.84 + 0.16 * Math.cos(time * 27) + 0.07 * Math.sin(time * 41);

  if (shipId === 'sky_fortress' || shipId === 'astral_mothership') {
    // Triple thruster bank (center main + twin outboard engines)
    drawThrusterPlume(ctx, -r * 0.96, 0, r * 0.72 * pulseA, r * 0.22, colors.glow, boostScale);
    drawThrusterPlume(ctx, -r * 0.86, -r * 0.34, r * 0.54 * pulseB, r * 0.16, colors.glow, boostScale);
    drawThrusterPlume(ctx, -r * 0.86, r * 0.34, r * 0.54 * pulseB, r * 0.16, colors.glow, boostScale);
  } else if (shipId === 'saucer_x9' && wingStyle === 'saucer') {
    // Twin vectoring ion plumes behind the saucer ring
    drawThrusterPlume(ctx, -r * 0.88, -r * 0.26, r * 0.52 * pulseA, r * 0.16, colors.glow, boostScale);
    drawThrusterPlume(ctx, -r * 0.88, r * 0.26, r * 0.52 * pulseB, r * 0.16, colors.glow, boostScale);
  } else if (shipId === 'phantom_jet') {
    // Long high-velocity twin afterburners
    drawThrusterPlume(ctx, -r * 0.94, -r * 0.21, r * 0.84 * pulseA, r * 0.15, colors.glow, boostScale);
    drawThrusterPlume(ctx, -r * 0.94, r * 0.21, r * 0.84 * pulseB, r * 0.15, colors.glow, boostScale);
  } else {
    // Twin fighter jet thrusters
    drawThrusterPlume(ctx, -r * 0.84, -r * 0.23, r * 0.68 * pulseA, r * 0.17, colors.glow, boostScale);
    drawThrusterPlume(ctx, -r * 0.84, r * 0.23, r * 0.68 * pulseB, r * 0.17, colors.glow, boostScale);
  }
}

function drawNavStrobe(ctx, x, y, r, color, blinkOn) {
  if (blinkOn) {
    ctx.fillStyle = rgba(color, 0.32);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.19, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = blinkOn ? '#ffffff' : rgba(color, 0.55);
  ctx.beginPath();
  ctx.arc(x, y, r * (blinkOn ? 0.085 : 0.06), 0, Math.PI * 2);
  ctx.fill();
}

function drawWings(ctx, wingStyle, colors, time, r) {
  const wingBase = colors.wings;
  const wingDark = shadeHex(wingBase, 0.66);
  const wingLight = shadeHex(wingBase, 1.32);
  const seamDark = 'rgba(6, 10, 24, 0.5)';
  const seamLight = 'rgba(255, 255, 255, 0.28)';
  const strobeOn = Math.sin(time * 9.5) > 0.35;
  const altStrobe = Math.sin(time * 9.5 + Math.PI) > 0.35;

  if (wingStyle === 'saucer') {
    // Orbital UFO Energy Ring with segmented deck armor & rotating beacons
    // Outer soft aura stroke (replaces shadowBlur)
    ctx.strokeStyle = rgba(colors.glow, 0.22);
    ctx.lineWidth = r * 0.3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.98, 0, Math.PI * 2);
    ctx.stroke();

    // Main armored saucer disc
    ctx.fillStyle = wingBase;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.04, 0, Math.PI * 2);
    ctx.fill();

    // Inner recessed energy channel
    ctx.fillStyle = wingDark;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    ctx.fill();

    // Glowing conduit ring
    ctx.strokeStyle = rgba(colors.glow, 0.82);
    ctx.lineWidth = Math.max(1.2, r * 0.085);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.89, 0, Math.PI * 2);
    ctx.stroke();

    // Outer crisp bevel
    ctx.strokeStyle = wingLight;
    ctx.lineWidth = Math.max(1.1, r * 0.07);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.04, 0, Math.PI * 2);
    ctx.stroke();

    // Radial armor panel seams
    ctx.strokeStyle = seamDark;
    ctx.lineWidth = Math.max(0.8, r * 0.05);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58);
      ctx.lineTo(Math.cos(a) * r * 1.03, Math.sin(a) * r * 1.03);
      ctx.stroke();
    }

    // 6 rotating orbital beacons
    for (let i = 0; i < 6; i++) {
      const a = time * 3.4 + (i * Math.PI * 2) / 6;
      const bx = Math.cos(a) * r * 0.89;
      const by = Math.sin(a) * r * 0.89;
      const bright = i % 2 === 0;
      ctx.fillStyle = rgba(bright ? colors.glow : '#fde047', 0.35);
      ctx.beginPath();
      ctx.arc(bx, by, r * 0.16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = bright ? '#ffffff' : '#fef08a';
      ctx.beginPath();
      ctx.arc(bx, by, r * 0.085, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (wingStyle === 'vtol') {
    // Heavy VTOL armored gunship wings with twin spinning rotors
    for (const s of [-1, 1]) {
      // Soft outer glow stroke
      ctx.strokeStyle = rgba(colors.glow, 0.18);
      ctx.lineWidth = r * 0.22;
      ctx.beginPath();
      ctx.moveTo(r * 0.42, s * r * 0.22);
      ctx.lineTo(r * 0.14, s * r * 1.16);
      ctx.lineTo(-r * 0.56, s * r * 1.12);
      ctx.lineTo(-r * 0.72, s * r * 0.3);
      ctx.closePath();
      ctx.stroke();

      // Main armored stub wing
      ctx.fillStyle = wingBase;
      ctx.beginPath();
      ctx.moveTo(r * 0.42, s * r * 0.22);
      ctx.lineTo(r * 0.14, s * r * 1.16);
      ctx.lineTo(-r * 0.56, s * r * 1.12);
      ctx.lineTo(-r * 0.72, s * r * 0.3);
      ctx.closePath();
      ctx.fill();

      // Shaded rear flap section
      ctx.fillStyle = wingDark;
      ctx.beginPath();
      ctx.moveTo(-r * 0.32, s * r * 0.36);
      ctx.lineTo(-r * 0.28, s * r * 1.13);
      ctx.lineTo(-r * 0.56, s * r * 1.12);
      ctx.lineTo(-r * 0.72, s * r * 0.3);
      ctx.closePath();
      ctx.fill();

      // Wing edge highlight
      ctx.strokeStyle = wingLight;
      ctx.lineWidth = Math.max(1, r * 0.065);
      ctx.beginPath();
      ctx.moveTo(r * 0.42, s * r * 0.22);
      ctx.lineTo(r * 0.14, s * r * 1.16);
      ctx.lineTo(-r * 0.56, s * r * 1.12);
      ctx.stroke();

      // Panel seam & forward rocket pod
      ctx.strokeStyle = seamDark;
      ctx.lineWidth = Math.max(0.8, r * 0.05);
      ctx.beginPath();
      ctx.moveTo(r * 0.08, s * r * 0.35);
      ctx.lineTo(-r * 0.08, s * r * 1.12);
      ctx.stroke();

      // Forward hardpoint cannon pod
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(r * 0.12, s * r * 0.52 - r * 0.08, r * 0.46, r * 0.16);
      ctx.fillStyle = colors.glow;
      ctx.fillRect(r * 0.54, s * r * 0.52 - r * 0.05, r * 0.12, r * 0.1);

      // VTOL Circular Rotor Shroud & Spinning Blades
      const rx = -r * 0.18;
      const ry = s * r * 0.82;
      const rotorR = r * 0.34;

      ctx.fillStyle = '#090e1c';
      ctx.beginPath();
      ctx.arc(rx, ry, rotorR, 0, Math.PI * 2);
      ctx.fill();

      // Motion-blur rotor wash disc
      ctx.fillStyle = rgba(colors.glow, 0.22);
      ctx.beginPath();
      ctx.arc(rx, ry, rotorR * 0.9, 0, Math.PI * 2);
      ctx.fill();

      // 3 crisp fast-spinning rotor blades
      const spin = time * 19 * s;
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.88)';
      ctx.lineWidth = Math.max(1.1, r * 0.075);
      for (let b = 0; b < 3; b++) {
        const a = spin + (b * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + Math.cos(a) * rotorR * 0.88, ry + Math.sin(a) * rotorR * 0.88);
        ctx.stroke();
      }

      // Rotor cowling ring & hub
      ctx.strokeStyle = wingLight;
      ctx.lineWidth = Math.max(1.1, r * 0.07);
      ctx.beginPath();
      ctx.arc(rx, ry, rotorR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = colors.glow;
      ctx.beginPath();
      ctx.arc(rx, ry, r * 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Wingtip nav strobe
      drawNavStrobe(ctx, -r * 0.04, s * r * 1.17, r, s < 0 ? '#fb7185' : '#34d399', s < 0 ? strobeOn : altStrobe);
    }
    return;
  }

  if (wingStyle === 'delta') {
    // Razor-sharp wide stealth delta wings with sawtooth trailing edge
    for (const s of [-1, 1]) {
      // Glow outline
      ctx.strokeStyle = rgba(colors.glow, 0.2);
      ctx.lineWidth = r * 0.2;
      ctx.beginPath();
      ctx.moveTo(r * 0.65, s * r * 0.14);
      ctx.lineTo(-r * 0.62, s * r * 1.28);
      ctx.lineTo(-r * 0.98, s * r * 1.05);
      ctx.lineTo(-r * 0.72, s * r * 0.56);
      ctx.lineTo(-r * 0.92, s * r * 0.24);
      ctx.closePath();
      ctx.stroke();

      // Main stealth delta polygon
      ctx.fillStyle = wingBase;
      ctx.beginPath();
      ctx.moveTo(r * 0.65, s * r * 0.14);
      ctx.lineTo(-r * 0.62, s * r * 1.28);
      ctx.lineTo(-r * 0.98, s * r * 1.05);
      ctx.lineTo(-r * 0.72, s * r * 0.56);
      ctx.lineTo(-r * 0.92, s * r * 0.24);
      ctx.closePath();
      ctx.fill();

      // Inner stealth chine facet
      ctx.fillStyle = wingDark;
      ctx.beginPath();
      ctx.moveTo(r * 0.18, s * r * 0.26);
      ctx.lineTo(-r * 0.58, s * r * 0.96);
      ctx.lineTo(-r * 0.92, s * r * 0.78);
      ctx.lineTo(-r * 0.72, s * r * 0.56);
      ctx.lineTo(-r * 0.88, s * r * 0.24);
      ctx.closePath();
      ctx.fill();

      // Leading edge highlight & panel seam
      ctx.strokeStyle = wingLight;
      ctx.lineWidth = Math.max(1, r * 0.065);
      ctx.beginPath();
      ctx.moveTo(r * 0.65, s * r * 0.14);
      ctx.lineTo(-r * 0.62, s * r * 1.28);
      ctx.lineTo(-r * 0.98, s * r * 1.05);
      ctx.stroke();

      ctx.strokeStyle = seamLight;
      ctx.lineWidth = Math.max(0.75, r * 0.045);
      ctx.beginPath();
      ctx.moveTo(r * 0.18, s * r * 0.26);
      ctx.lineTo(-r * 0.62, s * r * 0.96);
      ctx.stroke();

      // Recessed weapon hardpoint rail
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-r * 0.24, s * r * 0.62 - r * 0.055, r * 0.44, r * 0.11);
      ctx.fillStyle = colors.glow;
      ctx.fillRect(r * 0.16, s * r * 0.62 - r * 0.04, r * 0.12, r * 0.08);

      // Wingtip nav strobe
      drawNavStrobe(ctx, -r * 0.66, s * r * 1.25, r, s < 0 ? '#fb7185' : '#34d399', s < 0 ? strobeOn : altStrobe);
    }
    return;
  }

  if (wingStyle === 'forward') {
    // Aggressive forward-swept interceptor wings + rear stabilizers
    for (const s of [-1, 1]) {
      // Rear horizontal stabilizer fin
      ctx.fillStyle = wingDark;
      ctx.beginPath();
      ctx.moveTo(-r * 0.48, s * r * 0.2);
      ctx.lineTo(-r * 1.06, s * r * 0.58);
      ctx.lineTo(-r * 1.12, s * r * 0.36);
      ctx.lineTo(-r * 0.78, s * r * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = wingLight;
      ctx.lineWidth = Math.max(0.85, r * 0.05);
      ctx.stroke();

      // Main forward-swept wing glow stroke
      ctx.strokeStyle = rgba(colors.glow, 0.2);
      ctx.lineWidth = r * 0.2;
      ctx.beginPath();
      ctx.moveTo(r * 0.28, s * r * 0.18);
      ctx.lineTo(r * 0.54, s * r * 1.18);
      ctx.lineTo(r * 0.06, s * r * 1.14);
      ctx.lineTo(-r * 0.44, s * r * 0.26);
      ctx.closePath();
      ctx.stroke();

      // Main forward-swept wing body
      ctx.fillStyle = wingBase;
      ctx.beginPath();
      ctx.moveTo(r * 0.28, s * r * 0.18);
      ctx.lineTo(r * 0.54, s * r * 1.18);
      ctx.lineTo(r * 0.06, s * r * 1.14);
      ctx.lineTo(-r * 0.44, s * r * 0.26);
      ctx.closePath();
      ctx.fill();

      // Shaded trailing edge strip
      ctx.fillStyle = wingDark;
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, s * r * 0.22);
      ctx.lineTo(r * 0.24, s * r * 1.15);
      ctx.lineTo(r * 0.06, s * r * 1.14);
      ctx.lineTo(-r * 0.44, s * r * 0.26);
      ctx.closePath();
      ctx.fill();

      // Leading edge crisp rim
      ctx.strokeStyle = wingLight;
      ctx.lineWidth = Math.max(1, r * 0.065);
      ctx.beginPath();
      ctx.moveTo(r * 0.28, s * r * 0.18);
      ctx.lineTo(r * 0.54, s * r * 1.18);
      ctx.lineTo(r * 0.06, s * r * 1.14);
      ctx.stroke();

      // Structural strake seam
      ctx.strokeStyle = seamDark;
      ctx.lineWidth = Math.max(0.8, r * 0.045);
      ctx.beginPath();
      ctx.moveTo(r * 0.06, s * r * 0.26);
      ctx.lineTo(r * 0.34, s * r * 1.12);
      ctx.stroke();

      // Forward lance tip emitter pod
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(r * 0.34, s * r * 1.08 - r * 0.06, r * 0.38, r * 0.12);
      ctx.fillStyle = colors.glow;
      ctx.fillRect(r * 0.66, s * r * 1.08 - r * 0.04, r * 0.14, r * 0.08);

      // Wingtip nav strobe
      drawNavStrobe(ctx, r * 0.56, s * r * 1.17, r, s < 0 ? '#fb7185' : '#34d399', s < 0 ? strobeOn : altStrobe);
    }
    return;
  }

  if (wingStyle === 'xwing') {
    // Split quad-foil S-wings with cannon pods (4 split foils visible in top-down)
    for (const s of [-1, 1]) {
      // Lower aft S-foil (darker depth layer)
      ctx.fillStyle = wingDark;
      ctx.beginPath();
      ctx.moveTo(-r * 0.08, s * r * 0.2);
      ctx.lineTo(-r * 0.62, s * r * 1.18);
      ctx.lineTo(-r * 0.92, s * r * 1.04);
      ctx.lineTo(-r * 0.54, s * r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(colors.glow, 0.45);
      ctx.lineWidth = Math.max(0.9, r * 0.055);
      ctx.stroke();

      // Aft foil laser cannon pod
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-r * 0.76, s * r * 1.09 - r * 0.055, r * 0.56, r * 0.11);
      ctx.fillStyle = colors.glow;
      ctx.fillRect(-r * 0.22, s * r * 1.09 - r * 0.038, r * 0.16, r * 0.076);

      // Upper forward S-foil glow stroke
      ctx.strokeStyle = rgba(colors.glow, 0.2);
      ctx.lineWidth = r * 0.18;
      ctx.beginPath();
      ctx.moveTo(r * 0.34, s * r * 0.18);
      ctx.lineTo(r * 0.06, s * r * 1.2);
      ctx.lineTo(-r * 0.28, s * r * 1.14);
      ctx.lineTo(-r * 0.22, s * r * 0.22);
      ctx.closePath();
      ctx.stroke();

      // Upper forward S-foil body
      ctx.fillStyle = wingBase;
      ctx.beginPath();
      ctx.moveTo(r * 0.34, s * r * 0.18);
      ctx.lineTo(r * 0.06, s * r * 1.2);
      ctx.lineTo(-r * 0.28, s * r * 1.14);
      ctx.lineTo(-r * 0.22, s * r * 0.22);
      ctx.closePath();
      ctx.fill();

      // Cross-strut brace between split foils
      ctx.strokeStyle = seamLight;
      ctx.lineWidth = Math.max(0.9, r * 0.055);
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, s * r * 0.64);
      ctx.lineTo(-r * 0.52, s * r * 0.68);
      ctx.stroke();

      // Highlight edge on upper foil
      ctx.strokeStyle = wingLight;
      ctx.lineWidth = Math.max(1, r * 0.062);
      ctx.beginPath();
      ctx.moveTo(r * 0.34, s * r * 0.18);
      ctx.lineTo(r * 0.06, s * r * 1.2);
      ctx.lineTo(-r * 0.28, s * r * 1.14);
      ctx.stroke();

      // Primary wingtip laser cannon barrel & muzzle glow
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-r * 0.16, s * r * 1.15 - r * 0.065, r * 0.68, r * 0.13);
      ctx.fillStyle = wingLight;
      ctx.fillRect(r * 0.12, s * r * 1.15 - r * 0.04, r * 0.2, r * 0.08);
      ctx.fillStyle = colors.glow;
      ctx.fillRect(r * 0.5, s * r * 1.15 - r * 0.045, r * 0.16, r * 0.09);

      // Wingtip strobe
      drawNavStrobe(ctx, -r * 0.28, s * r * 1.16, r, s < 0 ? '#fb7185' : '#34d399', s < 0 ? strobeOn : altStrobe);
    }
    return;
  }

  // Default: 'swept' (Swept Ace — balanced twin swept fighter wings with winglets)
  for (const s of [-1, 1]) {
    // Glow rim (replaces shadowBlur)
    ctx.strokeStyle = rgba(colors.glow, 0.2);
    ctx.lineWidth = r * 0.2;
    ctx.beginPath();
    ctx.moveTo(r * 0.36, s * r * 0.18);
    ctx.lineTo(-r * 0.44, s * r * 1.18);
    ctx.lineTo(-r * 0.88, s * r * 1.1);
    ctx.lineTo(-r * 0.62, s * r * 0.42);
    ctx.lineTo(-r * 0.84, s * r * 0.2);
    ctx.closePath();
    ctx.stroke();

    // Main swept wing fill
    ctx.fillStyle = wingBase;
    ctx.beginPath();
    ctx.moveTo(r * 0.36, s * r * 0.18);
    ctx.lineTo(-r * 0.44, s * r * 1.18);
    ctx.lineTo(-r * 0.88, s * r * 1.1);
    ctx.lineTo(-r * 0.62, s * r * 0.42);
    ctx.lineTo(-r * 0.84, s * r * 0.2);
    ctx.closePath();
    ctx.fill();

    // Darker trailing aileron flap
    ctx.fillStyle = wingDark;
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, s * r * 0.3);
    ctx.lineTo(-r * 0.64, s * r * 1.14);
    ctx.lineTo(-r * 0.88, s * r * 1.1);
    ctx.lineTo(-r * 0.62, s * r * 0.42);
    ctx.closePath();
    ctx.fill();

    // Upturned outer winglet tip plate
    ctx.fillStyle = wingLight;
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, s * r * 1.18);
    ctx.lineTo(-r * 0.88, s * r * 1.1);
    ctx.lineTo(-r * 0.96, s * r * 1.24);
    ctx.lineTo(-r * 0.54, s * r * 1.26);
    ctx.closePath();
    ctx.fill();

    // Leading edge highlight & armor panel seam
    ctx.strokeStyle = wingLight;
    ctx.lineWidth = Math.max(1, r * 0.065);
    ctx.beginPath();
    ctx.moveTo(r * 0.36, s * r * 0.18);
    ctx.lineTo(-r * 0.44, s * r * 1.18);
    ctx.stroke();

    ctx.strokeStyle = seamDark;
    ctx.lineWidth = Math.max(0.8, r * 0.048);
    ctx.beginPath();
    ctx.moveTo(r * 0.04, s * r * 0.26);
    ctx.lineTo(-r * 0.52, s * r * 0.92);
    ctx.stroke();

    // Underwing pulse weapon hardpoint
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-r * 0.12, s * r * 0.56 - r * 0.06, r * 0.44, r * 0.12);
    ctx.fillStyle = colors.glow;
    ctx.fillRect(r * 0.28, s * r * 0.56 - r * 0.04, r * 0.13, r * 0.08);

    // Wingtip strobe
    drawNavStrobe(ctx, -r * 0.52, s * r * 1.22, r, s < 0 ? '#fb7185' : '#34d399', s < 0 ? strobeOn : altStrobe);
  }
}

function drawFuselage(ctx, shipId, colors, time, r) {
  const hullBase = colors.hull;
  const hullDark = shadeHex(hullBase, 0.68);
  const hullLight = shadeHex(hullBase, 1.38);

  if (shipId === 'saucer_x9') {
    // Compact armored UFO core chassis
    ctx.fillStyle = hullDark;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hullBase;
    ctx.beginPath();
    ctx.arc(r * 0.03, 0, r * 0.56, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = hullLight;
    ctx.lineWidth = Math.max(1.1, r * 0.07);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();

    // Forward directional prow chevron & twin intake vents
    ctx.fillStyle = hullLight;
    ctx.beginPath();
    ctx.moveTo(r * 0.72, 0);
    ctx.lineTo(r * 0.42, -r * 0.2);
    ctx.lineTo(r * 0.48, 0);
    ctx.lineTo(r * 0.42, r * 0.2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#090e1c';
    ctx.fillRect(-r * 0.48, -r * 0.26, r * 0.18, r * 0.11);
    ctx.fillRect(-r * 0.48, r * 0.15, r * 0.18, r * 0.11);
    return;
  }

  if (shipId === 'sky_fortress') {
    // Heavy squared-off armored gunship chassis with twin nose cannons
    // Twin chin autocannon barrels
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(r * 0.72, -r * 0.28, r * 0.44, r * 0.11);
    ctx.fillRect(r * 0.72, r * 0.17, r * 0.44, r * 0.11);
    ctx.fillStyle = colors.glow;
    ctx.fillRect(r * 1.08, -r * 0.26, r * 0.1, r * 0.07);
    ctx.fillRect(r * 1.08, r * 0.19, r * 0.1, r * 0.07);

    // Armored gunship body
    ctx.fillStyle = hullBase;
    ctx.beginPath();
    ctx.moveTo(r * 1.04, -r * 0.24);
    ctx.lineTo(r * 1.04, r * 0.24);
    ctx.lineTo(r * 0.52, r * 0.46);
    ctx.lineTo(-r * 0.56, r * 0.44);
    ctx.lineTo(-r * 1.02, r * 0.34);
    ctx.lineTo(-r * 1.02, -r * 0.34);
    ctx.lineTo(-r * 0.56, -r * 0.44);
    ctx.lineTo(r * 0.52, -r * 0.46);
    ctx.closePath();
    ctx.fill();

    // Side beveled armor plates
    ctx.fillStyle = hullDark;
    ctx.fillRect(-r * 0.78, -r * 0.42, r * 1.24, r * 0.14);
    ctx.fillRect(-r * 0.78, r * 0.28, r * 1.24, r * 0.14);

    // Intake vents
    ctx.fillStyle = '#090e1c';
    ctx.fillRect(r * 0.06, -r * 0.38, r * 0.24, r * 0.11);
    ctx.fillRect(r * 0.06, r * 0.27, r * 0.24, r * 0.11);

    // Dorsal spine ridge & highlight
    ctx.strokeStyle = hullLight;
    ctx.lineWidth = Math.max(1.2, r * 0.075);
    ctx.beginPath();
    ctx.moveTo(r * 1.04, -r * 0.24);
    ctx.lineTo(r * 1.04, r * 0.24);
    ctx.lineTo(r * 0.52, r * 0.46);
    ctx.lineTo(-r * 1.02, r * 0.34);
    ctx.lineTo(-r * 1.02, -r * 0.34);
    ctx.lineTo(r * 0.52, -r * 0.46);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(1, r * 0.06);
    ctx.beginPath();
    ctx.moveTo(-r * 0.88, 0);
    ctx.lineTo(r * 0.18, 0);
    ctx.stroke();
    return;
  }

  if (shipId === 'aero_viper') {
    // Sleek stealth jet chassis with faceted nose & twin tail fins
    ctx.fillStyle = hullBase;
    ctx.beginPath();
    ctx.moveTo(r * 1.42, 0);
    ctx.lineTo(r * 0.56, -r * 0.28);
    ctx.lineTo(-r * 0.52, -r * 0.34);
    ctx.lineTo(-r * 1.04, -r * 0.42);
    ctx.lineTo(-r * 0.86, 0);
    ctx.lineTo(-r * 1.04, r * 0.42);
    ctx.lineTo(-r * 0.52, r * 0.34);
    ctx.lineTo(r * 0.56, r * 0.28);
    ctx.closePath();
    ctx.fill();

    // Lower hull bevel shadow
    ctx.fillStyle = hullDark;
    ctx.beginPath();
    ctx.moveTo(r * 1.42, 0);
    ctx.lineTo(r * 0.56, r * 0.28);
    ctx.lineTo(-r * 0.52, r * 0.34);
    ctx.lineTo(-r * 0.86, 0);
    ctx.closePath();
    ctx.fill();

    // Side stealth intake scoops
    ctx.fillStyle = '#090e1c';
    ctx.beginPath();
    ctx.moveTo(r * 0.44, -r * 0.24);
    ctx.lineTo(r * 0.08, -r * 0.31);
    ctx.lineTo(r * 0.08, -r * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(r * 0.44, r * 0.24);
    ctx.lineTo(r * 0.08, r * 0.31);
    ctx.lineTo(r * 0.08, r * 0.18);
    ctx.closePath();
    ctx.fill();

    // Twin angled tail stabilizers
    ctx.strokeStyle = hullLight;
    ctx.lineWidth = Math.max(1.2, r * 0.08);
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.22);
    ctx.lineTo(-r * 0.96, -r * 0.34);
    ctx.moveTo(-r * 0.42, r * 0.22);
    ctx.lineTo(-r * 0.96, r * 0.34);
    ctx.stroke();

    // Hull edge & sharp center spine highlight
    ctx.strokeStyle = hullLight;
    ctx.lineWidth = Math.max(1.1, r * 0.065);
    ctx.beginPath();
    ctx.moveTo(r * 1.42, 0);
    ctx.lineTo(r * 0.56, -r * 0.28);
    ctx.lineTo(-r * 0.52, -r * 0.34);
    ctx.lineTo(-r * 1.04, -r * 0.42);
    ctx.lineTo(-r * 0.86, 0);
    ctx.lineTo(-r * 1.04, r * 0.42);
    ctx.lineTo(-r * 0.52, r * 0.34);
    ctx.lineTo(r * 0.56, r * 0.28);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = Math.max(0.9, r * 0.055);
    ctx.beginPath();
    ctx.moveTo(-r * 0.78, 0);
    ctx.lineTo(r * 1.24, 0);
    ctx.stroke();
    return;
  }

  if (shipId === 'phantom_jet') {
    // Needle-lance hypersonic interceptor with chin canards & glowing rail coils
    // Forward chin canards
    ctx.fillStyle = hullDark;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(r * 0.95, s * r * 0.12);
      ctx.lineTo(r * 0.62, s * r * 0.48);
      ctx.lineTo(r * 0.48, s * r * 0.42);
      ctx.lineTo(r * 0.6, s * r * 0.14);
      ctx.closePath();
      ctx.fill();
    }

    // Elongated lance fuselage
    ctx.fillStyle = hullBase;
    ctx.beginPath();
    ctx.moveTo(r * 1.48, 0);
    ctx.lineTo(r * 0.68, -r * 0.24);
    ctx.lineTo(-r * 0.58, -r * 0.3);
    ctx.lineTo(-r * 1.02, -r * 0.24);
    ctx.lineTo(-r * 0.88, 0);
    ctx.lineTo(-r * 1.02, r * 0.24);
    ctx.lineTo(-r * 0.58, r * 0.3);
    ctx.lineTo(r * 0.68, r * 0.24);
    ctx.closePath();
    ctx.fill();

    // Glowing side rail-capacitor strips
    ctx.fillStyle = rgba(colors.glow, 0.85);
    ctx.fillRect(r * 0.14, -r * 0.24, r * 0.52, r * 0.07);
    ctx.fillRect(r * 0.14, r * 0.17, r * 0.52, r * 0.07);

    // Intake vents
    ctx.fillStyle = '#090e1c';
    ctx.fillRect(-r * 0.34, -r * 0.24, r * 0.26, r * 0.09);
    ctx.fillRect(-r * 0.34, r * 0.15, r * 0.26, r * 0.09);

    // Metallic outline & center razor spine
    ctx.strokeStyle = hullLight;
    ctx.lineWidth = Math.max(1.1, r * 0.065);
    ctx.beginPath();
    ctx.moveTo(r * 1.48, 0);
    ctx.lineTo(r * 0.68, -r * 0.24);
    ctx.lineTo(-r * 0.58, -r * 0.3);
    ctx.lineTo(-r * 1.02, -r * 0.24);
    ctx.lineTo(-r * 0.88, 0);
    ctx.lineTo(-r * 1.02, r * 0.24);
    ctx.lineTo(-r * 0.58, r * 0.3);
    ctx.lineTo(r * 0.68, r * 0.24);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = Math.max(0.95, r * 0.055);
    ctx.beginPath();
    ctx.moveTo(-r * 0.82, 0);
    ctx.lineTo(r * 1.36, 0);
    ctx.stroke();
    return;
  }

  if (shipId === 'astral_mothership') {
    // Mythic cruiser chassis with twin forward mandible prows & central energy core
    ctx.fillStyle = hullBase;
    ctx.beginPath();
    ctx.moveTo(r * 1.24, -r * 0.2);
    ctx.lineTo(r * 0.94, -r * 0.06);
    ctx.lineTo(r * 0.94, r * 0.06);
    ctx.lineTo(r * 1.24, r * 0.2);
    ctx.lineTo(r * 0.64, r * 0.48);
    ctx.lineTo(-r * 0.48, r * 0.52);
    ctx.lineTo(-r * 1.0, r * 0.32);
    ctx.lineTo(-r * 0.84, 0);
    ctx.lineTo(-r * 1.0, -r * 0.32);
    ctx.lineTo(-r * 0.48, -r * 0.52);
    ctx.lineTo(r * 0.64, -r * 0.48);
    ctx.closePath();
    ctx.fill();

    // Inner armored dorsal plate
    ctx.fillStyle = hullDark;
    ctx.beginPath();
    ctx.moveTo(r * 0.66, -r * 0.32);
    ctx.lineTo(r * 0.66, r * 0.32);
    ctx.lineTo(-r * 0.64, r * 0.36);
    ctx.lineTo(-r * 0.64, -r * 0.36);
    ctx.closePath();
    ctx.fill();

    // Glowing mandible energy emitters & aft core conduit
    const corePulse = 0.72 + 0.28 * Math.sin(time * 6.5);
    ctx.fillStyle = rgba(colors.glow, corePulse);
    ctx.beginPath();
    ctx.arc(-r * 0.42, 0, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-r * 0.42, 0, r * 0.075, 0, Math.PI * 2);
    ctx.fill();

    // Intake vents
    ctx.fillStyle = '#090e1c';
    ctx.fillRect(-r * 0.18, -r * 0.44, r * 0.34, r * 0.1);
    ctx.fillRect(-r * 0.18, r * 0.34, r * 0.34, r * 0.1);

    // Ornate edge trim
    ctx.strokeStyle = hullLight;
    ctx.lineWidth = Math.max(1.15, r * 0.07);
    ctx.beginPath();
    ctx.moveTo(r * 1.24, -r * 0.2);
    ctx.lineTo(r * 0.94, -r * 0.06);
    ctx.lineTo(r * 0.94, r * 0.06);
    ctx.lineTo(r * 1.24, r * 0.2);
    ctx.lineTo(r * 0.64, r * 0.48);
    ctx.lineTo(-r * 0.48, r * 0.52);
    ctx.lineTo(-r * 1.0, r * 0.32);
    ctx.lineTo(-r * 0.84, 0);
    ctx.lineTo(-r * 1.0, -r * 0.32);
    ctx.lineTo(-r * 0.48, -r * 0.52);
    ctx.lineTo(r * 0.64, -r * 0.48);
    ctx.closePath();
    ctx.stroke();
    return;
  }

  // Default: 'star_dart' — Sleek starfighter fuselage with intake cheeks & spine ridge
  ctx.fillStyle = hullBase;
  ctx.beginPath();
  ctx.moveTo(r * 1.32, 0);
  ctx.lineTo(r * 0.52, -r * 0.3);
  ctx.lineTo(-r * 0.42, -r * 0.36);
  ctx.lineTo(-r * 0.92, -r * 0.26);
  ctx.lineTo(-r * 0.8, 0);
  ctx.lineTo(-r * 0.92, r * 0.26);
  ctx.lineTo(-r * 0.42, r * 0.36);
  ctx.lineTo(r * 0.52, r * 0.3);
  ctx.closePath();
  ctx.fill();

  // Lower half subtle bevel
  ctx.fillStyle = hullDark;
  ctx.beginPath();
  ctx.moveTo(r * 1.32, 0);
  ctx.lineTo(r * 0.52, r * 0.3);
  ctx.lineTo(-r * 0.42, r * 0.36);
  ctx.lineTo(-r * 0.8, 0);
  ctx.closePath();
  ctx.fill();

  // Twin side intake vents
  ctx.fillStyle = '#090e1c';
  ctx.fillRect(-r * 0.08, -r * 0.3, r * 0.3, r * 0.1);
  ctx.fillRect(-r * 0.08, r * 0.2, r * 0.3, r * 0.1);

  // Crisp hull outline & metallic dorsal spine ridge
  ctx.strokeStyle = hullLight;
  ctx.lineWidth = Math.max(1.1, r * 0.068);
  ctx.beginPath();
  ctx.moveTo(r * 1.32, 0);
  ctx.lineTo(r * 0.52, -r * 0.3);
  ctx.lineTo(-r * 0.42, -r * 0.36);
  ctx.lineTo(-r * 0.92, -r * 0.26);
  ctx.lineTo(-r * 0.8, 0);
  ctx.lineTo(-r * 0.92, r * 0.26);
  ctx.lineTo(-r * 0.42, r * 0.36);
  ctx.lineTo(r * 0.52, r * 0.3);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.48)';
  ctx.lineWidth = Math.max(0.9, r * 0.055);
  ctx.beginPath();
  ctx.moveTo(-r * 0.72, 0);
  ctx.lineTo(r * 1.16, 0);
  ctx.stroke();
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

function drawCockpit(ctx, shipId, colors, time, r) {
  const glass = colors.cockpit;
  const glassDark = shadeHex(glass, 0.58);

  if (shipId === 'saucer_x9' || shipId === 'astral_mothership') {
    // Glassy UFO / Dreadnought Energy Dome
    const cx = shipId === 'astral_mothership' ? r * 0.18 : 0;
    const domeR = shipId === 'astral_mothership' ? r * 0.3 : r * 0.4;

    // Outer dark dome bezel
    ctx.fillStyle = '#090e1c';
    ctx.beginPath();
    ctx.arc(cx, 0, domeR + r * 0.055, 0, Math.PI * 2);
    ctx.fill();

    // Base dome glass
    ctx.fillStyle = glassDark;
    ctx.beginPath();
    ctx.arc(cx, 0, domeR, 0, Math.PI * 2);
    ctx.fill();

    // Inner luminous dome fill
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.arc(cx - domeR * 0.08, -domeR * 0.08, domeR * 0.78, 0, Math.PI * 2);
    ctx.fill();

    // Crisp white specular crescent reflection
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.ellipse(
      cx + domeR * 0.18,
      -domeR * 0.32,
      domeR * 0.38,
      domeR * 0.16,
      -0.35,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Secondary specular dot
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(cx - domeR * 0.3, -domeR * 0.28, domeR * 0.11, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (shipId === 'sky_fortress') {
    // Broad armored gunship cockpit viewport with glass mullions
    ctx.fillStyle = '#090e1c';
    drawRoundedRect(ctx, r * 0.24, -r * 0.25, r * 0.48, r * 0.5, r * 0.1);
    ctx.fill();

    ctx.fillStyle = glassDark;
    drawRoundedRect(ctx, r * 0.28, -r * 0.21, r * 0.4, r * 0.42, r * 0.08);
    ctx.fill();

    ctx.fillStyle = glass;
    drawRoundedRect(ctx, r * 0.31, -r * 0.19, r * 0.34, r * 0.32, r * 0.06);
    ctx.fill();

    // Specular window glint
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(r * 0.35, -r * 0.16, r * 0.24, r * 0.08);

    // Armored center mullion bar
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1, r * 0.06);
    ctx.beginPath();
    ctx.moveTo(r * 0.26, 0);
    ctx.lineTo(r * 0.7, 0);
    ctx.stroke();
    return;
  }

  if (shipId === 'phantom_jet') {
    // Sharp angular hypersonic visor canopy
    ctx.fillStyle = '#090e1c';
    ctx.beginPath();
    ctx.moveTo(r * 0.9, 0);
    ctx.lineTo(r * 0.3, -r * 0.2);
    ctx.lineTo(-r * 0.06, 0);
    ctx.lineTo(r * 0.3, r * 0.2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = glassDark;
    ctx.beginPath();
    ctx.moveTo(r * 0.82, 0);
    ctx.lineTo(r * 0.31, -r * 0.15);
    ctx.lineTo(r * 0.02, 0);
    ctx.lineTo(r * 0.31, r * 0.15);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.moveTo(r * 0.78, -r * 0.01);
    ctx.lineTo(r * 0.32, -r * 0.13);
    ctx.lineTo(r * 0.06, -r * 0.01);
    ctx.lineTo(r * 0.32, r * 0.07);
    ctx.closePath();
    ctx.fill();

    // White specular streak
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = Math.max(1, r * 0.065);
    ctx.beginPath();
    ctx.moveTo(r * 0.64, -r * 0.04);
    ctx.lineTo(r * 0.32, -r * 0.09);
    ctx.stroke();
    return;
  }

  // Fighter teardrop bubble canopy (star_dart & aero_viper)
  const cx = shipId === 'aero_viper' ? r * 0.42 : r * 0.28;
  const rx = shipId === 'aero_viper' ? r * 0.38 : r * 0.36;
  const ry = shipId === 'aero_viper' ? r * 0.155 : r * 0.17;

  // Frame bezel
  ctx.fillStyle = '#090e1c';
  ctx.beginPath();
  ctx.ellipse(cx, 0, rx + r * 0.045, ry + r * 0.04, 0, 0, Math.PI * 2);
  ctx.fill();

  // Base tinted glass
  ctx.fillStyle = glassDark;
  ctx.beginPath();
  ctx.ellipse(cx, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Upper lit glass crescent
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(cx + rx * 0.04, -ry * 0.16, rx * 0.84, ry * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp white specular reflection
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.ellipse(cx + rx * 0.18, -ry * 0.34, rx * 0.44, ry * 0.22, -0.08, 0, Math.PI * 2);
  ctx.fill();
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
  const boostScale = opts.boost || opts.dashing ? 1.45 : 1.0;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Subtle layered under-glow aura (zero shadowBlur!)
  const auraPulse = 0.85 + 0.15 * Math.sin(time * 5);
  ctx.fillStyle = rgba(colors.glow, 0.11 * auraPulse);
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.32, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = rgba(colors.glow, 0.08 * auraPulse);
  ctx.beginPath();
  ctx.arc(-r * 0.18, 0, r * 0.95, 0, Math.PI * 2);
  ctx.fill();

  // 2. Animated thruster glow cones behind the craft
  drawThrusters(ctx, ship.id, wingStyle, colors, time, r, boostScale);

  // 3. Detailed wings matching wingStyle
  drawWings(ctx, wingStyle, colors, time, r);

  // 4. Distinct fuselage/chassis silhouette per shipId
  drawFuselage(ctx, ship.id, colors, time, r);

  // 5. Glassy cockpit canopy / UFO energy dome
  drawCockpit(ctx, ship.id, colors, time, r);

  // 6. Hit flash white overlay
  if (opts.hitFlash) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(r * 0.06, 0, r * 1.18, r * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.beginPath();
    ctx.ellipse(r * 0.1, 0, r * 0.72, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Optional hexagonal/circular energy shield ring
  if (opts.hasShield) {
    drawShieldRing(ctx, colors, time, r);
  }

  ctx.restore();
}
