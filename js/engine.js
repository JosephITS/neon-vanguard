/**
 * Neon Vanguard v2 — Core Game Engine & High-Performance Mobile Renderer
 *
 * Key architecture highlights:
 * - ZERO ctx.shadowBlur anywhere in the runtime render loop (uses pre-baked HiDPI
 *   offscreen stamps from sprites.js + layered translucent vector strokes).
 * - Calm deep obsidian-indigo space (#04060f -> #0a0e22) with muted slate-blue stars
 *   (opacity 0.12-0.28), subtle cached nebula backdrop, and ultra-faint grid (0.045)
 *   so bold dark-backed collectibles & projectiles pop instantly.
 * - Spatial Hash Grid (cellSize = 120) with zero-allocation bucket reuse for O(1)
 *   neighbor queries (enemy separation, bullet hits, splash, drones, mines, lasers,
 *   black holes, and nearest-enemy targeting).
 * - Smart DPR capping & dynamic quality governor ('high' | 'auto' | 'performance').
 * - Swap-and-pop removal & tight entity caps for zero GC stutter on mobile GPUs.
 * - Throttled HUD updates (~12Hz + immediate on critical state changes).
 */

import { drawShipDetailed } from './ships.js';
import { TACTICAL_PICKUPS, rollPerkChoices } from './perks.js';
import {
  createEnemy,
  pickWaveEnemyType,
  createBoss,
  updateEnemyBehavior,
  drawEnemy
} from './enemies.js';
import { SFX } from './audio.js';
import { createSpriteBank } from './sprites.js';

const WORLD_SIZE = 3200;
const HALF_WORLD = WORLD_SIZE * 0.5;
const GRID_CELL_SIZE = 120;
const INV_CELL_SIZE = 1 / GRID_CELL_SIZE;
const HUD_INTERVAL = 1 / 12; // ~12 Hz steady HUD updates

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function swapPop(arr, idx) {
  const last = arr.length - 1;
  if (idx !== last) arr[idx] = arr[last];
  arr.pop();
}

/**
 * Point-to-segment squared distance (used for sweep lasers & beam checks).
 */
function distPointToSegmentSq(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 0.0001) {
    const dx = px - x1;
    const dy = py - y1;
    return dx * dx + dy * dy;
  }
  let t = ((px - x1) * vx + (py - y1) * vy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const cx = x1 + t * vx;
  const cy = y1 + t * vy;
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy;
}

/**
 * Reusable Spatial Hash Grid (cellSize = 120) with zero per-frame array allocations.
 */
function createSpatialHash() {
  const buckets = new Map();
  const activeBuckets = [];
  let queryStamp = 0;

  function cellKey(cx, cy) {
    return ((cx + 512) << 11) | (cy + 512);
  }

  function clear() {
    for (let i = 0; i < activeBuckets.length; i++) {
      activeBuckets[i].length = 0;
    }
    activeBuckets.length = 0;
  }

  function insert(en) {
    const r = en.radius || 16;
    const minCx = Math.floor((en.x - r) * INV_CELL_SIZE);
    const maxCx = Math.floor((en.x + r) * INV_CELL_SIZE);
    const minCy = Math.floor((en.y - r) * INV_CELL_SIZE);
    const maxCy = Math.floor((en.y + r) * INV_CELL_SIZE);

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const key = cellKey(cx, cy);
        let list = buckets.get(key);
        if (!list) {
          list = [];
          buckets.set(key, list);
        }
        if (list.length === 0) activeBuckets.push(list);
        list.push(en);
      }
    }
  }

  function queryRadius(x, y, radius, outList) {
    outList.length = 0;
    queryStamp = (queryStamp + 1) & 0x3fffffff;
    const stamp = queryStamp;
    const minCx = Math.floor((x - radius) * INV_CELL_SIZE);
    const maxCx = Math.floor((x + radius) * INV_CELL_SIZE);
    const minCy = Math.floor((y - radius) * INV_CELL_SIZE);
    const maxCy = Math.floor((y + radius) * INV_CELL_SIZE);

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const list = buckets.get(cellKey(cx, cy));
        if (!list || list.length === 0) continue;
        for (let i = 0; i < list.length; i++) {
          const en = list[i];
          if (en._qStamp !== stamp && en.hp > 0) {
            en._qStamp = stamp;
            outList.push(en);
          }
        }
      }
    }
    return outList;
  }

  function findNearest(x, y, maxRange, excludeSet = null) {
    const baseCx = Math.floor(x * INV_CELL_SIZE);
    const baseCy = Math.floor(y * INV_CELL_SIZE);
    const maxRings = Math.ceil(maxRange * INV_CELL_SIZE);
    let best = null;
    let bestDistSq = maxRange * maxRange;
    queryStamp = (queryStamp + 1) & 0x3fffffff;
    const stamp = queryStamp;

    for (let ring = 0; ring <= maxRings; ring++) {
      if (ring > 1) {
        const minPossible = (ring - 1) * GRID_CELL_SIZE;
        if (minPossible * minPossible >= bestDistSq) break;
      }
      const minX = baseCx - ring;
      const maxX = baseCx + ring;
      const minY = baseCy - ring;
      const maxY = baseCy + ring;

      for (let cx = minX; cx <= maxX; cx++) {
        for (let cy = minY; cy <= maxY; cy++) {
          if (ring > 0 && cx !== minX && cx !== maxX && cy !== minY && cy !== maxY) continue;
          const list = buckets.get(cellKey(cx, cy));
          if (!list || list.length === 0) continue;
          for (let i = 0; i < list.length; i++) {
            const en = list[i];
            if (en._qStamp === stamp || en.hp <= 0) continue;
            en._qStamp = stamp;
            if (excludeSet && excludeSet.has(en)) continue;
            const dx = en.x - x;
            const dy = en.y - y;
            const dSq = dx * dx + dy * dy;
            if (dSq < bestDistSq) {
              bestDistSq = dSq;
              best = en;
            }
          }
        }
      }
    }
    return best;
  }

  return { clear, insert, queryRadius, findNearest };
}

/**
 * Creates calm, low-contrast muted background stars in slate-blue / cool-gray
 * (opacity 0.12 - 0.28, NO bright cyan/magenta star dots!).
 */
function createStarfield(count = 72) {
  const palette = ['#475569', '#64748b', '#526380', '#7c8ea8', '#3e4e68'];
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({
      x: Math.random() * 2400,
      y: Math.random() * 2400,
      size: 1 + Math.random() * 0.9,
      parallax: 0.08 + Math.random() * 0.16,
      baseAlpha: 0.12 + Math.random() * 0.12, // max with twinkle <= 0.28
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.7 + Math.random() * 0.9,
      color: palette[i % palette.length]
    });
  }
  return list;
}

export function createGameEngine(canvas, callbacks = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const sprites = createSpriteBank();
  const spatialHash = createSpatialHash();
  const queryScratch = [];
  const queryScratch2 = [];
  const stars = createStarfield(72);

  // Viewport & Quality State
  let viewW = 1;
  let viewH = 1;
  let activeDpr = 1;
  let bgGradient = null;
  let qualityMode = 'auto'; // 'high' | 'auto' | 'performance'
  let lowFxMode = false;
  let showFps = false;
  let avgFrameMs = 16.6;
  let slowFrameStreak = 0;
  let fastFrameStreak = 0;
  let smoothFps = 60;

  // Game Loop & State
  let state = 'menu'; // 'menu' | 'playing' | 'paused' | 'levelup' | 'gameover'
  let rafId = null;
  let destroyed = false;
  let lastTs = performance.now();
  let bgOrbit = 0;
  let hudSyncTimer = 0;
  let lastDashReady = true;

  // Run Entities
  let player = null;
  let playerCustom = null;
  let enemies = [];
  let bullets = [];
  let enemyBullets = [];
  let gems = [];
  let particles = [];
  let floatTexts = [];
  let shockwaves = [];
  let lightningArcs = [];
  let mines = [];
  let blackHoles = [];
  let wingmen = [];
  let activeDecoy = null;
  let activeBoss = null;

  // Run Counters
  let gameTime = 0;
  let wave = 1;
  let waveTimer = 0;
  let spawnTimer = 0.25;
  let tacticalDropTimer = 24;
  let score = 0;
  let kills = 0;
  let runCredits = 0;
  let combo = 0;
  let comboTimer = 0;
  let bossesDefeatedThisRun = 0;
  let rerollsLeft = 1;
  let currentPerkChoices = [];
  let screenShake = 0;
  let frenzyTimer = 0;

  // Input State
  const keys = Object.create(null);
  const joy = {
    active: false,
    pointerId: null,
    originX: 0,
    originY: 0,
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    maxRadius: 56
  };

  /* =========================================================
     1. VIEWPORT, DPR & QUALITY GOVERNOR
     ========================================================= */
  function computeTargetDpr() {
    const raw = window.devicePixelRatio || 1;
    if (qualityMode === 'performance') return 1;
    if (qualityMode === 'high') return Math.min(raw, 1.75);
    // 'auto'
    return lowFxMode ? 1 : Math.min(raw, 1.4);
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    viewW = Math.max(1, Math.round(rect.width || window.innerWidth));
    viewH = Math.max(1, Math.round(rect.height || window.innerHeight));
    activeDpr = computeTargetDpr();

    const pixelW = Math.max(1, Math.round(viewW * activeDpr));
    const pixelH = Math.max(1, Math.round(viewH * activeDpr));
    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW;
      canvas.height = pixelH;
    }
    ctx.setTransform(activeDpr, 0, 0, activeDpr, 0, 0);

    // Cache deep calm obsidian-indigo background gradient ONLY on resize
    const maxR = Math.max(viewW, viewH) * 0.82;
    bgGradient = ctx.createRadialGradient(
      viewW * 0.5,
      viewH * 0.44,
      16,
      viewW * 0.5,
      viewH * 0.5,
      maxR
    );
    bgGradient.addColorStop(0, '#0a0e22');
    bgGradient.addColorStop(0.58, '#060916');
    bgGradient.addColorStop(1, '#04060f');
  }

  function setQuality(mode) {
    if (mode !== 'high' && mode !== 'auto' && mode !== 'performance') return;
    qualityMode = mode;
    lowFxMode = mode === 'performance';
    slowFrameStreak = 0;
    fastFrameStreak = 0;
    resize();
    emitHud(true);
  }

  function setShowFps(enabled) {
    showFps = !!enabled;
    emitHud(true);
  }

  function particleCap() {
    return lowFxMode || qualityMode === 'performance' ? 75 : 160;
  }

  function floatTextCap() {
    return lowFxMode || qualityMode === 'performance' ? 20 : 32;
  }

  /* =========================================================
     2. HUD & CALLBACK DISPATCH
     ========================================================= */
  function buildActiveBuffs() {
    const list = [];
    if (frenzyTimer > 0) {
      list.push({
        id: 'frenzy',
        name: TACTICAL_PICKUPS.frenzy.name,
        icon: TACTICAL_PICKUPS.frenzy.icon,
        label: `⚡ FRENZY ${frenzyTimer.toFixed(1)}s`,
        remaining: frenzyTimer,
        duration: TACTICAL_PICKUPS.frenzy.duration || 7,
        color: TACTICAL_PICKUPS.frenzy.color
      });
    }
    return list;
  }

  function emitHud(force = false) {
    if (!player || !callbacks.onHudUpdate) return;
    if (!force && hudSyncTimer > 0) return;
    hudSyncTimer = HUD_INTERVAL;

    const dashReady = player.dashTimer <= 0;
    lastDashReady = dashReady;

    callbacks.onHudUpdate({
      level: player.level,
      xp: player.xp,
      xpNeeded: player.xpNeeded,
      xpRatio: clamp(player.xp / Math.max(1, player.xpNeeded), 0, 1),
      hp: player.hp,
      maxHp: player.maxHp,
      hpRatio: clamp(player.hp / Math.max(1, player.maxHp), 0, 1),
      shieldHp: player.shieldHp,
      shieldMax: player.shieldMax,
      shieldRatio: player.shieldMax > 0 ? clamp(player.shieldHp / player.shieldMax, 0, 1) : 0,
      shieldRecharging: player.shieldMax > 0 && player.shieldHp <= 0,
      shieldRechargeRatio:
        player.shieldMax > 0 && player.shieldHp <= 0
          ? clamp(1 - player.shieldRechargeTimer / Math.max(0.1, player.shieldCd), 0, 1)
          : 1,
      wave,
      score,
      kills,
      runCredits,
      combo,
      comboMult: Math.min(5, 1 + Math.floor(combo / 8)),
      dashTimer: player.dashTimer,
      dashCd: player.dashCd,
      dashReady,
      boss:
        activeBoss && activeBoss.hp > 0
          ? {
              name: activeBoss.name,
              bossType: activeBoss.bossType,
              hp: activeBoss.hp,
              maxHp: activeBoss.maxHp,
              ratio: clamp(activeBoss.hp / Math.max(1, activeBoss.maxHp), 0, 1),
              phase: activeBoss.phase || 1
            }
          : null,
      activeBuffs: buildActiveBuffs(),
      fps: Math.round(smoothFps),
      showFps,
      quality: qualityMode,
      lowFxMode
    });
  }

  function emitBanner(text, variant = 'normal') {
    if (callbacks.onBanner) callbacks.onBanner(text, variant);
  }

  function emitPerkStrip() {
    if (callbacks.onPerkStripUpdate && player) {
      callbacks.onPerkStripUpdate({ ...player.perks });
    }
  }

  /* =========================================================
     3. EFFECTS & COLLECTIBLE SPAWNERS
     ========================================================= */
  function spawnBurst(x, y, color, count, speed) {
    const cap = particleCap();
    const scaledCount = lowFxMode ? Math.max(3, Math.ceil(count * 0.5)) : count;
    for (let i = 0; i < scaledCount; i++) {
      if (particles.length >= cap) break;
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.25 + Math.random() * 0.85);
      const maxLife = 0.24 + Math.random() * 0.32;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 1.8 + Math.random() * 2.5,
        color,
        life: maxLife,
        maxLife
      });
    }
  }

  function spawnFloatText(x, y, text, color, size = 12, life = 0.55) {
    const cap = floatTextCap();
    if (floatTexts.length >= cap) return;
    floatTexts.push({
      x,
      y,
      vy: -42,
      text,
      color,
      size,
      life,
      maxLife: life
    });
  }

  function spawnShockwave(x, y, maxR, color, duration = 0.36) {
    if (shockwaves.length >= 24) swapPop(shockwaves, 0);
    shockwaves.push({
      x,
      y,
      r: 10,
      maxR,
      color,
      life: duration,
      maxLife: duration
    });
  }

  function spawnGem(gem) {
    // Keep gem count bounded without losing XP by merging oldest XP shards
    if (gems.length >= 220 && gem.kind === 'xp') {
      for (let i = 0; i < gems.length; i++) {
        if (gems[i].kind === 'xp' && !gems[i].magnetized) {
          gems[i].value += gem.value;
          return;
        }
      }
    }
    gem.phase = Math.random() * Math.PI * 2;
    gems.push(gem);
  }

  function spawnTacticalPickup(pickupId, x, y) {
    const def = TACTICAL_PICKUPS[pickupId];
    if (!def) return;
    spawnGem({
      x: clamp(x, -HALF_WORLD + 80, HALF_WORLD - 80),
      y: clamp(y, -HALF_WORLD + 80, HALF_WORLD - 80),
      kind: 'pickup',
      pickupId: def.id,
      value: 1,
      radius: 15,
      color: def.color,
      magnetized: false
    });
  }

  function pickRandomTacticalPickupId() {
    const roll = Math.random();
    if (player && player.hp < player.maxHp * 0.55 && roll < 0.36) return 'repair';
    if (roll < 0.32) return 'magnet';
    if (roll < 0.64) return 'frenzy';
    if (roll < 0.88) return 'nuke';
    return 'repair';
  }

  /* =========================================================
     4. RUN LIFECYCLE (startRun, pause, resume, stopToMenu, endRun)
     ========================================================= */
  function clearJoystick() {
    joy.active = false;
    joy.pointerId = null;
    joy.dx = 0;
    joy.dy = 0;
  }

  function startRun(shipSpec, customization = null, settings = {}) {
    SFX.unlockAudio?.();

    if (settings && typeof settings.quality === 'string') {
      setQuality(settings.quality);
    }
    if (settings && typeof settings.showFps === 'boolean') {
      showFps = settings.showFps;
    }

    const spec = shipSpec || {
      id: 'star_dart',
      name: 'Star Dart',
      category: 'Interceptor',
      hp: 100,
      speed: 245,
      fireRate: 4.5,
      damage: 18,
      projSpeed: 620,
      projCount: 1,
      spread: 0.14,
      pierce: 0,
      splash: 0,
      range: 460,
      magnet: 98,
      dashCd: 2.6,
      critChance: 0.1,
      armor: 0,
      xpMult: 1,
      startDrones: 0,
      weaponType: 'pulse',
      defaultWing: 'swept',
      defaultColors: {
        hull: '#38bdf8',
        wings: '#0284c7',
        cockpit: '#e0f2fe',
        glow: '#22d3ee'
      }
    };

    const defColors = spec.defaultColors || {
      hull: spec.color || '#38bdf8',
      wings: spec.accent || '#0284c7',
      cockpit: '#e0f2fe',
      glow: spec.color || '#22d3ee'
    };

    playerCustom = {
      wingStyle: customization?.wingStyle || spec.defaultWing || 'swept',
      colors: {
        hull: customization?.colors?.hull || defColors.hull,
        wings: customization?.colors?.wings || defColors.wings,
        cockpit: customization?.colors?.cockpit || defColors.cockpit,
        glow: customization?.colors?.glow || defColors.glow
      }
    };

    player = {
      spec,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: 15,

      // Core stats & exact 36 perk contract properties
      hp: spec.hp,
      maxHp: spec.hp,
      speed: spec.speed,
      speedMult: 1,
      armor: spec.armor || 0,
      regen: 0,
      hpDrainPerSec: 0,
      vampOnKill: 0,
      damageTakenMult: 1,
      enemySpeedMult: 1,

      fireRate: spec.fireRate,
      fireRateMult: 1,
      fireCd: 0,
      damage: spec.damage,
      damageMult: 1,
      projSpeed: spec.projSpeed,
      projSpeedMult: 1,
      projCount: spec.projCount,
      extraProj: 0,
      spread: spec.spread,
      pierce: spec.pierce || 0,
      bonusPierce: 0,
      bounces: 0,
      splash: spec.splash || 0,
      bonusSplash: 0,
      range: spec.range,
      magnet: spec.magnet || 96,
      critChance: spec.critChance || 0.08,
      critMult: 1.9,
      xpMult: spec.xpMult || 1,
      creditMult: 1,

      // Leveling & Perks
      level: 1,
      xp: 0,
      xpNeeded: 55,
      perks: {},

      // Active mechanical perk systems
      droneCount: spec.startDrones || 0,
      droneDmgMult: 1,
      droneAngle: 0,
      missileLevel: 0,
      missileCd: 1.4,
      lightningLevel: 0,
      novaLevel: 0,
      novaCd: 2.0,
      empDashLevel: 0,
      rearTurretLevel: 0,
      rearCd: 0.7,

      laserSweepLevel: 0,
      laserAngle: 0,
      laserTickTimer: 0,
      mineLevel: 0,
      mineCd: 1.5,
      blackHoleLevel: 0,
      blackHoleCd: 2.2,
      shieldMax: 0,
      shieldHp: 0,
      shieldCd: 8.5,
      shieldRechargeTimer: 0,
      wingmanLevel: 0,
      decoyLevel: 0,

      // Dash & defense
      dashCd: spec.dashCd || 2.8,
      dashTimer: 0,
      dashActive: 0,
      invuln: 0.7,
      hitFlash: 0,
      afterimages: []
    };

    enemies = [];
    bullets = [];
    enemyBullets = [];
    gems = [];
    particles = [];
    floatTexts = [];
    shockwaves = [];
    lightningArcs = [];
    mines = [];
    blackHoles = [];
    wingmen = [];
    activeDecoy = null;
    activeBoss = null;

    gameTime = 0;
    wave = 1;
    waveTimer = 0;
    spawnTimer = 0.25;
    tacticalDropTimer = 24;
    score = 0;
    kills = 0;
    runCredits = 0;
    combo = 0;
    comboTimer = 0;
    bossesDefeatedThisRun = 0;
    rerollsLeft = 1;
    currentPerkChoices = [];
    screenShake = 0;
    frenzyTimer = 0;
    hudSyncTimer = 0;
    clearJoystick();

    state = 'playing';
    callbacks.onStateChange?.(state);
    emitPerkStrip();
    emitHud(true);
    emitBanner('WAVE 1 — ENGAGE!', 'normal');

    // Immediate welcoming skirmish ring
    for (let i = 0; i < 5; i++) {
      spawnWaveEnemy('scout');
    }
  }

  function pause() {
    if (state !== 'playing') return;
    state = 'paused';
    clearJoystick();
    callbacks.onPauseChange?.(true);
    callbacks.onStateChange?.(state);
  }

  function resume() {
    if (state !== 'paused') return;
    state = 'playing';
    lastTs = performance.now();
    callbacks.onPauseChange?.(false);
    callbacks.onStateChange?.(state);
    emitHud(true);
  }

  function stopToMenu() {
    state = 'menu';
    clearJoystick();
    activeBoss = null;
    activeDecoy = null;
    callbacks.onStateChange?.(state);
  }

  function endRun() {
    if (state === 'gameover') return;
    state = 'gameover';
    clearJoystick();
    callbacks.onStateChange?.(state);

    const scoreCredits = Math.floor(score / 75);
    const waveCredits = wave * 6;
    const totalEarned = Math.round((runCredits + scoreCredits + waveCredits) * (player.creditMult || 1));

    emitHud(true);
    if (callbacks.onGameOver) {
      callbacks.onGameOver({
        score,
        wave,
        level: player.level,
        kills,
        runCredits,
        scoreCredits,
        waveCredits,
        totalEarned,
        bossesDefeated: bossesDefeatedThisRun,
        shipId: player.spec.id,
        shipName: player.spec.name,
        shipCategory: player.spec.category,
        timeSurvived: gameTime,
        perks: { ...player.perks }
      });
    }
  }

  /* =========================================================
     5. PERK DRAFTING & APPLICATION
     ========================================================= */
  function gainXp(amount) {
    if (!player || state !== 'playing') return;
    player.xp += Math.round(amount * player.xpMult);
    if (player.xp >= player.xpNeeded) {
      player.xp -= player.xpNeeded;
      player.level += 1;
      player.xpNeeded = Math.round(
        55 + (player.level - 1) * 34 + Math.pow(player.level - 1, 1.38) * 14
      );
      rerollsLeft = 1;
      openPerkDraft();
    }
  }

  function openPerkDraft() {
    state = 'levelup';
    clearJoystick();
    SFX.levelUp?.();
    currentPerkChoices = rollPerkChoices(player, 3);
    callbacks.onStateChange?.(state);
    emitHud(true);
    if (callbacks.onLevelUp) {
      callbacks.onLevelUp(player.level, currentPerkChoices, rerollsLeft);
    }
  }

  function rerollPerks() {
    if (state !== 'levelup' || rerollsLeft <= 0 || !player) return false;
    rerollsLeft -= 1;
    SFX.uiClick?.();
    currentPerkChoices = rollPerkChoices(player, 3);
    if (callbacks.onLevelUp) {
      callbacks.onLevelUp(player.level, currentPerkChoices, rerollsLeft);
    }
    return true;
  }

  function syncWingmenCount() {
    if (!player) return;
    const desired = player.wingmanLevel >= 2 ? 2 : player.wingmanLevel === 1 ? 1 : 0;
    while (wingmen.length < desired) {
      const idx = wingmen.length;
      wingmen.push({
        side: idx === 0 ? -1 : 1,
        x: player.x + (idx === 0 ? -42 : 42),
        y: player.y + 20,
        angle: player.angle,
        fireCd: 0.25 + idx * 0.15
      });
    }
    if (wingmen.length > desired) {
      wingmen.length = desired;
    }
  }

  function applyPerk(perk) {
    if (!player || !perk) return;
    const nextLvl = (player.perks[perk.id] || 0) + 1;
    player.perks[perk.id] = nextLvl;
    if (typeof perk.apply === 'function') {
      perk.apply(player, nextLvl);
    }
    syncWingmenCount();
    currentPerkChoices = [];
    state = 'playing';
    lastTs = performance.now();
    SFX.powerup?.();
    callbacks.onStateChange?.(state);
    emitPerkStrip();
    emitHud(true);

    // Chain another level-up if excess XP remains
    if (player.xp >= player.xpNeeded) {
      gainXp(0);
    }
  }

  /* =========================================================
     6. ENEMY & BOSS SPAWNING
     ========================================================= */
  function spawnWaveEnemy(forcedType = null) {
    if (!player) return null;
    const angle = Math.random() * Math.PI * 2;
    const minDist = Math.max(viewW, viewH) * 0.56 + 64;
    const dist = minDist + Math.random() * 140;
    const x = clamp(player.x + Math.cos(angle) * dist, -HALF_WORLD + 60, HALF_WORLD - 60);
    const y = clamp(player.y + Math.sin(angle) * dist, -HALF_WORLD + 60, HALF_WORLD - 60);

    const type = forcedType || pickWaveEnemyType(wave);
    const en = createEnemy(type, x, y, wave, gameTime);
    if (!en) return null;
    en._baseSpeed = en.speed;
    en._qStamp = 0;
    en._droneCd = 0;
    enemies.push(en);
    return en;
  }

  function spawnMinionAt(type, x, y) {
    if (enemies.length >= 88) return null;
    const cx = clamp(x, -HALF_WORLD + 50, HALF_WORLD - 50);
    const cy = clamp(y, -HALF_WORLD + 50, HALF_WORLD - 50);
    const en = createEnemy(type || 'mini', cx, cy, wave, gameTime);
    if (!en) return null;
    en._baseSpeed = en.speed;
    en._qStamp = 0;
    en._droneCd = 0;
    enemies.push(en);
    return en;
  }

  function spawnBossForWave() {
    if (!player) return;
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.max(viewW, viewH) * 0.52 + 85;
    const x = clamp(player.x + Math.cos(angle) * dist, -HALF_WORLD + 140, HALF_WORLD - 140);
    const y = clamp(player.y + Math.sin(angle) * dist, -HALF_WORLD + 140, HALF_WORLD - 140);

    const boss = createBoss(wave, x, y);
    boss._baseSpeed = boss.speed;
    boss._qStamp = 0;
    boss._droneCd = 0;
    enemies.push(boss);
    activeBoss = boss;
    SFX.boss?.();
    emitBanner(`⚠ BOSS APPROACHING: ${boss.name}`, 'boss');
    screenShake = Math.max(screenShake, 11);
    emitHud(true);
  }

  /* =========================================================
     7. PLAYER DASH, WEAPONS & PERK ABILITIES
     ========================================================= */
  function triggerDash() {
    if (!player || state !== 'playing' || player.dashTimer > 0) return;
    player.dashTimer = player.dashCd;
    player.dashActive = 0.22;
    player.invuln = Math.max(player.invuln, 0.36);
    SFX.dash?.();

    const originX = player.x;
    const originY = player.y;
    const originAngle = player.angle;

    let dirX = Math.cos(player.angle);
    let dirY = Math.sin(player.angle);
    const vSq = player.vx * player.vx + player.vy * player.vy;
    if (vSq > 225) {
      const mag = Math.sqrt(vSq);
      dirX = player.vx / mag;
      dirY = player.vy / mag;
    }

    const effSpeed = player.speed * player.speedMult * (frenzyTimer > 0 ? 1.25 : 1);
    player.vx = dirX * effSpeed * 2.9;
    player.vy = dirY * effSpeed * 2.9;
    spawnBurst(originX, originY, playerCustom.colors.glow, 14, 185);

    // Phantom Dash Decoy perk
    if (player.decoyLevel > 0) {
      const dur = 3.2 + (player.decoyLevel - 1) * 0.5;
      activeDecoy = {
        x: originX,
        y: originY,
        angle: originAngle,
        life: dur,
        maxLife: dur,
        blastRadius: 135 + player.decoyLevel * 28,
        dmg: Math.round((58 + player.decoyLevel * 28) * player.damageMult)
      };
      spawnShockwave(originX, originY, 64, '#38bdf8', 0.32);
    }

    // EMP Afterburner perk
    if (player.empDashLevel > 0) {
      const radius = 128 + player.empDashLevel * 28;
      const dmg = Math.round((34 + player.empDashLevel * 18) * player.damageMult);
      spawnShockwave(originX, originY, radius, '#22d3ee', 0.35);
      screenShake = Math.max(screenShake, 7);
      const hits = spatialHash.queryRadius(originX, originY, radius + 48, queryScratch);
      for (let i = 0; i < hits.length; i++) {
        const en = hits[i];
        const dx = en.x - originX;
        const dy = en.y - originY;
        const maxD = radius + en.radius;
        if (dx * dx + dy * dy <= maxD * maxD) {
          damageEnemy(en, dmg, false, '#22d3ee');
          en.slowTimer = Math.max(en.slowTimer || 0, 1.5);
        }
      }
    }

    emitHud(true);
  }

  function firePrimaryWeapon() {
    const target = spatialHash.findNearest(player.x, player.y, player.range);
    if (!target) return false;

    const baseAngle = Math.atan2(target.y - player.y, target.x - player.x);
    const count = player.projCount + player.extraProj;
    const totalSpread = (count - 1) * player.spread;
    const effProjSpeed = player.projSpeed * player.projSpeedMult;
    const totalSplash = player.splash + player.bonusSplash;
    const baseColor = playerCustom.colors.glow || playerCustom.colors.hull || '#38bdf8';

    for (let i = 0; i < count; i++) {
      const a = baseAngle - totalSpread * 0.5 + i * player.spread;
      const isCrit = Math.random() < player.critChance;
      const dmg = Math.round(player.damage * player.damageMult * (isCrit ? player.critMult : 1));
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      bullets.push({
        x: player.x + cosA * 16,
        y: player.y + sinA * 16,
        vx: cosA * effProjSpeed,
        vy: sinA * effProjSpeed,
        angle: a,
        radius:
          player.spec.weaponType === 'flak'
            ? 6.5
            : player.spec.weaponType === 'rail'
              ? 4.8
              : 4.4,
        dmg,
        isCrit,
        color: isCrit ? '#fde047' : baseColor,
        pierce: player.pierce + player.bonusPierce,
        bounces: player.bounces,
        splash: totalSplash,
        kind: player.spec.weaponType || 'pulse',
        life: player.range / Math.max(120, effProjSpeed) + 0.35,
        hitSet: new Set()
      });
    }
    SFX.shoot?.(player.spec.weaponType);
    return true;
  }

  function fireHomingMissiles() {
    const count = 1 + player.missileLevel;
    const dmg = Math.round((32 + player.missileLevel * 12) * player.damageMult);
    for (let i = 0; i < count; i++) {
      const a = player.angle + (i - (count - 1) * 0.5) * 0.65 + (Math.random() - 0.5) * 0.25;
      bullets.push({
        x: player.x,
        y: player.y,
        vx: Math.cos(a) * 260,
        vy: Math.sin(a) * 260,
        angle: a,
        speed: 455,
        radius: 5.5,
        dmg,
        isCrit: false,
        color: '#f472b6',
        pierce: 0,
        bounces: 0,
        splash: 44,
        kind: 'missile',
        homing: true,
        life: 2.6,
        hitSet: new Set()
      });
    }
    SFX.shoot?.('missile');
  }

  function fireRearTurret() {
    const backAngle = player.angle + Math.PI;
    const dmg = Math.round((15 + player.rearTurretLevel * 7) * player.damageMult);
    for (let s = -1; s <= 1; s += 2) {
      const a = backAngle + s * 0.14;
      bullets.push({
        x: player.x + Math.cos(a) * 12,
        y: player.y + Math.sin(a) * 12,
        vx: Math.cos(a) * 530,
        vy: Math.sin(a) * 530,
        angle: a,
        radius: 4.2,
        dmg,
        isCrit: false,
        color: '#c084fc',
        pierce: 0,
        bounces: 0,
        splash: 0,
        kind: 'pulse',
        life: 0.72,
        hitSet: new Set()
      });
    }
  }

  function triggerCryoNova() {
    const radius = 148 + player.novaLevel * 28;
    const dmg = Math.round((28 + player.novaLevel * 16) * player.damageMult);
    spawnShockwave(player.x, player.y, radius, '#67e8f9', 0.45);
    SFX.powerup?.();
    const hits = spatialHash.queryRadius(player.x, player.y, radius + 50, queryScratch);
    for (let i = 0; i < hits.length; i++) {
      const en = hits[i];
      const dx = en.x - player.x;
      const dy = en.y - player.y;
      const maxD = radius + en.radius;
      if (dx * dx + dy * dy <= maxD * maxD) {
        damageEnemy(en, dmg, false, '#67e8f9');
        en.slowTimer = Math.max(en.slowTimer || 0, 2.3 + player.novaLevel * 0.4);
      }
    }
  }

  function dropTeslaMine() {
    if (mines.length >= 10) swapPop(mines, 0);
    mines.push({
      x: player.x - Math.cos(player.angle) * 14,
      y: player.y - Math.sin(player.angle) * 14,
      armTimer: 0.35,
      life: 16,
      triggerR: 44 + player.mineLevel * 6,
      blastR: 112 + player.mineLevel * 22,
      dmg: Math.round((48 + player.mineLevel * 24) * player.damageMult),
      pulse: Math.random() * Math.PI * 2
    });
    SFX.mine?.();
  }

  function launchBlackHole() {
    const target = spatialHash.findNearest(player.x, player.y, 520);
    const a = target ? Math.atan2(target.y - player.y, target.x - player.x) : player.angle;
    const dur = 2.8 + player.blackHoleLevel * 0.48;
    blackHoles.push({
      x: player.x + Math.cos(a) * 20,
      y: player.y + Math.sin(a) * 20,
      vx: Math.cos(a) * 260,
      vy: Math.sin(a) * 260,
      travelTimer: 0.55,
      life: dur,
      maxLife: dur,
      pullRadius: 165 + player.blackHoleLevel * 28,
      coreRadius: 24 + player.blackHoleLevel * 4,
      dmg: Math.round((15 + player.blackHoleLevel * 10) * player.damageMult),
      tickTimer: 0.15,
      spin: 0
    });
    SFX.blackHole?.();
  }

  function triggerChainLightning(originEnemy, baseDmg) {
    const jumps = 2 + player.lightningLevel * 2;
    const hit = new Set([originEnemy]);
    let curr = originEnemy;
    const arcDmg = Math.round(baseDmg * (0.65 + player.lightningLevel * 0.15));

    for (let j = 0; j < jumps; j++) {
      const next = spatialHash.findNearest(curr.x, curr.y, 185, hit);
      if (!next) break;
      hit.add(next);
      if (lightningArcs.length < 24) {
        lightningArcs.push({
          x1: curr.x,
          y1: curr.y,
          x2: next.x,
          y2: next.y,
          life: 0.16
        });
      }
      damageEnemy(next, arcDmg, false, '#7dd3fc', true);
      curr = next;
    }
  }

  /* =========================================================
     8. DAMAGE, KILLS, LOOT & TACTICAL PICKUPS
     ========================================================= */
  function damageEnemy(en, dmg, isCrit = false, textColor = null, fromChain = false) {
    if (!en || en.hp <= 0) return;
    en.hp -= dmg;
    en.hitFlash = 0.11;

    spawnFloatText(
      en.x + (Math.random() - 0.5) * 14,
      en.y - en.radius,
      isCrit ? `${dmg}!` : `${dmg}`,
      textColor || (isCrit ? '#fde047' : '#e2e8f0'),
      isCrit ? 15 : 12,
      0.52
    );

    if (!fromChain && player && player.lightningLevel > 0) {
      const chance = 0.23 + player.lightningLevel * 0.12;
      if (Math.random() < chance) {
        triggerChainLightning(en, dmg);
      }
    }

    if (en.hp <= 0) {
      handleEnemyKilled(en);
    }
  }

  function handleEnemyKilled(en) {
    kills += 1;
    combo += 1;
    comboTimer = 3.2;
    const mult = Math.min(5, 1 + Math.floor(combo / 8));
    score += Math.round((en.score || 50) * mult);

    // Blood Reactor vampiric heal on kill
    if (player && player.vampOnKill > 0 && player.hp < player.maxHp) {
      const prevHp = player.hp;
      player.hp = Math.min(player.maxHp, player.hp + player.vampOnKill);
      if (Math.floor(player.hp) > Math.floor(prevHp) && kills % 3 === 0) {
        spawnFloatText(player.x, player.y - 22, `+${Math.round(player.vampOnKill)} HP`, '#4ade80', 12, 0.55);
      }
    }

    spawnBurst(en.x, en.y, en.color || '#fb7185', en.isBoss ? 44 : 12, en.isBoss ? 275 : 145);
    SFX.explode?.(!!en.isBoss);

    if (en.isBoss) {
      screenShake = 16;
      bossesDefeatedThisRun += 1;
      if (activeBoss === en) activeBoss = null;
      emitBanner('BOSS ELIMINATED! +CREDIT HAUL', 'pickup');

      const creditCount = en.creditDrops || 8;
      for (let i = 0; i < creditCount; i++) {
        const a = (i / creditCount) * Math.PI * 2;
        spawnGem({
          x: en.x + Math.cos(a) * 30,
          y: en.y + Math.sin(a) * 30,
          kind: 'credit',
          value: 15,
          radius: 10,
          color: '#fde047',
          magnetized: false
        });
      }
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.3;
        const r = 18 + Math.random() * 44;
        spawnGem({
          x: en.x + Math.cos(a) * r,
          y: en.y + Math.sin(a) * r,
          kind: 'xp',
          value: Math.max(48, Math.round((en.xp || 260) / 7)),
          radius: 11,
          color: '#34d399',
          magnetized: false
        });
      }
      // Guaranteed repair crate + random tactical pickup on boss kill
      spawnTacticalPickup('repair', en.x - 24, en.y);
      const bonusId = Math.random() < 0.45 ? 'magnet' : Math.random() < 0.78 ? 'frenzy' : 'nuke';
      spawnTacticalPickup(bonusId, en.x + 24, en.y);
      emitHud(true);
      return;
    }

    // Splitter spawns mini-drones
    if (en.splits) {
      const splitCount = en.splitCount || 3;
      for (let i = 0; i < splitCount; i++) {
        const a = (i * Math.PI * 2) / splitCount + Math.random() * 0.4;
        spawnMinionAt('mini', en.x + Math.cos(a) * 18, en.y + Math.sin(a) * 18);
      }
    }

    // XP shard drop
    const xpVal = en.xp || 14;
    spawnGem({
      x: en.x,
      y: en.y,
      kind: 'xp',
      value: xpVal,
      radius: xpVal >= 45 ? 11 : xpVal >= 22 ? 9.5 : 8,
      color: xpVal >= 45 ? '#34d399' : xpVal >= 22 ? '#22d3ee' : '#a3e635',
      magnetized: false
    });

    // Credit coin chance
    if (Math.random() < (en.creditChance || 0.06)) {
      spawnGem({
        x: en.x + (Math.random() - 0.5) * 16,
        y: en.y + (Math.random() - 0.5) * 16,
        kind: 'credit',
        value: en.type === 'cruiser' ? 12 : 6,
        radius: 9.5,
        color: '#fde047',
        magnetized: false
      });
    }

    // Elite / Heavy enemies can drop Tactical Pickups
    const isEliteType = en.type === 'cruiser' || en.type === 'sniper' || en.type === 'lancer';
    if (isEliteType && Math.random() < 0.085) {
      spawnTacticalPickup(pickRandomTacticalPickupId(), en.x + 12, en.y - 10);
    } else if (player && player.hp < player.maxHp * 0.82 && Math.random() < 0.024) {
      spawnGem({
        x: en.x,
        y: en.y,
        kind: 'heal',
        value: Math.round(player.maxHp * 0.22),
        radius: 10.5,
        color: '#4ade80',
        magnetized: false
      });
    }
  }

  function applyTacticalPickup(pickupId) {
    const def = TACTICAL_PICKUPS[pickupId];
    if (!def || !player) return;

    if (pickupId === 'magnet') {
      SFX.powerup?.();
      for (let i = 0; i < gems.length; i++) {
        if (gems[i].kind === 'xp' || gems[i].kind === 'credit') {
          gems[i].magnetized = true;
        }
      }
      spawnShockwave(player.x, player.y, 260, '#38bdf8', 0.45);
      emitBanner('🧲 MAGNET STORM — VACUUMING ALL LOOT!', 'pickup');
      spawnFloatText(player.x, player.y - 26, 'MAGNET STORM!', '#38bdf8', 15, 0.9);
    } else if (pickupId === 'frenzy') {
      SFX.powerup?.();
      frenzyTimer = Math.max(frenzyTimer, def.duration || 7);
      spawnShockwave(player.x, player.y, 170, '#f97316', 0.38);
      emitBanner('⚡ OVERDRIVE FRENZY — +80% FIRE RATE!', 'pickup');
      spawnFloatText(player.x, player.y - 26, 'FRENZY!', '#fde047', 15, 0.9);
    } else if (pickupId === 'nuke') {
      SFX.explode?.(true);
      const nukeR = 460;
      const nukeR2 = nukeR * nukeR;
      const dmg = Math.round((195 + wave * 36) * player.damageMult);
      spawnShockwave(player.x, player.y, nukeR, '#f43f5e', 0.55);
      spawnShockwave(player.x, player.y, nukeR * 0.65, '#fde047', 0.4);
      screenShake = Math.max(screenShake, 15);

      // Vaporize enemy bullets in range
      for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const b = enemyBullets[i];
        const dx = b.x - player.x;
        const dy = b.y - player.y;
        if (dx * dx + dy * dy <= nukeR2) {
          swapPop(enemyBullets, i);
        }
      }
      // Blast all enemies in range
      const hits = spatialHash.queryRadius(player.x, player.y, nukeR + 50, queryScratch);
      for (let i = 0; i < hits.length; i++) {
        const en = hits[i];
        const dx = en.x - player.x;
        const dy = en.y - player.y;
        const maxD = nukeR + en.radius;
        if (dx * dx + dy * dy <= maxD * maxD) {
          damageEnemy(en, en.isBoss ? Math.round(dmg * 0.8) : dmg, true, '#fda4af', true);
        }
      }
      emitBanner('✦ EMP NOVA CORE DETONATED!', 'pickup');
      spawnFloatText(player.x, player.y - 26, 'EMP NOVA!', '#f43f5e', 16, 0.95);
    } else if (pickupId === 'repair') {
      SFX.heal?.();
      const healAmt = Math.max(25, Math.round(player.maxHp * 0.35));
      player.hp = Math.min(player.maxHp, player.hp + healAmt);
      spawnShockwave(player.x, player.y, 95, '#4ade80', 0.35);
      emitBanner(`✚ REPAIR CRATE — +${healAmt} HULL HP`, 'pickup');
      spawnFloatText(player.x, player.y - 26, `+${healAmt} HP`, '#4ade80', 15, 0.85);
    }
    emitHud(true);
  }

  function damagePlayer(rawDmg) {
    if (!player || player.invuln > 0 || state !== 'playing') return;
    const dmg = Math.max(
      4,
      Math.round(rawDmg * (player.damageTakenMult || 1) * (1 - (player.armor || 0)))
    );

    // Aegis Energy Shield absorbs hits first!
    if (player.shieldMax > 0 && player.shieldHp > 0) {
      player.shieldHp -= dmg;
      player.invuln = 0.5;
      player.hitFlash = 0.16;
      if (player.shieldHp <= 0) {
        // Shield shattered — shield-gate prevents hull overflow & unleashes defensive pulse!
        player.shieldHp = 0;
        player.shieldRechargeTimer = player.shieldCd;
        SFX.shieldBreak?.();
        screenShake = Math.max(screenShake, 9);
        const pulseR = 165;
        const pulseR2 = pulseR * pulseR;
        spawnShockwave(player.x, player.y, pulseR, '#38bdf8', 0.38);
        spawnBurst(player.x, player.y, '#67e8f9', 18, 210);
        spawnFloatText(player.x, player.y - 24, 'SHIELD BURST!', '#67e8f9', 14, 0.8);

        // Clear enemy bullets within defensive pulse
        for (let i = enemyBullets.length - 1; i >= 0; i--) {
          const b = enemyBullets[i];
          const dx = b.x - player.x;
          const dy = b.y - player.y;
          if (dx * dx + dy * dy <= pulseR2) swapPop(enemyBullets, i);
        }
        // Knockback & shock nearby enemies
        const hits = spatialHash.queryRadius(player.x, player.y, pulseR + 40, queryScratch);
        const burstDmg = Math.round((30 + player.shieldMax * 0.45) * player.damageMult);
        for (let i = 0; i < hits.length; i++) {
          const en = hits[i];
          const dx = en.x - player.x;
          const dy = en.y - player.y;
          const dSq = dx * dx + dy * dy;
          if (dSq <= pulseR2 && dSq > 0.01) {
            damageEnemy(en, burstDmg, false, '#67e8f9', true);
            if (!en.isBoss) {
              const d = Math.sqrt(dSq);
              en.x = clamp(en.x + (dx / d) * 60, -HALF_WORLD + en.radius, HALF_WORLD - en.radius);
              en.y = clamp(en.y + (dy / d) * 60, -HALF_WORLD + en.radius, HALF_WORLD - en.radius);
            }
          }
        }
      } else {
        SFX.hit?.();
        spawnShockwave(player.x, player.y, 44, '#67e8f9', 0.22);
        spawnFloatText(player.x, player.y - 22, `-${dmg} SHD`, '#67e8f9', 13, 0.6);
      }
      emitHud(true);
      return;
    }

    player.hp -= dmg;
    player.invuln = 0.65;
    player.hitFlash = 0.22;
    combo = 0;
    screenShake = Math.max(screenShake, 10);
    SFX.hit?.();
    spawnBurst(player.x, player.y, '#fb7185', 14, 165);
    spawnFloatText(player.x, player.y - 22, `-${dmg}`, '#fb7185', 15, 0.7);

    if (player.hp <= 0) {
      player.hp = 0;
      endRun();
    } else {
      emitHud(true);
    }
  }

  /* =========================================================
     9. SIMULATION TICK
     ========================================================= */
  function updateGame(dt) {
    gameTime += dt;
    waveTimer += dt;
    hudSyncTimer -= dt;

    const prevFrenzy = frenzyTimer > 0;
    if (frenzyTimer > 0) {
      frenzyTimer = Math.max(0, frenzyTimer - dt);
      if (frenzyTimer === 0 && prevFrenzy) emitHud(true);
    }

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 0;
    }

    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 28);

    // Wave progression every 28 seconds
    if (waveTimer >= 28) {
      waveTimer = 0;
      wave += 1;
      score += wave * 120;
      if (wave % 3 === 0) {
        spawnBossForWave();
      } else {
        emitBanner(`WAVE ${wave} — HOSTILES INTENSIFY`, 'normal');
        SFX.powerup?.();
      }
      emitHud(true);
    }

    // Periodic mid-wave tactical pickup drop
    tacticalDropTimer -= dt;
    if (tacticalDropTimer <= 0) {
      tacticalDropTimer = 25 + Math.random() * 10;
      const a = Math.random() * Math.PI * 2;
      const dist = 210 + Math.random() * 150;
      spawnTacticalPickup(
        pickRandomTacticalPickupId(),
        player.x + Math.cos(a) * dist,
        player.y + Math.sin(a) * dist
      );
    }

    // Enemy spawn cadence
    spawnTimer -= dt;
    const maxEnemies = Math.min(76, 16 + wave * 6);
    if (spawnTimer <= 0 && enemies.length < maxEnemies) {
      const batch = wave >= 6 ? 3 : wave >= 3 ? 2 : 1;
      for (let i = 0; i < batch; i++) spawnWaveEnemy();
      spawnTimer = Math.max(0.32, 1.25 - wave * 0.085);
    }

    // Rebuild Spatial Hash Grid for live enemies (O(N), zero GC)
    spatialHash.clear();
    for (let i = 0; i < enemies.length; i++) {
      if (enemies[i].hp > 0) spatialHash.insert(enemies[i]);
    }

    // Player movement input (Virtual Joystick + WASD/Arrows)
    let ix = joy.active ? joy.dx : 0;
    let iy = joy.active ? joy.dy : 0;
    if (keys['KeyW'] || keys['ArrowUp']) iy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) iy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
    const iSq = ix * ix + iy * iy;
    if (iSq > 1) {
      const inv = 1 / Math.sqrt(iSq);
      ix *= inv;
      iy *= inv;
    }

    if (player.dashTimer > 0) {
      player.dashTimer = Math.max(0, player.dashTimer - dt);
      if (player.dashTimer === 0 && !lastDashReady) emitHud(true);
    }
    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
    if (player.hitFlash > 0) player.hitFlash = Math.max(0, player.hitFlash - dt);

    // Hull regeneration & Blood Reactor continuous drain
    if (player.regen > 0 && player.hp < player.maxHp) {
      player.hp = Math.min(player.maxHp, player.hp + player.regen * dt);
    }
    if (player.hpDrainPerSec > 0 && player.hp > 1) {
      player.hp = Math.max(1, player.hp - player.hpDrainPerSec * dt);
    }

    // Aegis Energy Shield recharge logic
    if (player.shieldMax > 0 && player.shieldHp < player.shieldMax) {
      if (player.shieldRechargeTimer > 0) {
        player.shieldRechargeTimer = Math.max(0, player.shieldRechargeTimer - dt);
      } else {
        const prev = player.shieldHp;
        player.shieldHp = Math.min(player.shieldMax, player.shieldHp + player.shieldMax * 0.85 * dt);
        if (prev <= 0 && player.shieldHp > 0) {
          spawnShockwave(player.x, player.y, 46, '#38bdf8', 0.28);
          SFX.powerup?.();
          emitHud(true);
        }
      }
    }

    // Player velocity & movement
    const frenzySpeedMult = frenzyTimer > 0 ? 1.25 : 1;
    const effSpeed = player.speed * player.speedMult * frenzySpeedMult;

    if (player.dashActive > 0) {
      player.dashActive -= dt;
      if (player.afterimages.length < 7) {
        player.afterimages.push({ x: player.x, y: player.y, angle: player.angle, alpha: 0.52 });
      }
    } else {
      const targetVx = ix * effSpeed;
      const targetVy = iy * effSpeed;
      const blend = Math.min(1, 12 * dt);
      player.vx += (targetVx - player.vx) * blend;
      player.vy += (targetVy - player.vy) * blend;
    }

    player.x = clamp(player.x + player.vx * dt, -HALF_WORLD + 24, HALF_WORLD - 24);
    player.y = clamp(player.y + player.vy * dt, -HALF_WORLD + 24, HALF_WORLD - 24);

    if (player.vx * player.vx + player.vy * player.vy > 144) {
      const targetAngle = Math.atan2(player.vy, player.vx);
      let diff = targetAngle - player.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.angle += diff * Math.min(1, 14 * dt);

      // Subtle engine trail particles (skipped in lowFxMode for max mobile FPS)
      if (!lowFxMode && Math.random() < 0.45 && particles.length < particleCap() - 12) {
        const cosA = Math.cos(player.angle);
        const sinA = Math.sin(player.angle);
        particles.push({
          x: player.x - cosA * 15 + (Math.random() - 0.5) * 4,
          y: player.y - sinA * 15 + (Math.random() - 0.5) * 4,
          vx: -cosA * (55 + Math.random() * 50),
          vy: -sinA * (55 + Math.random() * 50),
          r: 1.9 + Math.random() * 1.6,
          color: playerCustom.colors.glow,
          life: 0.18,
          maxLife: 0.18
        });
      }
    }

    // Fade dash afterimages
    for (let i = player.afterimages.length - 1; i >= 0; i--) {
      player.afterimages[i].alpha -= dt * 2.6;
      if (player.afterimages[i].alpha <= 0) swapPop(player.afterimages, i);
    }

    // Update Phantom Dash Decoy
    if (activeDecoy) {
      activeDecoy.life -= dt;
      if (activeDecoy.life <= 0) {
        // Detonate holographic decoy!
        const dx0 = activeDecoy.x;
        const dy0 = activeDecoy.y;
        const br = activeDecoy.blastRadius;
        spawnShockwave(dx0, dy0, br, '#38bdf8', 0.42);
        spawnBurst(dx0, dy0, '#67e8f9', 22, 220);
        SFX.explode?.(false);
        screenShake = Math.max(screenShake, 8);
        const hits = spatialHash.queryRadius(dx0, dy0, br + 48, queryScratch);
        for (let i = 0; i < hits.length; i++) {
          const en = hits[i];
          const ex = en.x - dx0;
          const ey = en.y - dy0;
          const maxD = br + en.radius;
          if (ex * ex + ey * ey <= maxD * maxD) {
            damageEnemy(en, activeDecoy.dmg, false, '#67e8f9');
          }
        }
        activeDecoy = null;
      }
    }

    // Auto-fire primary weapon
    const frenzyFireMult = frenzyTimer > 0 ? 1.8 : 1;
    player.fireCd -= dt;
    if (player.fireCd <= 0) {
      if (firePrimaryWeapon()) {
        player.fireCd = 1 / Math.max(0.5, player.fireRate * player.fireRateMult * frenzyFireMult);
      } else {
        player.fireCd = 0.08;
      }
    }

    // Homing missiles
    if (player.missileLevel > 0) {
      player.missileCd -= dt;
      if (player.missileCd <= 0 && enemies.length > 0) {
        fireHomingMissiles();
        player.missileCd = Math.max(1.0, 2.35 - player.missileLevel * 0.24);
      }
    }

    // Cryo Nova Pulse
    if (player.novaLevel > 0) {
      player.novaCd -= dt;
      if (player.novaCd <= 0) {
        triggerCryoNova();
        player.novaCd = Math.max(2.0, 4.35 - player.novaLevel * 0.5);
      }
    }

    // Tail Defense Rear Turret
    if (player.rearTurretLevel > 0) {
      player.rearCd -= dt;
      if (player.rearCd <= 0 && enemies.length > 0) {
        fireRearTurret();
        player.rearCd = Math.max(0.32, 1.02 - player.rearTurretLevel * 0.16);
      }
    }

    // Orbital Sweep Laser (continuous rotating neon beams, ticks every 0.18s)
    if (player.laserSweepLevel > 0) {
      const beamCount = Math.min(4, player.laserSweepLevel);
      const beamLen = 135 + player.laserSweepLevel * 34;
      const beamHalfW = 4 + player.laserSweepLevel * 1.4;
      player.laserAngle += dt * (1.55 + player.laserSweepLevel * 0.22);
      player.laserTickTimer -= dt;
      if (player.laserTickTimer <= 0) {
        player.laserTickTimer = 0.18;
        const beamDmg = Math.round((16 + player.laserSweepLevel * 9) * player.damageMult);
        const candidates = spatialHash.queryRadius(player.x, player.y, beamLen + 52, queryScratch);
        for (let b = 0; b < beamCount; b++) {
          const a = player.laserAngle + (b * Math.PI * 2) / beamCount;
          const x2 = player.x + Math.cos(a) * beamLen;
          const y2 = player.y + Math.sin(a) * beamLen;
          for (let i = 0; i < candidates.length; i++) {
            const en = candidates[i];
            if (en.hp <= 0) continue;
            const hitR = en.radius + beamHalfW;
            if (distPointToSegmentSq(en.x, en.y, player.x, player.y, x2, y2) <= hitR * hitR) {
              damageEnemy(en, beamDmg, false, '#f472b6');
            }
          }
        }
      }
    }

    // Tesla Shock Mines
    if (player.mineLevel > 0) {
      player.mineCd -= dt;
      if (player.mineCd <= 0) {
        dropTeslaMine();
        player.mineCd = Math.max(1.3, 3.4 - player.mineLevel * 0.48);
      }
    }
    for (let i = mines.length - 1; i >= 0; i--) {
      const m = mines[i];
      m.life -= dt;
      m.pulse += dt * 5;
      if (m.armTimer > 0) {
        m.armTimer -= dt;
        continue;
      }
      if (m.life <= 0) {
        swapPop(mines, i);
        continue;
      }
      const near = spatialHash.queryRadius(m.x, m.y, m.triggerR + 40, queryScratch);
      let triggered = false;
      for (let k = 0; k < near.length; k++) {
        const en = near[k];
        const dx = en.x - m.x;
        const dy = en.y - m.y;
        const tr = m.triggerR + en.radius;
        if (dx * dx + dy * dy <= tr * tr) {
          triggered = true;
          break;
        }
      }
      if (triggered) {
        spawnShockwave(m.x, m.y, m.blastR, '#38bdf8', 0.36);
        spawnBurst(m.x, m.y, '#7dd3fc', 16, 200);
        SFX.explode?.(false);
        const blastHits = spatialHash.queryRadius(m.x, m.y, m.blastR + 48, queryScratch2);
        for (let k = 0; k < blastHits.length; k++) {
          const en = blastHits[k];
          const dx = en.x - m.x;
          const dy = en.y - m.y;
          const br = m.blastR + en.radius;
          if (dx * dx + dy * dy <= br * br) {
            damageEnemy(en, m.dmg, false, '#38bdf8');
            en.slowTimer = Math.max(en.slowTimer || 0, 1.3);
          }
        }
        swapPop(mines, i);
      }
    }

    // Singularity Launcher / Black Holes
    if (player.blackHoleLevel > 0) {
      player.blackHoleCd -= dt;
      if (player.blackHoleCd <= 0 && enemies.length > 0) {
        launchBlackHole();
        player.blackHoleCd = Math.max(3.0, 6.2 - player.blackHoleLevel * 0.78);
      }
    }
    for (let i = blackHoles.length - 1; i >= 0; i--) {
      const bh = blackHoles[i];
      bh.spin += dt * 4.5;
      if (bh.travelTimer > 0) {
        bh.travelTimer -= dt;
        bh.x = clamp(bh.x + bh.vx * dt, -HALF_WORLD + 60, HALF_WORLD - 60);
        bh.y = clamp(bh.y + bh.vy * dt, -HALF_WORLD + 60, HALF_WORLD - 60);
      } else {
        bh.life -= dt;
        if (bh.life <= 0) {
          spawnShockwave(bh.x, bh.y, bh.pullRadius * 0.65, '#a855f7', 0.3);
          swapPop(blackHoles, i);
          continue;
        }
      }
      bh.tickTimer -= dt;
      const doTick = bh.tickTimer <= 0;
      if (doTick) bh.tickTimer = 0.25;

      const pulled = spatialHash.queryRadius(bh.x, bh.y, bh.pullRadius + 40, queryScratch);
      const pullR2 = bh.pullRadius * bh.pullRadius;
      for (let k = 0; k < pulled.length; k++) {
        const en = pulled[k];
        const dx = bh.x - en.x;
        const dy = bh.y - en.y;
        const dSq = dx * dx + dy * dy;
        if (dSq > 1 && dSq <= pullR2) {
          const d = Math.sqrt(dSq);
          const pullStrength = (en.isBoss ? 55 : 220 + player.blackHoleLevel * 38) * (1 - d / (bh.pullRadius * 1.15));
          en.x = clamp(en.x + (dx / d) * pullStrength * dt, -HALF_WORLD + en.radius, HALF_WORLD - en.radius);
          en.y = clamp(en.y + (dy / d) * pullStrength * dt, -HALF_WORLD + en.radius, HALF_WORLD - en.radius);
          if (doTick) {
            damageEnemy(en, bh.dmg, false, '#c084fc');
          }
        }
      }
    }

    // Autonomous Wingmen
    if (wingmen.length > 0) {
      const cosP = Math.cos(player.angle);
      const sinP = Math.sin(player.angle);
      const perpX = -sinP;
      const perpY = cosP;
      const wmRange = 360 + player.wingmanLevel * 45;
      const wmCd = Math.max(0.2, 0.56 - player.wingmanLevel * 0.085);
      const wmDmg = Math.round((14 + player.wingmanLevel * 7) * player.damageMult);

      for (let i = 0; i < wingmen.length; i++) {
        const wm = wingmen[i];
        const targetX = player.x - cosP * 24 + perpX * wm.side * 44;
        const targetY = player.y - sinP * 24 + perpY * wm.side * 44;
        const lerp = Math.min(1, 8.5 * dt);
        wm.x += (targetX - wm.x) * lerp;
        wm.y += (targetY - wm.y) * lerp;

        const tgt = spatialHash.findNearest(wm.x, wm.y, wmRange);
        const desiredAngle = tgt ? Math.atan2(tgt.y - wm.y, tgt.x - wm.x) : player.angle;
        let diff = desiredAngle - wm.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        wm.angle += diff * Math.min(1, 14 * dt);

        wm.fireCd -= dt;
        if (wm.fireCd <= 0 && tgt) {
          wm.fireCd = wmCd / frenzyFireMult;
          const a = Math.atan2(tgt.y - wm.y, tgt.x - wm.x);
          bullets.push({
            x: wm.x + Math.cos(a) * 10,
            y: wm.y + Math.sin(a) * 10,
            vx: Math.cos(a) * 620,
            vy: Math.sin(a) * 620,
            angle: a,
            radius: 3.6,
            dmg: wmDmg,
            isCrit: false,
            color: '#38bdf8',
            pierce: 0,
            bounces: 0,
            splash: 0,
            kind: 'pulse',
            life: 0.72,
            hitSet: new Set()
          });
        }
      }
    }

    // Orbital Saw Drones (using Spatial Hash for hits!)
    if (player.droneCount > 0) {
      player.droneAngle += dt * (2.6 + player.droneDmgMult * 0.35);
      const orbitR = 58;
      const droneDmg = Math.round(22 * player.droneDmgMult * player.damageMult);
      for (let d = 0; d < player.droneCount; d++) {
        const a = player.droneAngle + (d * Math.PI * 2) / player.droneCount;
        const dx = player.x + Math.cos(a) * orbitR;
        const dy = player.y + Math.sin(a) * orbitR;

        const hits = spatialHash.queryRadius(dx, dy, 54, queryScratch);
        for (let k = 0; k < hits.length; k++) {
          const en = hits[k];
          if (en._droneCd > 0) continue;
          const ex = en.x - dx;
          const ey = en.y - dy;
          const rr = en.radius + 12;
          if (ex * ex + ey * ey < rr * rr) {
            damageEnemy(en, droneDmg, false, '#67e8f9');
            en._droneCd = 0.3;
            spawnBurst(dx, dy, '#67e8f9', 4, 80);
          }
        }
        // Intercept enemy bullets
        for (let eb = enemyBullets.length - 1; eb >= 0; eb--) {
          const b = enemyBullets[eb];
          const bx = b.x - dx;
          const by = b.y - dy;
          const rr = b.radius + 13;
          if (bx * bx + by * by < rr * rr) {
            spawnBurst(b.x, b.y, '#67e8f9', 4, 70);
            swapPop(enemyBullets, eb);
          }
        }
      }
    }

    // Update Player Bullets (using Spatial Hash + swap-and-pop!)
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.life -= dt;
      if (b.life <= 0) {
        swapPop(bullets, i);
        continue;
      }

      if (b.homing) {
        const tgt = spatialHash.findNearest(b.x, b.y, 500, b.hitSet);
        if (tgt) {
          const desired = Math.atan2(tgt.y - b.y, tgt.x - b.x);
          let diff = desired - b.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          b.angle += clamp(diff, -6.2 * dt, 6.2 * dt);
          b.vx = Math.cos(b.angle) * b.speed;
          b.vy = Math.sin(b.angle) * b.speed;
        }
        if (!lowFxMode && Math.random() < 0.4 && particles.length < particleCap()) {
          particles.push({
            x: b.x,
            y: b.y,
            vx: 0,
            vy: 0,
            r: 2.1,
            color: '#f472b6',
            life: 0.14,
            maxLife: 0.14
          });
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      let remove = false;
      const nearby = spatialHash.queryRadius(b.x, b.y, b.radius + 48, queryScratch);
      for (let k = 0; k < nearby.length; k++) {
        const en = nearby[k];
        if (en.hp <= 0 || b.hitSet.has(en)) continue;
        const dx = en.x - b.x;
        const dy = en.y - b.y;
        const hitR = en.radius + b.radius;
        if (dx * dx + dy * dy <= hitR * hitR) {
          b.hitSet.add(en);
          damageEnemy(en, b.dmg, b.isCrit);

          if (b.splash > 0) {
            spawnShockwave(b.x, b.y, b.splash, b.color, 0.22);
            const splashHits = spatialHash.queryRadius(b.x, b.y, b.splash + 44, queryScratch2);
            const splashDmg = Math.round(b.dmg * 0.65);
            for (let s = 0; s < splashHits.length; s++) {
              const other = splashHits[s];
              if (other === en || other.hp <= 0) continue;
              const ox = other.x - b.x;
              const oy = other.y - b.y;
              const sr = b.splash + other.radius;
              if (ox * ox + oy * oy <= sr * sr) {
                damageEnemy(other, splashDmg, false);
              }
            }
          }

          if (b.bounces > 0) {
            const next = spatialHash.findNearest(b.x, b.y, 240, b.hitSet);
            if (next) {
              b.bounces -= 1;
              const spd = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
              b.angle = Math.atan2(next.y - b.y, next.x - b.x);
              b.vx = Math.cos(b.angle) * spd;
              b.vy = Math.sin(b.angle) * spd;
              continue;
            }
          }

          if (b.pierce > 0) {
            b.pierce -= 1;
          } else {
            remove = true;
            break;
          }
        }
      }

      if (remove) swapPop(bullets, i);
    }

    // Update Enemies via enemies.js behavior module
    const enemyHelpers = {
      spawnEnemyBullet: (b) => {
        if (enemyBullets.length < 180) enemyBullets.push(b);
      },
      spawnMinion: spawnMinionAt,
      spawnShockwave: (x, y, maxR, color) => spawnShockwave(x, y, maxR, color, 0.42),
      damagePlayer,
      onBossLaser: () => SFX.bossLaser?.(),
      enemySpeedMult: player.enemySpeedMult || 1,
      halfWorld: HALF_WORLD,
      gameTime,
      tauntTarget: activeDecoy || player
    };

    for (let i = enemies.length - 1; i >= 0; i--) {
      const en = enemies[i];
      if (en.hp <= 0) {
        if (activeBoss === en) activeBoss = null;
        swapPop(enemies, i);
        continue;
      }
      if (en.hitFlash > 0) en.hitFlash -= dt;
      if (en._droneCd > 0) en._droneCd -= dt;
      if (en.slowTimer > 0) en.slowTimer -= dt;

      updateEnemyBehavior(en, dt, player, enemyHelpers);

      // Direct body collision with player
      const dx = player.x - en.x;
      const dy = player.y - en.y;
      const colR = en.radius + player.radius - 2;
      const dSq = dx * dx + dy * dy;
      if (dSq < colR * colR) {
        damagePlayer(en.dmg || 14);
        if (!en.isBoss && dSq > 0.01) {
          const d = Math.sqrt(dSq);
          en.x = clamp(en.x - (dx / d) * 26, -HALF_WORLD + en.radius, HALF_WORLD - en.radius);
          en.y = clamp(en.y - (dy / d) * 26, -HALF_WORLD + en.radius, HALF_WORLD - en.radius);
        }
      }
    }

    // O(1)-per-enemy soft separation using Spatial Hash Grid!
    for (let i = 0; i < enemies.length; i++) {
      const a = enemies[i];
      if (a.isBoss || a.hp <= 0) continue;
      const neighbors = spatialHash.queryRadius(a.x, a.y, a.radius + 32, queryScratch);
      for (let k = 0; k < neighbors.length; k++) {
        const b = neighbors[k];
        if (b === a || b.hp <= 0) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minD = a.radius + b.radius;
        const dSq = dx * dx + dy * dy;
        if (dSq > 0.01 && dSq < minD * minD) {
          const d = Math.sqrt(dSq);
          const push = (minD - d) * 0.24;
          const nx = dx / d;
          const ny = dy / d;
          a.x = clamp(a.x - nx * push, -HALF_WORLD + a.radius, HALF_WORLD - a.radius);
          a.y = clamp(a.y - ny * push, -HALF_WORLD + a.radius, HALF_WORLD - a.radius);
          if (!b.isBoss) {
            b.x = clamp(b.x + nx * push, -HALF_WORLD + b.radius, HALF_WORLD - b.radius);
            b.y = clamp(b.y + ny * push, -HALF_WORLD + b.radius, HALF_WORLD - b.radius);
          }
        }
      }
    }

    // Update Enemy Bullets (squared distance + swap-and-pop)
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const b = enemyBullets[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.life <= 0) {
        swapPop(enemyBullets, i);
        continue;
      }
      const dx = b.x - player.x;
      const dy = b.y - player.y;
      const hitR = (b.radius || 5) + player.radius - 2;
      if (dx * dx + dy * dy < hitR * hitR) {
        damagePlayer(b.dmg || 12);
        swapPop(enemyBullets, i);
      }
    }

    // Update Collectibles & Tactical Pickups (squared distance + magnet storm + swap-and-pop)
    const magnetR = player.magnet;
    const magnetR2 = magnetR * magnetR;
    for (let i = gems.length - 1; i >= 0; i--) {
      const g = gems[i];
      const dx = player.x - g.x;
      const dy = player.y - g.y;
      const dSq = dx * dx + dy * dy;
      const collectR = player.radius + g.radius + 8;

      if (dSq < collectR * collectR) {
        if (g.kind === 'xp') {
          SFX.xp?.();
          gainXp(g.value);
        } else if (g.kind === 'credit') {
          const gained = Math.max(1, Math.round(g.value * (player.creditMult || 1)));
          runCredits += gained;
          score += gained * 10;
          SFX.credit?.();
          spawnFloatText(player.x, player.y - 24, `+${gained} ✦`, '#fde047', 13, 0.72);
        } else if (g.kind === 'heal') {
          player.hp = Math.min(player.maxHp, player.hp + g.value);
          SFX.heal?.();
          spawnFloatText(player.x, player.y - 24, `+${g.value} HP`, '#4ade80', 14, 0.75);
          emitHud(true);
        } else if (g.kind === 'pickup') {
          applyTacticalPickup(g.pickupId);
        }
        swapPop(gems, i);
        continue;
      }

      if (g.magnetized || dSq < magnetR2) {
        const d = Math.sqrt(dSq) || 1;
        const pull = g.magnetized ? 760 : 440 + (1 - d / magnetR) * 300;
        g.x += (dx / d) * pull * dt;
        g.y += (dy / d) * pull * dt;
      }
    }

    // Update Particles, Float Texts, Shockwaves, Lightning Arcs (swap-and-pop)
    const drag = Math.pow(0.94, dt * 60);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        swapPop(particles, i);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= drag;
      p.vy *= drag;
    }

    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const t = floatTexts[i];
      t.life -= dt;
      if (t.life <= 0) {
        swapPop(floatTexts, i);
        continue;
      }
      t.y += t.vy * dt;
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) {
        swapPop(shockwaves, i);
        continue;
      }
      const pct = 1 - s.life / s.maxLife;
      s.r = s.maxR * pct;
    }

    for (let i = lightningArcs.length - 1; i >= 0; i--) {
      lightningArcs[i].life -= dt;
      if (lightningArcs[i].life <= 0) swapPop(lightningArcs, i);
    }

    // Steady ~12Hz HUD sync
    emitHud(false);
  }

  /* =========================================================
     10. HIGH-PERFORMANCE ZERO-SHADOWBLUR RENDERER
     ========================================================= */
  function render(nowSec) {
    // 1) Cached Deep Calm Obsidian-Indigo Space Background (#04060f -> #0a0e22)
    ctx.fillStyle = bgGradient || '#050814';
    ctx.fillRect(0, 0, viewW, viewH);

    const camX = player ? player.x : Math.cos(bgOrbit) * 260;
    const camY = player ? player.y : Math.sin(bgOrbit * 0.7) * 180;
    const shakeX = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;
    const shakeY = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;

    // 2) Subtle pre-rendered nebula backdrop (low opacity, skipped in lowFxMode)
    if (!lowFxMode && sprites.nebula) {
      const tile = 512;
      const offX = -(((camX * 0.06) % tile) + tile) % tile;
      const offY = -(((camY * 0.06) % tile) + tile) % tile;
      ctx.globalAlpha = 0.42;
      for (let x = offX; x < viewW; x += tile) {
        for (let y = offY; y < viewH; y += tile) {
          ctx.drawImage(sprites.nebula, x, y, tile, tile);
        }
      }
      ctx.globalAlpha = 1;
    }

    // 3) Muted, Low-Contrast Dim Stars (slate-blue/cool-gray opacity 0.12-0.28, NO bright dots!)
    const wrapW = viewW + 120;
    const wrapH = viewH + 120;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const sx = (((s.x - camX * s.parallax) % wrapW) + wrapW) % wrapW - 60;
      const sy = (((s.y - camY * s.parallax) % wrapH) + wrapH) % wrapH - 60;
      const alpha = s.baseAlpha + 0.04 * Math.sin(nowSec * s.twinkleSpeed + s.twinklePhase);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.fillRect(sx, sy, s.size, s.size);
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(viewW * 0.5 - camX + shakeX, viewH * 0.5 - camY + shakeY);

    const cullHalfW = viewW * 0.5 + 90;
    const cullHalfH = viewH * 0.5 + 90;

    // 4) Ultra-subtle faint space grid (opacity 0.045)
    const gridStep = 96;
    const startX = Math.floor((camX - viewW * 0.5) / gridStep) * gridStep;
    const endX = camX + viewW * 0.5 + gridStep;
    const startY = Math.floor((camY - viewH * 0.5) / gridStep) * gridStep;
    const endY = camY + viewH * 0.5 + gridStep;

    ctx.strokeStyle = 'rgba(125, 160, 215, 0.045)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = startX; x <= endX; x += gridStep) {
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += gridStep) {
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();

    // 5) Arena Boundary Wall (layered strokes, ZERO shadowBlur)
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.2)';
    ctx.lineWidth = 10;
    ctx.strokeRect(-HALF_WORLD, -HALF_WORLD, WORLD_SIZE, WORLD_SIZE);
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.68)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-HALF_WORLD, -HALF_WORLD, WORLD_SIZE, WORLD_SIZE);

    if (player) {
      // 6) Black Holes (rendered beneath ships/enemies)
      for (let i = 0; i < blackHoles.length; i++) {
        const bh = blackHoles[i];
        if (Math.abs(bh.x - camX) > cullHalfW + bh.pullRadius || Math.abs(bh.y - camY) > cullHalfH + bh.pullRadius) {
          continue;
        }
        const fade = clamp(bh.life / 0.4, 0, 1);
        const glowSp = sprites.getGlowDot('#a855f7');
        const glowSize = bh.pullRadius * 1.45;
        ctx.globalAlpha = 0.28 * fade;
        ctx.drawImage(glowSp.canvas, bh.x - glowSize * 0.5, bh.y - glowSize * 0.5, glowSize, glowSize);

        // Swirling gravity arcs
        ctx.globalAlpha = 0.65 * fade;
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2;
        for (let arm = 0; arm < 3; arm++) {
          const sa = bh.spin + (arm * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.arc(bh.x, bh.y, bh.coreRadius + 16, sa, sa + 1.3);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bh.x, bh.y, bh.pullRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Event horizon pitch-black core + bright rim
        ctx.globalAlpha = fade;
        ctx.fillStyle = '#020617';
        ctx.beginPath();
        ctx.arc(bh.x, bh.y, bh.coreRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // 7) Shockwaves
      for (let i = 0; i < shockwaves.length; i++) {
        const s = shockwaves[i];
        const alpha = clamp(s.life / s.maxLife, 0, 1);
        ctx.globalAlpha = alpha * 0.3;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.85;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 8) Tesla Shock Mines
      for (let i = 0; i < mines.length; i++) {
        const m = mines[i];
        if (Math.abs(m.x - camX) > cullHalfW || Math.abs(m.y - camY) > cullHalfH) continue;
        const armed = m.armTimer <= 0;
        const pulseA = 0.2 + 0.22 * (0.5 + 0.5 * Math.sin(m.pulse));
        ctx.globalAlpha = armed ? pulseA : 0.14;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.triggerR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = armed ? 1 : 0.6;
        const sp = sprites.mine;
        ctx.drawImage(sp.canvas, m.x - sp.half, m.y - sp.half, sp.size, sp.size);
      }
      ctx.globalAlpha = 1;

      // 9) High-Contrast Collectibles & Tactical Pickups (pre-baked HiDPI dark-halo stamps!)
      for (let i = 0; i < gems.length; i++) {
        const g = gems[i];
        if (Math.abs(g.x - camX) > cullHalfW || Math.abs(g.y - camY) > cullHalfH) continue;

        if (g.kind === 'pickup') {
          // Animated expanding radar beacon ring for tactical pickups!
          const ringPct = ((nowSec * 0.95 + g.phase) % 1);
          const ringR = 16 + ringPct * 28;
          ctx.globalAlpha = (1 - ringPct) * 0.78;
          ctx.strokeStyle = g.color || '#38bdf8';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(g.x, g.y, ringR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;

          const sp = sprites.collectibles['pickup_' + g.pickupId] || sprites.collectibles.repair;
          const pulse = 1 + 0.08 * Math.sin(nowSec * 5.2 + g.phase);
          const drawS = sp.size * pulse;
          ctx.drawImage(sp.canvas, g.x - drawS * 0.5, g.y - drawS * 0.5, drawS, drawS);
        } else if (g.kind === 'credit') {
          const sp = sprites.collectibles.credit;
          const spinX = 0.52 + 0.48 * Math.abs(Math.cos(nowSec * 3.8 + g.phase));
          const drawW = sp.size * spinX;
          ctx.drawImage(sp.canvas, g.x - drawW * 0.5, g.y - sp.half, drawW, sp.size);
        } else if (g.kind === 'heal') {
          const sp = sprites.collectibles.repair;
          const bob = Math.sin(nowSec * 4 + g.phase) * 2.2;
          ctx.drawImage(sp.canvas, g.x - sp.half, g.y - sp.half + bob, sp.size, sp.size);
        } else {
          // XP shards: Small (lime hex), Medium (gold-cyan 4-pt cell), Large (emerald-gold crystal)
          const sp =
            g.value >= 45
              ? sprites.collectibles.xpLarge
              : g.value >= 22
                ? sprites.collectibles.xpMed
                : sprites.collectibles.xpSmall;
          const pulse = 1 + 0.06 * Math.sin(nowSec * 4.5 + g.phase);
          const drawS = sp.size * pulse;
          ctx.drawImage(sp.canvas, g.x - drawS * 0.5, g.y - drawS * 0.5, drawS, drawS);
        }
      }

      // 10) Orbital Sweep Laser Beams (layered strokes, ZERO shadowBlur)
      if (player.laserSweepLevel > 0) {
        const beamCount = Math.min(4, player.laserSweepLevel);
        const beamLen = 135 + player.laserSweepLevel * 34;
        const beamW = 5 + player.laserSweepLevel * 1.4;
        ctx.lineCap = 'round';
        for (let b = 0; b < beamCount; b++) {
          const a = player.laserAngle + (b * Math.PI * 2) / beamCount;
          const x2 = player.x + Math.cos(a) * beamLen;
          const y2 = player.y + Math.sin(a) * beamLen;

          ctx.strokeStyle = 'rgba(244, 114, 182, 0.25)';
          ctx.lineWidth = beamW * 2.5;
          ctx.beginPath();
          ctx.moveTo(player.x, player.y);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          ctx.strokeStyle = '#f472b6';
          ctx.lineWidth = beamW;
          ctx.beginPath();
          ctx.moveTo(player.x, player.y);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1.8, beamW * 0.35);
          ctx.beginPath();
          ctx.moveTo(player.x, player.y);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
        ctx.lineCap = 'butt';
      }

      // 11) Player Bullets (pre-baked HiDPI stamps, ZERO shadowBlur)
      for (let i = 0; i < bullets.length; i++) {
        const b = bullets[i];
        if (Math.abs(b.x - camX) > cullHalfW || Math.abs(b.y - camY) > cullHalfH) continue;
        const sp = sprites.getBulletSprite(b.kind, b.color);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);
        ctx.drawImage(sp.canvas, -sp.halfW, -sp.halfH, sp.w, sp.h);
        ctx.restore();
      }

      // 12) Enemy Bullets (pre-baked dark-halo high-contrast stamps)
      for (let i = 0; i < enemyBullets.length; i++) {
        const b = enemyBullets[i];
        if (Math.abs(b.x - camX) > cullHalfW || Math.abs(b.y - camY) > cullHalfH) continue;
        const sp = sprites.getEnemyBulletSprite(b.color || '#fb7185', b.radius || 5);
        ctx.drawImage(sp.canvas, b.x - sp.half, b.y - sp.half, sp.size, sp.size);
      }

      // 13) Enemies & Multi-Part Bosses (zero shadowBlur inside drawEnemy)
      for (let i = 0; i < enemies.length; i++) {
        const en = enemies[i];
        if (!en.isBoss) {
          const margin = en.radius + 70;
          if (Math.abs(en.x - camX) > cullHalfW + margin || Math.abs(en.y - camY) > cullHalfH + margin) {
            continue;
          }
        }
        drawEnemy(ctx, en, nowSec);

        // Crisp mini HP bar on damaged regular enemies
        if (!en.isBoss && en.hp < en.maxHp) {
          const bw = en.radius * 2;
          ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
          ctx.fillRect(en.x - bw * 0.5, en.y - en.radius - 9, bw, 4);
          ctx.fillStyle = '#fb7185';
          ctx.fillRect(en.x - bw * 0.5, en.y - en.radius - 9, bw * clamp(en.hp / en.maxHp, 0, 1), 4);
        }
      }

      // 14) Chain Lightning Arcs (layered strokes, ZERO shadowBlur)
      if (lightningArcs.length > 0) {
        for (let i = 0; i < lightningArcs.length; i++) {
          const arc = lightningArcs[i];
          const mx = (arc.x1 + arc.x2) * 0.5 + (Math.random() - 0.5) * 18;
          const my = (arc.y1 + arc.y2) * 0.5 + (Math.random() - 0.5) * 18;

          ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(arc.x1, arc.y1);
          ctx.lineTo(mx, my);
          ctx.lineTo(arc.x2, arc.y2);
          ctx.stroke();

          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(arc.x1, arc.y1);
          ctx.lineTo(mx, my);
          ctx.lineTo(arc.x2, arc.y2);
          ctx.stroke();
        }
      }

      // 15) Phantom Dash Decoy (flickering holo-clone + taunt sonar ring)
      if (activeDecoy) {
        const ringPct = (nowSec * 1.4) % 1;
        ctx.globalAlpha = (1 - ringPct) * 0.6;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(activeDecoy.x, activeDecoy.y, 18 + ringPct * 48, 0, Math.PI * 2);
        ctx.stroke();

        // Countdown arc
        ctx.globalAlpha = 0.78;
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(
          activeDecoy.x,
          activeDecoy.y,
          24,
          -Math.PI * 0.5,
          -Math.PI * 0.5 + Math.PI * 2 * clamp(activeDecoy.life / activeDecoy.maxLife, 0, 1)
        );
        ctx.stroke();

        ctx.save();
        ctx.translate(activeDecoy.x, activeDecoy.y);
        ctx.rotate(activeDecoy.angle);
        ctx.globalAlpha = 0.45 + 0.25 * Math.sin(nowSec * 22);
        drawShipDetailed(
          ctx,
          player.spec.id,
          {
            wingStyle: playerCustom.wingStyle,
            colors: { hull: '#38bdf8', wings: '#0ea5e9', cockpit: '#e0f2fe', glow: '#67e8f9' }
          },
          nowSec,
          player.radius,
          {}
        );
        ctx.restore();
        ctx.globalAlpha = 1;
      }

      // 16) Orbital Saw Drones (pre-baked rotating stamp)
      if (player.droneCount > 0) {
        const orbitR = 58;
        const sp = sprites.drone;
        for (let d = 0; d < player.droneCount; d++) {
          const a = player.droneAngle + (d * Math.PI * 2) / player.droneCount;
          const dx = player.x + Math.cos(a) * orbitR;
          const dy = player.y + Math.sin(a) * orbitR;
          ctx.save();
          ctx.translate(dx, dy);
          ctx.rotate(nowSec * 9);
          ctx.drawImage(sp.canvas, -sp.half, -sp.half, sp.size, sp.size);
          ctx.restore();
        }
      }

      // 17) Autonomous Wingmen Mini-Jets
      for (let i = 0; i < wingmen.length; i++) {
        const wm = wingmen[i];
        ctx.save();
        ctx.translate(wm.x, wm.y);
        ctx.rotate(wm.angle);
        drawShipDetailed(
          ctx,
          player.spec.id,
          playerCustom,
          nowSec,
          9.5,
          {}
        );
        ctx.restore();
      }

      // 18) Dash Afterimages
      for (let i = 0; i < player.afterimages.length; i++) {
        const img = player.afterimages[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, img.alpha) * 0.42;
        ctx.translate(img.x, img.y);
        ctx.rotate(img.angle);
        drawShipDetailed(ctx, player.spec.id, playerCustom, nowSec, player.radius, {});
        ctx.restore();
      }

      // 19) Player Ship (with soft baked glow aura behind craft + detailed custom ship)
      const shipGlow = sprites.getGlowDot(frenzyTimer > 0 ? '#f97316' : playerCustom.colors.glow);
      ctx.globalAlpha = frenzyTimer > 0 ? 0.5 : 0.3;
      ctx.drawImage(shipGlow.canvas, player.x - 32, player.y - 32, 64, 64);
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.rotate(player.angle);
      if (player.invuln > 0 && Math.floor(nowSec * 20) % 2 === 0) {
        ctx.globalAlpha = 0.55;
      }
      drawShipDetailed(ctx, player.spec.id, playerCustom, nowSec, player.radius, {
        hitFlash: player.hitFlash > 0,
        hasShield: player.shieldHp > 0,
        dashing: player.dashActive > 0,
        boost: frenzyTimer > 0
      });
      ctx.restore();

      // 20) Particles (fast crisp fillRect / circle without shadowBlur)
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (Math.abs(p.x - camX) > cullHalfW || Math.abs(p.y - camY) > cullHalfH) continue;
        ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.fillStyle = p.color;
        const d = p.r * 2;
        ctx.fillRect(p.x - p.r, p.y - p.r, d, d);
      }
      ctx.globalAlpha = 1;

      // 21) Floating Damage & Pickup Numbers
      if (floatTexts.length > 0) {
        ctx.textAlign = 'center';
        for (let i = 0; i < floatTexts.length; i++) {
          const t = floatTexts[i];
          ctx.globalAlpha = clamp(t.life / t.maxLife, 0, 1);
          ctx.font = `800 ${t.size}px -apple-system, BlinkMacSystemFont, sans-serif`;
          ctx.fillStyle = '#020617';
          ctx.fillText(t.text, t.x + 1, t.y + 1);
          ctx.fillStyle = t.color;
          ctx.fillText(t.text, t.x, t.y);
        }
        ctx.globalAlpha = 1;
      }
    }

    ctx.restore();

    // 22) Floating Virtual Joystick Overlay (touch / mouse drag)
    if (joy.active && state === 'playing') {
      ctx.save();
      ctx.beginPath();
      ctx.arc(joy.originX, joy.originY, joy.maxRadius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.07)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(joy.x, joy.y, 22, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.38)';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  /* =========================================================
     11. MAIN RAF LOOP + AUTO-QUALITY PERFORMANCE MONITOR
     ========================================================= */
  function loop(ts) {
    if (destroyed) return;
    const rawMs = Math.max(1, ts - lastTs);
    lastTs = ts;
    const dt = Math.min(0.05, rawMs * 0.001);

    // Smooth FPS & frame-time EMA
    if (rawMs < 250) {
      avgFrameMs = avgFrameMs * 0.92 + rawMs * 0.08;
      smoothFps = smoothFps * 0.9 + (1000 / rawMs) * 0.1;

      // Auto-quality governor: drop effects/DPR if avg frame time > 22ms on mobile
      if (qualityMode === 'auto' && state === 'playing') {
        if (!lowFxMode && avgFrameMs > 22) {
          slowFrameStreak += 1;
          fastFrameStreak = 0;
          if (slowFrameStreak >= 45) {
            lowFxMode = true;
            slowFrameStreak = 0;
            resize();
          }
        } else if (lowFxMode && avgFrameMs < 15.5) {
          fastFrameStreak += 1;
          slowFrameStreak = 0;
          if (fastFrameStreak >= 140) {
            lowFxMode = false;
            fastFrameStreak = 0;
            resize();
          }
        } else {
          slowFrameStreak = Math.max(0, slowFrameStreak - 1);
        }
      }
    }

    bgOrbit += dt * 0.24;
    if (state === 'playing') {
      updateGame(dt);
    }
    render(ts * 0.001);
    rafId = requestAnimationFrame(loop);
  }

  /* =========================================================
     12. UNIFIED INPUT LISTENERS (Pointer Joystick + Keyboard)
     ========================================================= */
  function onPointerDown(e) {
    if (state !== 'playing') return;
    if (joy.active) return;
    SFX.unlockAudio?.();
    const rect = canvas.getBoundingClientRect();
    joy.active = true;
    joy.pointerId = e.pointerId;
    joy.originX = e.clientX - rect.left;
    joy.originY = e.clientY - rect.top;
    joy.x = joy.originX;
    joy.y = joy.originY;
    joy.dx = 0;
    joy.dy = 0;
  }

  function onPointerMove(e) {
    if (!joy.active || e.pointerId !== joy.pointerId) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const vx = cx - joy.originX;
    const vy = cy - joy.originY;
    const dSq = vx * vx + vy * vy;
    if (dSq > 0.0001) {
      const dist = Math.sqrt(dSq);
      const clamped = dist < joy.maxRadius ? dist : joy.maxRadius;
      const inv = 1 / dist;
      joy.x = joy.originX + vx * inv * clamped;
      joy.y = joy.originY + vy * inv * clamped;
      const mag = clamped / joy.maxRadius;
      joy.dx = vx * inv * mag;
      joy.dy = vy * inv * mag;
    } else {
      joy.dx = 0;
      joy.dy = 0;
    }
  }

  function onPointerUp(e) {
    if (joy.active && e.pointerId === joy.pointerId) {
      clearJoystick();
    }
  }

  function onKeyDown(e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    keys[e.code] = true;

    if (state === 'playing') {
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        e.preventDefault();
        triggerDash();
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        pause();
      }
    } else if (state === 'paused') {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        resume();
      }
    } else if (state === 'levelup') {
      const idx =
        e.code === 'Digit1' ? 0 : e.code === 'Digit2' ? 1 : e.code === 'Digit3' ? 2 : -1;
      if (idx >= 0 && currentPerkChoices[idx]) {
        e.preventDefault();
        const chosen = currentPerkChoices[idx];
        applyPerk(chosen);
        callbacks.onPerkSelected?.(chosen);
      }
    }
  }

  function onKeyUp(e) {
    keys[e.code] = false;
  }

  function onResize() {
    resize();
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('resize', onResize, { passive: true });

  resize();
  rafId = requestAnimationFrame(loop);

  function getState() {
    return state;
  }

  function getRunSnapshot() {
    return {
      state,
      shipId: player?.spec?.id || null,
      shipName: player?.spec?.name || '',
      shipCategory: player?.spec?.category || '',
      wave,
      level: player?.level || 1,
      score,
      kills,
      runCredits,
      timeSurvived: gameTime,
      bossesDefeated: bossesDefeatedThisRun,
      hp: player?.hp || 0,
      maxHp: player?.maxHp || 0,
      shieldHp: player?.shieldHp || 0,
      shieldMax: player?.shieldMax || 0,
      perks: player ? { ...player.perks } : {},
      quality: qualityMode,
      showFps,
      fps: Math.round(smoothFps)
    };
  }

  function destroy() {
    destroyed = true;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('resize', onResize);
  }

  return {
    startRun,
    pause,
    resume,
    stopToMenu,
    triggerDash,
    applyPerk,
    setQuality,
    setShowFps,
    getState,
    getRunSnapshot,
    rerollPerks,
    resize,
    destroy
  };
}
