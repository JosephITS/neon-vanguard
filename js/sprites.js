/**
 * Neon Vanguard v2 — Offscreen Sprite & Stamp Bank
 * Zero ctx.shadowBlur in runtime render loop: all glows, high-contrast collectibles,
 * bullets, drones, mines, and subtle nebula backdrops are pre-baked onto offscreen
 * canvases with radial gradients and bold dark backing halos (#020617) for crisp
 * 60–120 FPS mobile rendering and instant visual readability.
 */

const BAKE_SCALE = 2; // HiDPI 2x offscreen baking for crispness on mobile screens

function makeCanvas(logicalW, logicalH = logicalW) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(logicalW * BAKE_SCALE);
  c.height = Math.ceil(logicalH * BAKE_SCALE);
  const ctx = c.getContext('2d');
  ctx.scale(BAKE_SCALE, BAKE_SCALE);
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

  // Soft electric lime outer glow
  drawRadialAura(ctx, cx, cy, 4, 15, '#a3e635', 0.65);

  // Bold dark backing halo (#020617) so it pops against deep space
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

  // Electric lime-green hexagonal capsule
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

  // Bright white inner core bar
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

  // Subtle outer energy ring
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 13.2, 0, Math.PI * 2);
  ctx.stroke();

  // Bold dark backing halo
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

  // Golden-cyan 4-point energy cell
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

  // Crisp hot core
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

  // Outer emerald-gold beacon ring
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, 16.5, 0, Math.PI * 2);
  ctx.stroke();

  // Dark backing octagon/diamond
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 14.5);
  ctx.lineTo(cx + 12.2, cy);
  ctx.lineTo(cx, cy + 14.5);
  ctx.lineTo(cx - 12.2, cy);
  ctx.closePath();
  ctx.fill();

  // Octahedral crystal facets (emerald & radiant gold)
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

  // Crisp bright rim
  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 11.8);
  ctx.lineTo(cx + 9.4, cy);
  ctx.lineTo(cx, cy + 11.8);
  ctx.lineTo(cx - 9.4, cy);
  ctx.closePath();
  ctx.stroke();

  // Radiant center gem core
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

  // Bold dark backing rim
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(cx, cy, 12.2, 0, Math.PI * 2);
  ctx.fill();

  // Metallic gold coin body
  const coinGrad = ctx.createLinearGradient(cx - 9, cy - 9, cx + 9, cy + 9);
  coinGrad.addColorStop(0, '#fef9c3');
  coinGrad.addColorStop(0.35, '#facc15');
  coinGrad.addColorStop(0.75, '#d97706');
  coinGrad.addColorStop(1, '#fbbf24');
  ctx.fillStyle = coinGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 9.8, 0, Math.PI * 2);
  ctx.fill();

  // Inner embossed coin ring
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(cx, cy, 7.6, 0, Math.PI * 2);
  ctx.stroke();

  // Outer specular rim
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 9.7, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp bright 4-point star (✦) emblem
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

  // Bold dark backing halo
  ctx.fillStyle = '#020617';
  drawRoundRect(cx - 13 * s, cy - 13 * s, 26 * s, 26 * s, 6 * s);
  ctx.fill();

  // Deep emerald crate interior
  const crateGrad = ctx.createLinearGradient(cx, cy - 10 * s, cx, cy + 10 * s);
  crateGrad.addColorStop(0, '#10b981');
  crateGrad.addColorStop(1, '#047857');
  ctx.fillStyle = crateGrad;
  drawRoundRect(cx - 10.5 * s, cy - 10.5 * s, 21 * s, 21 * s, 4.5 * s);
  ctx.fill();

  // Bright emerald neon border
  ctx.strokeStyle = '#86efac';
  ctx.lineWidth = 1.7 * s;
  ctx.stroke();

  // Bold white medical cross with subtle dark outline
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

  // Large radiant aura
  drawRadialAura(ctx, cx, cy, 8, 27, palette.main, 0.85);

  // Dark contrast halo
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(cx, cy, 17.5, 0, Math.PI * 2);
  ctx.fill();

  // Inner metallic dark orb fill
  const orbGrad = ctx.createRadialGradient(cx - 4, cy - 5, 2, cx, cy, 15);
  orbGrad.addColorStop(0, palette.dark);
  orbGrad.addColorStop(1, '#090d1f');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 14.8, 0, Math.PI * 2);
  ctx.fill();

  // Bright neon beacon rim
  ctx.strokeStyle = palette.main;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 14.8, 0, Math.PI * 2);
  ctx.stroke();

  // Inner specular hairline ring
  ctx.strokeStyle = palette.light;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, 12.2, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp icon per tactical pickup
  ctx.save();
  ctx.translate(cx, cy);
  if (kind === 'magnet') {
    // Bold U-shaped horseshoe magnet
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

    // Red/cyan magnet tips
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-8.3, -6.5, 4.2, 3.2);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(4.1, -6.5, 4.2, 3.2);
  } else if (kind === 'frenzy') {
    // Crisp high-voltage lightning bolt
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
    // EMP Nova 8-point shock star + core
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

  // Dark contrast halo
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(cx, cy, 12.2, 0, Math.PI * 2);
  ctx.fill();

  // 6-blade saw star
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

  // Hub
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
 * Tesla Proximity Mine pre-baked sprite.
 */
function bakeMine() {
  const sp = makeCanvas(40);
  const { ctx, half } = sp;
  const cx = half, cy = half;

  drawRadialAura(ctx, cx, cy, 5, 19, '#38bdf8', 0.65);

  // Dark backing silhouette + prongs
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(cx, cy, 11.5, 0, Math.PI * 2);
  ctx.fill();

  // 4 Tesla prongs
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

  // Octagonal casing
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(cx, cy, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bright cyan-white Tesla core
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

/**
 * Pre-rendered subtle space nebula backdrop (drawn once on a 512x512 offscreen canvas
 * and composited calmly behind the playfield so foreground sprites pop).
 */
function bakeNebulaBackdrop() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const blobs = [
    { x: 140, y: 150, r: 190, color: 'rgba(30, 27, 75, 0.22)' },
    { x: 380, y: 130, r: 170, color: 'rgba(23, 37, 84, 0.18)' },
    { x: 280, y: 360, r: 210, color: 'rgba(49, 16, 72, 0.14)' },
    { x: 110, y: 390, r: 150, color: 'rgba(15, 38, 70, 0.16)' }
  ];

  for (const b of blobs) {
    const g = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, b.r);
    g.addColorStop(0, b.color);
    g.addColorStop(0.6, b.color.replace(/[\d.]+\)$/, '0.05)'));
    g.addColorStop(1, 'rgba(4, 6, 15, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }

  return c;
}

/**
 * Bake a player bullet sprite for a given weapon kind and hex color.
 * Oriented pointing along +X (angle = 0) so engine.js simply rotates & draws.
 */
function bakePlayerBullet(kind, color) {
  const rgb = hexToRgb(color);
  if (kind === 'rail') {
    const sp = makeCanvas(50, 20);
    const { ctx, halfW, halfH } = sp;

    // Soft outer glow capsule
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

    // Outer beam
    ctx.fillStyle = color;
    drawCapsule(halfW - 18, halfH - 3.2, 36, 6.4, 3.2);
    ctx.fill();

    // Hot white core
    ctx.fillStyle = '#ffffff';
    drawCapsule(halfW - 14, halfH - 1.4, 28, 2.8, 1.4);
    ctx.fill();
    return sp;
  }

  if (kind === 'missile') {
    const sp = makeCanvas(32, 22);
    const { ctx, halfW, halfH } = sp;

    drawRadialAura(ctx, halfW - 2, halfH, 2, 12, color, 0.65);

    // Dark outline
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.moveTo(halfW + 12, halfH);
    ctx.lineTo(halfW - 8, halfH - 6.2);
    ctx.lineTo(halfW - 5, halfH);
    ctx.lineTo(halfW - 8, halfH + 6.2);
    ctx.closePath();
    ctx.fill();

    // Missile dart body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(halfW + 10, halfH);
    ctx.lineTo(halfW - 6.5, halfH - 4.5);
    ctx.lineTo(halfW - 3.8, halfH);
    ctx.lineTo(halfW - 6.5, halfH + 4.5);
    ctx.closePath();
    ctx.fill();

    // Bright warhead tip
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(halfW + 10, halfH);
    ctx.lineTo(halfW + 2, halfH - 1.8);
    ctx.lineTo(halfW + 2, halfH + 1.8);
    ctx.closePath();
    ctx.fill();
    return sp;
  }

  if (kind === 'flak') {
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

  // Default energy bolt (pulse / plasma / spread / laser bolt)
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

  // Dark contrast halo
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(half, half, r + 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Vivid threat shell
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(half, half, r, 0, Math.PI * 2);
  ctx.fill();

  // Hot white inner core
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
  const mine = bakeMine();
  const nebula = bakeNebulaBackdrop();

  const bulletCache = new Map();
  const enemyBulletCache = new Map();
  const glowCache = new Map();

  function getBulletSprite(kind = 'pulse', color = '#38bdf8') {
    const key = `${kind}|${color}`;
    let sp = bulletCache.get(key);
    if (!sp) {
      if (bulletCache.size >= 80) {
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
      if (glowCache.size >= 40) {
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
    mine,
    nebula,
    getBulletSprite,
    getEnemyBulletSprite,
    getGlowDot
  };
}
