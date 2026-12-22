// Neon Vanguard v2 — Enemies & Multi-Part Bosses Module
// Zero canvas blur filters: all ships, bosses, telegraphs, and beams use crisp
// layered vector fills, dark contrast outlines (#020617), and bright inner cores
// for locked 60–120 FPS mobile performance.

const TWO_PI = Math.PI * 2;
const DARK_EDGE = '#020617';
const ARMOR_DARK = '#0f172a';
const ARMOR_MID = '#1e293b';

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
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
    baseHp: 940,
    speed: 78,
    dmg: 26,
    xp: 250,
    score: 1250,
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
    baseHp: 1020,
    speed: 86,
    dmg: 28,
    xp: 310,
    score: 1600,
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
    baseHp: 980,
    speed: 138,
    dmg: 30,
    xp: 380,
    score: 2100,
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
    baseHp: 1120,
    speed: 72,
    dmg: 32,
    xp: 450,
    score: 2600,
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
    baseHp: 1180,
    speed: 98,
    dmg: 34,
    xp: 560,
    score: 3400,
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
    speed: 126,
    speedPerWave: 3.0,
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
    speed: 162,
    speedPerWave: 3.8,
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
    hp: 64,
    speed: 102,
    speedPerWave: 2.0,
    dmg: 14,
    xp: 26,
    score: 110,
    color: '#c084fc',
    accentColor: '#38bdf8',
    shape: 'ufo',
    shoots: true,
    shootCd: 1.9,
    creditChance: 0.12
  },
  cruiser: {
    name: 'Hex Dreadnought',
    radius: 23,
    hp: 158,
    speed: 74,
    speedPerWave: 1.5,
    dmg: 22,
    xp: 54,
    score: 200,
    color: '#ef4444',
    accentColor: '#38bdf8',
    shape: 'hex',
    creditChance: 0.28
  },
  splitter: {
    name: 'Prism Splitter',
    radius: 17,
    hp: 80,
    speed: 128,
    speedPerWave: 2.2,
    dmg: 17,
    xp: 32,
    score: 140,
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
    speed: 184,
    speedPerWave: 3.2,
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
    hp: 56,
    speed: 114,
    speedPerWave: 2.0,
    dmg: 15,
    xp: 36,
    score: 155,
    color: '#22d3ee',
    accentColor: '#e879f9',
    shape: 'sniper',
    shoots: true,
    shootCd: 2.2,
    creditChance: 0.16
  },
  lancer: {
    name: 'Vanguard Rammer',
    radius: 18,
    hp: 108,
    speed: 112,
    speedPerWave: 2.4,
    dmg: 24,
    xp: 44,
    score: 175,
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
    if (r < 0.42) return 'scout';
    if (r < 0.66) return 'viper';
    if (r < 0.86) return 'saucer';
    return 'sniper';
  }
  if (wave === 3) {
    if (r < 0.28) return 'scout';
    if (r < 0.46) return 'viper';
    if (r < 0.63) return 'saucer';
    if (r < 0.76) return 'cruiser';
    if (r < 0.88) return 'sniper';
    return 'lancer';
  }
  if (wave <= 6) {
    if (r < 0.21) return 'scout';
    if (r < 0.36) return 'viper';
    if (r < 0.50) return 'saucer';
    if (r < 0.63) return 'cruiser';
    if (r < 0.75) return 'splitter';
    if (r < 0.88) return 'sniper';
    return 'lancer';
  }
  // Wave 7+: heavier mix of elites and tactical threats
  if (r < 0.15) return 'scout';
  if (r < 0.29) return 'viper';
  if (r < 0.43) return 'saucer';
  if (r < 0.58) return 'cruiser';
  if (r < 0.72) return 'splitter';
  if (r < 0.86) return 'sniper';
  return 'lancer';
}

export function createEnemy(type, x, y, wave = 1, gameTime = 0) {
  const resolvedType = ENEMY_DEFS[type] ? type : 'scout';
  const d = ENEMY_DEFS[resolvedType];
  const scale = 1 + (Math.max(1, wave) - 1) * 0.21 + Math.max(0, gameTime) * 0.002;
  const maxHp = Math.round(d.hp * scale);

  const en = {
    type: resolvedType,
    isBoss: false,
    bossType: null,
    name: d.name,
    x,
    y,
    vx: 0,
    vy: 0,
    angle: 0,
    radius: d.radius,
    hp: maxHp,
    maxHp,
    speed: d.speed + wave * d.speedPerWave,
    dmg: d.dmg,
    xp: d.xp,
    score: d.score,
    color: d.color,
    accentColor: d.accentColor,
    shape: d.shape,
    shoots: !!d.shoots,
    shootCd: d.shootCd ? d.shootCd * (0.7 + Math.random() * 0.5) : 0,
    splits: !!d.splits,
    splitCount: d.splitCount || 0,
    creditChance: d.creditChance,
    creditDrops: 0,
    hitFlash: 0,
    slowTimer: 0,
    wobble: Math.random() * TWO_PI,
    orbitDir: Math.random() < 0.5 ? 1 : -1,
    // Sniper fields
    sniperState: 'move',
    aimTimer: 0,
    aimDuration: 0.85,
    aimAngle: 0,
    // Lancer fields
    lancerState: 'stalk',
    chargeTimer: 0,
    dashTimer: 0,
    dashCd: 1.4 + Math.random() * 1.0,
    dashVx: 0,
    dashVy: 0
  };

  return en;
}

// ============================================================================
// 3. BOSS FACTORY
// ============================================================================

export function createBoss(wave, x, y) {
  const tier = Math.max(1, Math.floor(Math.max(3, wave) / 3));
  const idx = (tier - 1) % BOSS_ARCHETYPES.length;
  const cycle = Math.floor((tier - 1) / BOSS_ARCHETYPES.length);
  const arch = BOSS_ARCHETYPES[idx];

  const hpScale = Math.pow(1.48, tier - 1);
  const maxHp = Math.round(arch.baseHp * hpScale);
  const displayName = cycle > 0 ? `${arch.name} MK-${toRoman(cycle + 1)}` : arch.name;

  const boss = {
    type: 'boss',
    isBoss: true,
    bossType: arch.id,
    tier,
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
    speed: arch.speed + (tier - 1) * 6,
    dmg: arch.dmg + (tier - 1) * 3,
    xp: Math.round(arch.xp * (1 + (tier - 1) * 0.25)),
    score: Math.round(arch.score * (1 + (tier - 1) * 0.45)),
    creditDrops: 7 + tier * 3,
    creditChance: 1,
    color: arch.color,
    accentColor: arch.accentColor,
    coreColor: arch.coreColor,
    hullDark: arch.hullDark,
    shape: arch.id,
    shoots: true,
    shootCd: 1.25,
    attackCd: 2.2,
    specialCd: 3.4,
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
    minionCd: 3.8,
    beamHitCd: 0,
    bladeExpand: 0,
    // Leviathan lunge & 7 trailing segments (8 total segments with head)
    lungeState: 'slither',
    lungeTimer: 0,
    lungeCd: 2.8,
    lungeAngle: 0,
    flankCd: 1.5,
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
// 4. UPDATE BEHAVIOR (Enemies, Bosses, Segments, Telegraphs & Laser Beams)
// ============================================================================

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

function updateBossLasers(en, dt, slowMult, player, helpers) {
  if (!en.lasers || en.lasers.length === 0) return;
  if (en.beamHitCd > 0) en.beamHitCd -= dt;

  const cosA = Math.cos(en.angle);
  const sinA = Math.sin(en.angle);
  const beamDmg = Math.round(en.dmg * 0.82);

  for (let i = en.lasers.length - 1; i >= 0; i--) {
    const l = en.lasers[i];
    // Anchor beam origin to boss + local offset
    const lx = l.localX || 0;
    const ly = l.localY || 0;
    l.ox = en.x + lx * cosA - ly * sinA;
    l.oy = en.y + lx * sinA + ly * cosA;

    l.timer -= dt * (l.state === 'telegraph' ? 1 : slowMult);

    if (l.state === 'telegraph') {
      // Battleship tracks slightly during early telegraph before locking
      if (l.trackPlayer && l.timer > l.duration * 0.55) {
        const target = helpers?.tauntTarget || player;
        const aim = Math.atan2(target.y - l.oy, target.x - l.ox);
        l.angle = turnToward(l.angle, aim + (l.angleOffset || 0), 1.4 * dt);
      } else if (l.telegraphAngVel) {
        l.angle += l.telegraphAngVel * dt;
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
  const desiredAngle = Math.atan2(dy, dx);
  en.angle = turnToward(en.angle, desiredAngle, (isP2 ? 1.8 : 1.35) * dt * slowMult);
  en.turretAngle = desiredAngle;
  en.wobble += dt * 1.8;

  // Hold mid-long capital-ship range and strafe broadside
  const dirX = dx / dist;
  const dirY = dy / dist;
  const perpX = -dirY;
  const perpY = dirX;
  let moveX = perpX * Math.sin(en.wobble * 0.7) * 0.75;
  let moveY = perpY * Math.sin(en.wobble * 0.7) * 0.75;
  if (dist > 310) {
    moveX += dirX * 0.9;
    moveY += dirY * 0.9;
  } else if (dist < 210) {
    moveX -= dirX * 0.55;
    moveY -= dirY * 0.55;
  }

  const spd = en.speed * (isP2 ? 1.18 : 1) * slowMult * speedMult;
  en.vx = moveX * spd;
  en.vy = moveY * spd;
  en.x = clamp(en.x + en.vx * dt, -halfWorld + en.radius, halfWorld - en.radius);
  en.y = clamp(en.y + en.vy * dt, -halfWorld + en.radius, halfWorld - en.radius);

  // Twin Deck Turrets — converging twin plasma volleys (Phase 2: wider fanned barrages)
  en.shootCd -= dt * slowMult;
  if (en.shootCd <= 0) {
    const cosA = Math.cos(en.angle);
    const sinA = Math.sin(en.angle);
    const turretOffsets = [
      { lx: 10, ly: -34 },
      { lx: 10, ly: 34 }
    ];
    const bulletSpeed = isP2 ? 275 : 240;

    if (!isP2) {
      // Converging twin plasma volleys (2 aimed bolts per turret)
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
            radius: 6,
            dmg: 15,
            color: '#fb7185',
            life: 3.4
          });
        }
      }
      en.shootCd = 1.65;
    } else {
      // Phase 2: Overdrive wider fanned barrages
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
            radius: 6.5,
            dmg: 16,
            color: k % 2 === 0 ? '#fb923c' : '#f43f5e',
            life: 3.5
          });
        }
      }
      en.shootCd = 1.45;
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
      const mx = clamp(en.x + bay.lx * cosA - bay.ly * sinA, -halfWorld + 30, halfWorld - 30);
      const my = clamp(en.y + bay.lx * sinA + bay.ly * cosA, -halfWorld + 30, halfWorld - 30);
      helpers?.spawnMinion?.(bay.kind, mx, my);
    }
    en.minionCd = isP2 ? 4.4 : 5.6;
  } else {
    en.bayGlow = Math.max(0, en.bayGlow - dt * 2.2);
  }
}

function updateMothershipBoss(en, dt, slowMult, speedMult, target, dist, dx, dy, halfWorld, helpers) {
  const isP2 = en.phase >= 2;
  const laserActive = en.lasers.length > 0;

  en.orbitAngle += dt * (isP2 ? 2.5 : 1.55) * slowMult;
  en.angle += dt * (isP2 ? 1.15 : 0.75) * slowMult;
  en.wobble += dt * 1.4;

  // Smooth orbital drift; slows slightly while firing Hyper-Laser
  const dirX = dx / dist;
  const dirY = dy / dist;
  const perpX = -dirY * en.orbitDir;
  const perpY = dirX * en.orbitDir;
  let moveX = perpX * 0.72;
  let moveY = perpY * 0.72;
  if (dist > 280) {
    moveX += dirX * 0.75;
    moveY += dirY * 0.75;
  } else if (dist < 170) {
    moveX -= dirX * 0.45;
    moveY -= dirY * 0.45;
  }

  const moveFactor = laserActive ? 0.32 : 1;
  const spd = en.speed * (isP2 ? 1.15 : 1) * slowMult * speedMult * moveFactor;
  en.vx = moveX * spd;
  en.vy = moveY * spd;
  en.x = clamp(en.x + en.vx * dt, -halfWorld + en.radius, halfWorld - en.radius);
  en.y = clamp(en.y + en.vy * dt, -halfWorld + en.radius, halfWorld - en.radius);

  // Spiral Bullet Curtains
  en.shootCd -= dt * slowMult;
  if (en.shootCd <= 0) {
    const arms = isP2 ? 8 : 6;
    const baseA = en.orbitAngle * 1.3;
    const bSpd = isP2 ? 235 : 205;
    for (let k = 0; k < arms; k++) {
      const a = baseA + (k * TWO_PI) / arms;
      helpers?.spawnEnemyBullet?.({
        x: en.x + Math.cos(a) * (en.radius * 0.85),
        y: en.y + Math.sin(a) * (en.radius * 0.85),
        vx: Math.cos(a) * bSpd,
        vy: Math.sin(a) * bSpd,
        radius: 5.5,
        dmg: 15,
        color: k % 2 === 0 ? '#c084fc' : '#38bdf8',
        life: 3.6
      });
    }
    en.shootCd = laserActive ? (isP2 ? 1.15 : 1.55) : (isP2 ? 0.82 : 1.05);
  }

  // Telegraphed Rotating Hyper-Laser Beam (0.9s warning -> 1.6s blazing rotation!)
  en.specialCd -= dt * slowMult;
  if (en.specialCd <= 0 && en.lasers.length === 0) {
    const aimToTarget = Math.atan2(dy, dx);
    en.orbitDir *= -1;
    const spinVel = (isP2 ? 1.05 : 0.88) * en.orbitDir;
    const startOffset = -spinVel * 0.65;
    const beamCount = isP2 ? 2 : 1;

    for (let b = 0; b < beamCount; b++) {
      en.lasers.push({
        localX: 0,
        localY: 0,
        ox: en.x,
        oy: en.y,
        angle: aimToTarget + startOffset + b * Math.PI,
        length: 780,
        width: isP2 ? 24 : 22,
        state: 'telegraph',
        timer: 0.9,
        duration: 0.9,
        activeDuration: 1.6,
        angVel: spinVel,
        telegraphAngVel: spinVel * 0.08,
        color: '#e879f9',
        coreColor: '#ffffff',
        _firedSfx: false
      });
    }
    en.specialCd = isP2 ? 4.4 : 5.4;
  }
}

function updateLeviathanBoss(en, dt, slowMult, speedMult, player, target, dist, dx, dy, halfWorld, helpers) {
  const isP2 = en.phase >= 2;
  en.wobble += dt * (isP2 ? 5.2 : 3.8) * slowMult;

  if (en.lungeState === 'slither') {
    const desired = Math.atan2(dy, dx) + Math.sin(en.wobble) * 0.55;
    en.angle = turnToward(en.angle, desired, (isP2 ? 4.2 : 3.2) * dt * slowMult);
    const spd = en.speed * (isP2 ? 1.18 : 1) * slowMult * speedMult;
    en.vx = Math.cos(en.angle) * spd;
    en.vy = Math.sin(en.angle) * spd;

    en.lungeCd -= dt * slowMult;
    if (en.lungeCd <= 0 && dist < 560) {
      en.lungeState = 'telegraph';
      en.lungeTimer = isP2 ? 0.68 : 0.78;
      en.lungeAngle = Math.atan2(dy, dx);
    }
  } else if (en.lungeState === 'telegraph') {
    // Coil tightly, lock aim along red warning line
    const targetAim = Math.atan2(dy, dx);
    if (en.lungeTimer > 0.28) {
      en.lungeAngle = turnToward(en.lungeAngle, targetAim, 2.8 * dt);
    }
    en.angle = turnToward(en.angle, en.lungeAngle, 8 * dt);
    const coilSpd = en.speed * 0.18 * slowMult;
    en.vx = -Math.cos(en.angle) * coilSpd;
    en.vy = -Math.sin(en.angle) * coilSpd;

    en.lungeTimer -= dt;
    if (en.lungeTimer <= 0) {
      en.lungeState = 'dashing';
      en.lungeTimer = isP2 ? 0.92 : 0.82;
      helpers?.spawnShockwave?.(en.x, en.y, 110, '#10b981');
    }
  } else {
    // High-speed lunge along locked vector
    en.angle = en.lungeAngle;
    const dashSpd = (isP2 ? 510 : 445) * slowMult * speedMult;
    en.vx = Math.cos(en.lungeAngle) * dashSpd;
    en.vy = Math.sin(en.lungeAngle) * dashSpd;

    en.lungeTimer -= dt;
    // Stop early if hitting arena edge so it doesn't grind against the wall
    const nextX = en.x + en.vx * dt;
    const nextY = en.y + en.vy * dt;
    const hitEdge =
      Math.abs(nextX) >= halfWorld - en.radius - 4 ||
      Math.abs(nextY) >= halfWorld - en.radius - 4;
    if (en.lungeTimer <= 0 || hitEdge) {
      en.lungeState = 'slither';
      en.lungeCd = isP2 ? 2.4 : 3.2;
    }
  }

  en.x = clamp(en.x + en.vx * dt, -halfWorld + en.radius, halfWorld - en.radius);
  en.y = clamp(en.y + en.vy * dt, -halfWorld + en.radius, halfWorld - en.radius);

  // Smooth articulated 7-segment chain follow physics + segment contact collision with player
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

    seg.x = clamp(seg.x, -halfWorld + seg.radius, halfWorld - seg.radius);
    seg.y = clamp(seg.y, -halfWorld + seg.radius, halfWorld - seg.radius);

    // Segment collision check against player
    const pdx = player.x - seg.x;
    const pdy = player.y - seg.y;
    const hitDist = seg.radius + pRad - 3;
    if (pdx * pdx + pdy * pdy < hitDist * hitDist) {
      helpers?.damagePlayer?.(segDmg);
    }
  }

  // Body Segment Flank Orbs (fires perpendicular plasma orbs from glowing body segments!)
  en.flankCd -= dt * slowMult;
  if (en.flankCd <= 0 && en.lungeState !== 'telegraph') {
    en.flankToggle = (en.flankToggle + 1) % 2;
    const indices = isP2
      ? (en.flankToggle === 0 ? [0, 2, 4, 6] : [1, 3, 5])
      : (en.flankToggle === 0 ? [1, 4] : [2, 5]);
    const orbSpd = isP2 ? 235 : 200;

    for (const idx of indices) {
      const seg = en.segments[idx];
      if (!seg) continue;
      seg.fireFlash = 0.4;
      for (const side of [-1, 1]) {
        const a = seg.angle + side * (Math.PI * 0.5);
        helpers?.spawnEnemyBullet?.({
          x: seg.x + Math.cos(a) * (seg.radius * 0.8),
          y: seg.y + Math.sin(a) * (seg.radius * 0.8),
          vx: Math.cos(a) * orbSpd,
          vy: Math.sin(a) * orbSpd,
          radius: 5.5,
          dmg: 15,
          color: side > 0 ? '#34d399' : '#fb7185',
          life: 3.1
        });
      }
    }
    en.flankCd = en.lungeState === 'dashing' ? 0.42 : (isP2 ? 1.15 : 1.55);
  }
}

function updateBattleshipBoss(en, dt, slowMult, speedMult, target, dist, dx, dy, halfWorld, helpers) {
  const isP2 = en.phase >= 2;
  const firingLasers = en.lasers.length > 0;

  const desiredAngle = Math.atan2(dy, dx);
  const turnRate = firingLasers ? 0.35 : (isP2 ? 1.6 : 1.25);
  en.angle = turnToward(en.angle, desiredAngle, turnRate * dt * slowMult);
  en.wobble += dt * 1.3;

  const dirX = dx / dist;
  const dirY = dy / dist;
  const perpX = -dirY;
  const perpY = dirX;
  let moveX = perpX * Math.cos(en.wobble) * 0.55;
  let moveY = perpY * Math.cos(en.wobble) * 0.55;
  if (dist > 330) {
    moveX += dirX * 0.85;
    moveY += dirY * 0.85;
  } else if (dist < 220) {
    moveX -= dirX * 0.45;
    moveY -= dirY * 0.45;
  }

  const spd = en.speed * (firingLasers ? 0.38 : 1) * (isP2 ? 1.15 : 1) * slowMult * speedMult;
  en.vx = moveX * spd;
  en.vy = moveY * spd;
  en.x = clamp(en.x + en.vx * dt, -halfWorld + en.radius, halfWorld - en.radius);
  en.y = clamp(en.y + en.vy * dt, -halfWorld + en.radius, halfWorld - en.radius);

  // Spread Torpedoes from wing ordnance pods
  en.shootCd -= dt * slowMult;
  if (en.shootCd <= 0) {
    const count = isP2 ? 7 : 5;
    const spread = isP2 ? 0.17 : 0.19;
    const bSpd = isP2 ? 265 : 235;
    const baseA = Math.atan2(dy, dx);
    for (let k = 0; k < count; k++) {
      const a = baseA + (k - (count - 1) / 2) * spread;
      helpers?.spawnEnemyBullet?.({
        x: en.x + Math.cos(a) * (en.radius * 0.72),
        y: en.y + Math.sin(a) * (en.radius * 0.72),
        vx: Math.cos(a) * bSpd,
        vy: Math.sin(a) * bSpd,
        radius: 7.5,
        dmg: 18,
        color: '#f59e0b',
        life: 3.6
      });
    }
    en.shootCd = isP2 ? 1.7 : 2.1;
  }

  // Dual Telegraphed Rail-Laser Lanes (Phase 2: Sweeping Scissor Crossfire!)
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
      // In Phase 2, wing beams start splayed outward and sweep across each other in crossfire
      const startSpread = isP2 ? w.side * 0.42 : 0;
      const sweepVel = isP2 ? -w.side * 0.64 : 0;
      en.lasers.push({
        localX: w.lx,
        localY: w.ly,
        ox,
        oy,
        angle: baseAim + startSpread,
        angleOffset: startSpread,
        length: 840,
        width: isP2 ? 18 : 16,
        state: 'telegraph',
        timer: 0.9,
        duration: 0.9,
        activeDuration: isP2 ? 1.5 : 1.25,
        angVel: sweepVel,
        trackPlayer: true,
        color: isP2 ? '#f43f5e' : '#38bdf8',
        coreColor: '#ffffff',
        _firedSfx: false
      });
    }
    en.specialCd = isP2 ? 4.2 : 5.0;
  }
}

function updateOverlordBoss(en, dt, slowMult, speedMult, target, dist, dx, dy, halfWorld, helpers) {
  const isP2 = en.phase >= 2;
  const laserActive = en.lasers.length > 0;

  en.angle += dt * (isP2 ? 1.45 : 0.95) * slowMult;
  en.orbitAngle -= dt * (isP2 ? 2.9 : 2.0) * slowMult;
  en.wobble += dt * 2.1;
  en.bladeExpand = Math.max(0, en.bladeExpand - dt * 1.8);

  const dirX = dx / dist;
  const dirY = dy / dist;
  const perpX = -dirY * en.orbitDir;
  const perpY = dirX * en.orbitDir;
  let moveX = perpX * 0.8 + dirX * (dist > 250 ? 0.7 : -0.2);
  let moveY = perpY * 0.8 + dirY * (dist > 250 ? 0.7 : -0.2);

  const spd = en.speed * (laserActive ? 0.45 : 1.08) * (isP2 ? 1.2 : 1) * slowMult * speedMult;
  en.vx = moveX * spd;
  en.vy = moveY * spd;
  en.x = clamp(en.x + en.vx * dt, -halfWorld + en.radius, halfWorld - en.radius);
  en.y = clamp(en.y + en.vy * dt, -halfWorld + en.radius, halfWorld - en.radius);

  // Rapid Phase Bursts (high-speed tri-shots)
  en.shootCd -= dt * slowMult;
  if (en.shootCd <= 0) {
    const baseA = Math.atan2(dy, dx);
    const shots = isP2 ? 5 : 3;
    const bSpd = isP2 ? 310 : 270;
    for (let k = 0; k < shots; k++) {
      const a = baseA + (k - (shots - 1) / 2) * 0.14;
      helpers?.spawnEnemyBullet?.({
        x: en.x + Math.cos(a) * (en.radius * 0.75),
        y: en.y + Math.sin(a) * (en.radius * 0.75),
        vx: Math.cos(a) * bSpd,
        vy: Math.sin(a) * bSpd,
        radius: 6,
        dmg: 17,
        color: k % 2 === 0 ? '#22d3ee' : '#facc15',
        life: 3.3
      });
    }
    en.shootCd = isP2 ? 1.05 : 1.35;
  }

  // Alternating Signature Specials: Radial Gravity Pulse Ring & Cross-Laser Sweeps
  en.specialCd -= dt * slowMult;
  if (en.specialCd <= 0 && en.lasers.length === 0) {
    en.attackCycle = (en.attackCycle + 1) % 2;

    if (en.attackCycle === 0) {
      // Radial Gravity Pulse Ring
      en.bladeExpand = 1;
      helpers?.spawnShockwave?.(en.x, en.y, 260, '#ec4899');
      const count = isP2 ? 18 : 14;
      const offset = en.angle;
      for (let k = 0; k < count; k++) {
        // Leave a subtle rhythm gap so skilled players can weave
        if (k % 7 === 0) continue;
        const a = offset + (k * TWO_PI) / count;
        const ringSpd = (k % 2 === 0 ? 220 : 275) * (isP2 ? 1.12 : 1);
        helpers?.spawnEnemyBullet?.({
          x: en.x + Math.cos(a) * (en.radius * 0.9),
          y: en.y + Math.sin(a) * (en.radius * 0.9),
          vx: Math.cos(a) * ringSpd,
          vy: Math.sin(a) * ringSpd,
          radius: 6,
          dmg: 17,
          color: k % 2 === 0 ? '#ec4899' : '#facc15',
          life: 3.8
        });
      }
      en.specialCd = isP2 ? 2.4 : 3.0;
    } else {
      // Cross-Laser Sweep (4-way X-lasers!)
      en.orbitDir *= -1;
      const spin = (isP2 ? 0.98 : 0.76) * en.orbitDir;
      const startAngle = Math.atan2(dy, dx) + Math.PI * 0.25;
      for (let b = 0; b < 4; b++) {
        en.lasers.push({
          localX: 0,
          localY: 0,
          ox: en.x,
          oy: en.y,
          angle: startAngle + b * (Math.PI * 0.5),
          length: 780,
          width: isP2 ? 17 : 15,
          state: 'telegraph',
          timer: 0.9,
          duration: 0.9,
          activeDuration: 1.5,
          angVel: spin,
          telegraphAngVel: spin * 0.1,
          color: b % 2 === 0 ? '#ec4899' : '#22d3ee',
          coreColor: '#ffffff',
          _firedSfx: false
        });
      }
      en.specialCd = isP2 ? 4.3 : 5.1;
    }
  }
}

export function updateEnemyBehavior(en, dt, player, helpers = {}) {
  const target = helpers.tauntTarget || player;
  const halfWorld = helpers.halfWorld ?? 1400;
  const slowMult = en.slowTimer > 0 ? 0.45 : 1;
  const speedMult = helpers.enemySpeedMult ?? player.enemySpeedMult ?? 1;

  const dx = target.x - en.x;
  const dy = target.y - en.y;
  const dist = Math.hypot(dx, dy) || 1;

  // ---------------- BOSS BEHAVIOR ----------------
  if (en.isBoss) {
    if (en.phaseFlash > 0) en.phaseFlash -= dt;

    // Phase 2 Transition at 50% HP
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

    updateBossLasers(en, dt, slowMult, player, helpers);
    return;
  }

  // ---------------- REGULAR ENEMY BEHAVIOR ----------------
  const dirX = dx / dist;
  const dirY = dy / dist;

  if (en.type === 'sniper') {
    if (en.sniperState === 'aiming') {
      en.vx = 0;
      en.vy = 0;
      en.aimTimer += dt;
      // Track softly for the first 0.5s, then lock sightline for final 0.35s so player can dodge!
      if (en.aimTimer < 0.5) {
        en.aimAngle = turnToward(en.aimAngle, Math.atan2(dy, dx), 3.4 * dt);
      }
      en.angle = en.aimAngle;

      if (en.aimTimer >= en.aimDuration) {
        // Fire high-speed sniper bolt!
        const boltSpeed = 520;
        helpers.spawnEnemyBullet?.({
          x: en.x + Math.cos(en.aimAngle) * (en.radius + 8),
          y: en.y + Math.sin(en.aimAngle) * (en.radius + 8),
          vx: Math.cos(en.aimAngle) * boltSpeed,
          vy: Math.sin(en.aimAngle) * boltSpeed,
          radius: 5.5,
          dmg: 18,
          color: '#f43f5e',
          life: 2.2
        });
        en.sniperState = 'move';
        en.aimTimer = 0;
        en.shootCd = 2.4 + Math.random() * 0.6;
      }
    } else {
      en.angle = Math.atan2(dy, dx);
      let moveX = 0;
      let moveY = 0;
      const perpX = -dirY * en.orbitDir;
      const perpY = dirX * en.orbitDir;

      if (dist > 390) {
        moveX = dirX * 0.95 + perpX * 0.25;
        moveY = dirY * 0.95 + perpY * 0.25;
      } else if (dist < 250) {
        moveX = -dirX * 0.72 + perpX * 0.55;
        moveY = -dirY * 0.72 + perpY * 0.55;
      } else {
        moveX = perpX * 0.7;
        moveY = perpY * 0.7;
      }

      const spd = en.speed * slowMult * speedMult;
      en.vx = moveX * spd;
      en.vy = moveY * spd;
      en.x = clamp(en.x + en.vx * dt, -halfWorld + en.radius, halfWorld - en.radius);
      en.y = clamp(en.y + en.vy * dt, -halfWorld + en.radius, halfWorld - en.radius);

      en.shootCd -= dt * slowMult;
      if (en.shootCd <= 0 && dist < 520) {
        en.sniperState = 'aiming';
        en.aimTimer = 0;
        en.aimAngle = Math.atan2(dy, dx);
      }
    }
    return;
  }

  if (en.type === 'lancer') {
    if (en.lancerState === 'charging') {
      en.chargeTimer += dt;
      if (en.chargeTimer < 0.42) {
        en.aimAngle = turnToward(en.aimAngle, Math.atan2(dy, dx), 5.5 * dt);
      }
      en.angle = en.aimAngle;
      // Subtle reverse brace while charging thrusters
      en.vx = -Math.cos(en.angle) * 24 * slowMult;
      en.vy = -Math.sin(en.angle) * 24 * slowMult;
      en.x = clamp(en.x + en.vx * dt, -halfWorld + en.radius, halfWorld - en.radius);
      en.y = clamp(en.y + en.vy * dt, -halfWorld + en.radius, halfWorld - en.radius);

      if (en.chargeTimer >= 0.65) {
        en.lancerState = 'dashing';
        en.dashTimer = 0.56;
        const dashSpd = 435 * slowMult * speedMult;
        en.dashVx = Math.cos(en.aimAngle) * dashSpd;
        en.dashVy = Math.sin(en.aimAngle) * dashSpd;
      }
      return;
    }

    if (en.lancerState === 'dashing') {
      en.dashTimer -= dt;
      en.angle = en.aimAngle;
      en.vx = en.dashVx;
      en.vy = en.dashVy;
      en.x = clamp(en.x + en.vx * dt, -halfWorld + en.radius, halfWorld - en.radius);
      en.y = clamp(en.y + en.vy * dt, -halfWorld + en.radius, halfWorld - en.radius);

      if (en.dashTimer <= 0) {
        en.lancerState = 'stalk';
        en.chargeTimer = 0;
        en.dashCd = 1.9 + Math.random() * 0.5;
      }
      return;
    }

    // Stalking state
    en.angle = Math.atan2(dy, dx);
    const spd = en.speed * slowMult * speedMult;
    en.vx = dirX * spd;
    en.vy = dirY * spd;
    en.x = clamp(en.x + en.vx * dt, -halfWorld + en.radius, halfWorld - en.radius);
    en.y = clamp(en.y + en.vy * dt, -halfWorld + en.radius, halfWorld - en.radius);

    en.dashCd -= dt * slowMult;
    if (en.dashCd <= 0 && dist < 300) {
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
    en.wobble += dt * 4.8;
    const perpX = -dirY;
    const perpY = dirX;
    const weave = Math.sin(en.wobble) * 0.72;
    moveX += perpX * weave;
    moveY += perpY * weave;
    en.angle = Math.atan2(moveY, moveX);
  } else if (en.type === 'saucer') {
    if (dist < 225) {
      const perpX = -dirY * en.orbitDir;
      const perpY = dirX * en.orbitDir;
      moveX = perpX * 0.88 - dirX * (dist < 155 ? 0.35 : 0.12);
      moveY = perpY * 0.88 - dirY * (dist < 155 ? 0.35 : 0.12);
    }
  } else if (en.type === 'splitter') {
    en.wobble += dt * 5.2;
  }

  const spd = en.speed * slowMult * speedMult;
  en.vx = moveX * spd;
  en.vy = moveY * spd;
  en.x = clamp(en.x + en.vx * dt, -halfWorld + en.radius, halfWorld - en.radius);
  en.y = clamp(en.y + en.vy * dt, -halfWorld + en.radius, halfWorld - en.radius);

  // Saucer plasma orb shooting
  if (en.type === 'saucer' && en.shoots) {
    en.shootCd -= dt * slowMult;
    if (en.shootCd <= 0 && dist < 440) {
      helpers.spawnEnemyBullet?.({
        x: en.x,
        y: en.y,
        vx: dirX * 220,
        vy: dirY * 220,
        radius: 5.2,
        dmg: 12,
        color: '#e879f9',
        life: 2.9
      });
      en.shootCd = 2.25;
    }
  }
}

// ============================================================================
// 5. VECTOR RENDERING (ZERO BLUR — Crisp Layered Neon + Dark Contrast Edges)
// ============================================================================

function getBodyColor(en) {
  if (en.hitFlash > 0) return '#ffffff';
  if (en.slowTimer > 0) return '#67e8f9';
  return en.color;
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

      // Soft warning corridor band
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.16)';
      ctx.lineWidth = l.width * (0.45 + progress * 0.45);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(l.ox, l.oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Crisp dashed laser lock line
      ctx.strokeStyle = progress > 0.72 ? '#fef08a' : '#fb7185';
      ctx.lineWidth = 2.2 + progress * 1.6;
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -nowSec * 120;
      ctx.beginPath();
      ctx.moveTo(l.ox, l.oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      // Charging emitter orb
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
      // Blazing active hyper-laser beam (layered additive-feel vector strokes)
      const flicker = 0.92 + 0.14 * Math.sin(nowSec * 55);
      const w = l.width * flicker;

      // Dark outer contrast sheath
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.55)';
      ctx.lineWidth = w * 1.68;
      ctx.beginPath();
      ctx.moveTo(l.ox, l.oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Wide neon outer halo
      ctx.globalAlpha = 0.32;
      ctx.strokeStyle = l.color || '#f43f5e';
      ctx.lineWidth = w * 1.45;
      ctx.beginPath();
      ctx.moveTo(l.ox, l.oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Bright main neon beam
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = l.color || '#f43f5e';
      ctx.lineWidth = w * 0.88;
      ctx.beginPath();
      ctx.moveTo(l.ox, l.oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // White-hot core beam
      ctx.globalAlpha = 1;
      ctx.strokeStyle = l.coreColor || '#ffffff';
      ctx.lineWidth = w * 0.38;
      ctx.beginPath();
      ctx.moveTo(l.ox, l.oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Emitter muzzle flare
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

// ---------- BOSS 1: SKYRAIDER CARRIER ----------
function drawCarrierBoss(ctx, en, nowSec, bodyCol) {
  const r = en.radius;
  const isP2 = en.phase >= 2;
  const pulse = 0.5 + 0.5 * Math.sin(nowSec * (isP2 ? 12 : 6));
  const bayColor = en.bayGlow > 0.05 || isP2 ? '#fb923c' : '#38bdf8';

  ctx.save();
  ctx.translate(en.x, en.y);
  ctx.rotate(en.angle);

  // Subtle overdrive aura in Phase 2
  if (isP2) {
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * (1.22 + pulse * 0.06), 0, TWO_PI);
    ctx.stroke();
  }

  // Twin rear plasma thrusters (animated cones)
  const flameLen = r * (0.55 + pulse * 0.25 + (isP2 ? 0.2 : 0));
  for (const side of [-1, 1]) {
    const ty = side * r * 0.44;
    ctx.fillStyle = isP2 ? 'rgba(251, 146, 60, 0.42)' : 'rgba(56, 189, 248, 0.38)';
    ctx.beginPath();
    ctx.moveTo(-r * 0.92, ty - 11);
    ctx.lineTo(-r * 0.92 - flameLen, ty);
    ctx.lineTo(-r * 0.92, ty + 11);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, ty - 5);
    ctx.lineTo(-r * 0.9 - flameLen * 0.55, ty);
    ctx.lineTo(-r * 0.9, ty + 5);
    ctx.closePath();
    ctx.fill();
  }

  // Animated Side Launch Bays (port & starboard hangars)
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

    // Glowing launch bay runway strips
    ctx.fillStyle = bayColor;
    ctx.globalAlpha = 0.45 + en.bayGlow * 0.55;
    ctx.fillRect(-r * 0.38, side > 0 ? by - 5 : by - 1 - bayExpand * 0.6, r * 0.48, 6);
    ctx.globalAlpha = 1;
  }

  // Twin-Hull Catamaran Armored Chassis (distinct forked assault carrier silhouette)
  ctx.fillStyle = bodyCol;
  ctx.strokeStyle = DARK_EDGE;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  // Starboard forward prow
  ctx.moveTo(r * 1.18, -r * 0.44);
  ctx.lineTo(r * 0.82, -r * 0.86);
  ctx.lineTo(-r * 0.78, -r * 0.82);
  ctx.lineTo(-r * 0.98, -r * 0.52);
  ctx.lineTo(-r * 0.86, -r * 0.2);
  ctx.lineTo(-r * 0.86, r * 0.2);
  ctx.lineTo(-r * 0.98, r * 0.52);
  ctx.lineTo(-r * 0.78, r * 0.82);
  ctx.lineTo(r * 0.82, r * 0.86);
  // Port forward prow
  ctx.lineTo(r * 1.18, r * 0.44);
  ctx.lineTo(r * 0.95, r * 0.22);
  // Inner catamaran cleft
  ctx.lineTo(r * 0.32, r * 0.22);
  ctx.lineTo(r * 0.48, 0);
  ctx.lineTo(r * 0.32, -r * 0.22);
  ctx.lineTo(r * 0.95, -r * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dark inner armored deck plating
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

  // Twin Rotating Deck Turrets (track target angle!)
  const relTurret = en.turretAngle - en.angle;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(10, side * 34);
    ctx.rotate(relTurret);
    ctx.fillStyle = DARK_EDGE;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, TWO_PI);
    ctx.fill();
    // Twin cannon barrels
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 1.6;
    ctx.fillRect(2, -5, 13, 3.5);
    ctx.strokeRect(2, -5, 13, 3.5);
    ctx.fillRect(2, 1.5, 13, 3.5);
    ctx.strokeRect(2, 1.5, 13, 3.5);
    // Turret dome
    ctx.fillStyle = isP2 ? '#fb923c' : '#fda4af';
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// ---------- BOSS 2: OMEGA MOTHERSHIP ----------
function drawMothershipBoss(ctx, en, nowSec, bodyCol) {
  const r = en.radius;
  const isP2 = en.phase >= 2;
  const pulse = 0.5 + 0.5 * Math.sin(nowSec * 8);

  ctx.save();
  ctx.translate(en.x, en.y);

  // Orbiting shield energy tether ring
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

    // Energy tether to saucer rim
    ctx.strokeStyle = isP2 ? 'rgba(244, 63, 94, 0.45)' : 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
    ctx.lineTo(px, py);
    ctx.stroke();

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(a + Math.PI * 0.5);
    // Curved shield arc outside pod
    ctx.strokeStyle = isP2 ? '#f43f5e' : '#38bdf8';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, 14, -Math.PI * 0.8, -Math.PI * 0.2);
    ctx.stroke();
    // Pod hex chassis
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

  // Main Layered Circular UFO Saucer
  ctx.rotate(en.angle);

  // Outer contrast rim halo
  ctx.fillStyle = 'rgba(168, 85, 247, 0.22)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.12, 0, TWO_PI);
  ctx.fill();

  // Primary saucer disc
  ctx.fillStyle = bodyCol;
  ctx.strokeStyle = DARK_EDGE;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TWO_PI);
  ctx.fill();
  ctx.stroke();

  // Mid armored ring
  ctx.fillStyle = en.hitFlash > 0 ? '#f5d0fe' : ARMOR_DARK;
  ctx.strokeStyle = '#e879f9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.74, 0, TWO_PI);
  ctx.fill();
  ctx.stroke();

  // Radial hull seam struts
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.5)';
  ctx.lineWidth = 1.6;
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
    ctx.fillStyle = active ? '#ffffff' : (isP2 ? '#fb7185' : '#38bdf8');
    ctx.beginPath();
    ctx.arc(lx, ly, active ? 3.2 : 2.3, 0, TWO_PI);
    ctx.fill();
  }

  // Central Glowing Hyper-Laser Dome
  ctx.fillStyle = isP2 ? '#f43f5e' : '#38bdf8';
  ctx.strokeStyle = DARK_EDGE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.42, 0, TWO_PI);
  ctx.fill();
  ctx.stroke();

  // Inner spinning energy iris
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.25, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, r * (0.14 + pulse * 0.04), 0, TWO_PI);
  ctx.fill();

  ctx.restore();
}

// ---------- BOSS 3: VOID LEVIATHAN (8-Segment Articulated Space Serpent) ----------
function drawLeviathanBoss(ctx, en, nowSec, bodyCol) {
  const isP2 = en.phase >= 2;
  const pulse = 0.5 + 0.5 * Math.sin(nowSec * 10);

  // Red Lunge Trajectory Warning Line during telegraph
  if (en.lungeState === 'telegraph') {
    const progress = clamp(1 - en.lungeTimer / (isP2 ? 0.68 : 0.78), 0, 1);
    const len = 540;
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

  // Draw Spine Links first (connecting head -> seg[0] -> ... -> seg[6])
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = en.segments.length - 1; i >= 0; i--) {
    const seg = en.segments[i];
    const prev = i === 0 ? en : en.segments[i - 1];
    // Dark armored spine conduit
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(seg.x, seg.y);
    ctx.lineTo(prev.x, prev.y);
    ctx.stroke();
    // Glowing inner plasma spine
    ctx.strokeStyle = isP2 ? '#fb7185' : '#22d3ee';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(seg.x, seg.y);
    ctx.lineTo(prev.x, prev.y);
    ctx.stroke();
  }
  ctx.restore();

  // Draw 7 Trailing Body Segments back-to-front
  for (let i = en.segments.length - 1; i >= 0; i--) {
    const seg = en.segments[i];
    const sr = seg.radius;
    const isTail = i === en.segments.length - 1;
    const segCol =
      en.hitFlash > 0
        ? '#ffffff'
        : seg.fireFlash > 0
        ? '#fde047'
        : en.slowTimer > 0
        ? '#67e8f9'
        : i % 2 === 0
        ? '#10b981'
        : '#059669';

    ctx.save();
    ctx.translate(seg.x, seg.y);
    ctx.rotate(seg.angle);

    if (isTail) {
      // Forked Plasma Tail Stinger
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
      // Armored Side Fins (flank orb emitters)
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

      // Main Armored Octagonal Segment Plate
      ctx.fillStyle = segCol;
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
      ctx.fill();
      ctx.stroke();

      // Glowing Dorsal Reactor Core
      ctx.fillStyle = ARMOR_DARK;
      ctx.beginPath();
      ctx.arc(0, 0, sr * 0.45, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = seg.fireFlash > 0 ? '#ffffff' : (isP2 ? '#fb7185' : '#67e8f9');
      ctx.beginPath();
      ctx.arc(0, 0, sr * 0.25, 0, TWO_PI);
      ctx.fill();
    }

    ctx.restore();
  }

  // Draw Horned Armored Head (Segment #1 of 8)
  const hr = en.radius;
  ctx.save();
  ctx.translate(en.x, en.y);
  ctx.rotate(en.angle);

  // Dash flame trail around head during lunge
  if (en.lungeState === 'dashing') {
    ctx.fillStyle = 'rgba(244, 63, 94, 0.32)';
    ctx.beginPath();
    ctx.moveTo(hr * 1.6, 0);
    ctx.lineTo(-hr * 1.1, -hr * 1.25);
    ctx.lineTo(-hr * 0.6, 0);
    ctx.lineTo(-hr * 1.1, hr * 1.25);
    ctx.closePath();
    ctx.fill();
  }

  // Swept Forward Cyber-Mandible Horns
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

  // Armored Crest / Cranium
  ctx.fillStyle = bodyCol;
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
  ctx.fill();
  ctx.stroke();

  // Dark Forehead Visor Plate
  ctx.fillStyle = ARMOR_DARK;
  ctx.beginPath();
  ctx.moveTo(hr * 0.78, 0);
  ctx.lineTo(hr * 0.15, -hr * 0.55);
  ctx.lineTo(-hr * 0.5, -hr * 0.45);
  ctx.lineTo(-hr * 0.5, hr * 0.45);
  ctx.lineTo(hr * 0.15, hr * 0.55);
  ctx.closePath();
  ctx.fill();

  // Menacing Twin Glowing Eyes
  ctx.fillStyle = en.lungeState !== 'slither' || isP2 ? '#fde047' : '#f43f5e';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(hr * 0.48, side * hr * 0.16);
    ctx.lineTo(hr * 0.08, side * hr * 0.44);
    ctx.lineTo(-hr * 0.04, side * hr * 0.22);
    ctx.closePath();
    ctx.fill();
  }

  // Central Energy Maw / Core Jewel
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(hr * 0.62, 0, 4.2 + pulse * 1.6, 0, TWO_PI);
  ctx.fill();

  ctx.restore();
}

// ---------- BOSS 4: AEGIS DREADNOUGHT (Tri-Wing Heavy Battleship) ----------
function drawBattleshipBoss(ctx, en, nowSec, bodyCol) {
  const r = en.radius;
  const isP2 = en.phase >= 2;
  const pulse = 0.5 + 0.5 * Math.sin(nowSec * 9);
  const charging = en.lasers.some((l) => l.state === 'telegraph');

  ctx.save();
  ctx.translate(en.x, en.y);
  ctx.rotate(en.angle);

  // Triple Rear Heavy Thruster Bank
  const flare = r * (0.42 + pulse * 0.2);
  for (const ty of [-r * 0.42, 0, r * 0.42]) {
    ctx.fillStyle = isP2 ? 'rgba(244, 63, 94, 0.4)' : 'rgba(56, 189, 248, 0.38)';
    ctx.beginPath();
    ctx.moveTo(-r * 0.88, ty - 8);
    ctx.lineTo(-r * 0.88 - flare, ty);
    ctx.lineTo(-r * 0.88, ty + 8);
    ctx.closePath();
    ctx.fill();
  }

  // Wide Swept Armored Tri-Wing Battleship Frame
  ctx.fillStyle = bodyCol;
  ctx.strokeStyle = DARK_EDGE;
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  // Forward armored nose
  ctx.moveTo(r * 1.24, 0);
  ctx.lineTo(r * 0.72, -r * 0.34);
  // Starboard Heavy Rail-Gun Wing
  ctx.lineTo(r * 0.64, -r * 0.76);
  ctx.lineTo(r * 0.25, -r * 1.18);
  ctx.lineTo(-r * 0.32, -r * 1.12);
  ctx.lineTo(-r * 0.56, -r * 0.62);
  // Rear Tail Stabilizer Wing
  ctx.lineTo(-r * 0.96, -r * 0.74);
  ctx.lineTo(-r * 0.96, r * 0.74);
  ctx.lineTo(-r * 0.56, r * 0.62);
  // Port Heavy Rail-Gun Wing
  ctx.lineTo(-r * 0.32, r * 1.12);
  ctx.lineTo(r * 0.25, r * 1.18);
  ctx.lineTo(r * 0.64, r * 0.76);
  ctx.lineTo(r * 0.72, r * 0.34);
  ctx.closePath();
  ctx.fill();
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

  // Heavy Wing-Mounted Twin Rail-Cannon Barrels (at localX = 24, localY = ±38)
  for (const side of [-1, 1]) {
    const wy = side * 38;
    ctx.fillStyle = ARMOR_MID;
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3;
    ctx.fillRect(-10, wy - 8, 38, 16);
    ctx.strokeRect(-10, wy - 8, 38, 16);

    // Glowing Rail Accelerator Strip
    ctx.fillStyle = charging || isP2 ? '#f43f5e' : '#f59e0b';
    ctx.fillRect(-2, wy - 3, 28, 6);

    // Muzzle tip glow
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

// ---------- BOSS 5: ASTRAL OVERLORD (6-Pointed Star-Prism + Orbiting Razor Blades) ----------
function drawOverlordBoss(ctx, en, nowSec, bodyCol) {
  const r = en.radius;
  const isP2 = en.phase >= 2;
  const pulse = 0.5 + 0.5 * Math.sin(nowSec * 11);

  ctx.save();
  ctx.translate(en.x, en.y);

  // Orbiting 6 Razor Blades (flare outward on Gravity Pulse)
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

  // Outer Geometric 6-Pointed Star-Prism (Two Layered Counter-Aligned Triangles)
  ctx.rotate(en.angle);

  // Subtle prism halo
  ctx.fillStyle = 'rgba(236, 72, 153, 0.2)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.15, 0, TWO_PI);
  ctx.fill();

  for (let t = 0; t < 2; t++) {
    const rot = t === 0 ? 0 : Math.PI;
    ctx.fillStyle = t === 0 ? bodyCol : (en.hitFlash > 0 ? '#ffffff' : (isP2 ? '#facc15' : '#a855f7'));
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

  // Inner Counter-Rotating Dark Hexagon Facet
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

  // Radiant Astral Core Eye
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

// ---------- REGULAR ENEMY RENDERERS (8 Unmistakable Silhouettes) ----------

function drawRegularEnemy(ctx, en, nowSec, bodyCol) {
  const r = en.radius;

  // World-space Sniper Red Laser Sightline Telegraph
  if (en.type === 'sniper' && en.sniperState === 'aiming') {
    const progress = clamp(en.aimTimer / en.aimDuration, 0, 1);
    const sx = en.x + Math.cos(en.aimAngle) * (r + 6);
    const sy = en.y + Math.sin(en.aimAngle) * (r + 6);
    const ex = sx + Math.cos(en.aimAngle) * 760;
    const ey = sy + Math.sin(en.aimAngle) * 760;

    ctx.save();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
    ctx.lineWidth = 6 - progress * 2.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.strokeStyle = progress > 0.72 ? '#fef08a' : '#f43f5e';
    ctx.lineWidth = 1.6 + progress * 1.4;
    ctx.setLineDash(progress > 0.65 ? [] : [10, 8]);
    ctx.lineDashOffset = -nowSec * 110;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(en.x, en.y);

  if (en.type === 'scout') {
    // Sleek Red Dart Swarmer
    ctx.rotate(en.angle);
    // Micro thruster glow
    ctx.fillStyle = 'rgba(251, 113, 133, 0.5)';
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -3.5);
    ctx.lineTo(-r * 1.25, 0);
    ctx.lineTo(-r * 0.55, 3.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(r * 1.25, 0);
    ctx.lineTo(-r * 0.88, -r * 0.85);
    ctx.lineTo(-r * 0.45, 0);
    ctx.lineTo(-r * 0.88, r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright center spine & cockpit
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(r * 0.65, 0);
    ctx.lineTo(-r * 0.15, -r * 0.24);
    ctx.lineTo(-r * 0.15, r * 0.24);
    ctx.closePath();
    ctx.fill();
  } else if (en.type === 'viper') {
    // Fast Curved Orange Twin-Wing Weaver
    ctx.rotate(en.angle);
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(r * 1.15, 0);
    ctx.quadraticCurveTo(r * 0.2, -r * 1.25, -r * 1.05, -r * 0.95);
    ctx.lineTo(-r * 0.35, -r * 0.25);
    ctx.lineTo(-r * 0.85, 0);
    ctx.lineTo(-r * 0.35, r * 0.25);
    ctx.lineTo(-r * 1.05, r * 0.95);
    ctx.quadraticCurveTo(r * 0.2, r * 1.25, r * 1.15, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Amber inner core ridge
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(r * 0.72, 0);
    ctx.lineTo(-r * 0.3, -r * 0.22);
    ctx.lineTo(-r * 0.3, r * 0.22);
    ctx.closePath();
    ctx.fill();
  } else if (en.type === 'saucer') {
    // Purple Orbiting UFO with Blinking Rim Lights
    ctx.rotate(nowSec * 2.2 * en.orbitDir);
    ctx.fillStyle = 'rgba(192, 132, 252, 0.24)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.2, 0, TWO_PI);
    ctx.fill();

    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TWO_PI);
    ctx.fill();
    ctx.stroke();

    // Rim lights
    for (let k = 0; k < 6; k++) {
      const a = (k * TWO_PI) / 6;
      ctx.fillStyle = k % 2 === 0 ? '#ffffff' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, 2.2, 0, TWO_PI);
      ctx.fill();
    }

    // Inner dark glass dome + cyan core
    ctx.fillStyle = ARMOR_DARK;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.48, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#e879f9';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, TWO_PI);
    ctx.fill();
  } else if (en.type === 'cruiser') {
    // Armored Crimson Hexagonal Dreadnought with Directional Forward Shield
    ctx.rotate(en.angle);

    // Directional Front Energy Shield Arc
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.22, -Math.PI * 0.36, Math.PI * 0.36);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.22, -Math.PI * 0.36, Math.PI * 0.36);
    ctx.stroke();

    // Beveled Hexagonal Armor Chassis
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.6;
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
    ctx.stroke();

    // Inner dark armor core
    ctx.fillStyle = ARMOR_DARK;
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 1.4;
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

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, TWO_PI);
    ctx.fill();
  } else if (en.type === 'splitter') {
    // Pulsing Amber Diamond that splits into 3 mini shards
    const throb = 1 + Math.sin(nowSec * 9 + en.wobble) * 0.1;
    ctx.rotate(nowSec * 1.2);
    ctx.scale(throb, throb);

    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(r * 1.05, 0);
    ctx.lineTo(0, -r * 0.88);
    ctx.lineTo(-r * 1.05, 0);
    ctx.lineTo(0, r * 0.88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner fracture lines showing 3-way split energy
    ctx.strokeStyle = ARMOR_DARK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, 0);
    ctx.lineTo(r * 0.65, 0);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(0, r * 0.55);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, TWO_PI);
    ctx.fill();
  } else if (en.type === 'mini') {
    // Tiny Fast Yellow Swarmer Shard
    ctx.rotate(en.angle);
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(r * 1.35, 0);
    ctx.lineTo(-r * 0.85, -r * 0.85);
    ctx.lineTo(-r * 0.5, 0);
    ctx.lineTo(-r * 0.85, r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(r * 0.15, 0, r * 0.26, 0, TWO_PI);
    ctx.fill();
  } else if (en.type === 'sniper') {
    // Sleek Cyan-Magenta Long-Barrel Needle Ship
    ctx.rotate(en.angle);

    // Long glowing rail barrel
    ctx.fillStyle = en.sniperState === 'aiming' ? '#f43f5e' : '#e879f9';
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.rect(r * 0.2, -2.8, r * 1.35, 5.6);
    ctx.fill();
    ctx.stroke();

    // Swept rear needle fins
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3;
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
    ctx.stroke();

    // Magenta targeting lens core
    ctx.fillStyle = en.sniperState === 'aiming' ? '#ffffff' : '#e879f9';
    ctx.beginPath();
    ctx.arc(r * 0.15, 0, 4, 0, TWO_PI);
    ctx.fill();
  } else if (en.type === 'lancer') {
    // Heavy Emerald-Crimson Chevron Rammer with Charge Aura & Thruster Flare
    ctx.rotate(en.angle);

    if (en.lancerState === 'charging') {
      const pct = clamp(en.chargeTimer / 0.65, 0, 1);
      // Pulsing Charge Aura Ring
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.65)';
      ctx.lineWidth = 3 + pct * 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * (1.45 - pct * 0.28), 0, TWO_PI);
      ctx.stroke();

      // Forward directional ramming chevron indicator
      ctx.strokeStyle = pct > 0.65 ? '#fde047' : '#f43f5e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(r * 1.45, -8);
      ctx.lineTo(r * 1.95, 0);
      ctx.lineTo(r * 1.45, 8);
      ctx.stroke();
    } else if (en.lancerState === 'dashing') {
      // Huge Blazing Thruster Flare during Ram Dash!
      ctx.fillStyle = 'rgba(244, 63, 94, 0.48)';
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

    // Heavy Armored Chevron Hull
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = DARK_EDGE;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(r * 1.32, 0);
    ctx.lineTo(r * 0.12, -r * 1.02);
    ctx.lineTo(-r * 0.92, -r * 0.95);
    ctx.lineTo(-r * 0.35, 0);
    ctx.lineTo(-r * 0.92, r * 0.95);
    ctx.lineTo(r * 0.12, r * 1.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crimson Ramming Prow Trim
    ctx.fillStyle = en.lancerState !== 'stalk' ? '#fde047' : '#f43f5e';
    ctx.beginPath();
    ctx.moveTo(r * 1.2, 0);
    ctx.lineTo(r * 0.25, -r * 0.56);
    ctx.lineTo(r * 0.5, 0);
    ctx.lineTo(r * 0.25, r * 0.56);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // Compact HP bar for damaged regular enemies
  if (en.hp < en.maxHp && en.hp > 0) {
    const bw = Math.max(22, r * 2);
    const bx = en.x - bw * 0.5;
    const by = en.y - r - 10;
    const ratio = clamp(en.hp / en.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(bx, by, bw * ratio, 3);
  }
}

export function drawEnemy(ctx, en, nowSec = 0) {
  const bodyCol = getBodyColor(en);

  if (en.isBoss) {
    // Draw boss telegraphed warning lines / blazing active beams cleanly
    drawBossLasers(ctx, en, nowSec);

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

    // Brief Phase 2 shift visual flare ring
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
    return;
  }

  drawRegularEnemy(ctx, en, nowSec, bodyCol);
}
