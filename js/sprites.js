/**
 * Neon Vanguard v4 — Offscreen Sprite & Stamp Bank
 * Zero canvas blur filters in runtime render loop: all glows, high-contrast collectibles,
 * bullets (pulse, flak, rail, autolock missiles, nova plasma, void lances), saw & healer drones,
 * mines, 5 biome nebulae, distant shaded planets & ringed moons, drifting station wrecks,
 * rocky shaded asteroids, Nitro fire/solar patches, custom trail sparks, and multi-stage
 * explosion stamps are pre-baked onto offscreen canvases for 120+ FPS mobile rendering.
 */

const BAKE_SCALE = 2; // HiDPI 2x offscreen baking for crispness on mobile screens

function makeCanvas(logicalW, logicalH = logicalW, scale = BAKE_SCALE) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(logicalW * scale);
  c.height = Math.ceil(logicalH * scale);
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  return {
    canvas: c,
    ctx,
    w: logicalW,
    h: logicalH,
    halfW: logicalW * 0.5,
    halfH: logicalH * 0.5,
    size: logicalW,
    half: logicalW * 0.5
  };
}

/**
 * Helper: parse hex color (#rrggbb or #rgb) into "r, g, b" for rgba() gradients.
 */
function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return '56, 189, 248';
  let h = hex.trim();
  if (h.startsWith('#')) h = h.slice(1);
  if (h.length === 3) {
    h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  }
  const n = parseInt(h, 16);
  if (Number.isNaN(n)) return '56, 189, 248';
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `${r}, ${g}, ${b}`;
}

function drawRadialAura(ctx, cx, cy, rInner, rOuter, hexColor, peakAlpha = 0.72) {
  const rgb = hexToRgb(hexColor);
  const grad = ctx.createRadialGradient(cx, cy, rInner, cx, cy, rOuter);
  grad.addColorStop(0, `rgba(${rgb}, ${peakAlpha})`);
  grad.addColorStop(0.55, `rgba(${rgb}, ${(peakAlpha * 0.32).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Small XP: Bright electric lime-green hexagonal energy capsule
 * with bold dark backing halo (#020617) + white core.
 */
function bakeXpSmall() {
  const sp = makeCanvas(32);
  const { ctx, half } = sp;
  const cx = half, cy = half;

  drawRadialAura(ctx, cx, cy, 4, 15, '#a3e635', 0.65);

  ctx.fillStyle = '#020617';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2;
    const rx = cx + Math.cos(a) * 9.5;
    const ry = cy + Math.sin(a) * 10.2;
    if (i === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  ctx.fill();

  const hexGrad = ctx.createLinearGradient(cx, cy - 8, cx, cy + 8);
  hexGrad.addColorStop(0, '#d9f99d');
  hexGrad.addColorStop(0.45, '#a3e635');
  hexGrad.addColorStop(1, '#4d7c0f');
  ctx.fillStyle = hexGrad;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2;
    const rx = cx + Math.cos(a) * 7.2;
    const ry = cy + Math.sin(a) * 7.8;
    if (i === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#ecfccb';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.7, 0, Math.PI * 2);
  ctx.fill();

  return sp;
}

/**
 * Medium XP: Bright golden-cyan 4-point energy cell
 * with pulsing outer ring + bold dark outline (#020617).
 */
function bakeXpMed() {
  const sp = makeCanvas(40);
  const { ctx, half } = sp;
  const cx = half, cy = half;

  drawRadialAura(ctx, cx, cy, 5, 19, '#22d3ee', 0.7);

  ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 13.2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#020617';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? 12.2 : 6.6;
    const rx = cx + Math.cos(a) * r;
    const ry = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  ctx.fill();

  const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, 10.5);
  grad.addColorStop(0, '#fef9c3');
  grad.addColorStop(0.42, '#fde047');
  grad.addColorStop(0.78, '#22d3ee');
  grad.addColorStop(1, '#0284c7');
  ctx.fillStyle = grad;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? 9.8 : 4.6;
    const rx = cx + Math.cos(a) * r;
    const ry = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 3.1, 0, Math.PI * 2);
  ctx.fill();

  return sp;
}

/**
 * Large XP: Radiant emerald-gold octahedral crystal
 * with outer beacon ring + bold dark backing halo (#020617).
 */
function bakeXpLarge() {
  const sp = makeCanvas(48);
  const { ctx, half } = sp;
  const cx = half, cy = half;

  drawRadialAura(ctx, cx, cy, 6, 23, '#34d399', 0.78);

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, 16.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 14.5);
  ctx.lineTo(cx + 12.2, cy);
  ctx.lineTo(cx, cy + 14.5);
  ctx.lineTo(cx - 12.2, cy);
  ctx.closePath();
  ctx.fill();

  const topLeft = ctx.createLinearGradient(cx - 10, cy - 12, cx, cy);
  topLeft.addColorStop(0, '#fef08a');
  topLeft.addColorStop(1, '#34d399');
  ctx.fillStyle = topLeft;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 11.8);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx - 9.4, cy);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 11.8);
  ctx.lineTo(cx + 9.4, cy);
  ctx.lineTo(cx, cy);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(cx - 9.4, cy);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx, cy + 11.8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#059669';
  ctx.beginPath();
  ctx.moveTo(cx + 9.4, cy);
  ctx.lineTo(cx, cy + 11.8);
  ctx.lineTo(cx, cy);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 11.8);
  ctx.lineTo(cx + 9.4, cy);
  ctx.lineTo(cx, cy + 11.8);
  ctx.lineTo(cx - 9.4, cy);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 4.5);
  ctx.lineTo(cx + 3.6, cy);
  ctx.lineTo(cx, cy + 4.5);
  ctx.lineTo(cx - 3.6, cy);
  ctx.closePath();
  ctx.fill();

  return sp;
}

/**
 * Credits: Bold metallic gold coin with bright 4-point star (✦) emblem & dark rim (#020617).
 */
function bakeCredit() {
  const sp = makeCanvas(40);
  const { ctx, half } = sp;
  const cx = half, cy = half;

  drawRadialAura(ctx, cx, cy, 5, 19, '#fbbf24', 0.72);

  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(cx, cy, 12.2, 0, Math.PI * 2);
  ctx.fill();

  const coinGrad = ctx.createLinearGradient(cx - 9, cy - 9, cx + 9, cy + 9);
  coinGrad.addColorStop(0, '#fef9c3');
  coinGrad.addColorStop(0.35, '#facc15');
  coinGrad.addColorStop(0.75, '#d97706');
  coinGrad.addColorStop(1, '#fbbf24');
  ctx.fillStyle = coinGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 9.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(cx, cy, 7.6, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 9.7, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? 5.8 : 2.1;
    const rx = cx + Math.cos(a) * r;
    const ry = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  ctx.fill();

  return sp;
}

/**
 * Hull Repair: Unmistakable bright white/emerald medical cross inside a rounded neon crate.
 */
function bakeRepair(size = 44) {
  const sp = makeCanvas(size);
  const { ctx, half } = sp;
  const cx = half, cy = half;
  const s = size / 44;

  drawRadialAura(ctx, cx, cy, 6 * s, 21 * s, '#4ade80', 0.78);

  const drawRoundRect = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  ctx.fillStyle = '#020617';
  drawRoundRect(cx - 13 * s, cy - 13 * s, 26 * s, 26 * s, 6 * s);
  ctx.fill();

  const crateGrad = ctx.createLinearGradient(cx, cy - 10 * s, cx, cy + 10 * s);
  crateGrad.addColorStop(0, '#10b981');
  crateGrad.addColorStop(1, '#047857');
  ctx.fillStyle = crateGrad;
  drawRoundRect(cx - 10.5 * s, cy - 10.5 * s, 21 * s, 21 * s, 4.5 * s);
  ctx.fill();

  ctx.strokeStyle = '#86efac';
  ctx.lineWidth = 1.7 * s;
  ctx.stroke();

  ctx.fillStyle = '#020617';
  ctx.fillRect(cx - 7.5 * s, cy - 3.3 * s, 15 * s, 6.6 * s);
  ctx.fillRect(cx - 3.3 * s, cy - 7.5 * s, 6.6 * s, 15 * s);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 6.4 * s, cy - 2.3 * s, 12.8 * s, 4.6 * s);
  ctx.fillRect(cx - 2.3 * s, cy - 6.4 * s, 4.6 * s, 12.8 * s);

  return sp;
}

/**
 * Tactical Pickup Beacon Orb: Large pulsing orb with bold dark backing halo (#020617),
 * vivid colored ring, and crisp vector icon (magnet, frenzy, nuke, repair).
 */
function bakeTacticalPickup(kind) {
  if (kind === 'repair') return bakeRepair(54);

  const sp = makeCanvas(56);
  const { ctx, half } = sp;
  const cx = half, cy = half;

  const palette = {
    magnet: { main: '#38bdf8', light: '#e0f2fe', dark: '#0369a1' },
    frenzy: { main: '#f97316', light: '#fef08a', dark: '#c2410c' },
    nuke:   { main: '#f43f5e', light: '#ffe4e6', dark: '#9f1239' }
  }[kind] || { main: '#38bdf8', light: '#e0f2fe', dark: '#0369a1' };

  drawRadialAura(ctx, cx, cy, 8, 27, palette.main, 0.85);

  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(cx, cy, 17.5, 0, Math.PI * 2);
  ctx.fill();

  const orbGrad = ctx.createRadialGradient(cx - 4, cy - 5, 2, cx, cy, 15);
  orbGrad.addColorStop(0, palette.dark);
  orbGrad.addColorStop(1, '#090d1f');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 14.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = palette.main;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 14.8, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = palette.light;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, 12.2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy);
  if (kind === 'magnet') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(0, 1.5, 6.2, 0, Math.PI, false);
    ctx.moveTo(-6.2, 1.5);
    ctx.lineTo(-6.2, -5.5);
    ctx.moveTo(6.2, 1.5);
    ctx.lineTo(6.2, -5.5);
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-8.3, -6.5, 4.2, 3.2);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(4.1, -6.5, 4.2, 3.2);
  } else if (kind === 'frenzy') {
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(2.2, -9.2);
    ctx.lineTo(-6.2, 1.0);
    ctx.lineTo(-0.5, 1.0);
    ctx.lineTo(-2.5, 9.2);
    ctx.lineTo(6.4, -1.2);
    ctx.lineTo(0.8, -1.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'nuke') {
    ctx.fillStyle = '#ffe4e6';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const r = i % 2 === 0 ? 9.5 : 4.0;
      const rx = Math.cos(a) * r;
      const ry = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  return sp;
}

/**
 * Orbital Saw Drone pre-baked sprite (rotated per frame).
 */
function bakeDrone() {
  const sp = makeCanvas(36);
  const { ctx, half } = sp;
  const cx = half, cy = half;

  drawRadialAura(ctx, cx, cy, 4, 17, '#22d3ee', 0.72);

  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(cx, cy, 12.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#67e8f9';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const r = i % 2 === 0 ? 11.0 : 5.2;
    const rx = cx + Math.cos(a) * r;
    const ry = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx, cy, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
  ctx.fill();

  return sp;
}

/**
 * Built-In / Medic Pod Healer Drone pre-baked sprite (distinct emerald-white cross core).
 */
function bakeHealerDrone() {
  const sp = makeCanvas(40);
  const { ctx, half } = sp;
  const cx = half, cy = half;

  drawRadialAura(ctx, cx, cy, 4, 19, '#34d399', 0.8);

  // Outer stabilizer petals
  ctx.strokeStyle = '#6ee7b7';
  ctx.lineWidth = 2.0;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 13.5, a - 0.38, a + 0.38);
    ctx.stroke();
  }

  // Bold dark contrast rim
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(cx, cy, 11.4, 0, Math.PI * 2);
  ctx.fill();

  // Emerald-white shaded medical chassis
  const grad = ctx.createRadialGradient(cx - 3, cy - 3, 1.5, cx, cy, 10);
  grad.addColorStop(0, '#ecfdf5');
  grad.addColorStop(0.55, '#34d399');
  grad.addColorStop(1, '#047857');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 9.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#d1fae5';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Crisp dark-backed white medical cross
  ctx.fillStyle = '#020617';
  ctx.fillRect(cx - 5.8, cy - 2.4, 11.6, 4.8);
  ctx.fillRect(cx - 2.4, cy - 5.8, 4.8, 11.6);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 4.8, cy - 1.6, 9.6, 3.2);
  ctx.fillRect(cx - 1.6, cy - 4.8, 3.2, 9.6);

  return sp;
}

/**
 * Tesla Proximity Mine pre-baked sprite.
 */
function bakeMine() {
  const sp = makeCanvas(40);
  const { ctx, half } = sp;
  const cx = half, cy = half;

  drawRadialAura(ctx, cx, cy, 5, 19, '#38bdf8', 0.65);

  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(cx, cy, 11.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6);
    ctx.lineTo(cx + Math.cos(a) * 12.2, cy + Math.sin(a) * 12.2);
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 12.2, cy + Math.sin(a) * 12.2, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(cx, cy, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.0, 0, Math.PI * 2);
  ctx.fill();

  return sp;
}

/* =========================================================
   v3: RICH LAYERED SPACE BACKGROUNDS (5 BIOME NEBULAE,
   DISTANT SHADED PLANETS & RINGED MOONS, STATION WRECKS,
   DESTRUCTIBLE SHADED ROCKY ASTEROIDS)
   ========================================================= */

/**
 * Bake a calm multi-tone nebula cloud tile for one of the 5 cosmic biomes.
 * Low-contrast deep tones ensure gameplay projectiles & collectibles stay razor-clear.
 */
function bakeBiomeNebula(palette) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const blobs = [
    { x: 135, y: 145, r: 195, rgb: palette[0], a: 0.24 },
    { x: 385, y: 130, r: 175, rgb: palette[1], a: 0.20 },
    { x: 275, y: 360, r: 215, rgb: palette[2], a: 0.18 },
    { x: 110, y: 390, r: 155, rgb: palette[1], a: 0.16 },
    { x: 360, y: 325, r: 140, rgb: palette[3], a: 0.14 }
  ];

  for (const b of blobs) {
    const g = ctx.createRadialGradient(b.x, b.y, 12, b.x, b.y, b.r);
    g.addColorStop(0, `rgba(${b.rgb}, ${b.a})`);
    g.addColorStop(0.55, `rgba(${b.rgb}, ${(b.a * 0.34).toFixed(3)})`);
    g.addColorStop(1, 'rgba(4, 6, 15, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle wispy dust filaments
  ctx.strokeStyle = `rgba(${palette[3]}, 0.06)`;
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(40, 210);
  ctx.quadraticCurveTo(210, 120, 440, 260);
  ctx.stroke();

  ctx.strokeStyle = `rgba(${palette[0]}, 0.055)`;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(85, 420);
  ctx.quadraticCurveTo(260, 320, 465, 385);
  ctx.stroke();

  return c;
}

/**
 * Bake a distant shaded planet or ringed moon onto an offscreen canvas.
 * Uses lit hemisphere gradients, dark terminator shading, atmospheric limb rim,
 * surface cloud bands or craters, and optional tilted planetary rings.
 */
function bakePlanet(spec) {
  const size = spec.hasRings ? 256 : 192;
  const sp = makeCanvas(size, size, 1); // 1x offscreen is plenty for soft distant planets
  const { ctx, half } = sp;
  const cx = half;
  const cy = half;
  const r = spec.radius || 58;

  // 1) Soft atmospheric halo
  const halo = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.28, r * 0.5, cx, cy, r * 1.48);
  halo.addColorStop(0, `rgba(${spec.atmoRgb}, 0.22)`);
  halo.addColorStop(0.65, `rgba(${spec.atmoRgb}, 0.08)`);
  halo.addColorStop(1, `rgba(${spec.atmoRgb}, 0)`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.48, 0, Math.PI * 2);
  ctx.fill();

  const drawRings = (frontHalf) => {
    if (!spec.hasRings) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spec.ringTilt || -0.34);
    const startA = frontHalf ? 0 : Math.PI;
    const endA = frontHalf ? Math.PI : Math.PI * 2;

    // Outer dusty ring band
    ctx.strokeStyle = `rgba(${spec.ringRgb}, ${frontHalf ? 0.34 : 0.22})`;
    ctx.lineWidth = r * 0.22;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.82, r * 0.44, 0, startA, endA);
    ctx.stroke();

    // Crisp inner bright ringlet
    ctx.strokeStyle = `rgba(${spec.ringHighlightRgb || spec.ringRgb}, ${frontHalf ? 0.48 : 0.26})`;
    ctx.lineWidth = r * 0.07;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.52, r * 0.36, 0, startA, endA);
    ctx.stroke();
    ctx.restore();
  };

  // Back half of planetary rings
  drawRings(false);

  // 2) Planet body with lit/dark hemisphere shading
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  const bodyGrad = ctx.createRadialGradient(
    cx - r * 0.38,
    cy - r * 0.36,
    r * 0.08,
    cx + r * 0.12,
    cy + r * 0.14,
    r * 1.18
  );
  bodyGrad.addColorStop(0, spec.litColor);
  bodyGrad.addColorStop(0.48, spec.midColor);
  bodyGrad.addColorStop(0.84, spec.darkColor);
  bodyGrad.addColorStop(1, '#040712');
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Surface details: gas giant bands or rocky craters
  if (spec.style === 'banded') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spec.bandTilt || -0.22);
    for (let i = -3; i <= 3; i++) {
      ctx.fillStyle = i % 2 === 0 ? `rgba(${spec.bandRgb}, 0.18)` : 'rgba(6, 10, 24, 0.16)';
      ctx.fillRect(-r * 1.15, i * (r * 0.24) - r * 0.06, r * 2.3, r * 0.13);
    }
    ctx.restore();
  } else {
    const craters = [
      { ox: -0.32, oy: -0.22, cr: 0.17 },
      { ox: 0.14, oy: -0.34, cr: 0.11 },
      { ox: -0.1, oy: 0.2, cr: 0.22 },
      { ox: 0.3, oy: 0.08, cr: 0.14 },
      { ox: -0.44, oy: 0.18, cr: 0.09 }
    ];
    for (const c of craters) {
      const x = cx + c.ox * r;
      const y = cy + c.oy * r;
      const cr = c.cr * r;
      ctx.fillStyle = 'rgba(4, 7, 18, 0.28)';
      ctx.beginPath();
      ctx.arc(x, y, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(${spec.atmoRgb}, 0.2)`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, cr, Math.PI * 0.85, Math.PI * 1.75);
      ctx.stroke();
    }
  }

  // Deep terminator crescent shadow for 3D planetary roundness
  const shadowGrad = ctx.createRadialGradient(
    cx - r * 0.55,
    cy - r * 0.45,
    r * 0.35,
    cx + r * 0.22,
    cy + r * 0.22,
    r * 1.15
  );
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  shadowGrad.addColorStop(0.58, 'rgba(4, 6, 16, 0.22)');
  shadowGrad.addColorStop(0.85, 'rgba(3, 5, 14, 0.72)');
  shadowGrad.addColorStop(1, 'rgba(2, 4, 12, 0.92)');
  ctx.fillStyle = shadowGrad;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Subtle lit atmospheric rim crescent
  ctx.strokeStyle = `rgba(${spec.atmoRgb}, 0.45)`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.2, Math.PI * 0.72, Math.PI * 1.72);
  ctx.stroke();
  ctx.restore();

  // Front half of planetary rings
  drawRings(true);

  return sp;
}

/**
 * Bake mid-background drifting space station wrecks / derelict hull fragments.
 */
function bakeSpaceWreck(variant) {
  const sp = makeCanvas(96, 96, 1);
  const { ctx, half } = sp;
  ctx.save();
  ctx.translate(half, half);

  if (variant === 0) {
    // Broken solar-truss satellite wreck
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-36, -6);
    ctx.lineTo(34, 8);
    ctx.moveTo(-14, -22);
    ctx.lineTo(-4, 24);
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-38, -14, 22, 12);
    ctx.strokeRect(-38, -14, 22, 12);
    ctx.fillRect(14, 2, 22, 12);
    ctx.strokeRect(14, 2, 22, 12);

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.stroke();

    // Dim amber derelict beacon dot
    ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.beginPath();
    ctx.arc(2, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 1) {
    // Cracked cruiser bulkhead plating
    ctx.fillStyle = '#141e33';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-32, -16);
    ctx.lineTo(18, -24);
    ctx.lineTo(30, -2);
    ctx.lineTo(12, 10);
    ctx.lineTo(22, 24);
    ctx.lineTo(-18, 20);
    ctx.lineTo(-26, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#0b1120';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, -12);
    ctx.lineTo(14, 8);
    ctx.moveTo(4, -20);
    ctx.lineTo(-6, 16);
    ctx.stroke();

    ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.fillRect(-10, -4, 7, 3);
  } else {
    // Broken ring-station segment
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(0, 0, 28, -0.8, 1.7);
    ctx.stroke();

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 33, -0.8, 1.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 23, -0.8, 1.7);
    ctx.stroke();

    ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
    ctx.beginPath();
    ctx.arc(20, 19, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return sp;
}

/**
 * Bake destructible rocky shaded space asteroid variants with dark outline,
 * faceted basalt shading, craters, and subtle mineral veins.
 */
function bakeAsteroid(variant) {
  const sp = makeCanvas(80, 80);
  const { ctx, half } = sp;
  const cx = half;
  const cy = half;
  const r = 30;

  const presets = [
    { pts: [1.0, 0.86, 1.04, 0.78, 0.96, 1.05, 0.84, 0.94, 0.88], lit: '#64748b', mid: '#334155', dark: '#1e293b', vein: '#38bdf8' },
    { pts: [0.92, 1.06, 0.82, 0.98, 1.04, 0.88, 0.95, 0.80, 1.02], lit: '#78716c', mid: '#44403c', dark: '#292524', vein: '#f59e0b' },
    { pts: [1.04, 0.84, 0.94, 1.06, 0.82, 0.92, 1.02, 0.88, 0.90], lit: '#6b7280', mid: '#374151', dark: '#1f2937', vein: '#34d399' },
    { pts: [0.88, 1.02, 0.96, 0.82, 1.06, 0.92, 0.84, 1.04, 0.94], lit: '#71717a', mid: '#3f3f46', dark: '#18181b', vein: '#c084fc' }
  ];
  const cfg = presets[variant % presets.length];
  const n = cfg.pts.length;

  const tracePoly = (scale) => {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = r * cfg.pts[i] * scale;
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  // Dark contrast outline
  ctx.fillStyle = '#020617';
  tracePoly(1.09);
  ctx.fill();

  // Shaded rocky body
  const rockGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  rockGrad.addColorStop(0, cfg.lit);
  rockGrad.addColorStop(0.52, cfg.mid);
  rockGrad.addColorStop(1, cfg.dark);
  ctx.fillStyle = rockGrad;
  tracePoly(1.0);
  ctx.fill();

  // Clip interior for faceted ridge planes, craters & glowing ore veins
  ctx.save();
  tracePoly(1.0);
  ctx.clip();

  // Lit upper-left facet plane
  ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
  ctx.beginPath();
  ctx.moveTo(cx - r, cy - r);
  ctx.lineTo(cx + r * 0.55, cy - r * 0.8);
  ctx.lineTo(cx - r * 0.12, cy + r * 0.08);
  ctx.lineTo(cx - r * 0.9, cy + r * 0.35);
  ctx.closePath();
  ctx.fill();

  // Deep shaded lower-right ridge
  ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
  ctx.beginPath();
  ctx.moveTo(cx + r, cy + r);
  ctx.lineTo(cx + r * 0.85, cy - r * 0.25);
  ctx.lineTo(cx - r * 0.05, cy + r * 0.1);
  ctx.lineTo(cx - r * 0.4, cy + r);
  ctx.closePath();
  ctx.fill();

  // Craters
  const craters = [
    { x: cx - 8, y: cy - 6, cr: 6.2 },
    { x: cx + 9, y: cy + 5, cr: 5.0 },
    { x: cx - 3, y: cy + 12, cr: 3.8 }
  ];
  for (const cr of craters) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
    ctx.beginPath();
    ctx.arc(cr.x, cr.y, cr.cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(cr.x, cr.y, cr.cr, Math.PI * 0.75, Math.PI * 1.75);
    ctx.stroke();
  }

  // Subtle mineral ore fissure
  ctx.strokeStyle = cfg.vein;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy + 4);
  ctx.lineTo(cx - 2, cy - 2);
  ctx.lineTo(cx + 8, cy - 9);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Crisp rocky specular rim
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
  ctx.lineWidth = 1.4;
  tracePoly(0.99);
  ctx.stroke();

  return sp;
}

/* =========================================================
   v3: REALISTIC-LEANING MULTI-STAGE EXPLOSION STAMPS
   (Fireball Puffs, Dark Dissipating Smoke, Thermal Flash, Embers)
   ========================================================= */

/**
 * Soft fiery fireball puff stamp (0: bright yellow-amber, 1: rich orange, 2: deep ember red-orange).
 */
function bakeFireballPuff(variant = 0) {
  const sp = makeCanvas(64, 64);
  const { ctx, half } = sp;
  const cx = half;
  const cy = half;

  const palettes = [
    { core: '255, 251, 214', mid: '251, 191, 36', outer: '234, 88, 12' },
    { core: '254, 240, 138', mid: '249, 115, 22', outer: '194, 65, 12' },
    { core: '253, 186, 116', mid: '234, 88, 12', outer: '153, 27, 27' }
  ];
  const pal = palettes[variant % palettes.length];

  // Multi-lobe turbulent fire cloud so it looks organic instead of a plain circle
  const lobes = [
    { ox: 0, oy: 0, r: 28 },
    { ox: -7, oy: -5, r: 19 },
    { ox: 8, oy: -4, r: 18 },
    { ox: -4, oy: 7, r: 17 },
    { ox: 6, oy: 6, r: 16 }
  ];

  for (let i = 0; i < lobes.length; i++) {
    const l = lobes[i];
    const g = ctx.createRadialGradient(cx + l.ox, cy + l.oy, 2, cx + l.ox, cy + l.oy, l.r);
    g.addColorStop(0, `rgba(${pal.core}, ${i === 0 ? 0.92 : 0.65})`);
    g.addColorStop(0.38, `rgba(${pal.mid}, ${i === 0 ? 0.78 : 0.52})`);
    g.addColorStop(0.75, `rgba(${pal.outer}, 0.28)`);
    g.addColorStop(1, `rgba(${pal.outer}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx + l.ox, cy + l.oy, l.r, 0, Math.PI * 2);
    ctx.fill();
  }

  return sp;
}

/**
 * Dark billowing dissipating smoke cloud stamp (for post-explosion smoke & low-HP ship smoke).
 */
function bakeSmokePuff(variant = 0) {
  const sp = makeCanvas(64, 64);
  const { ctx, half } = sp;
  const cx = half;
  const cy = half;

  const baseRgb = variant === 0 ? '30, 41, 59' : '51, 65, 85';
  const rimRgb = variant === 0 ? '15, 23, 42' : '30, 41, 59';

  const lobes = [
    { ox: 0, oy: 0, r: 27 },
    { ox: -8, oy: -4, r: 20 },
    { ox: 7, oy: -6, r: 18 },
    { ox: -5, oy: 8, r: 18 },
    { ox: 8, oy: 6, r: 17 }
  ];

  for (let i = 0; i < lobes.length; i++) {
    const l = lobes[i];
    const g = ctx.createRadialGradient(cx + l.ox - 2, cy + l.oy - 2, 2, cx + l.ox, cy + l.oy, l.r);
    g.addColorStop(0, `rgba(${baseRgb}, ${i === 0 ? 0.72 : 0.48})`);
    g.addColorStop(0.62, `rgba(${rimRgb}, 0.34)`);
    g.addColorStop(1, `rgba(${rimRgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx + l.ox, cy + l.oy, l.r, 0, Math.PI * 2);
    ctx.fill();
  }

  return sp;
}

/**
 * White-hot thermal flash core stamp (brief intense detonation flash on impact/kill).
 */
function bakeThermalFlash() {
  const sp = makeCanvas(72, 72);
  const { ctx, half } = sp;
  const cx = half;
  const cy = half;

  const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 34);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.25, 'rgba(255, 252, 230, 0.94)');
  g.addColorStop(0.55, 'rgba(251, 191, 36, 0.45)');
  g.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fill();

  // Crisp subtle 4-point flare spikes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 28, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, cy, 3.2, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  return sp;
}

/**
 * Hot glowing ember spark stamp (oriented along +X so velocity angle rotates it cleanly).
 */
function bakeEmberSpark() {
  const sp = makeCanvas(24, 12);
  const { ctx, halfW, halfH } = sp;

  const g = ctx.createRadialGradient(halfW, halfH, 1, halfW, halfH, 10);
  g.addColorStop(0, 'rgba(255, 251, 214, 0.95)');
  g.addColorStop(0.45, 'rgba(251, 146, 60, 0.65)');
  g.addColorStop(1, 'rgba(234, 88, 12, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sp.w, sp.h);

  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.ellipse(halfW + 1, halfH, 6.2, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  return sp;
}

/**
 * Nitro Flame / Solar Flare sizzling burning patch stamp (drawn beneath ships on boost wake).
 */
function bakeFirePatch(isSolar = false) {
  const sp = makeCanvas(72, 72);
  const { ctx, half } = sp;
  const cx = half, cy = half;

  const core = isSolar ? '255, 251, 235' : '254, 240, 138';
  const mid = isSolar ? '250, 204, 21' : '249, 115, 22';
  const outer = isSolar ? '234, 88, 12' : '185, 28, 28';

  const lobes = [
    { ox: 0, oy: 0, r: 32 },
    { ox: -10, oy: -6, r: 21 },
    { ox: 11, oy: -5, r: 20 },
    { ox: -7, oy: 10, r: 19 },
    { ox: 9, oy: 8, r: 21 }
  ];
  for (let i = 0; i < lobes.length; i++) {
    const l = lobes[i];
    const g = ctx.createRadialGradient(cx + l.ox, cy + l.oy, 2, cx + l.ox, cy + l.oy, l.r);
    g.addColorStop(0, `rgba(${core}, ${i === 0 ? 0.85 : 0.55})`);
    g.addColorStop(0.42, `rgba(${mid}, ${i === 0 ? 0.65 : 0.42})`);
    g.addColorStop(0.78, `rgba(${outer}, 0.24)`);
    g.addColorStop(1, `rgba(${outer}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx + l.ox, cy + l.oy, l.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hot incandescent center ring
  ctx.strokeStyle = isSolar ? 'rgba(255, 251, 235, 0.7)' : 'rgba(253, 224, 71, 0.58)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.stroke();

  return sp;
}

/**
 * Cyber Sakura blossom petal stamp for the sakura_cyber thruster trail.
 */
function bakeSakuraPetal() {
  const sp = makeCanvas(20, 20);
  const { ctx, half } = sp;
  drawRadialAura(ctx, half, half, 1, 9, '#f472b6', 0.6);

  ctx.fillStyle = '#f472b6';
  ctx.beginPath();
  ctx.moveTo(half + 6.5, half);
  ctx.quadraticCurveTo(half + 1, half - 4.8, half - 5.5, half - 2.2);
  ctx.quadraticCurveTo(half - 3.2, half, half - 5.5, half + 2.2);
  ctx.quadraticCurveTo(half + 1, half + 4.8, half + 6.5, half);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fdf2f8';
  ctx.beginPath();
  ctx.ellipse(half + 1.2, half, 2.8, 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  return sp;
}

/**
 * Four-point golden-white star spark stamp for stardust_galaxy trail & Sovereign Aura.
 */
function bakeStarSpark() {
  const sp = makeCanvas(24, 24);
  const { ctx, half } = sp;
  drawRadialAura(ctx, half, half, 1, 11, '#fbbf24', 0.65);

  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? 8.2 : 2.2;
    const rx = half + Math.cos(a) * r;
    const ry = half + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(half, half, 2.0, 0, Math.PI * 2);
  ctx.fill();
  return sp;
}

/**
 * Bake a player bullet sprite for a given weapon kind and hex color.
 * Oriented pointing along +X (angle = 0) so engine.js simply rotates & draws.
 */
function bakePlayerBullet(kind, color) {
  const rgb = hexToRgb(color);
  if (kind === 'rail' || kind === 'rail_laser') {
    const sp = makeCanvas(50, 20);
    const { ctx, halfW, halfH } = sp;

    const g = ctx.createRadialGradient(halfW, halfH, 2, halfW, halfH, 23);
    g.addColorStop(0, `rgba(${rgb}, 0.72)`);
    g.addColorStop(0.55, `rgba(${rgb}, 0.22)`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, sp.w, sp.h);

    const drawCapsule = (x, y, w, h, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.arc(x + w - r, y + r, r, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.lineTo(x + r, y + h);
      ctx.arc(x + r, y + r, r, Math.PI * 0.5, Math.PI * 1.5);
      ctx.closePath();
    };

    ctx.fillStyle = color;
    drawCapsule(halfW - 18, halfH - 3.2, 36, 6.4, 3.2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    drawCapsule(halfW - 14, halfH - 1.4, 28, 2.8, 1.4);
    ctx.fill();
    return sp;
  }

  if (kind === 'void_lance') {
    const sp = makeCanvas(44, 24);
    const { ctx, halfW, halfH } = sp;

    drawRadialAura(ctx, halfW, halfH, 3, 18, color, 0.72);

    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.moveTo(halfW + 17, halfH);
    ctx.lineTo(halfW + 2, halfH - 6.8);
    ctx.lineTo(halfW - 14, halfH - 4.2);
    ctx.lineTo(halfW - 9, halfH);
    ctx.lineTo(halfW - 14, halfH + 4.2);
    ctx.lineTo(halfW + 2, halfH + 6.8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(halfW + 15, halfH);
    ctx.lineTo(halfW + 1, halfH - 4.8);
    ctx.lineTo(halfW - 11.5, halfH - 2.8);
    ctx.lineTo(halfW - 7, halfH);
    ctx.lineTo(halfW - 11.5, halfH + 2.8);
    ctx.lineTo(halfW + 1, halfH + 4.8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(halfW + 14.5, halfH);
    ctx.lineTo(halfW - 6, halfH - 1.5);
    ctx.lineTo(halfW - 6, halfH + 1.5);
    ctx.closePath();
    ctx.fill();
    return sp;
  }

  if (kind === 'missile' || kind === 'autolock') {
    const sp = makeCanvas(34, 22);
    const { ctx, halfW, halfH } = sp;

    drawRadialAura(ctx, halfW - 2, halfH, 2, 13, color, 0.68);

    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.moveTo(halfW + 13, halfH);
    ctx.lineTo(halfW - 8.5, halfH - 6.5);
    ctx.lineTo(halfW - 5, halfH);
    ctx.lineTo(halfW - 8.5, halfH + 6.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(halfW + 11, halfH);
    ctx.lineTo(halfW - 6.5, halfH - 4.6);
    ctx.lineTo(halfW - 3.8, halfH);
    ctx.lineTo(halfW - 6.5, halfH + 4.6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(halfW + 10.5, halfH);
    ctx.lineTo(halfW + 1.5, halfH - 1.9);
    ctx.lineTo(halfW + 1.5, halfH + 1.9);
    ctx.closePath();
    ctx.fill();
    return sp;
  }

  if (kind === 'nova' || kind === 'nova_wave') {
    const sp = makeCanvas(34, 34);
    const { ctx, half } = sp;
    drawRadialAura(ctx, half, half, 3, 16, color, 0.78);

    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(half, half, 9.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? 8.2 : 4.8;
      const rx = half + Math.cos(a) * r;
      const ry = half + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(half, half, 3.4, 0, Math.PI * 2);
    ctx.fill();
    return sp;
  }

  if (kind === 'flak' || kind === 'flak_healer') {
    const sp = makeCanvas(30, 30);
    const { ctx, half } = sp;
    drawRadialAura(ctx, half, half, 3, 14, color, 0.72);
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(half, half, 8.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(half, half, 6.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(half, half, 3.0, 0, Math.PI * 2);
    ctx.fill();
    return sp;
  }

  const sp = makeCanvas(30, 18);
  const { ctx, halfW, halfH } = sp;
  drawRadialAura(ctx, halfW, halfH, 2, 12, color, 0.65);

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(halfW, halfH, 8.5, 4.0, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(halfW + 1.2, halfH, 5.0, 1.9, 0, 0, Math.PI * 2);
  ctx.fill();

  return sp;
}

/**
 * Bake an enemy projectile orb stamp with bold dark outline (#020617)
 * + vivid neon outer ring + blazing white core so threats are unmistakably legible.
 */
function bakeEnemyBullet(color, radiusBucket) {
  const r = Math.max(4, Math.min(12, radiusBucket));
  const size = Math.ceil((r + 9) * 2);
  const sp = makeCanvas(size);
  const { ctx, half } = sp;

  drawRadialAura(ctx, half, half, r * 0.6, half - 1, color, 0.7);

  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(half, half, r + 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(half, half, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(half, half, r * 0.48, 0, Math.PI * 2);
  ctx.fill();

  return sp;
}

/**
 * Bake a soft radial glow dot stamp for particles, black holes, or engine flares.
 */
function bakeGlowDot(color) {
  const sp = makeCanvas(32);
  drawRadialAura(sp.ctx, sp.half, sp.half, 2, 15, color, 0.85);
  return sp;
}

/**
 * Creates the pre-rendered SpriteBank used by the renderer/engine.
 */
export function createSpriteBank() {
  const collectibles = {
    xpSmall: bakeXpSmall(),
    xpMed: bakeXpMed(),
    xpLarge: bakeXpLarge(),
    credit: bakeCredit(),
    repair: bakeRepair(44),
    heal: bakeRepair(44),
    pickup_magnet: bakeTacticalPickup('magnet'),
    pickup_frenzy: bakeTacticalPickup('frenzy'),
    pickup_nuke: bakeTacticalPickup('nuke'),
    pickup_repair: bakeTacticalPickup('repair')
  };

  const drone = bakeDrone();
  const healerDrone = bakeHealerDrone();
  const mine = bakeMine();

  // 5 Cosmic Sector Biome Nebulae (deep low-contrast palettes)
  const biomeNebulas = [
    // 0: Obsidian Void
    bakeBiomeNebula(['30, 27, 75', '23, 37, 84', '49, 16, 72', '30, 64, 110']),
    // 1: Crimson Nebula Drift
    bakeBiomeNebula(['90, 18, 42', '68, 16, 56', '115, 29, 44', '140, 48, 62']),
    // 2: Emerald Ion Belt
    bakeBiomeNebula(['12, 68, 66', '15, 52, 74', '18, 84, 62', '34, 112, 108']),
    // 3: Amber Asteroid Field
    bakeBiomeNebula(['92, 52, 16', '58, 36, 22', '76, 42, 34', '128, 76, 24']),
    // 4: Violet Singularity Rift
    bakeBiomeNebula(['68, 22, 118', '42, 18, 92', '96, 24, 116', '78, 48, 152'])
  ];
  const nebula = biomeNebulas[0];

  // Distant shaded planets & ringed moons (pre-baked once)
  const planets = [
    bakePlanet({
      radius: 56,
      litColor: '#4f7ea8',
      midColor: '#1e3a5f',
      darkColor: '#0c192c',
      atmoRgb: '56, 189, 248',
      style: 'banded',
      bandRgb: '125, 211, 252',
      bandTilt: -0.25,
      hasRings: true,
      ringTilt: -0.32,
      ringRgb: '148, 163, 184',
      ringHighlightRgb: '186, 230, 253'
    }),
    bakePlanet({
      radius: 52,
      litColor: '#b45349',
      midColor: '#6b2330',
      darkColor: '#260b16',
      atmoRgb: '251, 113, 133',
      style: 'cratered',
      hasRings: false
    }),
    bakePlanet({
      radius: 60,
      litColor: '#3b8c7e',
      midColor: '#164e4a',
      darkColor: '#071f22',
      atmoRgb: '52, 211, 153',
      style: 'banded',
      bandRgb: '110, 231, 183',
      bandTilt: 0.18,
      hasRings: true,
      ringTilt: 0.28,
      ringRgb: '94, 234, 212',
      ringHighlightRgb: '204, 251, 241'
    }),
    bakePlanet({
      radius: 48,
      litColor: '#b88346',
      midColor: '#6b421c',
      darkColor: '#24140a',
      atmoRgb: '251, 191, 36',
      style: 'cratered',
      hasRings: false
    }),
    bakePlanet({
      radius: 58,
      litColor: '#8652b8',
      midColor: '#3f1e6b',
      darkColor: '#160929',
      atmoRgb: '192, 132, 252',
      style: 'banded',
      bandRgb: '216, 180, 254',
      bandTilt: -0.15,
      hasRings: true,
      ringTilt: -0.4,
      ringRgb: '192, 132, 252',
      ringHighlightRgb: '243, 232, 255'
    }),
    bakePlanet({
      radius: 44,
      litColor: '#8b9cb3',
      midColor: '#475569',
      darkColor: '#172033',
      atmoRgb: '148, 163, 184',
      style: 'cratered',
      hasRings: false
    })
  ];

  // Mid-background drifting space wrecks
  const wrecks = [bakeSpaceWreck(0), bakeSpaceWreck(1), bakeSpaceWreck(2)];

  // Destructible shaded rocky space asteroids
  const asteroids = [bakeAsteroid(0), bakeAsteroid(1), bakeAsteroid(2), bakeAsteroid(3)];

  // Multi-stage realistic-leaning explosion & v4 FX stamps
  const fx = {
    fireballPuffs: [bakeFireballPuff(0), bakeFireballPuff(1), bakeFireballPuff(2)],
    smokePuffs: [bakeSmokePuff(0), bakeSmokePuff(1)],
    thermalFlash: bakeThermalFlash(),
    emberSpark: bakeEmberSpark(),
    firePatch: bakeFirePatch(false),
    solarPatch: bakeFirePatch(true),
    sakuraPetal: bakeSakuraPetal(),
    starSpark: bakeStarSpark()
  };

  const bulletCache = new Map();
  const enemyBulletCache = new Map();
  const glowCache = new Map();

  function getBulletSprite(kind = 'pulse', color = '#38bdf8') {
    const key = `${kind}|${color}`;
    let sp = bulletCache.get(key);
    if (!sp) {
      if (bulletCache.size >= 100) {
        const firstKey = bulletCache.keys().next().value;
        bulletCache.delete(firstKey);
      }
      sp = bakePlayerBullet(kind, color);
      bulletCache.set(key, sp);
    }
    return sp;
  }

  function getEnemyBulletSprite(color = '#fb7185', radius = 6) {
    const rBucket = Math.round(radius);
    const key = `${color}|${rBucket}`;
    let sp = enemyBulletCache.get(key);
    if (!sp) {
      if (enemyBulletCache.size >= 40) {
        const firstKey = enemyBulletCache.keys().next().value;
        enemyBulletCache.delete(firstKey);
      }
      sp = bakeEnemyBullet(color, rBucket);
      enemyBulletCache.set(key, sp);
    }
    return sp;
  }

  function getGlowDot(color = '#38bdf8') {
    let sp = glowCache.get(color);
    if (!sp) {
      if (glowCache.size >= 64) {
        const firstKey = glowCache.keys().next().value;
        glowCache.delete(firstKey);
      }
      sp = bakeGlowDot(color);
      glowCache.set(color, sp);
    }
    return sp;
  }

  return {
    collectibles,
    drone,
    healerDrone,
    mine,
    nebula,
    biomeNebulas,
    planets,
    wrecks,
    asteroids,
    fx,
    getBulletSprite,
    getEnemyBulletSprite,
    getGlowDot
  };
}
