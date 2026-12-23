/**
 * Neon Vanguard v4 — Infinite Open-World Core Game Engine & 120+ FPS Renderer
 *
 * Key v4 architecture highlights:
 * - Uncapped native refresh rate (60/90/120/144Hz+) via raw requestAnimationFrame.
 * - Zero canvas blur filters anywhere in the runtime render loop.
 * - 8 Distinct Aircraft Weapon Kits (Twin Pulse, Auto-Lock Seeker Missiles with Lock-On
 *   Reticles, Continuous Focused Plasma Laser, Explosive Flak + Built-In Healer Drone,
 *   Piercing Hyper-Rail Laser Lance, Tri-Nova + Cosmic Wave AoE, Dual Prismatic Lasers +
 *   Healer Drone, and Auto-Lock Void Lance + Dual Quantum Beams + Rift Wave AoE).
 * - Hold-to-Nitro fuel tank (drain while held, instant smooth refill on release) with
 *   craft-specific Nitro perks (Flame/Solar wake patches, Phase DR, Chronos Time-Slow Field)
 *   plus unique tap Active Abilities (Warp Blink, Bullet-Clearing EMP Pulse, 360° Nova Surge).
 * - Full Shop permanent upgrades, Combat Relics, Second Wind Revive, 6 Custom Thruster Trails,
 *   and Sovereign Aura + Rainbow Nova Explosions.
 * - Balanced late-game progression with steeper XP curve, STAT_CAPS enforcement, adaptive
 *   enemy powerScale, Boss/Fused maxHitFraction caps, Shield-Breaker bolts, and Wild RNG Drafts.
 */

import { drawShipDetailed } from './ships.js';
import {
  TACTICAL_PICKUPS,
  STAT_CAPS,
  clampPlayerStats,
  rollPerkDraft,
  rollPerkChoices,
  pickRecommendedPerk,
  getPerkById
} from './perks.js';
import {
  createEnemy,
  pickWaveEnemyType,
  createBoss,
  createFusedEnemy,
  createAiEvolvedEnemy,
  updateEnemyBehavior,
  drawEnemy
} from './enemies.js';
import { generateAiEnemyBlueprint } from './ai-generator.js';
import { SFX } from './audio.js';
import { createSpriteBank } from './sprites.js';

const SECTOR_SIZE = 1600;
const GRID_CELL_SIZE = 120;
const INV_CELL_SIZE = 1 / GRID_CELL_SIZE;
const HUD_INTERVAL = 1 / 12; // ~12 Hz steady HUD updates
const ENEMY_REPOSITION_DIST = 1350;
const ENEMY_REPOSITION_DIST_SQ = ENEMY_REPOSITION_DIST * ENEMY_REPOSITION_DIST;
const RAINBOW_COLORS = ['#f43f5e', '#fb923c', '#facc15', '#34d399', '#22d3ee', '#a855f7'];

function computeXpNeeded(lvl) {
  const n = Math.max(0, (lvl | 0) - 1);
  return Math.round(65 + n * 48 + Math.pow(n, 1.65) * 26);
}

const COSMIC_BIOMES = [
  {
    name: 'Obsidian Void',
    bg: ['#0a0e22', '#060916', '#04060f'],
    accent: '#38bdf8',
    grid: 'rgba(125, 160, 215, 0.042)'
  },
  {
    name: 'Crimson Nebula Drift',
    bg: ['#180a16', '#0e0611', '#06030a'],
    accent: '#fb7185',
    grid: 'rgba(244, 114, 182, 0.042)'
  },
  {
    name: 'Emerald Ion Belt',
    bg: ['#07181d', '#050f15', '#03080e'],
    accent: '#34d399',
    grid: 'rgba(52, 211, 153, 0.042)'
  },
  {
    name: 'Amber Asteroid Field',
    bg: ['#171009', '#0d090a', '#060508'],
    accent: '#fbbf24',
    grid: 'rgba(251, 191, 36, 0.04)'
  },
  {
    name: 'Violet Singularity Rift',
    bg: ['#140a24', '#0b0618', '#05030d'],
    accent: '#c084fc',
    grid: 'rgba(192, 132, 252, 0.044)'
  }
];

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function swapPop(arr, idx) {
  const last = arr.length - 1;
  if (idx !== last) arr[idx] = arr[last];
  arr.pop();
}

/**
 * Fast deterministic 2D integer hash returning [0, 1).
 * Works cleanly across infinite negative and positive coordinates with zero memory cost.
 */
function hash2D(ix, iy, salt = 0) {
  let h = (
    Math.imul(ix | 0, 374761393) +
    Math.imul(iy | 0, 668265263) +
    Math.imul(salt | 0, 1442695041)
  ) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function getSectorCoords(x, y) {
  return {
    sx: Math.floor((x + SECTOR_SIZE * 0.5) / SECTOR_SIZE),
    sy: Math.floor((y + SECTOR_SIZE * 0.5) / SECTOR_SIZE)
  };
}

function getSectorBiomeIndex(sx, sy) {
  if (sx === 0 && sy === 0) return 0;
  return Math.floor(hash2D(sx, sy, 17) * COSMIC_BIOMES.length) % COSMIC_BIOMES.length;
}

function computeDistBonus(x, y) {
  const dist = Math.hypot(x, y);
  return clamp(1 + (dist / 7500) * 1.2, 1.0, 2.2);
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
 * Infinite-Coordinate Fixed-Memory Spatial Hash Grid (2048 pre-allocated buckets).
 * Zero Map growth and zero GC allocations even at x = ±10,000,000!
 */
function createSpatialHash() {
  const TABLE_SIZE = 2048;
  const MASK = TABLE_SIZE - 1;
  const buckets = new Array(TABLE_SIZE);
  for (let i = 0; i < TABLE_SIZE; i++) buckets[i] = [];
  const activeIndices = [];
  let queryStamp = 0;

  function bucketIdx(cx, cy) {
    return ((Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663)) & MASK);
  }

  function clear() {
    for (let i = 0; i < activeIndices.length; i++) {
      buckets[activeIndices[i]].length = 0;
    }
    activeIndices.length = 0;
  }

  function insert(en) {
    const r = en.radius || 16;
    const minCx = Math.floor((en.x - r) * INV_CELL_SIZE);
    const maxCx = Math.floor((en.x + r) * INV_CELL_SIZE);
    const minCy = Math.floor((en.y - r) * INV_CELL_SIZE);
    const maxCy = Math.floor((en.y + r) * INV_CELL_SIZE);

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const idx = bucketIdx(cx, cy);
        const list = buckets[idx];
        if (list.length === 0) activeIndices.push(idx);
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
        const list = buckets[bucketIdx(cx, cy)];
        if (list.length === 0) continue;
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
          const list = buckets[bucketIdx(cx, cy)];
          if (list.length === 0) continue;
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
 * Calm, low-contrast muted background stars in slate-blue / cool-gray.
 */
function createStarfield(count = 78) {
  const palette = ['#475569', '#64748b', '#526380', '#7c8ea8', '#3e4e68'];
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({
      x: Math.random() * 2400,
      y: Math.random() * 2400,
      size: 1 + Math.random() * 0.95,
      parallax: 0.08 + Math.random() * 0.18,
      baseAlpha: 0.12 + Math.random() * 0.12,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.7 + Math.random() * 0.9,
      color: palette[i % palette.length]
    });
  }
  return list;
}

/**
 * Subtle directional space-dust motes that streak gently when flying fast or dashing.
 */
function createSpaceDust(count = 26) {
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({
      x: Math.random() * 1800,
      y: Math.random() * 1800,
      parallax: 0.62 + Math.random() * 0.28,
      alpha: 0.1 + Math.random() * 0.12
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
  const stars = createStarfield(78);
  const spaceDust = createSpaceDust(26);

  // Viewport & Quality State
  let viewW = 1;
  let viewH = 1;
  let activeDpr = 1;
  let biomeGradients = [];
  let qualityMode = 'auto'; // 'high' | 'auto' | 'performance'
  let lowFxMode = false;
  let showFps = false;
  let autoPickPerks = false;
  let avgFrameMs = 10.0;
  let slowFrameStreak = 0;
  let fastFrameStreak = 0;
  let smoothFps = 60;

  // Game Loop & State
  let state = 'menu'; // 'menu' | 'playing' | 'paused' | 'levelup' | 'selfdestruct' | 'gameover'
  let rafId = null;
  let destroyed = false;
  let lastTs = performance.now();
  let bgOrbit = 0;
  let hudSyncTimer = 0;
  let lastDashReady = true;

  // Self-destruct dramatic sequence state
  let selfDestructTimer = 0;
  let selfDestructStage = 0;

  // Run Entities
  let player = null;
  let playerCustom = null;
  let enemies = [];
  let bullets = [];
  let enemyBullets = [];
  let gems = [];
  let particles = [];
  let explosionPuffs = [];
  let debrisShards = [];
  let floatTexts = [];
  let shockwaves = [];
  let lightningArcs = [];
  let mines = [];
  let blackHoles = [];
  let wingmen = [];
  let fusionLinks = [];
  let hazardZones = [];
  let activeDecoy = null;
  let activeBoss = null;

  // v4 Weapon, Ability, Healer & Custom Trail Pools
  let lockedTargets = [];
  let activeLaserBeams = [];
  let railTrails = [];
  let firePatches = [];
  let trailNodes = [];
  let warpGhosts = [];
  let healerBeam = null;
  let lockSfxCd = 0;
  let laserSfxCd = 0;

  // Infinite Open-World Sector & POI State (strictly bounded 3x3 sector cache!)
  let activeSectors = new Map();
  let capturedSectors = new Set();
  let destroyedAsteroids = new Set();
  let currentSectorKey = '0,0';
  let currentSectorInfo = { sx: 0, sy: 0, biomeIndex: 0, biomeName: COSMIC_BIOMES[0].name, distBonus: 1.0 };
  let sectorBannerCd = 0;

  // Swarm Fusion, AI Evolution & Anti-Camping State
  let fusionTimer = 4.5;
  let evolvedBlueprints = [];
  let campAnchorX = 0;
  let campAnchorY = 0;
  let campTimer = 0;
  let campingScore = 0;
  let damageSmokeTimer = 0;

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
  let baseRerolls = 1;
  let rerollsLeft = 1;
  let currentPerkChoices = [];
  let currentDraftMeta = { draftType: 'standard', draftLabel: 'TACTICAL UPGRADE DRAFT', draftTheme: 'standard' };
  let screenShake = 0;
  let frenzyTimer = 0;

  // Input & Ability Hold State
  const keys = Object.create(null);
  let abilityHeld = false;
  let nitroTapBurstTimer = 0;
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
     1. VIEWPORT, DPR & UNCAPPED 120+ FPS QUALITY GOVERNOR
     ========================================================= */
  function computeTargetDpr() {
    const raw = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    if (qualityMode === 'performance') {
      // "120 FPS Turbo": DPR 1.0-1.25 to keep high-Hz mobile GPUs locked at 120Hz
      return Math.min(raw, raw >= 2 ? 1.15 : 1.0);
    }
    if (qualityMode === 'high') return Math.min(raw, 1.75);
    // 'auto'
    return lowFxMode ? 1.0 : Math.min(raw, 1.45);
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { width: 800, height: 600 };
    const winW = typeof window !== 'undefined' ? window.innerWidth : 800;
    const winH = typeof window !== 'undefined' ? window.innerHeight : 600;
    viewW = Math.max(1, Math.round(rect.width || winW));
    viewH = Math.max(1, Math.round(rect.height || winH));
    activeDpr = computeTargetDpr();

    const pixelW = Math.max(1, Math.round(viewW * activeDpr));
    const pixelH = Math.max(1, Math.round(viewH * activeDpr));
    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW;
      canvas.height = pixelH;
    }
    ctx.setTransform(activeDpr, 0, 0, activeDpr, 0, 0);

    // Pre-cache radial backdrop gradients for all 5 Cosmic Biomes (zero per-frame allocations)
    const maxR = Math.max(viewW, viewH) * 0.85;
    biomeGradients = COSMIC_BIOMES.map((biome) => {
      const g = ctx.createRadialGradient(
        viewW * 0.5,
        viewH * 0.44,
        16,
        viewW * 0.5,
        viewH * 0.5,
        maxR
      );
      g.addColorStop(0, biome.bg[0]);
      g.addColorStop(0.58, biome.bg[1]);
      g.addColorStop(1, biome.bg[2]);
      return g;
    });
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

  function setAutoPickPerks(enabled) {
    autoPickPerks = !!enabled;
    emitHud(true);
  }

  function particleCap() {
    return lowFxMode || qualityMode === 'performance' ? 85 : 185;
  }

  function puffCap() {
    return lowFxMode || qualityMode === 'performance' ? 28 : 68;
  }

  function debrisCap() {
    return lowFxMode || qualityMode === 'performance' ? 22 : 52;
  }

  function floatTextCap() {
    return lowFxMode || qualityMode === 'performance' ? 20 : 34;
  }

  /* =========================================================
     2. DETERMINISTIC PROCEDURAL SECTOR SYSTEM (OPEN WORLD)
     ========================================================= */
  function buildSectorData(sx, sy) {
    const key = `${sx},${sy}`;
    const biomeIndex = getSectorBiomeIndex(sx, sy);
    const biome = COSMIC_BIOMES[biomeIndex];
    const centerX = sx * SECTOR_SIZE;
    const centerY = sy * SECTOR_SIZE;

    // 1) Derelict Supply Vault POI
    let vault = null;
    if (!capturedSectors.has(key)) {
      if (sx === 0 && sy === 0) {
        // Guaranteed approachable starter Supply Vault near origin
        vault = {
          key,
          sx,
          sy,
          x: 430,
          y: -310,
          radius: 66,
          progress: 0,
          captureTime: 3.0,
          captured: false,
          pulse: 0
        };
      } else if (hash2D(sx, sy, 31) < 0.78) {
        const vx = centerX + (hash2D(sx, sy, 37) - 0.5) * (SECTOR_SIZE * 0.68);
        const vy = centerY + (hash2D(sx, sy, 41) - 0.5) * (SECTOR_SIZE * 0.68);
        vault = {
          key,
          sx,
          sy,
          x: vx,
          y: vy,
          radius: 66,
          progress: 0,
          captureTime: 3.0,
          captured: false,
          pulse: hash2D(sx, sy, 43) * Math.PI * 2
        };
      }
    }

    // 2) Destructible Space Asteroids (3-5 per sector, heavier in Amber Asteroid Field)
    const asteroids = [];
    const baseCount = biomeIndex === 3 ? 5 : 3 + Math.floor(hash2D(sx, sy, 53) * 3);
    const distBonus = computeDistBonus(centerX, centerY);
    for (let i = 0; i < baseCount; i++) {
      const aid = `${key}:${i}`;
      if (destroyedAsteroids.has(aid)) continue;
      const ax = centerX + (hash2D(sx, sy, 70 + i * 7) - 0.5) * (SECTOR_SIZE * 0.84);
      const ay = centerY + (hash2D(sx, sy, 71 + i * 7) - 0.5) * (SECTOR_SIZE * 0.84);

      // Keep origin spawn zone & Supply Vault clear of asteroids
      if (sx === 0 && sy === 0 && ax * ax + ay * ay < 240 * 240) continue;
      if (vault) {
        const dvx = ax - vault.x;
        const dvy = ay - vault.y;
        if (dvx * dvx + dvy * dvy < 145 * 145) continue;
      }

      const radius = 21 + Math.floor(hash2D(sx, sy, 73 + i * 7) * 14);
      const maxHp = Math.round((44 + radius * 1.4 + wave * 12) * distBonus);
      asteroids.push({
        id: aid,
        x: ax,
        y: ay,
        radius,
        hp: maxHp,
        maxHp,
        hitFlash: 0,
        variant: Math.floor(hash2D(sx, sy, 75 + i * 7) * 4),
        rot: hash2D(sx, sy, 77 + i * 7) * Math.PI * 2,
        rotSpeed: (hash2D(sx, sy, 79 + i * 7) - 0.5) * 0.65
      });
    }

    return {
      key,
      sx,
      sy,
      biomeIndex,
      biomeName: biome.name,
      vault,
      asteroids
    };
  }

  function syncActiveSectors(px, py) {
    const { sx, sy } = getSectorCoords(px, py);
    const key = `${sx},${sy}`;
    const biomeIndex = getSectorBiomeIndex(sx, sy);
    const distBonus = computeDistBonus(px, py);

    const prevKey = currentSectorKey;
    const prevBiome = currentSectorInfo.biomeIndex;
    currentSectorKey = key;
    currentSectorInfo = {
      sx,
      sy,
      biomeIndex,
      biomeName: COSMIC_BIOMES[biomeIndex].name,
      distBonus: Number(distBonus.toFixed(2))
    };

    // Ensure 3x3 sector neighborhood exists
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const nSx = sx + dx;
        const nSy = sy + dy;
        const nKey = `${nSx},${nSy}`;
        if (!activeSectors.has(nKey)) {
          activeSectors.set(nKey, buildSectorData(nSx, nSy));
        }
      }
    }

    // Evict any sector outside Chebyshev distance 1 -> ZERO unbounded memory growth!
    for (const [sKey, sec] of activeSectors) {
      if (Math.abs(sec.sx - sx) > 1 || Math.abs(sec.sy - sy) > 1) {
        activeSectors.delete(sKey);
      }
    }

    // Prune very old asteroid/vault set entries if exploring tens of thousands of sectors
    if (destroyedAsteroids.size > 400) {
      const iter = destroyedAsteroids.values();
      for (let i = 0; i < 120; i++) {
        const old = iter.next();
        if (old.done) break;
        destroyedAsteroids.delete(old.value);
      }
    }

    if (key !== prevKey && state === 'playing' && sectorBannerCd <= 0) {
      if (biomeIndex !== prevBiome || Math.abs(sx) + Math.abs(sy) > 0) {
        emitBanner(
          `SECTOR ${sx},${sy} • ${COSMIC_BIOMES[biomeIndex].name.toUpperCase()} (${distBonus.toFixed(1)}× ✦)`,
          'normal'
        );
        sectorBannerCd = 4.5;
      }
      emitHud(true);
    }
  }

  /* =========================================================
     3. HUD, PENDING CREDITS & CALLBACK DISPATCH
     ========================================================= */
  function getPendingCredits() {
    if (!player) return 0;
    const scoreCredits = Math.floor(score / 75);
    const waveCredits = wave * 6;
    return Math.round((runCredits + scoreCredits + waveCredits) * (player.creditMult || 1));
  }

  function computePerkCounts(p) {
    if (!p || !p.perks) return { total: 0, aiCount: 0, cursedCount: 0 };
    let total = 0;
    let aiCount = 0;
    let cursedCount = 0;
    const flags = p.perkFlags || {};
    for (const [id, rawCount] of Object.entries(p.perks)) {
      const count = Math.max(0, Number(rawCount) || 0);
      if (count <= 0) continue;
      total += count;
      const meta = flags[id] || getPerkById?.(id);
      const isAi = Boolean(meta?.isAi || meta?.isAiGenerated || id.startsWith('ai_'));
      const isCursed = Boolean(meta?.isCursed);
      if (isAi) aiCount += count;
      if (isCursed) cursedCount += count;
    }
    return { total, aiCount, cursedCount };
  }

  function buildAbilityHud() {
    if (!player) {
      return {
        mode: 'nitro',
        label: 'NITRO',
        isNitro: true,
        active: false,
        fuel: 100,
        maxFuel: 100,
        ready: true,
        cd: 0,
        maxCd: 0
      };
    }
    if (player.isNitro) {
      const maxFuel = player.nitroMax || 100;
      return {
        mode: player.abilityMode || 'nitro',
        label: player.abilityLabel || 'NITRO',
        isNitro: true,
        active: !!player.nitroActive,
        fuel: Math.round(clamp(player.nitroFuel, 0, maxFuel)),
        maxFuel,
        ready: player.nitroFuel > 5,
        cd: 0,
        maxCd: 0
      };
    }
    const maxCd = Math.max(0.1, player.dashCd || 2.8);
    const cd = Math.max(0, player.dashTimer || 0);
    const ready = cd <= 0;
    return {
      mode: player.abilityMode || 'warp_dash',
      label: player.abilityLabel || 'DASH',
      isNitro: false,
      active: (player.dashActive || 0) > 0,
      fuel: ready ? 100 : Math.round(clamp(1 - cd / maxCd, 0, 1) * 100),
      maxFuel: 100,
      ready,
      cd: Number(cd.toFixed(2)),
      maxCd: Number(maxCd.toFixed(2))
    };
  }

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

    const ability = buildAbilityHud();
    const dashReady = ability.ready;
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
      pendingCredits: getPendingCredits(),
      combo,
      comboMult: Math.min(5, 1 + Math.floor(combo / 8)),
      dashTimer: player.dashTimer,
      dashCd: player.dashCd,
      dashReady,
      ability,
      revivesLeft: player.revivesLeft || 0,
      perkCounts: computePerkCounts(player),
      sector: {
        sx: currentSectorInfo.sx,
        sy: currentSectorInfo.sy,
        biomeIndex: currentSectorInfo.biomeIndex,
        biomeName: currentSectorInfo.biomeName,
        distBonus: currentSectorInfo.distBonus
      },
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
      autoPickPerks,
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
     4. REALISTIC-LEANING MULTI-STAGE EXPLOSIONS & FX SPAWNERS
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

  function pushPuff(puff) {
    const cap = puffCap();
    if (explosionPuffs.length >= cap) {
      swapPop(explosionPuffs, 0);
    }
    explosionPuffs.push(puff);
  }

  /**
   * 5-Stage Realistic-Leaning Space Explosion:
   * 1. Brief white-hot thermal flash core
   * 2. Expanding fiery orange-amber fireball puffs
   * 3. Billowing dark dissipating smoke clouds
   * 4. Tumbling metallic/rocky hull debris shards + hot ember sparks
   * 5. Crisp expanding shockwave ring (upgraded to Rainbow Nova with Sovereign Aura!)
   */
  function spawnExplosion(x, y, scale = 1.0, accentColor = '#f97316', isBig = false, isRocky = false) {
    const s = clamp(scale, 0.55, 3.2);
    const low = lowFxMode || qualityMode === 'performance';
    const rainbowNova = !isRocky && Boolean(player?.sovereignAura);

    // Stage 1: White-hot thermal flash core
    pushPuff({
      kind: 'flash',
      x,
      y,
      vx: 0,
      vy: 0,
      r0: 14 * s,
      r1: 42 * s,
      rot: Math.random() * Math.PI,
      vrot: 0,
      variant: 0,
      alpha: 0.96,
      life: isBig ? 0.14 : 0.1,
      maxLife: isBig ? 0.14 : 0.1
    });

    // Stage 2: Expanding fiery orange-amber fireball puffs
    const fireCount = low ? (isBig ? 3 : 2) : (isBig ? 6 : 3);
    for (let i = 0; i < fireCount; i++) {
      const a = (i / fireCount) * Math.PI * 2 + Math.random() * 0.7;
      const spd = (24 + Math.random() * 68) * s;
      const maxLife = (0.28 + Math.random() * 0.22) * (isBig ? 1.25 : 1);
      pushPuff({
        kind: 'fire',
        x: x + Math.cos(a) * (4 * s),
        y: y + Math.sin(a) * (4 * s),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r0: (10 + Math.random() * 8) * s,
        r1: (28 + Math.random() * 18) * s,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 2.2,
        variant: i % 3,
        alpha: 0.9,
        life: maxLife,
        maxLife
      });
    }

    // Stage 3: Billowing dark dissipating smoke clouds
    const smokeCount = low ? (isBig ? 2 : 1) : (isBig ? 5 : 2);
    for (let i = 0; i < smokeCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (16 + Math.random() * 44) * s;
      const maxLife = (0.52 + Math.random() * 0.36) * (isBig ? 1.2 : 1);
      pushPuff({
        kind: 'smoke',
        x: x + Math.cos(a) * (6 * s),
        y: y + Math.sin(a) * (6 * s),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r0: (12 + Math.random() * 6) * s,
        r1: (34 + Math.random() * 20) * s,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.1,
        variant: i % 2,
        alpha: isBig ? 0.78 : 0.62,
        life: maxLife,
        maxLife
      });
    }

    // Stage 4a: Tumbling metallic hull / rock debris shards
    const dCap = debrisCap();
    const shardCount = low ? (isBig ? 4 : 2) : (isBig ? 9 : 4);
    for (let i = 0; i < shardCount; i++) {
      if (debrisShards.length >= dCap) swapPop(debrisShards, 0);
      const a = Math.random() * Math.PI * 2;
      const spd = (75 + Math.random() * 175) * Math.min(1.6, s);
      const maxLife = 0.42 + Math.random() * 0.42;
      debrisShards.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        w: (3.2 + Math.random() * 4.5) * Math.min(1.5, s),
        h: (1.8 + Math.random() * 2.6) * Math.min(1.5, s),
        color: isRocky
          ? (i % 2 === 0 ? '#64748b' : '#475569')
          : rainbowNova
            ? RAINBOW_COLORS[i % RAINBOW_COLORS.length]
            : (i % 3 === 0 ? accentColor : i % 2 === 0 ? '#94a3b8' : '#334155'),
        life: maxLife,
        maxLife
      });
    }

    // Stage 4b: Hot flying ember sparks
    const emberCount = low ? (isBig ? 4 : 2) : (isBig ? 10 : 4);
    for (let i = 0; i < emberCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (120 + Math.random() * 220) * Math.min(1.5, s);
      const maxLife = 0.25 + Math.random() * 0.3;
      pushPuff({
        kind: 'ember',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r0: 10 * Math.min(1.3, s),
        r1: 6 * Math.min(1.3, s),
        rot: a,
        vrot: 0,
        variant: 0,
        alpha: 0.95,
        life: maxLife,
        maxLife
      });
    }

    // Stage 5: Crisp expanding shockwave ring (+ Sovereign Rainbow Nova bursts!)
    if (rainbowNova) {
      const rc1 = RAINBOW_COLORS[Math.floor(gameTime * 6) % RAINBOW_COLORS.length];
      const rc2 = RAINBOW_COLORS[(Math.floor(gameTime * 6) + 2) % RAINBOW_COLORS.length];
      spawnShockwave(x, y, 48 * s, rc1, isBig ? 0.48 : 0.34);
      spawnShockwave(x, y, 34 * s, rc2, isBig ? 0.38 : 0.26);
      if (isBig) spawnShockwave(x, y, 26 * s, '#fde047', 0.28);
      const rbCount = low ? 4 : isBig ? 12 : 6;
      const cap = particleCap();
      for (let i = 0; i < rbCount; i++) {
        if (particles.length >= cap) break;
        const a = (i / rbCount) * Math.PI * 2 + Math.random() * 0.3;
        const spd = (95 + Math.random() * 145) * Math.min(1.5, s);
        particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          r: 2.3 + Math.random() * 1.8,
          color: RAINBOW_COLORS[i % RAINBOW_COLORS.length],
          life: 0.36,
          maxLife: 0.36
        });
      }
    } else {
      spawnShockwave(x, y, 42 * s, accentColor, isBig ? 0.46 : 0.3);
      if (isBig) {
        spawnShockwave(x, y, 28 * s, '#fef08a', 0.28);
      }
    }
  }

  function spawnDamageSmoke(x, y, backVx, backVy) {
    pushPuff({
      kind: 'smoke',
      x: x + (Math.random() - 0.5) * 8,
      y: y + (Math.random() - 0.5) * 8,
      vx: backVx + (Math.random() - 0.5) * 18,
      vy: backVy + (Math.random() - 0.5) * 18,
      r0: 6,
      r1: 18,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 1.4,
      variant: Math.random() < 0.5 ? 0 : 1,
      alpha: 0.55,
      life: 0.48,
      maxLife: 0.48
    });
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
    if (shockwaves.length >= 26) swapPop(shockwaves, 0);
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

  function spawnHazardZone(x, y, radius = 78, delay = 1.25, dmg = 26, color = '#f43f5e') {
    if (hazardZones.length >= 14) swapPop(hazardZones, 0);
    hazardZones.push({
      x,
      y,
      radius,
      delay,
      maxDelay: Math.max(0.25, delay),
      dmg,
      color
    });
  }

  function spawnGem(gem) {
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
      x,
      y,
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
     5. RUN LIFECYCLE (startRun, pause, resume, selfDestruct, endRun)
     ========================================================= */
  function clearJoystick() {
    joy.active = false;
    joy.pointerId = null;
    joy.dx = 0;
    joy.dy = 0;
  }

  function clearAbilityHold() {
    abilityHeld = false;
    nitroTapBurstTimer = 0;
    if (player) {
      player.nitroActive = false;
      player.phaseNitroActive = false;
      player.chronoFieldActive = false;
    }
  }

  function getPerkContext() {
    const sectorDist = player ? Math.round(Math.hypot(player.x, player.y)) : 0;
    return {
      wave,
      gameTime,
      sector: currentSectorInfo,
      sectorDist,
      campingScore,
      luckyDice: Boolean(player?.luckyDice)
    };
  }

  function buildPlayerProfile() {
    if (!player) {
      return { campingScore: 0, hasDrones: false, speed: 240, dps: 80, wave, sectorDist: 0 };
    }
    const effFireRate = player.fireRate * player.fireRateMult;
    const effCount = player.projCount + player.extraProj;
    const dps = Math.round(player.damage * player.damageMult * effFireRate * effCount);
    return {
      campingScore,
      hasDrones: player.droneCount > 0 || player.wingmanLevel > 0,
      speed: Math.round(player.speed * player.speedMult),
      dps,
      wave,
      sectorDist: Math.round(Math.hypot(player.x, player.y))
    };
  }

  function resolveAbilityMeta(spec) {
    const mode = spec.abilityMode || (spec.isNitro === false ? 'warp_dash' : 'nitro');
    const isNitro =
      typeof spec.isNitro === 'boolean'
        ? spec.isNitro
        : mode === 'nitro' || mode.startsWith('nitro_');
    let label = spec.abilityName;
    if (!label) {
      if (mode === 'nitro_solar') label = 'SOLAR';
      else if (mode === 'nitro_chronos') label = 'CHRONO';
      else if (isNitro) label = 'NITRO';
      else if (mode === 'warp_dash') label = 'WARP';
      else if (mode === 'emp_pulse') label = 'PULSE';
      else if (mode === 'nova_surge') label = 'SURGE';
      else label = 'DASH';
    }
    return { mode, isNitro, label };
  }

  function startRun(shipSpec, customization = null, settings = {}) {
    SFX.unlockAudio?.();

    if (settings && typeof settings.quality === 'string') {
      setQuality(settings.quality);
    }
    if (settings && typeof settings.showFps === 'boolean') {
      showFps = settings.showFps;
    }
    if (settings && typeof settings.autoPickPerks === 'boolean') {
      autoPickPerks = settings.autoPickPerks;
    }

    const sb = (settings && settings.shopBonuses && typeof settings.shopBonuses === 'object')
      ? settings.shopBonuses
      : {};

    const spec = shipSpec || {
      id: 'star_dart',
      name: 'Star Dart',
      category: 'Interceptor',
      hp: 100,
      speed: 245,
      fireRate: 4.5,
      damage: 18,
      projSpeed: 620,
      projCount: 2,
      spread: 0.12,
      pierce: 0,
      splash: 0,
      range: 460,
      magnet: 98,
      dashCd: 2.6,
      critChance: 0.1,
      armor: 0,
      xpMult: 1.1,
      startDrones: 0,
      weaponType: 'pulse',
      abilityMode: 'nitro',
      isNitro: true,
      abilityName: 'NITRO',
      hasHealerDrone: false,
      waveAoeInterval: 0,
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

    const abilityMeta = resolveAbilityMeta(spec);
    const startLevel = Math.max(1, Math.floor(Number(sb.startLevel) || 1));
    const levelBonusSteps = Math.max(0, startLevel - 1);
    const baseMaxHp = Math.round((spec.hp || 100) + (sb.bonusHp || 0) + levelBonusSteps * 14);
    const startShield = Math.max(0, Math.round(sb.startShield || 0));
    const hasHealerDrone = Boolean(spec.hasHealerDrone || sb.hasMedicPod);
    const healerDronePower = (spec.hasHealerDrone ? 1 : 0) + (sb.hasMedicPod ? 1 : 0);

    baseRerolls = 1 + Math.max(0, Math.floor(Number(sb.extraRerolls) || 0));

    player = {
      spec,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: 15,

      // Core stats & perk contract properties
      hp: baseMaxHp,
      maxHp: baseMaxHp,
      speed: spec.speed || 245,
      speedMult: sb.speedMult || 1,
      armor: (spec.armor || 0) + (sb.bonusArmor || 0),
      regen: 0,
      hpDrainPerSec: 0,
      vampOnKill: 0,
      damageTakenMult: 1,
      enemySpeedMult: 1,

      fireRate: spec.fireRate || 4.0,
      fireRateMult: 1 + levelBonusSteps * 0.08,
      fireCd: 0,
      damage: spec.damage || 18,
      damageMult: sb.damageMult || 1,
      projSpeed: spec.projSpeed || 620,
      projSpeedMult: 1,
      projCount: spec.projCount || 1,
      extraProj: 0,
      spread: spec.spread !== undefined ? spec.spread : 0.14,
      pierce: spec.pierce || 0,
      bonusPierce: 0,
      bounces: 0,
      splash: spec.splash || 0,
      bonusSplash: 0,
      range: spec.range || 460,
      magnet: (spec.magnet || 96) + (sb.magnetBonus || 0),
      critChance: (spec.critChance || 0.08) + levelBonusSteps * 0.04,
      critMult: 1.9,
      xpMult: spec.xpMult || 1,
      creditMult: sb.creditMult || 1,

      // Leveling, Perks & AI Procedural Procs
      level: startLevel,
      xp: 0,
      xpNeeded: computeXpNeeded(startLevel),
      perks: {},
      perkFlags: {},
      aiProcs: [],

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
      shieldMax: startShield,
      shieldHp: startShield,
      shieldCd: 8.5,
      shieldRechargeTimer: 0,
      wingmanLevel: 0,
      decoyLevel: 0,

      // v4 Unique Craft Kit, Nitro Tank & Shop Relics
      weaponType: spec.weaponType || 'pulse',
      abilityMode: abilityMeta.mode,
      abilityLabel: abilityMeta.label,
      isNitro: abilityMeta.isNitro,
      nitroFuel: 100,
      nitroMax: 100,
      nitroMult: sb.nitroMult || 1,
      nitroActive: false,
      phaseNitroActive: false,
      chronoFieldActive: false,
      nitroPerkCd: 0,
      nitroPatchCd: 0,
      nitroSfxCd: 0,

      // Main laser / Wave AoE / Built-In Healer Drone
      mainLaserTickTimer: 0.05,
      waveAoeInterval: spec.waveAoeInterval || 0,
      waveAoeTimer: spec.waveAoeInterval ? Math.min(2.2, spec.waveAoeInterval * 0.6) : 0,
      hasHealerDrone,
      healerDronePower,
      healerDroneAngle: Math.PI,
      healerDroneX: -42,
      healerDroneY: 0,
      healerDroneCd: 2.2,

      // Shop Relics, Revives & Cosmetics
      revivesLeft: Math.max(0, Math.floor(Number(sb.revives) || 0)),
      luckyDice: Boolean(sb.luckyDice),
      bountyBossMult: sb.bountyBossMult || 1,
      vampireRelic: Boolean(sb.vampireRelic),
      singularityRelic: Boolean(sb.singularityRelic),
      singularityRelicCd: 4.5,
      overlordCrown: Boolean(sb.overlordCrown || startLevel > 1),
      sovereignAura: Boolean(sb.sovereignAura),
      equippedTrail: sb.equippedTrail || 'plasma_blue',
      trailEmitCd: 0,

      // Dash, Combat FX & Defense
      dashCd: (spec.dashCd || 2.8) / Math.max(0.75, Math.sqrt(sb.nitroMult || 1)),
      dashTimer: 0,
      dashActive: 0,
      invuln: 0.7,
      hitFlash: 0,
      muzzleFlash: 0,
      _destroyed: false,
      afterimages: []
    };

    if (typeof clampPlayerStats === 'function') {
      clampPlayerStats(player);
      player.hp = Math.min(player.hp, player.maxHp);
      player.shieldHp = Math.min(player.shieldHp, player.shieldMax);
    }

    enemies = [];
    bullets = [];
    enemyBullets = [];
    gems = [];
    particles = [];
    explosionPuffs = [];
    debrisShards = [];
    floatTexts = [];
    shockwaves = [];
    lightningArcs = [];
    mines = [];
    blackHoles = [];
    wingmen = [];
    fusionLinks = [];
    hazardZones = [];
    activeDecoy = null;
    activeBoss = null;

    lockedTargets = [];
    activeLaserBeams = [];
    railTrails = [];
    firePatches = [];
    trailNodes = [];
    warpGhosts = [];
    healerBeam = null;
    lockSfxCd = 0;
    laserSfxCd = 0;

    activeSectors = new Map();
    capturedSectors = new Set();
    destroyedAsteroids = new Set();
    currentSectorKey = '0,0';
    currentSectorInfo = { sx: 0, sy: 0, biomeIndex: 0, biomeName: COSMIC_BIOMES[0].name, distBonus: 1.0 };
    sectorBannerCd = 0;

    fusionTimer = 4.5;
    evolvedBlueprints = [];
    campAnchorX = 0;
    campAnchorY = 0;
    campTimer = 0;
    campingScore = 0;
    damageSmokeTimer = 0;
    selfDestructTimer = 0;
    selfDestructStage = 0;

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
    rerollsLeft = baseRerolls;
    currentPerkChoices = [];
    currentDraftMeta = { draftType: 'standard', draftLabel: 'TACTICAL UPGRADE DRAFT', draftTheme: 'standard' };
    screenShake = 0;
    frenzyTimer = 0;
    hudSyncTimer = 0;
    clearJoystick();
    clearAbilityHold();

    syncActiveSectors(0, 0);

    state = 'playing';
    callbacks.onStateChange?.(state);
    emitPerkStrip();
    emitHud(true);
    const startBanner =
      startLevel > 1
        ? `WAVE 1 — OVERLORD LVL ${startLevel} LAUNCH!`
        : 'WAVE 1 — INFINITE SECTOR OPEN!';
    emitBanner(startBanner, startLevel > 1 ? 'pickup' : 'normal');

    for (let i = 0; i < 5; i++) {
      spawnWaveEnemy('scout');
    }
  }

  function pause() {
    if (state !== 'playing') return;
    state = 'paused';
    clearJoystick();
    clearAbilityHold();
    callbacks.onPauseChange?.(true);
    callbacks.onStateChange?.(state);
    emitHud(true);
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
    clearAbilityHold();
    activeBoss = null;
    activeDecoy = null;
    fusionLinks = [];
    hazardZones = [];
    lockedTargets = [];
    activeLaserBeams = [];
    railTrails = [];
    firePatches = [];
    trailNodes = [];
    warpGhosts = [];
    healerBeam = null;
    callbacks.onStateChange?.(state);
  }

  /**
   * Dramatic 0.55s multi-stage self-destruct sequence that transitions cleanly
   * into endRun() so ALL earned Credits, Score, Unlocks, and Leaderboard records are banked!
   */
  function selfDestruct() {
    if (!player) return false;
    if (state !== 'playing' && state !== 'paused' && state !== 'levelup') return false;
    state = 'selfdestruct';
    selfDestructTimer = 0.55;
    selfDestructStage = 0;
    clearJoystick();
    clearAbilityHold();
    callbacks.onPauseChange?.(false);
    callbacks.onStateChange?.(state);

    SFX.selfDestruct?.();
    screenShake = 18;
    spawnExplosion(player.x, player.y, 1.35, playerCustom?.colors?.glow || '#f97316', false);
    spawnFloatText(player.x, player.y - 26, 'SELF-DESTRUCT!', '#fb7185', 16, 0.75);
    emitHud(true);
    return true;
  }

  function updateSelfDestruct(dt) {
    selfDestructTimer -= dt;
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 22);

    const elapsed = 0.55 - selfDestructTimer;
    if (selfDestructStage === 0 && elapsed >= 0.18 && player) {
      selfDestructStage = 1;
      screenShake = 22;
      spawnExplosion(player.x + 12, player.y - 8, 1.85, '#fbbf24', true);
      spawnExplosion(player.x - 10, player.y + 10, 1.65, '#fb7185', true);
      SFX.explode?.(true);
    } else if (selfDestructStage === 1 && elapsed >= 0.36 && player) {
      selfDestructStage = 2;
      player._destroyed = true;
      screenShake = 28;
      spawnExplosion(player.x, player.y, 2.8, '#f97316', true);
      spawnShockwave(player.x, player.y, 240, '#fde047', 0.45);
      spawnShockwave(player.x, player.y, 170, playerCustom?.colors?.hull || '#38bdf8', 0.36);
      SFX.explode?.(true);
    }

    updateVisualPools(dt);

    if (selfDestructTimer <= 0) {
      if (player) player.hp = 0;
      endRun();
    }
  }

  function endRun() {
    if (state === 'gameover') return;
    state = 'gameover';
    clearJoystick();
    clearAbilityHold();
    callbacks.onStateChange?.(state);

    const scoreCredits = Math.floor(score / 75);
    const waveCredits = wave * 6;
    const totalEarned = getPendingCredits();

    emitHud(true);
    if (callbacks.onGameOver) {
      callbacks.onGameOver({
        score,
        wave,
        level: player ? player.level : 1,
        kills,
        runCredits,
        scoreCredits,
        waveCredits,
        totalEarned,
        bossesDefeated: bossesDefeatedThisRun,
        shipId: player?.spec?.id || 'star_dart',
        shipName: player?.spec?.name || 'Star Dart',
        shipCategory: player?.spec?.category || 'Interceptor',
        timeSurvived: gameTime,
        sector: { ...currentSectorInfo },
        perks: player ? { ...player.perks } : {},
        perkCounts: computePerkCounts(player)
      });
    }
  }

  /* =========================================================
     6. PERK DRAFTING, WILD RNG DRAFTS, AUTO-PICK & AI PROCS
     ========================================================= */
  function rollDraftBundle() {
    const ctxObj = getPerkContext();
    if (typeof rollPerkDraft === 'function') {
      const bundle = rollPerkDraft(player, 3, ctxObj);
      if (bundle && Array.isArray(bundle.choices)) {
        return {
          choices: bundle.choices,
          draftMeta: {
            draftType: bundle.draftType || 'standard',
            draftLabel: bundle.draftLabel || 'TACTICAL UPGRADE DRAFT',
            draftTheme: bundle.draftTheme || 'standard'
          }
        };
      }
    }
    const choices = rollPerkChoices(player, 3, ctxObj);
    return {
      choices,
      draftMeta: {
        draftType: choices?.draftType || 'standard',
        draftLabel: choices?.draftLabel || 'TACTICAL UPGRADE DRAFT',
        draftTheme: choices?.draftTheme || 'standard'
      }
    };
  }

  function applyPerkStats(perk) {
    if (!player || !perk) return;
    const nextLvl = (player.perks[perk.id] || 0) + 1;
    player.perks[perk.id] = nextLvl;
    if (!player.perkFlags) player.perkFlags = {};
    player.perkFlags[perk.id] = {
      isAi: Boolean(perk.isAiGenerated || (typeof perk.id === 'string' && perk.id.startsWith('ai_'))),
      isCursed: Boolean(perk.isCursed)
    };
    if (typeof perk.apply === 'function') {
      perk.apply(player, nextLvl);
    }
    if (!Array.isArray(player.aiProcs)) player.aiProcs = [];
    if (typeof clampPlayerStats === 'function') {
      clampPlayerStats(player);
      player.hp = Math.min(player.hp, player.maxHp);
      player.shieldHp = Math.min(player.shieldHp, player.shieldMax);
    }
    syncWingmenCount();
  }

  function gainXp(amount) {
    if (!player || state !== 'playing') return;
    player.xp += Math.round(amount * player.xpMult);

    let guard = 0;
    while (player.xp >= player.xpNeeded && guard < 10) {
      guard += 1;
      player.xp -= player.xpNeeded;
      player.level += 1;
      player.xpNeeded = computeXpNeeded(player.level);
      rerollsLeft = baseRerolls;

      if (autoPickPerks) {
        // Seamless Auto-Pick Perks without interrupting 120 FPS gameplay!
        const { choices, draftMeta } = rollDraftBundle();
        const picked =
          (typeof pickRecommendedPerk === 'function'
            ? pickRecommendedPerk(player, choices)
            : choices[0]) || choices[0];
        if (picked) {
          applyPerkStats(picked);
          if (draftMeta.draftType === 'all_epic' || draftMeta.draftType === 'ai_jackpot') {
            SFX.jackpotDraft?.();
          } else {
            SFX.powerup?.();
          }
          callbacks.onPerkSelected?.(picked);
          emitPerkStrip();
          emitBanner(`LVL ${player.level} • AUTO: ${picked.icon || '✦'} ${picked.name}`, 'pickup');
          spawnFloatText(player.x, player.y - 28, `AUTO: ${picked.name}`, '#38bdf8', 13, 0.9);
        }
        emitHud(true);
      } else {
        openPerkDraft();
        break;
      }
    }
  }

  function openPerkDraft() {
    state = 'levelup';
    clearJoystick();
    clearAbilityHold();
    const { choices, draftMeta } = rollDraftBundle();
    currentPerkChoices = choices;
    currentDraftMeta = draftMeta;
    if (draftMeta.draftType === 'all_epic' || draftMeta.draftType === 'ai_jackpot') {
      SFX.jackpotDraft?.();
    } else {
      SFX.levelUp?.();
    }
    callbacks.onStateChange?.(state);
    emitHud(true);
    if (callbacks.onLevelUp) {
      callbacks.onLevelUp(player.level, currentPerkChoices, rerollsLeft, currentDraftMeta);
    }
  }

  function rerollPerks() {
    if (state !== 'levelup' || rerollsLeft <= 0 || !player) return false;
    rerollsLeft -= 1;
    SFX.uiClick?.();
    const { choices, draftMeta } = rollDraftBundle();
    currentPerkChoices = choices;
    currentDraftMeta = draftMeta;
    if (draftMeta.draftType === 'all_epic' || draftMeta.draftType === 'ai_jackpot') {
      SFX.jackpotDraft?.();
    }
    if (callbacks.onLevelUp) {
      callbacks.onLevelUp(player.level, currentPerkChoices, rerollsLeft, currentDraftMeta);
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
    applyPerkStats(perk);
    currentPerkChoices = [];
    state = 'playing';
    lastTs = performance.now();
    SFX.powerup?.();
    callbacks.onStateChange?.(state);
    emitPerkStrip();
    emitHud(true);

    if (player.xp >= player.xpNeeded) {
      gainXp(0);
    }
  }

  /**
   * Execute procedural AI Perk Procs (`player.aiProcs`).
   * Schema: { id, label, trigger, effect, chance, cooldown, timer, power, radius, color }
   */
  function executeAiProcEffect(proc, ox, oy, targetEnemy = null) {
    if (!player) return;
    const effect = proc.effect || 'nova';
    const color = proc.color || '#38bdf8';
    const rawPower = proc.power || 1.25;
    const isNormalized = rawPower <= 4.0;
    const radius = proc.radius || 140;
    const baseDmg = isNormalized ? Math.max(12, (player.damage || 18) * 1.45 * rawPower) : rawPower;
    const dmg = Math.max(10, Math.round(baseDmg * (player.damageMult || 1)));

    if (effect === 'nova') {
      spawnShockwave(ox, oy, radius, color, 0.36);
      spawnBurst(ox, oy, color, 10, 155);
      const hits = spatialHash.queryRadius(ox, oy, radius + 44, queryScratch2);
      for (let i = 0; i < hits.length; i++) {
        const en = hits[i];
        if (en.hp <= 0) continue;
        const dx = en.x - ox;
        const dy = en.y - oy;
        const maxD = radius + en.radius;
        if (dx * dx + dy * dy <= maxD * maxD) {
          damageEnemy(en, dmg, false, color, true);
          en.slowTimer = Math.max(en.slowTimer || 0, 1.4);
        }
      }
    } else if (effect === 'lightning') {
      const start = targetEnemy && targetEnemy.hp > 0 ? targetEnemy : spatialHash.findNearest(ox, oy, Math.max(240, radius));
      if (start) {
        const hit = new Set([start]);
        let curr = start;
        damageEnemy(start, dmg, false, color, true);
        for (let j = 0; j < 3; j++) {
          const next = spatialHash.findNearest(curr.x, curr.y, 195, hit);
          if (!next) break;
          hit.add(next);
          if (lightningArcs.length < 28) {
            lightningArcs.push({ x1: curr.x, y1: curr.y, x2: next.x, y2: next.y, life: 0.16, color });
          }
          damageEnemy(next, Math.round(dmg * 0.8), false, color, true);
          curr = next;
        }
      }
    } else if (effect === 'missile') {
      const count = isNormalized ? (rawPower >= 1.65 ? 2 : 1) : (rawPower >= 45 ? 2 : 1);
      for (let i = 0; i < count; i++) {
        const a = player.angle + (i - (count - 1) * 0.5) * 0.6 + (Math.random() - 0.5) * 0.3;
        bullets.push({
          x: ox,
          y: oy,
          vx: Math.cos(a) * 280,
          vy: Math.sin(a) * 280,
          angle: a,
          speed: 470,
          radius: 5.5,
          dmg: Math.round(dmg * 1.25),
          isCrit: false,
          color,
          pierce: 0,
          bounces: 0,
          splash: Math.min(60, radius * 0.45),
          kind: 'missile',
          homing: true,
          life: 2.4,
          hitSet: new Set()
        });
      }
    } else if (effect === 'mine') {
      if (mines.length >= 12) swapPop(mines, 0);
      mines.push({
        x: ox,
        y: oy,
        armTimer: 0.25,
        life: 14,
        triggerR: 46,
        blastR: Math.max(96, radius),
        dmg: Math.round(dmg * 1.35),
        pulse: Math.random() * Math.PI * 2
      });
    } else if (effect === 'blackHole') {
      if (blackHoles.length < 4) {
        blackHoles.push({
          x: ox,
          y: oy,
          vx: 0,
          vy: 0,
          travelTimer: 0,
          life: 2.1,
          maxLife: 2.1,
          pullRadius: Math.max(130, radius),
          coreRadius: 20,
          dmg: Math.max(6, Math.round(dmg * 0.4)),
          tickTimer: 0.18,
          spin: 0
        });
      }
    } else if (effect === 'heal') {
      const healAmt = isNormalized
        ? Math.max(4, Math.round((player.maxHp || 100) * 0.045 * rawPower))
        : Math.max(2, Math.round(rawPower));
      if (player.hp < player.maxHp) {
        player.hp = Math.min(player.maxHp, player.hp + healAmt);
        spawnFloatText(player.x, player.y - 22, `+${healAmt} HP`, '#4ade80', 12, 0.6);
      }
    } else if (effect === 'shockwave') {
      spawnShockwave(ox, oy, radius, color, 0.34);
      const r2 = radius * radius;
      for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const b = enemyBullets[i];
        const dx = b.x - ox;
        const dy = b.y - oy;
        if (dx * dx + dy * dy <= r2 * 0.55) swapPop(enemyBullets, i);
      }
      const hits = spatialHash.queryRadius(ox, oy, radius + 44, queryScratch2);
      for (let i = 0; i < hits.length; i++) {
        const en = hits[i];
        if (en.hp <= 0) continue;
        const dx = en.x - ox;
        const dy = en.y - oy;
        const dSq = dx * dx + dy * dy;
        const maxD = radius + en.radius;
        if (dSq <= maxD * maxD && dSq > 0.01) {
          damageEnemy(en, dmg, false, color, true);
          if (!en.isBoss) {
            const d = Math.sqrt(dSq);
            en.x += (dx / d) * 44;
            en.y += (dy / d) * 44;
          }
        }
      }
    } else if (effect === 'volley') {
      const bolts = 6;
      const baseA = Math.random() * Math.PI * 2;
      for (let i = 0; i < bolts; i++) {
        const a = baseA + (i / bolts) * Math.PI * 2;
        bullets.push({
          x: ox + Math.cos(a) * 10,
          y: oy + Math.sin(a) * 10,
          vx: Math.cos(a) * 560,
          vy: Math.sin(a) * 560,
          angle: a,
          radius: 4.5,
          dmg: Math.round(dmg * 0.85),
          isCrit: false,
          color,
          pierce: 1,
          bounces: 0,
          splash: 0,
          kind: 'pulse',
          life: 0.72,
          hitSet: new Set()
        });
      }
    }
  }

  function triggerAiProcs(triggerName, ox, oy, targetEnemy = null) {
    if (!player || !Array.isArray(player.aiProcs) || player.aiProcs.length === 0) return;
    for (let i = 0; i < player.aiProcs.length; i++) {
      const proc = player.aiProcs[i];
      if (!proc || proc.trigger !== triggerName) continue;
      if ((proc.timer || 0) > 0) continue;
      const chance = proc.chance !== undefined ? proc.chance : 1;
      if (chance < 1 && Math.random() > chance) continue;
      proc.timer = Math.max(0.2, proc.cooldown || 0.75);
      executeAiProcEffect(proc, ox, oy, targetEnemy);
    }
  }

  /* =========================================================
     7. ENEMY, AI-EVOLVED, FUSED & BOSS SPAWNING
     ========================================================= */
  function getAdaptiveEnemyScale() {
    if (!player) return 1;
    const distBonus = currentSectorInfo.distBonus || 1.0;
    return (
      1 +
      Math.max(0, player.level - 4) * 0.09 +
      Math.max(0, wave - 3) * 0.12 +
      (distBonus - 1) * 0.65
    );
  }

  function spawnWaveEnemy(forcedType = null, forcedBlueprint = null) {
    if (!player) return null;
    const angle = Math.random() * Math.PI * 2;
    const minDist = Math.max(viewW, viewH) * 0.56 + 68;
    const dist = minDist + Math.random() * 145;
    const x = player.x + Math.cos(angle) * dist;
    const y = player.y + Math.sin(angle) * dist;
    const powerScale = getAdaptiveEnemyScale();

    let en = null;
    if (forcedBlueprint) {
      en = createAiEvolvedEnemy(forcedBlueprint, x, y, wave, gameTime, powerScale);
    } else if (!forcedType && evolvedBlueprints.length > 0 && Math.random() < 0.26) {
      const bp = evolvedBlueprints[Math.floor(Math.random() * evolvedBlueprints.length)];
      en = createAiEvolvedEnemy(bp, x, y, wave, gameTime, powerScale);
    } else {
      const type = forcedType || pickWaveEnemyType(wave);
      en = createEnemy(type, x, y, wave, gameTime, powerScale);
    }

    if (!en) return null;
    en._baseSpeed = en.speed;
    en._qStamp = 0;
    en._droneCd = 0;
    enemies.push(en);
    return en;
  }

  function spawnMinionAt(type, x, y) {
    if (enemies.length >= 92) return null;
    const en = createEnemy(type || 'mini', x, y, wave, gameTime, getAdaptiveEnemyScale());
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
    const dist = Math.max(viewW, viewH) * 0.52 + 90;
    const x = player.x + Math.cos(angle) * dist;
    const y = player.y + Math.sin(angle) * dist;
    const powerScale = getAdaptiveEnemyScale();

    const boss = createBoss(wave, x, y, powerScale, gameTime);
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

  function triggerAiEnemyEvolution() {
    if (!player) return;
    const profile = buildPlayerProfile();
    const bp = generateAiEnemyBlueprint(wave, profile);
    if (!bp) return;
    evolvedBlueprints.push(bp);
    if (evolvedBlueprints.length > 4) evolvedBlueprints.shift();
    SFX.aiEvolve?.();
    emitBanner(`🧬 AI EVOLVED: ${bp.name}`, 'boss');
    // Immediately field 2 specimens of the new evolved species
    spawnWaveEnemy(null, bp);
    spawnWaveEnemy(null, bp);
  }

  /* =========================================================
     8. SWARM FUSION SYSTEM (ENEMY MERGING)
     ========================================================= */
  function tryStartFusionLink() {
    if (wave < 2 || fusionLinks.length >= 3 || enemies.length < 3 || !player) return false;

    const maxPairDistSq = 115 * 115;
    const maxPlayerDistSq = 760 * 760;

    for (let i = 0; i < enemies.length; i++) {
      const a = enemies[i];
      if (!a || a.hp <= 0 || a.isBoss || a.isFused || a._fusing || a.canFuse === false) continue;
      const dpx = a.x - player.x;
      const dpy = a.y - player.y;
      if (dpx * dpx + dpy * dpy > maxPlayerDistSq) continue;

      const cluster = [a];
      const near = spatialHash.queryRadius(a.x, a.y, 125, queryScratch);
      for (let k = 0; k < near.length && cluster.length < 3; k++) {
        const b = near[k];
        if (b === a || b.hp <= 0 || b.isBoss || b.isFused || b._fusing || b.canFuse === false) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (dx * dx + dy * dy <= maxPairDistSq) {
          cluster.push(b);
        }
      }

      if (cluster.length >= 2) {
        let mx = 0;
        let my = 0;
        for (let m = 0; m < cluster.length; m++) {
          cluster[m]._fusing = true;
          mx += cluster[m].x;
          my += cluster[m].y;
        }
        mx /= cluster.length;
        my /= cluster.length;
        fusionLinks.push({
          members: cluster,
          x: mx,
          y: my,
          timer: 1.4,
          maxTimer: 1.4,
          color: a.color || '#f472b6'
        });
        SFX.fuseStart?.();
        spawnFloatText(mx, my - 24, '⚡ FUSING!', '#fde047', 13, 0.85);
        return true;
      }
    }
    return false;
  }

  function updateFusionLinks(dt) {
    if (wave >= 2) {
      fusionTimer -= dt;
      if (fusionTimer <= 0) {
        tryStartFusionLink();
        fusionTimer = Math.max(2.6, 4.7 - wave * 0.16);
      }
    }

    for (let i = fusionLinks.length - 1; i >= 0; i--) {
      const link = fusionLinks[i];
      // Filter live surviving members
      const alive = [];
      let mx = 0;
      let my = 0;
      for (let m = 0; m < link.members.length; m++) {
        const en = link.members[m];
        if (en && en.hp > 0 && en._fusing) {
          alive.push(en);
          mx += en.x;
          my += en.y;
        }
      }
      link.members = alive;

      if (alive.length < 2) {
        for (let m = 0; m < alive.length; m++) alive[m]._fusing = false;
        swapPop(fusionLinks, i);
        continue;
      }

      mx /= alive.length;
      my /= alive.length;
      link.x = mx;
      link.y = my;
      link.timer -= dt;

      // Magnetically draw fusing enemies toward midpoint
      const pullRate = Math.min(1, dt * 3.8);
      for (let m = 0; m < alive.length; m++) {
        const en = alive[m];
        en.x += (mx - en.x) * pullRate;
        en.y += (my - en.y) * pullRate;
      }

      if (link.timer <= 0) {
        // Complete Swarm Fusion!
        for (let m = 0; m < alive.length; m++) {
          alive[m]._fusing = false;
          alive[m]._consumedByFusion = true;
          alive[m].hp = 0;
        }
        // Immediately purge consumed source ships from enemies array
        for (let eIdx = enemies.length - 1; eIdx >= 0; eIdx--) {
          if (enemies[eIdx]._consumedByFusion) {
            swapPop(enemies, eIdx);
          }
        }

        const fused = createFusedEnemy(alive, wave, gameTime, getAdaptiveEnemyScale());
        if (fused) {
          fused.x = mx;
          fused.y = my;
          fused._baseSpeed = fused.speed;
          fused._qStamp = 0;
          fused._droneCd = 0;
          enemies.push(fused);
          SFX.fuseComplete?.();
          spawnShockwave(mx, my, fused.radius * 3.2, '#fde047', 0.45);
          spawnShockwave(mx, my, fused.radius * 2.1, fused.color || '#f43f5e', 0.34);
          spawnBurst(mx, my, '#fde047', 16, 200);
          screenShake = Math.max(screenShake, 7);
          spawnFloatText(mx, my - fused.radius - 10, `⚡ ${fused.name || 'FUSED SUPER-SHIP'}`, '#fde047', 14, 1.0);
        }
        swapPop(fusionLinks, i);
      }
    }
  }

  /* =========================================================
     9. PLAYER HOLD-TO-NITRO, UNIQUE ACTIVE ABILITIES & 8 WEAPON KITS
     ========================================================= */
  function fireDashSynergyPerks(originX, originY, originAngle) {
    if (!player) return;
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

    triggerAiProcs('onDash', originX, originY, null);
  }

  function onNitroPressStart() {
    if (!player || state !== 'playing' || !player.isNitro) return;
    if (player.nitroFuel <= 2) return;
    SFX.nitroPulse?.(player.abilityMode);
    if (player.nitroPerkCd <= 0) {
      player.nitroPerkCd = 2.4;
      fireDashSynergyPerks(player.x, player.y, player.angle);
    }
    emitHud(true);
  }

  function setAbilityHeld(held) {
    const next = Boolean(held);
    if (next && !abilityHeld) {
      abilityHeld = true;
      if (state === 'playing' && player) {
        if (player.isNitro) {
          onNitroPressStart();
        } else {
          triggerDash();
        }
      }
    } else if (!next) {
      abilityHeld = false;
      if (player && player.isNitro) {
        player.nitroActive = false;
        player.phaseNitroActive = false;
        player.chronoFieldActive = false;
        emitHud(true);
      }
    }
  }

  function triggerDash() {
    if (!player || state !== 'playing') return;

    // For Hold-to-Nitro ships, a single tap triggers a crisp 0.35s micro-burst + dash synergies!
    if (player.isNitro) {
      if (player.nitroFuel <= 2) return;
      nitroTapBurstTimer = Math.max(nitroTapBurstTimer, 0.35);
      onNitroPressStart();
      return;
    }

    if (player.dashTimer > 0) return;
    player.dashTimer = player.dashCd;

    const originX = player.x;
    const originY = player.y;
    const originAngle = player.angle;
    const mode = player.abilityMode || 'warp_dash';

    let dirX = Math.cos(player.angle);
    let dirY = Math.sin(player.angle);
    const vSq = player.vx * player.vx + player.vy * player.vy;
    if (vSq > 225) {
      const mag = Math.sqrt(vSq);
      dirX = player.vx / mag;
      dirY = player.vy / mag;
    }

    if (mode === 'warp_dash') {
      // Saucer X-9: Instant 210px teleport blink with invulnerability + arrival shockwave!
      const blinkDist = 210;
      const destX = originX + dirX * blinkDist;
      const destY = originY + dirY * blinkDist;
      player.dashActive = 0.18;
      player.invuln = Math.max(player.invuln, 0.5);
      SFX.dash?.();

      // Departure burst + ghost ribbon
      spawnShockwave(originX, originY, 72, '#34d399', 0.28);
      spawnBurst(originX, originY, '#6ee7b7', 12, 160);
      for (let step = 1; step <= 4; step++) {
        const t = step / 5;
        warpGhosts.push({
          x: originX + (destX - originX) * t,
          y: originY + (destY - originY) * t,
          angle: originAngle,
          life: 0.26,
          maxLife: 0.26
        });
      }

      player.x = destX;
      player.y = destY;
      player.vx = dirX * player.speed * player.speedMult * 1.15;
      player.vy = dirY * player.speed * player.speedMult * 1.15;
      syncActiveSectors(player.x, player.y);

      // Arrival shockwave damaging enemies & clearing close bullets
      const arrivalR = 135;
      const arrivalDmg = Math.round((42 + wave * 9) * player.damageMult);
      spawnShockwave(destX, destY, arrivalR, '#22d3ee', 0.36);
      spawnBurst(destX, destY, '#a7f3d0', 14, 195);
      screenShake = Math.max(screenShake, 6);
      for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const b = enemyBullets[i];
        const bx = b.x - destX;
        const by = b.y - destY;
        if (bx * bx + by * by <= 95 * 95) swapPop(enemyBullets, i);
      }
      const hits = spatialHash.queryRadius(destX, destY, arrivalR + 40, queryScratch);
      for (let i = 0; i < hits.length; i++) {
        const en = hits[i];
        const dx = en.x - destX;
        const dy = en.y - destY;
        const maxD = arrivalR + en.radius;
        if (dx * dx + dy * dy <= maxD * maxD) {
          damageEnemy(en, arrivalDmg, false, '#34d399');
          en.slowTimer = Math.max(en.slowTimer || 0, 1.4);
        }
      }
      spawnFloatText(destX, destY - 26, 'WARP BLINK!', '#6ee7b7', 13, 0.7);
    } else if (mode === 'emp_pulse') {
      // Sky Fortress: Huge 240px bullet-vaporizing EMP Wave that destroys enemy projectiles & stuns/damages enemies!
      const empR = 240;
      const empR2 = empR * empR;
      const empDmg = Math.round((56 + wave * 12) * player.damageMult);
      player.dashActive = 0.25;
      player.invuln = Math.max(player.invuln, 0.48);
      SFX.wavePulse?.();
      SFX.dash?.();
      screenShake = Math.max(screenShake, 10);

      spawnShockwave(originX, originY, empR, '#38bdf8', 0.48);
      spawnShockwave(originX, originY, empR * 0.62, '#e0f2fe', 0.32);
      spawnBurst(originX, originY, '#38bdf8', 22, 220);

      let clearedBullets = 0;
      for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const b = enemyBullets[i];
        const dx = b.x - originX;
        const dy = b.y - originY;
        if (dx * dx + dy * dy <= empR2) {
          clearedBullets += 1;
          swapPop(enemyBullets, i);
        }
      }

      const hits = spatialHash.queryRadius(originX, originY, empR + 50, queryScratch);
      for (let i = 0; i < hits.length; i++) {
        const en = hits[i];
        const dx = en.x - originX;
        const dy = en.y - originY;
        const dSq = dx * dx + dy * dy;
        const maxD = empR + en.radius;
        if (dSq <= maxD * maxD) {
          damageEnemy(en, empDmg, false, '#38bdf8');
          en.slowTimer = Math.max(en.slowTimer || 0, 2.8);
          if (!en.isBoss && dSq > 0.01) {
            const d = Math.sqrt(dSq);
            en.x += (dx / d) * 52;
            en.y += (dy / d) * 52;
          }
        }
      }
      const lbl = clearedBullets > 0 ? `EMP PULSE! (${clearedBullets} CLEARED)` : 'EMP PULSE!';
      spawnFloatText(originX, originY - 28, lbl, '#67e8f9', 14, 0.85);
    } else if (mode === 'nova_surge') {
      // Astral Dreadnought: Fires a 16-bolt 360° Nova ring + brief invulnerability!
      player.dashActive = 0.28;
      player.invuln = Math.max(player.invuln, 0.58);
      SFX.wavePulse?.();
      SFX.shoot?.('nova_wave');
      screenShake = Math.max(screenShake, 8);

      const bolts = 16;
      const dmg = Math.round(player.damage * player.damageMult * 1.45);
      const col = playerCustom.colors.glow || '#c084fc';
      for (let i = 0; i < bolts; i++) {
        const a = (i / bolts) * Math.PI * 2 + player.angle;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        bullets.push({
          x: originX + cosA * 18,
          y: originY + sinA * 18,
          vx: cosA * 590,
          vy: sinA * 590,
          angle: a,
          radius: 5.5,
          dmg,
          isCrit: false,
          color: i % 2 === 0 ? col : '#fde047',
          pierce: 1 + player.bonusPierce,
          bounces: player.bounces,
          splash: Math.max(40, player.splash + player.bonusSplash),
          kind: 'nova',
          life: 0.92,
          hitSet: new Set()
        });
      }
      spawnShockwave(originX, originY, 175, col, 0.42);
      spawnShockwave(originX, originY, 110, '#fde047', 0.3);
      spawnFloatText(originX, originY - 28, 'NOVA SURGE!', '#e879f9', 14, 0.8);
    } else {
      // Classic propulsion dash fallback
      player.dashActive = 0.22;
      player.invuln = Math.max(player.invuln, 0.36);
      SFX.dash?.();
      const effSpeed = player.speed * player.speedMult * (frenzyTimer > 0 ? 1.25 : 1);
      player.vx = dirX * effSpeed * 2.9;
      player.vy = dirY * effSpeed * 2.9;
      spawnBurst(originX, originY, playerCustom.colors.glow, 14, 185);
    }

    fireDashSynergyPerks(originX, originY, originAngle);
    emitHud(true);
  }

  function updateAutoLockTargets(dt) {
    if (!player) return;
    const wt = player.weaponType;
    const usesAutoLock = wt === 'autolock' || wt === 'void_lance';
    if (!usesAutoLock) {
      lockedTargets.length = 0;
      return;
    }

    const maxLocks = 2 + Math.min(4, Math.floor((player.projCount + player.extraProj) / 2));
    const lockRange = player.range * 1.15;
    const lockRangeSq = lockRange * lockRange;

    // Prune dead or out-of-range locked targets
    const keptSet = new Set();
    for (let i = lockedTargets.length - 1; i >= 0; i--) {
      const entry = lockedTargets[i];
      const en = entry.enemy;
      if (!en || en.hp <= 0) {
        lockedTargets.splice(i, 1);
        continue;
      }
      const dx = en.x - player.x;
      const dy = en.y - player.y;
      if (dx * dx + dy * dy > lockRangeSq) {
        lockedTargets.splice(i, 1);
        continue;
      }
      entry.lockTime += dt;
      keptSet.add(en);
    }

    // Acquire fresh locks up to maxLocks
    let acquiredNew = false;
    while (lockedTargets.length < maxLocks) {
      const next = spatialHash.findNearest(player.x, player.y, lockRange, keptSet);
      if (!next) break;
      keptSet.add(next);
      lockedTargets.push({ enemy: next, lockTime: 0 });
      acquiredNew = true;
    }

    if (acquiredNew && lockSfxCd <= 0) {
      SFX.lockOn?.();
      lockSfxCd = 0.16;
    }
  }

  function updateContinuousLasers(dt, frenzyFireMult) {
    activeLaserBeams.length = 0;
    if (!player || player._destroyed) return;
    const wt = player.weaponType;
    const isLaser = wt === 'laser' || wt === 'twin_laser_healer' || wt === 'void_lance';
    if (!isLaser) return;

    let maxBeams = 1;
    let style = 'plasma';
    if (wt === 'laser') {
      maxBeams = 1 + Math.min(4, player.extraProj);
      style = 'plasma';
    } else if (wt === 'twin_laser_healer') {
      maxBeams = 2 + Math.min(4, player.extraProj);
      style = 'prismatic';
    } else if (wt === 'void_lance') {
      maxBeams = 2 + Math.min(2, Math.floor(player.extraProj / 2));
      style = 'quantum';
    }

    const beamRange = player.range;
    const picked = new Set();
    const targets = [];
    for (let i = 0; i < maxBeams; i++) {
      const tgt = spatialHash.findNearest(player.x, player.y, beamRange, picked);
      if (!tgt) break;
      picked.add(tgt);
      targets.push(tgt);
    }

    if (targets.length === 0) return;

    const baseColor =
      style === 'prismatic'
        ? '#f59e0b'
        : style === 'quantum'
          ? '#a855f7'
          : playerCustom.colors.glow || '#34d399';
    const coreColor = style === 'prismatic' ? '#fffbeb' : style === 'quantum' ? '#e0f2fe' : '#ffffff';

    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      const angle = Math.atan2(tgt.y - player.y, tgt.x - player.x);
      const perp = targets.length > 1 ? (i - (targets.length - 1) * 0.5) * 8 : 0;
      const ox = player.x + Math.cos(angle) * 14 - Math.sin(angle) * perp;
      const oy = player.y + Math.sin(angle) * 14 + Math.cos(angle) * perp;
      activeLaserBeams.push({
        x1: ox,
        y1: oy,
        x2: tgt.x,
        y2: tgt.y,
        target: tgt,
        color: baseColor,
        coreColor,
        style,
        width: style === 'prismatic' ? 6.2 : style === 'quantum' ? 5.2 : 5.5
      });
    }

    player.mainLaserTickTimer -= dt;
    if (player.mainLaserTickTimer <= 0) {
      player.mainLaserTickTimer = 0.11;
      const rateScale = Math.max(1, player.fireRate * player.fireRateMult * frenzyFireMult);
      // Void lance gets dual quantum beams IN ADDITION to auto-lock void lances, so keep beam DPS balanced!
      const beamWeight = wt === 'void_lance' ? 0.52 : wt === 'twin_laser_healer' ? 0.72 : 1.05;
      const rawTickDmg = player.damage * player.damageMult * rateScale * 0.11 * beamWeight;
      const totalPierce = player.pierce + player.bonusPierce;

      for (let i = 0; i < activeLaserBeams.length; i++) {
        const bm = activeLaserBeams[i];
        const tgt = bm.target;
        if (!tgt || tgt.hp <= 0) continue;
        const isCrit = Math.random() < player.critChance;
        const dmg = Math.max(4, Math.round(rawTickDmg * (isCrit ? player.critMult : 1)));
        damageEnemy(tgt, dmg, isCrit, isCrit ? '#fde047' : bm.color);

        // Impact sparks at laser contact point
        if (!lowFxMode && particles.length < particleCap()) {
          spawnBurst(tgt.x, tgt.y, isCrit ? '#fde047' : bm.color, 2, 115);
        }

        // Piercing laser beam cuts through enemies directly along the beam segment
        if (totalPierce > 0) {
          const near = spatialHash.queryRadius(
            (bm.x1 + bm.x2) * 0.5,
            (bm.y1 + bm.y2) * 0.5,
            beamRange * 0.55,
            queryScratch2
          );
          let pierced = 0;
          for (let k = 0; k < near.length && pierced < totalPierce; k++) {
            const other = near[k];
            if (other === tgt || other.hp <= 0) continue;
            const hitR = other.radius + 7;
            if (distPointToSegmentSq(other.x, other.y, bm.x1, bm.y1, bm.x2, bm.y2) <= hitR * hitR) {
              damageEnemy(other, Math.max(3, Math.round(dmg * 0.65)), false, bm.color);
              pierced += 1;
            }
          }
        }
      }

      if (laserSfxCd <= 0) {
        SFX.laserTick?.();
        laserSfxCd = 0.14;
      }
    }
  }

  function fireRailLaserLance(target) {
    const baseAngle = Math.atan2(target.y - player.y, target.x - player.x);
    const count = player.projCount + player.extraProj;
    const spreadStep = Math.max(0.08, player.spread || 0.1);
    const totalSpread = (count - 1) * spreadStep;
    const beamLen = Math.max(540, player.range * 1.28);
    const baseColor = playerCustom.colors.glow || '#38bdf8';

    const candidates = spatialHash.queryRadius(player.x, player.y, beamLen + 60, queryScratch);

    for (let i = 0; i < count; i++) {
      const a = baseAngle - totalSpread * 0.5 + i * spreadStep;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const x1 = player.x + cosA * 18;
      const y1 = player.y + sinA * 18;
      const x2 = x1 + cosA * beamLen;
      const y2 = y1 + sinA * beamLen;

      const isCrit = Math.random() < player.critChance;
      const dmg = Math.round(player.damage * player.damageMult * (isCrit ? player.critMult : 1));
      const color = isCrit ? '#fde047' : baseColor;

      // Instant-travel piercing rail lance cuts through ALL enemies along the vector!
      for (let k = 0; k < candidates.length; k++) {
        const en = candidates[k];
        if (en.hp <= 0) continue;
        const hitR = en.radius + 9;
        if (distPointToSegmentSq(en.x, en.y, x1, y1, x2, y2) <= hitR * hitR) {
          damageEnemy(en, dmg, isCrit, color);
          spawnBurst(en.x, en.y, color, 5, 140);
          if (player.splash + player.bonusSplash > 0) {
            const spR = player.splash + player.bonusSplash;
            spawnShockwave(en.x, en.y, spR, color, 0.22);
            const spHits = spatialHash.queryRadius(en.x, en.y, spR + 40, queryScratch2);
            const spDmg = Math.round(dmg * 0.55);
            for (let s = 0; s < spHits.length; s++) {
              const other = spHits[s];
              if (other === en || other.hp <= 0) continue;
              const ox = other.x - en.x;
              const oy = other.y - en.y;
              const sr = spR + other.radius;
              if (ox * ox + oy * oy <= sr * sr) damageEnemy(other, spDmg, false, color);
            }
          }
        }
      }

      // Also pierce destructible asteroids along the rail line
      for (const sec of activeSectors.values()) {
        for (let aIdx = sec.asteroids.length - 1; aIdx >= 0; aIdx--) {
          const ast = sec.asteroids[aIdx];
          const hitR = ast.radius + 8;
          if (distPointToSegmentSq(ast.x, ast.y, x1, y1, x2, y2) <= hitR * hitR) {
            ast.hp -= dmg;
            ast.hitFlash = 0.09;
            spawnBurst(ast.x, ast.y, '#94a3b8', 3, 95);
            if (ast.hp <= 0) {
              destroyAsteroid(ast);
              swapPop(sec.asteroids, aIdx);
            }
          }
        }
      }

      if (railTrails.length >= 24) swapPop(railTrails, 0);
      railTrails.push({
        x1,
        y1,
        x2,
        y2,
        color,
        isCrit,
        width: isCrit ? 7.5 : 5.4,
        life: 0.24,
        maxLife: 0.24
      });
    }

    player.muzzleFlash = 1.0;
    SFX.shoot?.('rail_laser');
    return true;
  }

  function triggerPeriodicWaveAoe() {
    if (!player || player._destroyed) return;
    const wt = player.weaponType;
    const isRift = wt === 'void_lance';
    const isGravity = wt === 'laser';
    const radius = isRift ? 225 : isGravity ? 190 : 210;
    const color = isRift ? '#e879f9' : isGravity ? '#34d399' : '#c084fc';
    const dmg = Math.round((player.damage * 2.1 + wave * 8) * player.damageMult);

    spawnShockwave(player.x, player.y, radius, color, 0.48);
    spawnShockwave(player.x, player.y, radius * 0.62, '#ffffff', 0.28);
    SFX.wavePulse?.();

    const hits = spatialHash.queryRadius(player.x, player.y, radius + 48, queryScratch);
    for (let i = 0; i < hits.length; i++) {
      const en = hits[i];
      if (en.hp <= 0) continue;
      const dx = en.x - player.x;
      const dy = en.y - player.y;
      const dSq = dx * dx + dy * dy;
      const maxD = radius + en.radius;
      if (dSq <= maxD * maxD) {
        damageEnemy(en, dmg, false, color);
        if (isRift || isGravity) {
          en.slowTimer = Math.max(en.slowTimer || 0, 1.5);
        }
        if (!en.isBoss && dSq > 0.01) {
          const d = Math.sqrt(dSq);
          en.x += (dx / d) * 34;
          en.y += (dy / d) * 34;
        }
      }
    }
  }

  function updateHealerDrone(dt) {
    if (!player || !player.hasHealerDrone || player._destroyed) {
      healerBeam = null;
      return;
    }

    // Orbit smoothly on the opposite side from primary saw drones
    player.healerDroneAngle -= dt * 1.85;
    const orbitR = 44;
    const targetX = player.x + Math.cos(player.healerDroneAngle) * orbitR;
    const targetY = player.y + Math.sin(player.healerDroneAngle) * orbitR;
    const lerp = Math.min(1, dt * 10);
    player.healerDroneX += (targetX - player.healerDroneX) * lerp;
    player.healerDroneY += (targetY - player.healerDroneY) * lerp;

    if (healerBeam) {
      healerBeam.timer -= dt;
      if (healerBeam.timer <= 0) healerBeam = null;
    }

    player.healerDroneCd -= dt;
    if (player.healerDroneCd <= 0) {
      const stacked = player.healerDronePower >= 2;
      const baseCd = stacked ? 3.0 : 4.0;
      if (player.hp < player.maxHp) {
        const healAmt = Math.max(3, Math.round(player.maxHp * 0.045) + (stacked ? 3 : 0));
        player.hp = Math.min(player.maxHp, player.hp + healAmt);
        healerBeam = {
          kind: 'heal',
          x2: player.x,
          y2: player.y,
          color: '#4ade80',
          timer: 0.55,
          maxTimer: 0.55
        };
        spawnShockwave(player.x, player.y, 44, '#4ade80', 0.3);
        spawnFloatText(player.x, player.y - 24, `+${healAmt} HP`, '#4ade80', 12, 0.65);
        SFX.heal?.();
        emitHud(true);
        player.healerDroneCd = baseCd;
      } else {
        // When hull HP is full, fire a light emerald defense zap at nearby foes!
        const foe = spatialHash.findNearest(player.healerDroneX, player.healerDroneY, 310);
        if (foe) {
          const zapDmg = Math.max(8, Math.round(player.damage * player.damageMult * (stacked ? 1.1 : 0.8)));
          damageEnemy(foe, zapDmg, false, '#34d399');
          spawnBurst(foe.x, foe.y, '#6ee7b7', 4, 100);
          healerBeam = {
            kind: 'zap',
            x2: foe.x,
            y2: foe.y,
            color: '#34d399',
            timer: 0.24,
            maxTimer: 0.24
          };
          player.healerDroneCd = stacked ? 1.35 : 1.85;
        } else {
          player.healerDroneCd = 0.45;
        }
      }
    }
  }

  function firePrimaryWeapon() {
    const wt = player.weaponType || 'pulse';

    // Pure continuous laser ships deal damage in updateContinuousLasers()
    if (wt === 'laser' || wt === 'twin_laser_healer') {
      if (activeLaserBeams.length > 0) {
        player.muzzleFlash = 0.7;
        return true;
      }
      return false;
    }

    // Auto-Lock Seeker Missiles (Aero Viper) & Auto-Lock Void Lance (Chronos Sovereign)
    if (wt === 'autolock' || wt === 'void_lance') {
      if (lockedTargets.length === 0) {
        const fallback = spatialHash.findNearest(player.x, player.y, player.range * 1.15);
        if (!fallback) return false;
        lockedTargets.push({ enemy: fallback, lockTime: 0 });
      }
      const isVoid = wt === 'void_lance';
      const count = Math.max(
        isVoid ? 2 : lockedTargets.length,
        player.projCount + player.extraProj
      );
      const effProjSpeed = Math.max(isVoid ? 660 : 510, player.projSpeed * player.projSpeedMult);
      const totalSplash = isVoid
        ? player.splash + player.bonusSplash
        : Math.max(36, player.splash + player.bonusSplash);
      const baseColor = playerCustom.colors.glow || (isVoid ? '#e879f9' : '#38bdf8');

      for (let i = 0; i < count; i++) {
        const lockEntry = lockedTargets[i % lockedTargets.length];
        const tgt = lockEntry?.enemy;
        const aimAngle = tgt
          ? Math.atan2(tgt.y - player.y, tgt.x - player.x)
          : player.angle;
        const fan = (i - (count - 1) * 0.5) * (isVoid ? 0.22 : 0.42);
        const launchAngle = aimAngle + fan;
        const isCrit = Math.random() < player.critChance;
        const dmg = Math.round(
          player.damage * player.damageMult * (isCrit ? player.critMult : 1) * (isVoid ? 1.05 : 0.92)
        );
        const launchSpd = isVoid ? effProjSpeed : effProjSpeed * 0.72;

        bullets.push({
          x: player.x + Math.cos(launchAngle) * 16,
          y: player.y + Math.sin(launchAngle) * 16,
          vx: Math.cos(launchAngle) * launchSpd,
          vy: Math.sin(launchAngle) * launchSpd,
          angle: launchAngle,
          speed: effProjSpeed,
          turnRate: isVoid ? 9.5 : 8.2,
          radius: isVoid ? 5.6 : 5.4,
          dmg,
          isCrit,
          color: isCrit ? '#fde047' : baseColor,
          pierce: isVoid ? player.pierce + player.bonusPierce : player.bonusPierce,
          bounces: player.bounces,
          splash: totalSplash,
          kind: isVoid ? 'void_lance' : 'autolock',
          homing: true,
          targetEnemy: tgt || null,
          life: isVoid ? 2.1 : 2.5,
          hitSet: new Set()
        });
      }
      player.muzzleFlash = 1.0;
      SFX.shoot?.(wt);
      return true;
    }

    const target = spatialHash.findNearest(player.x, player.y, player.range);
    if (!target) return false;

    // Piercing Hyper-Rail Laser Lance (Phantom X)
    if (wt === 'rail_laser' || wt === 'rail') {
      return fireRailLaserLance(target);
    }

    // Pulse, Flak+Healer, and Nova+Wave projectile launchers
    const baseAngle = Math.atan2(target.y - player.y, target.x - player.x);
    const count = player.projCount + player.extraProj;
    const totalSpread = (count - 1) * player.spread;
    const effProjSpeed = player.projSpeed * player.projSpeedMult;
    const isFlak = wt === 'flak_healer' || wt === 'flak';
    const isNova = wt === 'nova_wave' || wt === 'nova';
    const totalSplash = isFlak
      ? Math.max(58, player.splash + player.bonusSplash)
      : isNova
        ? Math.max(36, player.splash + player.bonusSplash)
        : player.splash + player.bonusSplash;
    const baseColor = playerCustom.colors.glow || playerCustom.colors.hull || '#38bdf8';

    for (let i = 0; i < count; i++) {
      const a = baseAngle - totalSpread * 0.5 + i * player.spread;
      const isCrit = Math.random() < player.critChance;
      const dmg = Math.round(player.damage * player.damageMult * (isCrit ? player.critMult : 1));
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      // Slight parallel barrel offset for Twin Pulse Blasters
      const barrelLat = wt === 'pulse' && count === 2 ? (i === 0 ? -6 : 6) : 0;
      const ox = player.x + cosA * 16 - sinA * barrelLat;
      const oy = player.y + sinA * 16 + cosA * barrelLat;
      bullets.push({
        x: ox,
        y: oy,
        vx: cosA * effProjSpeed,
        vy: sinA * effProjSpeed,
        angle: a,
        radius: isFlak ? 6.8 : isNova ? 5.6 : 4.4,
        dmg,
        isCrit,
        color: isCrit ? '#fde047' : baseColor,
        pierce: player.pierce + player.bonusPierce,
        bounces: player.bounces,
        splash: totalSplash,
        kind: isFlak ? 'flak' : isNova ? 'nova' : 'pulse',
        life: player.range / Math.max(120, effProjSpeed) + 0.35,
        hitSet: new Set()
      });
    }
    player.muzzleFlash = 1.0;
    SFX.shoot?.(wt);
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

  function launchBlackHole(fromRelic = false) {
    const target = spatialHash.findNearest(player.x, player.y, 520);
    const a = target ? Math.atan2(target.y - player.y, target.x - player.x) : player.angle;
    const lvl = fromRelic ? Math.max(2, player.blackHoleLevel) : player.blackHoleLevel;
    const dur = fromRelic ? 2.6 : 2.8 + lvl * 0.48;
    if (blackHoles.length >= 5) swapPop(blackHoles, 0);
    blackHoles.push({
      x: player.x + Math.cos(a) * 20,
      y: player.y + Math.sin(a) * 20,
      vx: Math.cos(a) * 260,
      vy: Math.sin(a) * 260,
      travelTimer: 0.55,
      life: dur,
      maxLife: dur,
      pullRadius: fromRelic ? 175 : 165 + lvl * 28,
      coreRadius: fromRelic ? 24 : 24 + lvl * 4,
      dmg: Math.round((16 + lvl * 10) * player.damageMult),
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
          life: 0.16,
          color: '#38bdf8'
        });
      }
      damageEnemy(next, arcDmg, false, '#7dd3fc', true);
      curr = next;
    }
  }

  /* =========================================================
     10. DAMAGE, KILLS, LOOT, VAULTS, RELICS & SECOND WIND REVIVE
     ========================================================= */
  function damageEnemy(en, rawDmg, isCrit = false, textColor = null, fromChain = false) {
    if (!en || en.hp <= 0) return;

    let dmg = Math.max(1, Math.round(rawDmg));

    // Boss & Fused Super-Ship per-hit cap (prevents 1-shotting multi-phase duels!)
    if (en.maxHitFraction && en.maxHitFraction > 0 && en.maxHp > 0) {
      const hitCap = Math.max(12, Math.ceil(en.maxHp * en.maxHitFraction));
      if (dmg > hitCap) dmg = hitCap;
    }

    // Respect AI-evolved / Fused energy shield absorption before hull HP
    let remainingDmg = dmg;
    if (en.shieldHp && en.shieldHp > 0) {
      const absorbed = Math.min(en.shieldHp, remainingDmg);
      en.shieldHp -= absorbed;
      remainingDmg -= absorbed;
      if (en.shieldHp <= 0) {
        spawnShockwave(en.x, en.y, en.radius * 1.9, '#38bdf8', 0.25);
      }
      if (remainingDmg <= 0) {
        en.hitFlash = 0.09;
        spawnFloatText(en.x, en.y - en.radius, `SHD -${absorbed}`, '#67e8f9', 11, 0.45);
        return;
      }
    }

    en.hp -= remainingDmg;
    en.hitFlash = 0.11;

    spawnFloatText(
      en.x + (Math.random() - 0.5) * 14,
      en.y - en.radius,
      isCrit ? `${remainingDmg}!` : `${remainingDmg}`,
      textColor || (isCrit ? '#fde047' : '#e2e8f0'),
      isCrit ? 15 : 12,
      0.52
    );

    // Vampire Fang Relic: critical hits siphon +0.6 HP!
    if (!fromChain && isCrit && player && player.vampireRelic && player.hp < player.maxHp) {
      player.hp = Math.min(player.maxHp, player.hp + 0.6);
    }

    if (!fromChain && player && player.lightningLevel > 0) {
      const chance = 0.23 + player.lightningLevel * 0.12;
      if (Math.random() < chance) {
        triggerChainLightning(en, remainingDmg);
      }
    }

    if (!fromChain && isCrit) {
      triggerAiProcs('onCrit', en.x, en.y, en);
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

    if (player && player.vampOnKill > 0 && player.hp < player.maxHp) {
      const prevHp = player.hp;
      player.hp = Math.min(player.maxHp, player.hp + player.vampOnKill);
      if (Math.floor(player.hp) > Math.floor(prevHp) && kills % 3 === 0) {
        spawnFloatText(player.x, player.y - 22, `+${Math.round(player.vampOnKill)} HP`, '#4ade80', 12, 0.55);
      }
    }

    // Vampire Fang Relic: +18 HP siphon on Boss / Fused Super-Ship kills!
    if (player && player.vampireRelic && (en.isBoss || en.isFused) && player.hp < player.maxHp) {
      player.hp = Math.min(player.maxHp, player.hp + 18);
      spawnFloatText(player.x, player.y - 26, '+18 HP SIPHON', '#fb7185', 13, 0.75);
    }

    // Multi-stage realistic-leaning explosion!
    const isBig = !!en.isBoss || !!en.isFused;
    const expScale = en.isBoss ? 2.5 : en.isFused ? 1.75 : clamp((en.radius || 16) / 16, 0.8, 1.45);
    spawnExplosion(en.x, en.y, expScale, en.color || '#f97316', isBig);
    SFX.explode?.(isBig);

    triggerAiProcs('onKill', en.x, en.y, en);

    const distBonus = currentSectorInfo.distBonus || 1.0;
    const bountyMult = player && (en.isBoss || en.isFused) ? (player.bountyBossMult || 1) : 1;

    if (en.isBoss) {
      screenShake = 18;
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
          value: Math.round(15 * distBonus * bountyMult),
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
      spawnTacticalPickup('repair', en.x - 24, en.y);
      const bonusId = Math.random() < 0.45 ? 'magnet' : Math.random() < 0.78 ? 'frenzy' : 'nuke';
      spawnTacticalPickup(bonusId, en.x + 24, en.y);
      emitHud(true);
      return;
    }

    // Splitter / Split mutation / Apex Hybrid spawns mini-drones
    const shouldSplit = en.splits || (Array.isArray(en.mutations) && en.mutations.includes('split'));
    if (shouldSplit) {
      const splitCount = en.splitCount || 2;
      for (let i = 0; i < splitCount; i++) {
        const a = (i * Math.PI * 2) / splitCount + Math.random() * 0.4;
        spawnMinionAt('mini', en.x + Math.cos(a) * 18, en.y + Math.sin(a) * 18);
      }
    }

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

    if (Math.random() < (en.creditChance || 0.06)) {
      const baseCred = en.creditBonus ? en.creditBonus : en.type === 'cruiser' ? 12 : 6;
      spawnGem({
        x: en.x + (Math.random() - 0.5) * 16,
        y: en.y + (Math.random() - 0.5) * 16,
        kind: 'credit',
        value: Math.max(1, Math.round(baseCred * distBonus * bountyMult)),
        radius: 9.5,
        color: '#fde047',
        magnetized: false
      });
    }

    const isEliteType = en.isFused || en.isAiEvolved || en.type === 'cruiser' || en.type === 'sniper' || en.type === 'lancer';
    if (isEliteType && Math.random() < (en.isFused ? 0.35 : 0.085)) {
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

  function crackSupplyVault(vault) {
    vault.captured = true;
    capturedSectors.add(vault.key);
    SFX.beaconCapture?.();
    screenShake = Math.max(screenShake, 10);
    spawnShockwave(vault.x, vault.y, 175, '#fde047', 0.5);
    spawnShockwave(vault.x, vault.y, 120, '#38bdf8', 0.38);
    spawnBurst(vault.x, vault.y, '#fde047', 22, 220);
    emitBanner('✦ SUPPLY VAULT CRACKED — LOOT SHOWER!', 'pickup');
    spawnFloatText(vault.x, vault.y - 26, 'VAULT UNLOCKED!', '#fde047', 16, 1.0);

    const distBonus = currentSectorInfo.distBonus || 1.0;
    const coinCount = 6 + Math.min(4, Math.floor(distBonus * 2));
    for (let i = 0; i < coinCount; i++) {
      const a = (i / coinCount) * Math.PI * 2;
      const r = 24 + Math.random() * 34;
      spawnGem({
        x: vault.x + Math.cos(a) * r,
        y: vault.y + Math.sin(a) * r,
        kind: 'credit',
        value: Math.round(10 * distBonus),
        radius: 10,
        color: '#fde047',
        magnetized: false
      });
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      spawnGem({
        x: vault.x + Math.cos(a) * 32,
        y: vault.y + Math.sin(a) * 32,
        kind: 'xp',
        value: 52 + wave * 8,
        radius: 11,
        color: '#34d399',
        magnetized: false
      });
    }
    spawnTacticalPickup(pickRandomTacticalPickupId(), vault.x, vault.y);
    score += Math.round(250 * distBonus);
    emitHud(true);
  }

  function destroyAsteroid(ast) {
    destroyedAsteroids.add(ast.id);
    SFX.explode?.(false);
    spawnExplosion(ast.x, ast.y, clamp(ast.radius / 22, 0.9, 1.5), '#f59e0b', false, true);
    screenShake = Math.max(screenShake, 4.5);

    const distBonus = currentSectorInfo.distBonus || 1.0;
    spawnGem({
      x: ast.x,
      y: ast.y,
      kind: 'xp',
      value: Math.round((20 + wave * 3) * distBonus),
      radius: 9.5,
      color: '#22d3ee',
      magnetized: false
    });
    if (Math.random() < 0.65) {
      spawnGem({
        x: ast.x + (Math.random() - 0.5) * 18,
        y: ast.y + (Math.random() - 0.5) * 18,
        kind: 'credit',
        value: Math.round(7 * distBonus),
        radius: 9.5,
        color: '#fde047',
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
      spawnExplosion(player.x, player.y, 2.2, '#f43f5e', true);
      spawnShockwave(player.x, player.y, nukeR, '#f43f5e', 0.55);
      screenShake = Math.max(screenShake, 15);

      for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const b = enemyBullets[i];
        const dx = b.x - player.x;
        const dy = b.y - player.y;
        if (dx * dx + dy * dy <= nukeR2) {
          swapPop(enemyBullets, i);
        }
      }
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

  function damagePlayer(rawDmg, opts = null) {
    if (!player || player.invuln > 0 || state !== 'playing') return;
    const phaseDr = player.phaseNitroActive ? 0.5 : 1.0;
    const dmg = Math.max(
      4,
      Math.round(rawDmg * (player.damageTakenMult || 1) * (1 - (player.armor || 0)) * phaseDr)
    );

    if (player.shieldMax > 0 && player.shieldHp > 0) {
      const shieldDmg = opts?.shieldBreaker ? Math.round(dmg * 1.45) : dmg;
      player.shieldHp -= shieldDmg;
      player.invuln = 0.5;
      player.hitFlash = 0.16;
      if (player.shieldHp <= 0) {
        player.shieldHp = 0;
        player.shieldRechargeTimer = player.shieldCd;
        SFX.shieldBreak?.();
        screenShake = Math.max(screenShake, 9);
        const pulseR = 165;
        const pulseR2 = pulseR * pulseR;
        spawnShockwave(player.x, player.y, pulseR, '#38bdf8', 0.38);
        spawnBurst(player.x, player.y, '#67e8f9', 18, 210);
        spawnFloatText(player.x, player.y - 24, 'SHIELD BURST!', '#67e8f9', 14, 0.8);

        for (let i = enemyBullets.length - 1; i >= 0; i--) {
          const b = enemyBullets[i];
          const dx = b.x - player.x;
          const dy = b.y - player.y;
          if (dx * dx + dy * dy <= pulseR2) swapPop(enemyBullets, i);
        }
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
              en.x += (dx / d) * 60;
              en.y += (dy / d) * 60;
            }
          }
        }
      } else {
        SFX.hit?.();
        spawnShockwave(player.x, player.y, 44, '#67e8f9', 0.22);
        const shdTag = opts?.shieldBreaker ? `-${shieldDmg} BRK!` : `-${shieldDmg} SHD`;
        spawnFloatText(player.x, player.y - 22, shdTag, opts?.shieldBreaker ? '#fde047' : '#67e8f9', 13, 0.6);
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
      // Second Wind Revive (from Shop Emergency Revive Core!)
      if (player.revivesLeft > 0) {
        player.revivesLeft -= 1;
        player.hp = Math.max(1, Math.round(player.maxHp * 0.6));
        player.invuln = 2.2;
        player.hitFlash = 0.25;
        screenShake = 20;

        const clearR = 420;
        const clearR2 = clearR * clearR;
        for (let i = enemyBullets.length - 1; i >= 0; i--) {
          const b = enemyBullets[i];
          const dx = b.x - player.x;
          const dy = b.y - player.y;
          if (dx * dx + dy * dy <= clearR2) swapPop(enemyBullets, i);
        }

        const pushR = 260;
        const pushR2 = pushR * pushR;
        const hits = spatialHash.queryRadius(player.x, player.y, pushR + 50, queryScratch);
        const reviveDmg = Math.round((75 + wave * 15) * player.damageMult);
        for (let i = 0; i < hits.length; i++) {
          const en = hits[i];
          const dx = en.x - player.x;
          const dy = en.y - player.y;
          const dSq = dx * dx + dy * dy;
          if (dSq <= pushR2 && dSq > 0.01) {
            damageEnemy(en, reviveDmg, false, '#fde047', true);
            if (!en.isBoss) {
              const d = Math.sqrt(dSq);
              en.x += (dx / d) * 85;
              en.y += (dy / d) * 85;
            }
          }
        }

        spawnShockwave(player.x, player.y, 320, '#fde047', 0.55);
        spawnShockwave(player.x, player.y, 195, '#ffffff', 0.36);
        spawnBurst(player.x, player.y, '#fde047', 26, 240);
        SFX.revive?.();
        emitBanner('⚡ SECOND WIND REVIVE!', 'pickup');
        spawnFloatText(player.x, player.y - 30, '⚡ SECOND WIND!', '#fde047', 17, 1.15);
        emitHud(true);
        return;
      }

      player.hp = 0;
      player._destroyed = true;
      spawnExplosion(player.x, player.y, 2.3, '#f97316', true);
      SFX.explode?.(true);
      endRun();
    } else {
      emitHud(true);
    }
  }

  /* =========================================================
     11. VISUAL EFFECT POOL UPDATER (USED IN PLAY & SELF-DESTRUCT)
     ========================================================= */
  function updateVisualPools(dt) {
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

    for (let i = explosionPuffs.length - 1; i >= 0; i--) {
      const f = explosionPuffs[i];
      f.life -= dt;
      if (f.life <= 0) {
        swapPop(explosionPuffs, i);
        continue;
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= drag;
      f.vy *= drag;
      f.rot += f.vrot * dt;
    }

    for (let i = debrisShards.length - 1; i >= 0; i--) {
      const d = debrisShards[i];
      d.life -= dt;
      if (d.life <= 0) {
        swapPop(debrisShards, i);
        continue;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vx *= drag;
      d.vy *= drag;
      d.rot += d.vrot * dt;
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

    for (let i = railTrails.length - 1; i >= 0; i--) {
      railTrails[i].life -= dt;
      if (railTrails[i].life <= 0) swapPop(railTrails, i);
    }

    for (let i = warpGhosts.length - 1; i >= 0; i--) {
      warpGhosts[i].life -= dt;
      if (warpGhosts[i].life <= 0) swapPop(warpGhosts, i);
    }

    for (let i = trailNodes.length - 1; i >= 0; i--) {
      const tn = trailNodes[i];
      tn.life -= dt;
      if (tn.life <= 0) {
        swapPop(trailNodes, i);
        continue;
      }
      tn.x += tn.vx * dt;
      tn.y += tn.vy * dt;
      tn.rot += tn.vrot * dt;
    }
  }

  function emitCustomTrail(dt, boosting) {
    if (!player || player._destroyed) return;
    player.trailEmitCd -= dt;
    const baseInterval = lowFxMode ? (boosting ? 0.045 : 0.085) : (boosting ? 0.02 : 0.045);
    if (player.trailEmitCd > 0) return;
    player.trailEmitCd = baseInterval;

    const maxNodes = lowFxMode ? 36 : 85;
    if (trailNodes.length >= maxNodes) swapPop(trailNodes, 0);

    const style = player.equippedTrail || 'plasma_blue';
    const cosA = Math.cos(player.angle);
    const sinA = Math.sin(player.angle);
    const backX = player.x - cosA * 15 + (Math.random() - 0.5) * (boosting ? 8 : 4);
    const backY = player.y - sinA * 15 + (Math.random() - 0.5) * (boosting ? 8 : 4);
    const drift = boosting ? 95 : 55;
    const vx = -cosA * (drift + Math.random() * 45) + (Math.random() - 0.5) * 26;
    const vy = -sinA * (drift + Math.random() * 45) + (Math.random() - 0.5) * 26;

    let color = playerCustom.colors.glow || '#38bdf8';
    let secondary = '#e0f2fe';
    let life = boosting ? 0.34 : 0.24;
    let size = boosting ? 5.2 : 3.4;

    if (style === 'plasma_blue') {
      color = Math.random() < 0.65 ? '#38bdf8' : '#22d3ee';
      secondary = '#e0f2fe';
    } else if (style === 'inferno_flame') {
      color = Math.random() < 0.45 ? '#f97316' : Math.random() < 0.75 ? '#facc15' : '#ef4444';
      secondary = '#fef08a';
      size = boosting ? 6.4 : 4.2;
      life = boosting ? 0.38 : 0.28;
    } else if (style === 'void_lightning') {
      color = Math.random() < 0.55 ? '#c084fc' : '#22d3ee';
      secondary = '#f5d0fe';
      size = boosting ? 5.5 : 3.8;
      life = boosting ? 0.28 : 0.2;
    } else if (style === 'sakura_cyber') {
      color = Math.random() < 0.6 ? '#f472b6' : '#fb7185';
      secondary = '#fdf2f8';
      size = boosting ? 8.5 : 6.4;
      life = boosting ? 0.55 : 0.42;
    } else if (style === 'prismatic_hyper') {
      const idx = Math.floor((gameTime * 10 + trailNodes.length) % RAINBOW_COLORS.length);
      color = RAINBOW_COLORS[idx];
      secondary = '#ffffff';
      size = boosting ? 6.2 : 4.2;
      life = boosting ? 0.38 : 0.28;
    } else if (style === 'stardust_galaxy') {
      color = Math.random() < 0.48 ? '#fbbf24' : Math.random() < 0.78 ? '#818cf8' : '#312e81';
      secondary = '#fef3c7';
      size = boosting ? 8.5 : 6.2;
      life = boosting ? 0.56 : 0.42;
    }

    trailNodes.push({
      style,
      x: backX,
      y: backY,
      vx,
      vy,
      angle: player.angle,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 6,
      size,
      color,
      secondary,
      boosting,
      life,
      maxLife: life
    });
  }

  /* =========================================================
     12. SIMULATION TICK
     ========================================================= */
  function updateGame(dt) {
    gameTime += dt;
    waveTimer += dt;
    hudSyncTimer -= dt;
    if (sectorBannerCd > 0) sectorBannerCd -= dt;
    if (lockSfxCd > 0) lockSfxCd = Math.max(0, lockSfxCd - dt);
    if (laserSfxCd > 0) laserSfxCd = Math.max(0, laserSfxCd - dt);
    if (nitroTapBurstTimer > 0) nitroTapBurstTimer = Math.max(0, nitroTapBurstTimer - dt);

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
      } else if (wave % 2 === 0) {
        triggerAiEnemyEvolution();
      } else {
        emitBanner(`WAVE ${wave} — HOSTILES INTENSIFY`, 'normal');
        SFX.powerup?.();
      }
      // Also evolve on multiples of 6 (both boss & AI evolution)
      if (wave % 6 === 0) {
        triggerAiEnemyEvolution();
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

    // Harder Late-Game Adaptive Enemy Spawn Cadence
    spawnTimer -= dt;
    const maxEnemies = Math.min(86, 16 + wave * 7 + Math.floor((player.level - 1) * 1.5));
    if (spawnTimer <= 0 && enemies.length < maxEnemies) {
      const batch = wave >= 7 ? 4 : wave >= 5 ? 3 : wave >= 3 ? 2 : 1;
      for (let i = 0; i < batch; i++) spawnWaveEnemy();
      spawnTimer = Math.max(0.24, 1.18 - wave * 0.085 - (player.level - 1) * 0.012);
    }

    // Rebuild Infinite-Coordinate Spatial Hash Grid for live enemies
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
    if (player.nitroPerkCd > 0) player.nitroPerkCd = Math.max(0, player.nitroPerkCd - dt);
    if (player.nitroPatchCd > 0) player.nitroPatchCd = Math.max(0, player.nitroPatchCd - dt);
    if (player.nitroSfxCd > 0) player.nitroSfxCd = Math.max(0, player.nitroSfxCd - dt);
    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
    if (player.hitFlash > 0) player.hitFlash = Math.max(0, player.hitFlash - dt);
    if (player.muzzleFlash > 0) player.muzzleFlash = Math.max(0, player.muzzleFlash - dt * 11);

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

    // Hold-to-Nitro Tank & Craft-Specific Nitro Perks
    let nitroSpeedMult = 1.0;
    if (player.isNitro) {
      const wantsNitro = abilityHeld || nitroTapBurstTimer > 0;
      if (wantsNitro && player.nitroFuel > 1) {
        player.nitroActive = true;
        const burnRate = 34 / Math.max(0.5, player.nitroMult || 1);
        player.nitroFuel = Math.max(0, player.nitroFuel - burnRate * dt);
        if (player.nitroFuel <= 0) {
          player.nitroActive = false;
        }
      } else {
        player.nitroActive = false;
        // Immediate smooth refill right on release — ZERO wait delay!
        if (!wantsNitro && player.nitroFuel < player.nitroMax) {
          const refillRate = 48 * Math.max(0.75, player.nitroMult || 1);
          player.nitroFuel = Math.min(player.nitroMax, player.nitroFuel + refillRate * dt);
        }
      }

      player.phaseNitroActive = player.nitroActive && player.abilityMode === 'nitro_phase';
      player.chronoFieldActive = player.nitroActive && player.abilityMode === 'nitro_chronos';

      if (player.nitroActive) {
        const am = player.abilityMode;
        nitroSpeedMult =
          am === 'nitro_phase' || am === 'nitro_solar'
            ? 2.2
            : am === 'nitro_flame'
              ? 2.15
              : am === 'nitro_chronos'
                ? 2.1
                : 2.05;

        if (player.nitroSfxCd <= 0) {
          SFX.nitroPulse?.(am);
          player.nitroSfxCd = 0.19;
        }

        if (player.afterimages.length < 7 && Math.random() < (am === 'nitro_phase' ? 0.65 : 0.35)) {
          player.afterimages.push({
            x: player.x,
            y: player.y,
            angle: player.angle,
            alpha: am === 'nitro_phase' ? 0.65 : 0.45
          });
        }

        // Flame Nitro / Solar Flare Nitro: drop sizzling fire patches behind you!
        if ((am === 'nitro_flame' || am === 'nitro_solar') && player.nitroPatchCd <= 0) {
          const isSolar = am === 'nitro_solar';
          player.nitroPatchCd = isSolar ? 0.11 : 0.13;
          if (firePatches.length >= 18) swapPop(firePatches, 0);
          firePatches.push({
            x: player.x - Math.cos(player.angle) * 16,
            y: player.y - Math.sin(player.angle) * 16,
            radius: isSolar ? 44 : 36,
            dmg: Math.round((isSolar ? 24 : 16) * player.damageMult),
            tickTimer: 0.08,
            life: isSolar ? 2.8 : 2.3,
            maxLife: isSolar ? 2.8 : 2.3,
            isSolar,
            rot: Math.random() * Math.PI * 2
          });
        }
      }
    } else {
      player.nitroActive = false;
      player.phaseNitroActive = false;
      player.chronoFieldActive = false;
    }

    // Player velocity & TRUE INFINITE OPEN-WORLD movement (ZERO walls!)
    const frenzySpeedMult = frenzyTimer > 0 ? 1.25 : 1;
    const effSpeed = player.speed * player.speedMult * frenzySpeedMult * nitroSpeedMult;

    if (player.dashActive > 0) {
      player.dashActive -= dt;
      if (player.afterimages.length < 7) {
        player.afterimages.push({ x: player.x, y: player.y, angle: player.angle, alpha: 0.52 });
      }
    } else {
      let dirX = ix;
      let dirY = iy;
      // If holding Nitro without steering input, thrust smoothly along facing vector!
      if (player.nitroActive && iSq < 0.01) {
        dirX = Math.cos(player.angle);
        dirY = Math.sin(player.angle);
      }
      const targetVx = dirX * effSpeed;
      const targetVy = dirY * effSpeed;
      const blend = Math.min(1, (player.nitroActive ? 15 : 12) * dt);
      player.vx += (targetVx - player.vx) * blend;
      player.vy += (targetVy - player.vy) * blend;
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // Sync deterministic 3x3 Open-World Sectors around player
    syncActiveSectors(player.x, player.y);

    // Anti-Camping Orbital Artillery Tracker (past Wave 2)
    const campDx = player.x - campAnchorX;
    const campDy = player.y - campAnchorY;
    if (campDx * campDx + campDy * campDy > 130 * 130) {
      campAnchorX = player.x;
      campAnchorY = player.y;
      campTimer = Math.max(0, campTimer - dt * 2.2);
    } else {
      campTimer += dt;
    }
    campingScore = clamp(campTimer / 3.5, 0, 1);

    if (wave >= 2 && campTimer >= 3.5) {
      campTimer = 1.45;
      SFX.orbitalWarning?.();
      const strikeR = 76 + Math.min(34, wave * 3);
      const strikeDmg = Math.round(24 + wave * 4.5);
      spawnHazardZone(player.x + player.vx * 0.25, player.y + player.vy * 0.25, strikeR, 1.25, strikeDmg, '#f43f5e');
      if (wave >= 4) {
        const a = Math.random() * Math.PI * 2;
        spawnHazardZone(
          player.x + Math.cos(a) * 115,
          player.y + Math.sin(a) * 115,
          strikeR * 0.85,
          1.45,
          strikeDmg,
          '#fb7185'
        );
      }
      spawnFloatText(player.x, player.y - 34, '⚠ ORBITAL LOCK — MOVE!', '#fb7185', 14, 0.9);
    }

    // Update Open-World POIs (Supply Vaults & Destructible Asteroids)
    for (const sec of activeSectors.values()) {
      const vault = sec.vault;
      if (vault && !vault.captured) {
        vault.pulse += dt * 3.2;
        const dx = player.x - vault.x;
        const dy = player.y - vault.y;
        if (dx * dx + dy * dy <= vault.radius * vault.radius) {
          vault.progress += dt;
          if (vault.progress >= vault.captureTime) {
            crackSupplyVault(vault);
          }
        } else if (vault.progress > 0) {
          vault.progress = Math.max(0, vault.progress - dt * 0.35);
        }
      }

      for (let aIdx = sec.asteroids.length - 1; aIdx >= 0; aIdx--) {
        const ast = sec.asteroids[aIdx];
        ast.rot += ast.rotSpeed * dt;
        if (ast.hitFlash > 0) ast.hitFlash -= dt;

        // Soft elastic deflection if player bumps into asteroid
        const dx = player.x - ast.x;
        const dy = player.y - ast.y;
        const minR = player.radius + ast.radius;
        const dSq = dx * dx + dy * dy;
        if (dSq > 0.01 && dSq < minR * minR) {
          const d = Math.sqrt(dSq);
          const overlap = minR - d;
          player.x += (dx / d) * overlap;
          player.y += (dy / d) * overlap;
        }
      }
    }

    const movingFast = player.vx * player.vx + player.vy * player.vy > 144;
    if (movingFast) {
      const targetAngle = Math.atan2(player.vy, player.vx);
      let diff = targetAngle - player.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.angle += diff * Math.min(1, 14 * dt);
    }

    // Emit Custom Shop Thruster Trails (intensified during Nitro / Dash!)
    if (movingFast || player.nitroActive || player.dashActive > 0) {
      emitCustomTrail(dt, Boolean(player.nitroActive || player.dashActive > 0));
    }

    // Trailing dark damage smoke puffs when player HP < 35%!
    if (player.hp / Math.max(1, player.maxHp) < 0.35) {
      damageSmokeTimer -= dt;
      if (damageSmokeTimer <= 0) {
        damageSmokeTimer = lowFxMode ? 0.22 : 0.11;
        const cosA = Math.cos(player.angle);
        const sinA = Math.sin(player.angle);
        spawnDamageSmoke(player.x - cosA * 10, player.y - sinA * 10, -cosA * 32, -sinA * 32);
      }
    }

    // Fade dash/nitro afterimages
    for (let i = player.afterimages.length - 1; i >= 0; i--) {
      player.afterimages[i].alpha -= dt * 2.6;
      if (player.afterimages[i].alpha <= 0) swapPop(player.afterimages, i);
    }

    // Update Nitro Flame / Solar Fire Patches
    for (let i = firePatches.length - 1; i >= 0; i--) {
      const fp = firePatches[i];
      fp.life -= dt;
      fp.rot += dt * 1.4;
      if (fp.life <= 0) {
        swapPop(firePatches, i);
        continue;
      }
      fp.tickTimer -= dt;
      if (fp.tickTimer <= 0) {
        fp.tickTimer = 0.24;
        const hits = spatialHash.queryRadius(fp.x, fp.y, fp.radius + 42, queryScratch);
        for (let k = 0; k < hits.length; k++) {
          const en = hits[k];
          if (en.hp <= 0) continue;
          const dx = en.x - fp.x;
          const dy = en.y - fp.y;
          const rr = fp.radius + en.radius;
          if (dx * dx + dy * dy <= rr * rr) {
            damageEnemy(en, fp.dmg, false, fp.isSolar ? '#fde047' : '#fb923c');
          }
        }
      }
    }

    // Tick AI Perk Procs cooldowns & periodic procs
    if (Array.isArray(player.aiProcs) && player.aiProcs.length > 0) {
      for (let i = 0; i < player.aiProcs.length; i++) {
        const proc = player.aiProcs[i];
        if (!proc) continue;
        if ((proc.timer || 0) > 0) proc.timer = Math.max(0, proc.timer - dt);
        if (proc.trigger === 'periodic' && (proc.timer || 0) <= 0) {
          proc.timer = Math.max(0.5, proc.cooldown || 3.5);
          executeAiProcEffect(proc, player.x, player.y, null);
        }
      }
    }

    // Update Phantom Dash Decoy
    if (activeDecoy) {
      activeDecoy.life -= dt;
      if (activeDecoy.life <= 0) {
        const dx0 = activeDecoy.x;
        const dy0 = activeDecoy.y;
        const br = activeDecoy.blastRadius;
        spawnExplosion(dx0, dy0, 1.45, '#38bdf8', false);
        spawnShockwave(dx0, dy0, br, '#38bdf8', 0.42);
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

    // v4 Craft Main Weapon Systems: Auto-Lock, Continuous Lasers & Auto-Fire
    const frenzyFireMult = frenzyTimer > 0 ? 1.8 : 1;
    updateAutoLockTargets(dt);
    updateContinuousLasers(dt, frenzyFireMult);

    player.fireCd -= dt;
    if (player.fireCd <= 0) {
      if (firePrimaryWeapon()) {
        player.fireCd = 1 / Math.max(0.5, player.fireRate * player.fireRateMult * frenzyFireMult);
      } else {
        player.fireCd = 0.08;
      }
    }

    // Built-In Periodic Cosmic / Gravity / Rift Wave AoE
    if (player.waveAoeInterval > 0) {
      player.waveAoeTimer -= dt;
      if (player.waveAoeTimer <= 0) {
        triggerPeriodicWaveAoe();
        player.waveAoeTimer = player.waveAoeInterval;
      }
    }

    // Built-In Healer Drone / Shop Medic Pod Relic
    if (player.hasHealerDrone) {
      updateHealerDrone(dt);
    }

    // Shop Singularity Engine Relic (periodic miniature Black Hole vortex!)
    if (player.singularityRelic) {
      player.singularityRelicCd -= dt;
      if (player.singularityRelicCd <= 0 && enemies.length > 0) {
        launchBlackHole(true);
        player.singularityRelicCd = 6.5;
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

    // Orbital Sweep Laser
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
        spawnExplosion(m.x, m.y, 1.25, '#38bdf8', false);
        spawnShockwave(m.x, m.y, m.blastR, '#38bdf8', 0.36);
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
        launchBlackHole(false);
        player.blackHoleCd = Math.max(3.0, 6.2 - player.blackHoleLevel * 0.78);
      }
    }
    for (let i = blackHoles.length - 1; i >= 0; i--) {
      const bh = blackHoles[i];
      bh.spin += dt * 4.5;
      if (bh.travelTimer > 0) {
        bh.travelTimer -= dt;
        bh.x += bh.vx * dt;
        bh.y += bh.vy * dt;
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
          const pullStrength = (en.isBoss ? 55 : 220 + Math.max(1, player.blackHoleLevel) * 38) * (1 - d / (bh.pullRadius * 1.15));
          en.x += (dx / d) * pullStrength * dt;
          en.y += (dy / d) * pullStrength * dt;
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

    // Orbital Saw Drones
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

    // Update Player Bullets (enemies + destructible asteroids!)
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.life -= dt;
      if (b.life <= 0) {
        swapPop(bullets, i);
        continue;
      }

      if (b.homing) {
        let tgt =
          b.targetEnemy && b.targetEnemy.hp > 0 && !b.hitSet.has(b.targetEnemy)
            ? b.targetEnemy
            : null;
        if (!tgt) {
          tgt = spatialHash.findNearest(b.x, b.y, 540, b.hitSet);
          b.targetEnemy = tgt;
        }
        if (tgt) {
          const desired = Math.atan2(tgt.y - b.y, tgt.x - b.x);
          let diff = desired - b.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const turn = (b.turnRate || 6.2) * dt;
          b.angle += clamp(diff, -turn, turn);
          b.vx = Math.cos(b.angle) * b.speed;
          b.vy = Math.sin(b.angle) * b.speed;
        }
        if (!lowFxMode && Math.random() < 0.45 && particles.length < particleCap()) {
          particles.push({
            x: b.x,
            y: b.y,
            vx: 0,
            vy: 0,
            r: b.kind === 'void_lance' ? 2.4 : 2.1,
            color: b.color || '#f472b6',
            life: 0.16,
            maxLife: 0.16
          });
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      let remove = false;

      // Check enemy hits via Spatial Hash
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

      // Check destructible Space Asteroids
      if (!remove) {
        const bSec = getSectorCoords(b.x, b.y);
        const sec = activeSectors.get(`${bSec.sx},${bSec.sy}`);
        if (sec && sec.asteroids.length > 0) {
          for (let aIdx = sec.asteroids.length - 1; aIdx >= 0; aIdx--) {
            const ast = sec.asteroids[aIdx];
            const dx = ast.x - b.x;
            const dy = ast.y - b.y;
            const hitR = ast.radius + b.radius;
            if (dx * dx + dy * dy <= hitR * hitR) {
              ast.hp -= b.dmg;
              ast.hitFlash = 0.09;
              spawnBurst(b.x, b.y, '#94a3b8', 3, 90);
              if (ast.hp <= 0) {
                destroyAsteroid(ast);
                swapPop(sec.asteroids, aIdx);
              }
              if (b.pierce > 0) {
                b.pierce -= 1;
              } else {
                remove = true;
                break;
              }
            }
          }
        }
      }

      if (remove) swapPop(bullets, i);
    }

    // Update Enemies (with halfWorld: Infinity + spawnHazardZone + Chronos Time-Slow Field!)
    const chronoActive = Boolean(player.chronoFieldActive);
    const chronoR2 = 260 * 260;

    const enemyHelpers = {
      spawnEnemyBullet: (b) => {
        if (enemyBullets.length < 200) enemyBullets.push(b);
      },
      spawnMinion: spawnMinionAt,
      spawnShockwave: (x, y, maxR, color) => spawnShockwave(x, y, maxR, color, 0.42),
      spawnHazardZone: (x, y, radius, delay, dmg, color) => {
        SFX.orbitalWarning?.();
        spawnHazardZone(x, y, radius || 72, delay || 1.25, dmg || 22, color || '#f43f5e');
      },
      damagePlayer,
      onBossLaser: () => SFX.bossLaser?.(),
      enemySpeedMult: player.enemySpeedMult || 1,
      timeSlowMult: 1.0,
      halfWorld: Infinity,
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

      const preDx = player.x - en.x;
      const preDy = player.y - en.y;
      const preDSq = preDx * preDx + preDy * preDy;
      enemyHelpers.timeSlowMult = chronoActive && preDSq <= chronoR2 ? 0.42 : 1.0;

      updateEnemyBehavior(en, dt, player, enemyHelpers);

      // Smart Off-Screen Enemy Repositioning in Infinite Space (> 1350px behind player)
      const dx = player.x - en.x;
      const dy = player.y - en.y;
      const dSq = dx * dx + dy * dy;
      if (!en.isBoss && dSq > ENEMY_REPOSITION_DIST_SQ) {
        en._fusing = false;
        if (enemies.length > maxEnemies * 0.85) {
          swapPop(enemies, i);
          continue;
        }
        // Reposition cleanly ahead/around the player's perimeter so action stays intense!
        const travelAngle =
          player.vx * player.vx + player.vy * player.vy > 400
            ? Math.atan2(player.vy, player.vx) + (Math.random() - 0.5) * 1.9
            : Math.random() * Math.PI * 2;
        const repoDist = Math.max(viewW, viewH) * 0.58 + 90 + Math.random() * 140;
        en.x = player.x + Math.cos(travelAngle) * repoDist;
        en.y = player.y + Math.sin(travelAngle) * repoDist;
        continue;
      }

      // Direct body collision with player
      const colR = en.radius + player.radius - 2;
      if (dSq < colR * colR) {
        damagePlayer(en.dmg || 14);
        if (!en.isBoss && dSq > 0.01) {
          const d = Math.sqrt(dSq);
          en.x -= (dx / d) * 26;
          en.y -= (dy / d) * 26;
        }
      }
    }

    // Swarm Fusion update (after enemy movement so tethers pull cleanly)
    updateFusionLinks(dt);

    // O(1)-per-enemy soft separation using Infinite Spatial Hash Grid
    for (let i = 0; i < enemies.length; i++) {
      const a = enemies[i];
      if (a.isBoss || a.hp <= 0 || a._fusing) continue;
      const neighbors = spatialHash.queryRadius(a.x, a.y, a.radius + 32, queryScratch);
      for (let k = 0; k < neighbors.length; k++) {
        const b = neighbors[k];
        if (b === a || b.hp <= 0 || b._fusing) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minD = a.radius + b.radius;
        const dSq = dx * dx + dy * dy;
        if (dSq > 0.01 && dSq < minD * minD) {
          const d = Math.sqrt(dSq);
          const push = (minD - d) * 0.24;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push;
          a.y -= ny * push;
          if (!b.isBoss) {
            b.x += nx * push;
            b.y += ny * push;
          }
        }
      }
    }

    // Update Hazard Zones (Orbital Strikes & Mortar Artillery)
    for (let i = hazardZones.length - 1; i >= 0; i--) {
      const z = hazardZones[i];
      z.delay -= dt;
      if (z.delay <= 0) {
        spawnExplosion(z.x, z.y, clamp(z.radius / 52, 1.0, 2.2), z.color || '#f43f5e', true);
        SFX.explode?.(true);
        screenShake = Math.max(screenShake, 10);
        const dx = player.x - z.x;
        const dy = player.y - z.y;
        const hitR = z.radius + player.radius * 0.55;
        if (dx * dx + dy * dy <= hitR * hitR) {
          damagePlayer(z.dmg || 26);
        }
        swapPop(hazardZones, i);
      }
    }

    // Update Enemy Bullets (including Chronos Time-Slow, asteroid cover, and Shield-Breaker!)
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const b = enemyBullets[i];
      let bDt = dt;
      if (chronoActive) {
        const cdx = b.x - player.x;
        const cdy = b.y - player.y;
        if (cdx * cdx + cdy * cdy <= chronoR2) {
          bDt = dt * 0.42;
        }
      }

      b.life -= bDt;
      b.x += b.vx * bDt;
      b.y += b.vy * bDt;
      if (b.life <= 0) {
        swapPop(enemyBullets, i);
        continue;
      }

      // Asteroids absorb enemy shots!
      let blocked = false;
      const bSec = getSectorCoords(b.x, b.y);
      const sec = activeSectors.get(`${bSec.sx},${bSec.sy}`);
      if (sec && sec.asteroids.length > 0) {
        for (let aIdx = sec.asteroids.length - 1; aIdx >= 0; aIdx--) {
          const ast = sec.asteroids[aIdx];
          const adx = ast.x - b.x;
          const ady = ast.y - b.y;
          const hitR = ast.radius + (b.radius || 5);
          if (adx * adx + ady * ady <= hitR * hitR) {
            ast.hp -= (b.dmg || 10) * 0.5;
            ast.hitFlash = 0.08;
            spawnBurst(b.x, b.y, b.color || '#fb7185', 3, 75);
            if (ast.hp <= 0) {
              destroyAsteroid(ast);
              swapPop(sec.asteroids, aIdx);
            }
            blocked = true;
            break;
          }
        }
      }
      if (blocked) {
        swapPop(enemyBullets, i);
        continue;
      }

      const dx = b.x - player.x;
      const dy = b.y - player.y;
      const hitR = (b.radius || 5) + player.radius - 2;
      if (dx * dx + dy * dy < hitR * hitR) {
        damagePlayer(b.dmg || 12, { shieldBreaker: Boolean(b.shieldBreaker) });
        swapPop(enemyBullets, i);
      }
    }

    // Update Collectibles & Tactical Pickups
    const magnetR = player.magnet;
    const magnetR2 = magnetR * magnetR;
    for (let i = gems.length - 1; i >= 0; i--) {
      const g = gems[i];
      const dx = player.x - g.x;
      const dy = player.y - g.y;
      const dSq = dx * dx + dy * dy;

      // Cleanly prune abandoned distant gems far away in open space (> 2600px)
      if (!g.magnetized && g.kind === 'xp' && dSq > 2600 * 2600) {
        swapPop(gems, i);
        continue;
      }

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

    updateVisualPools(dt);
    emitHud(false);
  }

  /* =========================================================
     13. HIGH-PERFORMANCE ZERO-BLUR 120+ FPS RENDERER
     ========================================================= */
  function drawOffScreenIndicator(targetX, targetY, camX, camY, color, label, nowSec) {
    const dx = targetX - camX;
    const dy = targetY - camY;
    const halfW = viewW * 0.5 - 32;
    const halfH = viewH * 0.5 - 38;
    // Skip if already visible on screen
    if (Math.abs(dx) < halfW && Math.abs(dy) < halfH) return;

    const angle = Math.atan2(dy, dx);
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const padLeft = 28;
    const padRight = viewW - 28;
    const padTop = 88;
    const padBottom = viewH - 36;
    const cx = viewW * 0.5;
    const cy = viewH * 0.5;

    let t = Infinity;
    if (cosA > 0.001) t = Math.min(t, (padRight - cx) / cosA);
    else if (cosA < -0.001) t = Math.min(t, (padLeft - cx) / cosA);
    if (sinA > 0.001) t = Math.min(t, (padBottom - cy) / sinA);
    else if (sinA < -0.001) t = Math.min(t, (padTop - cy) / sinA);

    const ix = clamp(cx + cosA * t, padLeft, padRight);
    const iy = clamp(cy + sinA * t, padTop, padBottom);
    const pulse = 0.72 + 0.28 * Math.sin(nowSec * 7);

    ctx.save();
    ctx.translate(ix, iy);
    ctx.globalAlpha = pulse;

    // Directional chevron arrow
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-9, -9);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-9, 9);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-7, -6.5);
    ctx.lineTo(-3.8, 0);
    ctx.lineTo(-7, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Micro label
    ctx.font = '800 9px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#020617';
    ctx.fillText(label, 1, 19);
    ctx.fillStyle = color;
    ctx.fillText(label, 0, 18);
    ctx.restore();
  }

  function render(nowSec) {
    const biomeIdx = currentSectorInfo.biomeIndex || 0;
    const biome = COSMIC_BIOMES[biomeIdx] || COSMIC_BIOMES[0];

    // 1) Cached Deep Biome Space Backdrop Gradient
    ctx.fillStyle = biomeGradients[biomeIdx] || '#050814';
    ctx.fillRect(0, 0, viewW, viewH);

    const camX = player ? player.x : Math.cos(bgOrbit) * 260;
    const camY = player ? player.y : Math.sin(bgOrbit * 0.7) * 180;
    const shakeX = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;
    const shakeY = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;

    // 2) Biome Nebula Cloud Layer (pre-baked offscreen tile, subtle alpha)
    const nebTile = (sprites.biomeNebulas && sprites.biomeNebulas[biomeIdx]) || sprites.nebula;
    if (nebTile) {
      const tile = 512;
      const offX = -(((camX * 0.055) % tile) + tile) % tile;
      const offY = -(((camY * 0.055) % tile) + tile) % tile;
      ctx.globalAlpha = lowFxMode ? 0.28 : 0.48;
      for (let x = offX; x < viewW; x += tile) {
        for (let y = offY; y < viewH; y += tile) {
          ctx.drawImage(nebTile, x, y, tile, tile);
        }
      }
      ctx.globalAlpha = 1;
    }

    // 3) Deep-Parallax Distant Shaded Planets & Ringed Moons (deterministic, zero memory)
    if (sprites.planets && sprites.planets.length > 0) {
      const pParallax = 0.16;
      const pCell = 920;
      const pCamX = camX * pParallax;
      const pCamY = camY * pParallax;
      const minPx = Math.floor((pCamX - viewW * 0.65) / pCell);
      const maxPx = Math.floor((pCamX + viewW * 0.65) / pCell);
      const minPy = Math.floor((pCamY - viewH * 0.65) / pCell);
      const maxPy = Math.floor((pCamY + viewH * 0.65) / pCell);

      ctx.globalAlpha = lowFxMode ? 0.34 : 0.5;
      for (let gx = minPx; gx <= maxPx; gx++) {
        for (let gy = minPy; gy <= maxPy; gy++) {
          if (hash2D(gx, gy, 101) > 0.56) continue;
          const idx = Math.floor(hash2D(gx, gy, 103) * sprites.planets.length) % sprites.planets.length;
          const sp = sprites.planets[idx];
          const wx = (gx + 0.18 + hash2D(gx, gy, 107) * 0.64) * pCell;
          const wy = (gy + 0.18 + hash2D(gx, gy, 109) * 0.64) * pCell;
          const scale = 0.68 + hash2D(gx, gy, 113) * 0.68;
          const sx = viewW * 0.5 + (wx - pCamX);
          const sy = viewH * 0.5 + (wy - pCamY);
          const drawS = sp.size * scale;
          if (sx + drawS * 0.5 < -20 || sx - drawS * 0.5 > viewW + 20 || sy + drawS * 0.5 < -20 || sy - drawS * 0.5 > viewH + 20) {
            continue;
          }
          ctx.drawImage(sp.canvas, sx - drawS * 0.5, sy - drawS * 0.5, drawS, drawS);
        }
      }
      ctx.globalAlpha = 1;
    }

    // 4) Muted Low-Contrast Dim Stars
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

    // 5) Mid-Background Drifting Space Debris / Station Wrecks
    if (!lowFxMode && sprites.wrecks && sprites.wrecks.length > 0) {
      const wParallax = 0.4;
      const wCell = 680;
      const wCamX = camX * wParallax;
      const wCamY = camY * wParallax;
      const minWx = Math.floor((wCamX - viewW * 0.6) / wCell);
      const maxWx = Math.floor((wCamX + viewW * 0.6) / wCell);
      const minWy = Math.floor((wCamY - viewH * 0.6) / wCell);
      const maxWy = Math.floor((wCamY + viewH * 0.6) / wCell);

      ctx.globalAlpha = 0.36;
      for (let gx = minWx; gx <= maxWx; gx++) {
        for (let gy = minWy; gy <= maxWy; gy++) {
          if (hash2D(gx, gy, 211) > 0.45) continue;
          const idx = Math.floor(hash2D(gx, gy, 223) * sprites.wrecks.length) % sprites.wrecks.length;
          const sp = sprites.wrecks[idx];
          const wx = (gx + 0.15 + hash2D(gx, gy, 227) * 0.7) * wCell;
          const wy = (gy + 0.15 + hash2D(gx, gy, 229) * 0.7) * wCell;
          const rot = hash2D(gx, gy, 233) * Math.PI * 2 + nowSec * (0.06 + (idx - 1) * 0.04);
          const sx = viewW * 0.5 + (wx - wCamX);
          const sy = viewH * 0.5 + (wy - wCamY);
          if (sx < -70 || sx > viewW + 70 || sy < -70 || sy > viewH + 70) continue;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(rot);
          ctx.drawImage(sp.canvas, -sp.half, -sp.half, sp.size, sp.size);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
    }

    // 6) Subtle Directional Space-Dust Streaks when moving / dashing / Nitro boosting
    if (player && state === 'playing') {
      const spdSq = player.vx * player.vx + player.vy * player.vy;
      const boosting = player.dashActive > 0 || player.nitroActive;
      if (spdSq > 7500) {
        const spd = Math.sqrt(spdSq);
        const streakLen = clamp((spd - 80) * 0.065, 3, boosting ? 38 : 18);
        const nx = player.vx / spd;
        const ny = player.vy / spd;
        ctx.strokeStyle = boosting ? 'rgba(186, 230, 253, 0.34)' : 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = boosting ? 1.8 : 1.1;
        ctx.beginPath();
        const dustCount = lowFxMode ? 12 : spaceDust.length;
        for (let i = 0; i < dustCount; i++) {
          const d = spaceDust[i];
          const sx = (((d.x - camX * d.parallax) % wrapW) + wrapW) % wrapW - 60;
          const sy = (((d.y - camY * d.parallax) % wrapH) + wrapH) % wrapH - 60;
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - nx * streakLen, sy - ny * streakLen);
        }
        ctx.stroke();
      }
    }

    // === WORLD SPACE ===
    ctx.save();
    ctx.translate(viewW * 0.5 - camX + shakeX, viewH * 0.5 - camY + shakeY);

    const cullHalfW = viewW * 0.5 + 100;
    const cullHalfH = viewH * 0.5 + 100;

    // 7) Ultra-subtle Infinite Navigation Grid (biome tinted)
    const gridStep = 104;
    const startX = Math.floor((camX - viewW * 0.5) / gridStep) * gridStep;
    const endX = camX + viewW * 0.5 + gridStep;
    const startY = Math.floor((camY - viewH * 0.5) / gridStep) * gridStep;
    const endY = camY + viewH * 0.5 + gridStep;

    ctx.strokeStyle = biome.grid;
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

    // 8) Open-World POIs: Derelict Supply Vaults & Destructible Asteroids
    let nearestVault = null;
    let nearestVaultDistSq = 1800 * 1800;

    for (const sec of activeSectors.values()) {
      const v = sec.vault;
      if (v && !v.captured) {
        if (player) {
          const dvx = v.x - player.x;
          const dvy = v.y - player.y;
          const vdSq = dvx * dvx + dvy * dvy;
          if (vdSq < nearestVaultDistSq) {
            nearestVaultDistSq = vdSq;
            nearestVault = v;
          }
        }
        if (Math.abs(v.x - camX) <= cullHalfW + v.radius && Math.abs(v.y - camY) <= cullHalfH + v.radius) {
          const pct = clamp(v.progress / v.captureTime, 0, 1);
          const pulse = 0.5 + 0.5 * Math.sin(v.pulse);

          // Outer capture field
          ctx.fillStyle = pct > 0 ? 'rgba(250, 204, 21, 0.11)' : 'rgba(56, 189, 248, 0.06)';
          ctx.beginPath();
          ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = pct > 0 ? 'rgba(250, 204, 21, 0.55)' : `rgba(56, 189, 248, ${(0.28 + pulse * 0.25).toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2);
          ctx.stroke();

          // Progress fill arc
          if (pct > 0) {
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 4.2;
            ctx.beginPath();
            ctx.arc(v.x, v.y, v.radius, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
            ctx.stroke();
          }

          // Central armored octagonal vault pod
          ctx.save();
          ctx.translate(v.x, v.y);
          ctx.rotate(nowSec * 0.4);
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = pct > 0 ? '#fde047' : '#38bdf8';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const a = (k * Math.PI) / 4;
            const px = Math.cos(a) * 18;
            const py = Math.sin(a) * 18;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = pct > 0 ? '#fde047' : '#38bdf8';
          ctx.beginPath();
          ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Label
          ctx.font = '800 10px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.textAlign = 'center';
          const lbl = pct > 0 ? `UNLOCKING ${Math.round(pct * 100)}%` : 'SUPPLY VAULT';
          ctx.fillStyle = '#020617';
          ctx.fillText(lbl, v.x + 1, v.y - v.radius - 7);
          ctx.fillStyle = pct > 0 ? '#fde047' : '#7dd3fc';
          ctx.fillText(lbl, v.x, v.y - v.radius - 8);
        }
      }

      // Destructible Shaded Rocky Asteroids
      if (sprites.asteroids && sec.asteroids.length > 0) {
        for (let aIdx = 0; aIdx < sec.asteroids.length; aIdx++) {
          const ast = sec.asteroids[aIdx];
          if (Math.abs(ast.x - camX) > cullHalfW + ast.radius || Math.abs(ast.y - camY) > cullHalfH + ast.radius) {
            continue;
          }
          const sp = sprites.asteroids[ast.variant % sprites.asteroids.length];
          const drawS = ast.radius * 2.55;
          ctx.save();
          ctx.translate(ast.x, ast.y);
          ctx.rotate(ast.rot);
          ctx.drawImage(sp.canvas, -drawS * 0.5, -drawS * 0.5, drawS, drawS);
          if (ast.hitFlash > 0) {
            ctx.globalAlpha = 0.45;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, ast.radius * 0.92, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    if (player) {
      // 8b) Chronos Sovereign 260px Violet Time-Dilation Field (while holding Chronos Nitro!)
      if (player.chronoFieldActive && !player._destroyed) {
        const cr = 260;
        const pulse = 0.5 + 0.5 * Math.sin(nowSec * 9);
        ctx.fillStyle = 'rgba(139, 92, 246, 0.11)';
        ctx.beginPath();
        ctx.arc(player.x, player.y, cr, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(192, 132, 252, ${(0.52 + pulse * 0.28).toFixed(2)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(player.x, player.y, cr, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(34, 211, 238, 0.42)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(player.x, player.y, cr * 0.74, nowSec * 1.6, nowSec * 1.6 + Math.PI * 1.45);
        ctx.stroke();

        // 12 temporal dial ticks around perimeter
        ctx.strokeStyle = 'rgba(232, 121, 249, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k < 12; k++) {
          const a = (k * Math.PI) / 6 + nowSec * 0.5;
          const cosA = Math.cos(a);
          const sinA = Math.sin(a);
          ctx.moveTo(player.x + cosA * (cr - 11), player.y + sinA * (cr - 11));
          ctx.lineTo(player.x + cosA * (cr - 2), player.y + sinA * (cr - 2));
        }
        ctx.stroke();
      }

      // 8c) Nitro Flame / Solar Flare Sizzling Fire Patches
      if (firePatches.length > 0 && sprites.fx) {
        for (let i = 0; i < firePatches.length; i++) {
          const fp = firePatches[i];
          if (Math.abs(fp.x - camX) > cullHalfW + fp.radius || Math.abs(fp.y - camY) > cullHalfH + fp.radius) {
            continue;
          }
          const alpha = clamp(fp.life / Math.min(0.65, fp.maxLife), 0, 1);
          const sp = fp.isSolar ? sprites.fx.solarPatch : sprites.fx.firePatch;
          const drawS = fp.radius * 2.25;
          ctx.save();
          ctx.globalAlpha = alpha * 0.86;
          ctx.translate(fp.x, fp.y);
          ctx.rotate(fp.rot);
          ctx.drawImage(sp.canvas, -drawS * 0.5, -drawS * 0.5, drawS, drawS);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }

      // 9) Telegraphed Red Orbital Strike & Mortar Hazard Zones
      for (let i = 0; i < hazardZones.length; i++) {
        const z = hazardZones[i];
        if (Math.abs(z.x - camX) > cullHalfW + z.radius || Math.abs(z.y - camY) > cullHalfH + z.radius) {
          continue;
        }
        const pct = clamp(1 - z.delay / z.maxDelay, 0, 1);
        const col = z.color || '#f43f5e';

        // Outer warning ring
        ctx.fillStyle = 'rgba(244, 63, 94, 0.12)';
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.fill();

        // Expanding inner detonation progress fill
        ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius * pct, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = col;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp center crosshair
        ctx.strokeStyle = 'rgba(255, 228, 230, 0.8)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(z.x - 10, z.y);
        ctx.lineTo(z.x + 10, z.y);
        ctx.moveTo(z.x, z.y - 10);
        ctx.lineTo(z.x, z.y + 10);
        ctx.stroke();
      }

      // 10) Black Holes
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

      // 11) Shockwaves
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

      // 12) Swarm Fusion Crackling Energy Tethers & Pulsing Ring
      for (let i = 0; i < fusionLinks.length; i++) {
        const link = fusionLinks[i];
        const pct = clamp(1 - link.timer / link.maxTimer, 0, 1);
        const ringR = 32 * (1 - pct * 0.45) + 4 * Math.sin(nowSec * 18);

        for (let m = 0; m < link.members.length; m++) {
          const en = link.members[m];
          const midX = (en.x + link.x) * 0.5 + (Math.random() - 0.5) * 14;
          const midY = (en.y + link.y) * 0.5 + (Math.random() - 0.5) * 14;

          ctx.strokeStyle = 'rgba(253, 224, 71, 0.42)';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(en.x, en.y);
          ctx.lineTo(midX, midY);
          ctx.lineTo(link.x, link.y);
          ctx.stroke();

          ctx.strokeStyle = '#fef9c3';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(en.x, en.y);
          ctx.lineTo(midX, midY);
          ctx.lineTo(link.x, link.y);
          ctx.stroke();
        }

        ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(link.x, link.y, ringR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(link.x, link.y, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
        ctx.stroke();

        ctx.font = '800 10px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#020617';
        ctx.fillText('FUSING', link.x + 1, link.y - ringR - 5);
        ctx.fillStyle = '#fde047';
        ctx.fillText('FUSING', link.x, link.y - ringR - 6);
      }

      // 13) Tesla Shock Mines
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

      // 14) High-Contrast Collectibles & Tactical Pickups
      for (let i = 0; i < gems.length; i++) {
        const g = gems[i];
        if (Math.abs(g.x - camX) > cullHalfW || Math.abs(g.y - camY) > cullHalfH) continue;

        if (g.kind === 'pickup') {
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

      // 14b) Custom Shop Thruster Trails (6 distinct styles, zero blur filters!)
      if (trailNodes.length > 0) {
        for (let i = 0; i < trailNodes.length; i++) {
          const tn = trailNodes[i];
          if (Math.abs(tn.x - camX) > cullHalfW || Math.abs(tn.y - camY) > cullHalfH) continue;
          const pct = clamp(tn.life / tn.maxLife, 0, 1);

          if (tn.style === 'sakura_cyber' && sprites.fx?.sakuraPetal) {
            const sp = sprites.fx.sakuraPetal;
            const drawS = tn.size * (0.7 + 0.5 * pct) * 2;
            ctx.save();
            ctx.globalAlpha = pct * 0.9;
            ctx.translate(tn.x, tn.y);
            ctx.rotate(tn.rot);
            ctx.drawImage(sp.canvas, -drawS * 0.5, -drawS * 0.5, drawS, drawS);
            ctx.restore();
          } else if (tn.style === 'stardust_galaxy' && sprites.fx?.starSpark) {
            const glow = sprites.getGlowDot(tn.color);
            const gS = tn.size * 3.2 * pct;
            ctx.globalAlpha = pct * 0.45;
            ctx.drawImage(glow.canvas, tn.x - gS * 0.5, tn.y - gS * 0.5, gS, gS);
            const sp = sprites.fx.starSpark;
            const drawS = tn.size * (0.65 + 0.55 * pct) * 2;
            ctx.save();
            ctx.globalAlpha = pct * 0.92;
            ctx.translate(tn.x, tn.y);
            ctx.rotate(tn.rot);
            ctx.drawImage(sp.canvas, -drawS * 0.5, -drawS * 0.5, drawS, drawS);
            ctx.restore();
          } else if (tn.style === 'void_lightning') {
            ctx.globalAlpha = pct * 0.85;
            ctx.strokeStyle = tn.color;
            ctx.lineWidth = tn.boosting ? 2.6 : 1.7;
            const len = tn.size * (tn.boosting ? 2.4 : 1.6);
            const jx = (Math.random() - 0.5) * 6;
            const jy = (Math.random() - 0.5) * 6;
            ctx.beginPath();
            ctx.moveTo(tn.x - Math.cos(tn.angle) * len, tn.y - Math.sin(tn.angle) * len);
            ctx.lineTo(tn.x + jx, tn.y + jy);
            ctx.lineTo(tn.x + Math.cos(tn.angle) * len * 0.5, tn.y + Math.sin(tn.angle) * len * 0.5);
            ctx.stroke();
          } else {
            // plasma_blue, inferno_flame, prismatic_hyper
            const r = tn.size * (0.45 + 0.65 * pct);
            const glow = sprites.getGlowDot(tn.color);
            const gS = r * 3.4;
            ctx.globalAlpha = pct * 0.48;
            ctx.drawImage(glow.canvas, tn.x - gS * 0.5, tn.y - gS * 0.5, gS, gS);
            ctx.globalAlpha = pct * 0.88;
            ctx.fillStyle = tn.color;
            ctx.beginPath();
            ctx.arc(tn.x, tn.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = tn.secondary;
            ctx.beginPath();
            ctx.arc(tn.x, tn.y, r * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }

      // 15) Orbital Sweep Laser Beams
      if (player.laserSweepLevel > 0 && !player._destroyed) {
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

      // 15b) Continuous Focused Plasma / Prismatic / Quantum Main Laser Beams
      if (activeLaserBeams.length > 0 && !player._destroyed) {
        ctx.lineCap = 'round';
        const shimmer = 0.85 + 0.15 * Math.sin(nowSec * 36);
        for (let i = 0; i < activeLaserBeams.length; i++) {
          const bm = activeLaserBeams[i];
          const w = bm.width * shimmer;
          const beamColor =
            bm.style === 'prismatic'
              ? RAINBOW_COLORS[(Math.floor(nowSec * 8) + i * 2) % RAINBOW_COLORS.length]
              : bm.color;

          // Outer glow halo stroke
          ctx.globalAlpha = 0.28;
          ctx.strokeStyle = bm.style === 'prismatic' ? '#fbbf24' : beamColor;
          ctx.lineWidth = w * 3.1;
          ctx.beginPath();
          ctx.moveTo(bm.x1, bm.y1);
          ctx.lineTo(bm.x2, bm.y2);
          ctx.stroke();

          // Vivid neon beam body
          ctx.globalAlpha = 0.92;
          ctx.strokeStyle = beamColor;
          ctx.lineWidth = w * 1.2;
          ctx.beginPath();
          ctx.moveTo(bm.x1, bm.y1);
          ctx.lineTo(bm.x2, bm.y2);
          ctx.stroke();

          // Blazing white inner plasma filament
          ctx.globalAlpha = 1;
          ctx.strokeStyle = bm.coreColor || '#ffffff';
          ctx.lineWidth = Math.max(1.8, w * 0.42);
          ctx.beginPath();
          ctx.moveTo(bm.x1, bm.y1);
          ctx.lineTo(bm.x2, bm.y2);
          ctx.stroke();

          // Impact point flare
          const impSp = sprites.getGlowDot(beamColor);
          const impS = 24 + 6 * shimmer;
          ctx.globalAlpha = 0.85;
          ctx.drawImage(impSp.canvas, bm.x2 - impS * 0.5, bm.y2 - impS * 0.5, impS, impS);
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(bm.x2, bm.y2, 3.6 * shimmer, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.lineCap = 'butt';
      }

      // 15c) Piercing Hyper-Rail Laser Lance Fading Trails
      if (railTrails.length > 0) {
        ctx.lineCap = 'round';
        for (let i = 0; i < railTrails.length; i++) {
          const rt = railTrails[i];
          const pct = clamp(rt.life / rt.maxLife, 0, 1);

          ctx.globalAlpha = pct * 0.3;
          ctx.strokeStyle = rt.color;
          ctx.lineWidth = rt.width * 3.0 * pct;
          ctx.beginPath();
          ctx.moveTo(rt.x1, rt.y1);
          ctx.lineTo(rt.x2, rt.y2);
          ctx.stroke();

          ctx.globalAlpha = pct * 0.9;
          ctx.strokeStyle = rt.color;
          ctx.lineWidth = rt.width * 1.15 * pct;
          ctx.beginPath();
          ctx.moveTo(rt.x1, rt.y1);
          ctx.lineTo(rt.x2, rt.y2);
          ctx.stroke();

          ctx.globalAlpha = pct;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1.4, rt.width * 0.45 * pct);
          ctx.beginPath();
          ctx.moveTo(rt.x1, rt.y1);
          ctx.lineTo(rt.x2, rt.y2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.lineCap = 'butt';
      }

      // 16) Player Bullets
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

      // 17) Enemy Bullets
      for (let i = 0; i < enemyBullets.length; i++) {
        const b = enemyBullets[i];
        if (Math.abs(b.x - camX) > cullHalfW || Math.abs(b.y - camY) > cullHalfH) continue;
        const sp = sprites.getEnemyBulletSprite(b.color || '#fb7185', b.radius || 5);
        ctx.drawImage(sp.canvas, b.x - sp.half, b.y - sp.half, sp.size, sp.size);
      }

      // 18) Enemies, Fused Super-Ships, AI-Evolved Species & Bosses
      for (let i = 0; i < enemies.length; i++) {
        const en = enemies[i];
        if (!en.isBoss) {
          const margin = (en.radius || 20) + 70;
          if (Math.abs(en.x - camX) > cullHalfW + margin || Math.abs(en.y - camY) > cullHalfH + margin) {
            continue;
          }
        }
        drawEnemy(ctx, en, nowSec);

        if (!en.isBoss && en.hp < en.maxHp) {
          const bw = en.radius * 2;
          ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
          ctx.fillRect(en.x - bw * 0.5, en.y - en.radius - 9, bw, 4);
          ctx.fillStyle = en.isFused ? '#fde047' : en.isAiEvolved ? '#c084fc' : '#fb7185';
          ctx.fillRect(en.x - bw * 0.5, en.y - en.radius - 9, bw * clamp(en.hp / en.maxHp, 0, 1), 4);
        }
      }

      // 18b) Animated Diamond Auto-Lock Reticles (Aero Viper & Chronos Sovereign!)
      if (lockedTargets.length > 0 && !player._destroyed) {
        const isVoid = player.weaponType === 'void_lance';
        const retColor = isVoid ? '#e879f9' : '#38bdf8';
        for (let i = 0; i < lockedTargets.length; i++) {
          const entry = lockedTargets[i];
          const en = entry.enemy;
          if (!en || en.hp <= 0) continue;
          if (Math.abs(en.x - camX) > cullHalfW + 40 || Math.abs(en.y - camY) > cullHalfH + 40) continue;

          const snap = 1 + Math.max(0, 0.45 - entry.lockTime * 3.5);
          const rad = (en.radius + 9) * snap + 1.5 * Math.sin(nowSec * 12 + i);

          ctx.save();
          ctx.translate(en.x, en.y);
          ctx.rotate(Math.PI * 0.25 + nowSec * 1.4);

          // Bold dark contrast diamond outline
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 4;
          ctx.strokeRect(-rad, -rad, rad * 2, rad * 2);

          // Crisp corner bracket diamond
          ctx.strokeStyle = retColor;
          ctx.lineWidth = 2.0;
          const b = rad * 0.45;
          ctx.beginPath();
          // Top-left
          ctx.moveTo(-rad, -rad + b); ctx.lineTo(-rad, -rad); ctx.lineTo(-rad + b, -rad);
          // Top-right
          ctx.moveTo(rad - b, -rad); ctx.lineTo(rad, -rad); ctx.lineTo(rad, -rad + b);
          // Bottom-right
          ctx.moveTo(rad, rad - b); ctx.lineTo(rad, rad); ctx.lineTo(rad - b, rad);
          // Bottom-left
          ctx.moveTo(-rad + b, rad); ctx.lineTo(-rad, rad); ctx.lineTo(-rad, rad - b);
          ctx.stroke();

          // Inner lock crosshair pips
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(-4, 0); ctx.lineTo(4, 0);
          ctx.moveTo(0, -4); ctx.lineTo(0, 4);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 19) Chain Lightning Arcs
      if (lightningArcs.length > 0) {
        for (let i = 0; i < lightningArcs.length; i++) {
          const arc = lightningArcs[i];
          const mx = (arc.x1 + arc.x2) * 0.5 + (Math.random() - 0.5) * 18;
          const my = (arc.y1 + arc.y2) * 0.5 + (Math.random() - 0.5) * 18;

          ctx.strokeStyle = arc.color || 'rgba(56, 189, 248, 0.45)';
          ctx.globalAlpha = 0.42;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(arc.x1, arc.y1);
          ctx.lineTo(mx, my);
          ctx.lineTo(arc.x2, arc.y2);
          ctx.stroke();

          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(arc.x1, arc.y1);
          ctx.lineTo(mx, my);
          ctx.lineTo(arc.x2, arc.y2);
          ctx.stroke();
        }
      }

      // 20) Phantom Dash Decoy
      if (activeDecoy) {
        const ringPct = (nowSec * 1.4) % 1;
        ctx.globalAlpha = (1 - ringPct) * 0.6;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(activeDecoy.x, activeDecoy.y, 18 + ringPct * 48, 0, Math.PI * 2);
        ctx.stroke();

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

      // 21) Orbital Saw Drones
      if (player.droneCount > 0 && !player._destroyed) {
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

      // 21b) Built-In Healer Drone / Shop Medic Pod + Emerald Heal/Zap Beam
      if (player.hasHealerDrone && !player._destroyed) {
        const hx = player.healerDroneX;
        const hy = player.healerDroneY;
        if (healerBeam) {
          const pct = clamp(healerBeam.timer / healerBeam.maxTimer, 0, 1);
          const tx = healerBeam.kind === 'heal' ? player.x : healerBeam.x2;
          const ty = healerBeam.kind === 'heal' ? player.y : healerBeam.y2;
          ctx.lineCap = 'round';
          ctx.globalAlpha = pct * 0.42;
          ctx.strokeStyle = healerBeam.color;
          ctx.lineWidth = healerBeam.kind === 'heal' ? 9 : 6;
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(tx, ty);
          ctx.stroke();

          ctx.globalAlpha = pct * 0.95;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = healerBeam.kind === 'heal' ? 2.6 : 2.0;
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.lineCap = 'butt';
        }
        const hSp = sprites.healerDrone || sprites.collectibles.repair;
        const bob = Math.sin(nowSec * 5.2) * 2.2;
        ctx.save();
        ctx.translate(hx, hy + bob);
        ctx.drawImage(hSp.canvas, -hSp.half, -hSp.half, hSp.size, hSp.size);
        ctx.restore();
      }

      // 22) Autonomous Wingmen Mini-Jets
      if (!player._destroyed) {
        for (let i = 0; i < wingmen.length; i++) {
          const wm = wingmen[i];
          ctx.save();
          ctx.translate(wm.x, wm.y);
          ctx.rotate(wm.angle);
          drawShipDetailed(ctx, player.spec.id, playerCustom, nowSec, 9.5, {});
          ctx.restore();
        }
      }

      // 23) Dash / Nitro Afterimages & Warp Blink Ghosts
      if (!player._destroyed) {
        for (let i = 0; i < warpGhosts.length; i++) {
          const wg = warpGhosts[i];
          ctx.save();
          ctx.globalAlpha = clamp(wg.life / wg.maxLife, 0, 1) * 0.52;
          ctx.translate(wg.x, wg.y);
          ctx.rotate(wg.angle);
          drawShipDetailed(
            ctx,
            player.spec.id,
            {
              wingStyle: playerCustom.wingStyle,
              colors: { hull: '#34d399', wings: '#22d3ee', cockpit: '#ecfdf5', glow: '#6ee7b7' }
            },
            nowSec,
            player.radius,
            {}
          );
          ctx.restore();
        }

        for (let i = 0; i < player.afterimages.length; i++) {
          const img = player.afterimages[i];
          ctx.save();
          ctx.globalAlpha = Math.max(0, img.alpha) * 0.42;
          ctx.translate(img.x, img.y);
          ctx.rotate(img.angle);
          drawShipDetailed(ctx, player.spec.id, playerCustom, nowSec, player.radius, {});
          ctx.restore();
        }
      }

      // 24) Dark Smoke Clouds (drawn beneath player/fireballs for depth)
      if (sprites.fx) {
        for (let i = 0; i < explosionPuffs.length; i++) {
          const f = explosionPuffs[i];
          if (f.kind !== 'smoke') continue;
          if (Math.abs(f.x - camX) > cullHalfW || Math.abs(f.y - camY) > cullHalfH) continue;
          const t = 1 - clamp(f.life / f.maxLife, 0, 1);
          const rad = f.r0 + (f.r1 - f.r0) * t;
          const sp = sprites.fx.smokePuffs[f.variant % sprites.fx.smokePuffs.length];
          ctx.save();
          ctx.globalAlpha = f.alpha * (1 - t);
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.drawImage(sp.canvas, -rad, -rad, rad * 2, rad * 2);
          ctx.restore();
        }
      }

      // 25) Player Ship (detailed metallic-neon craft + nitroActive + sovereignAura + phase DR!)
      if (!player._destroyed) {
        const glowCol =
          player.sovereignAura
            ? '#fbbf24'
            : frenzyTimer > 0
              ? '#f97316'
              : player.nitroActive
                ? '#fde047'
                : playerCustom.colors.glow;
        const shipGlow = sprites.getGlowDot(glowCol);
        ctx.globalAlpha = player.sovereignAura ? 0.5 : frenzyTimer > 0 || player.nitroActive ? 0.48 : 0.28;
        ctx.drawImage(shipGlow.canvas, player.x - 34, player.y - 34, 68, 68);
        ctx.globalAlpha = 1;

        // Subtle golden command ring for Overlord's Crown relic
        if (player.overlordCrown && !player.sovereignAura) {
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.42)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(player.x, player.y, player.radius + 11, nowSec * 1.4, nowSec * 1.4 + Math.PI * 1.5);
          ctx.stroke();
        }

        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.rotate(player.angle);
        if (player.invuln > 0 && Math.floor(nowSec * 20) % 2 === 0) {
          ctx.globalAlpha = 0.55;
        } else if (player.phaseNitroActive) {
          ctx.globalAlpha = 0.58 + 0.14 * Math.sin(nowSec * 24);
        }
        drawShipDetailed(ctx, player.spec.id, playerCustom, nowSec, player.radius, {
          hitFlash: player.hitFlash > 0,
          hasShield: player.shieldHp > 0,
          dashing: player.dashActive > 0 || player.nitroActive,
          nitroActive: Boolean(player.nitroActive),
          sovereignAura: Boolean(player.sovereignAura),
          boost: frenzyTimer > 0 || player.nitroActive,
          muzzleFlash: player.muzzleFlash,
          hpRatio: clamp(player.hp / Math.max(1, player.maxHp), 0, 1)
        });
        ctx.restore();
      }

      // 26) Tumbling Metallic Hull & Rock Debris Shards
      for (let i = 0; i < debrisShards.length; i++) {
        const d = debrisShards[i];
        if (Math.abs(d.x - camX) > cullHalfW || Math.abs(d.y - camY) > cullHalfH) continue;
        ctx.save();
        ctx.globalAlpha = clamp(d.life / d.maxLife, 0, 1);
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        ctx.fillStyle = '#020617';
        ctx.fillRect(-d.w * 0.5 - 0.8, -d.h * 0.5 - 0.8, d.w + 1.6, d.h + 1.6);
        ctx.fillStyle = d.color;
        ctx.fillRect(-d.w * 0.5, -d.h * 0.5, d.w, d.h);
        ctx.restore();
      }

      // 27) Fiery Fireball Puffs, Ember Sparks & Thermal White Flash Cores
      if (sprites.fx) {
        for (let i = 0; i < explosionPuffs.length; i++) {
          const f = explosionPuffs[i];
          if (f.kind === 'smoke') continue;
          if (Math.abs(f.x - camX) > cullHalfW || Math.abs(f.y - camY) > cullHalfH) continue;
          const t = 1 - clamp(f.life / f.maxLife, 0, 1);
          const rad = f.r0 + (f.r1 - f.r0) * t;
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          if (f.kind === 'fire') {
            const sp = sprites.fx.fireballPuffs[f.variant % sprites.fx.fireballPuffs.length];
            ctx.globalAlpha = f.alpha * Math.pow(1 - t, 0.75);
            ctx.drawImage(sp.canvas, -rad, -rad, rad * 2, rad * 2);
          } else if (f.kind === 'flash') {
            const sp = sprites.fx.thermalFlash;
            ctx.globalAlpha = f.alpha * (1 - t);
            ctx.drawImage(sp.canvas, -rad, -rad, rad * 2, rad * 2);
          } else if (f.kind === 'ember') {
            const sp = sprites.fx.emberSpark;
            ctx.globalAlpha = f.alpha * (1 - t);
            ctx.drawImage(sp.canvas, -rad, -rad * 0.5, rad * 2, rad);
          }
          ctx.restore();
        }
      }

      // 28) Crisp Sparks & Engine Trail Particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (Math.abs(p.x - camX) > cullHalfW || Math.abs(p.y - camY) > cullHalfH) continue;
        ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.fillStyle = p.color;
        const d = p.r * 2;
        ctx.fillRect(p.x - p.r, p.y - p.r, d, d);
      }
      ctx.globalAlpha = 1;

      // 29) Floating Damage & Pickup Numbers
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

    // === SCREEN SPACE OVERLAYS ===
    // 30) Off-Screen Directional Edge Indicators (Active Boss & Nearest Supply Vault)
    if (player && state === 'playing') {
      if (activeBoss && activeBoss.hp > 0) {
        drawOffScreenIndicator(activeBoss.x, activeBoss.y, camX, camY, '#fb7185', 'BOSS', nowSec);
      }
      if (nearestVault && !nearestVault.captured) {
        drawOffScreenIndicator(nearestVault.x, nearestVault.y, camX, camY, '#fde047', 'VAULT', nowSec);
      }
    }

    // 31) Floating Virtual Joystick Overlay (touch / mouse drag)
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
     14. UNCAPPED NATIVE-HZ RAF LOOP + AUTO-QUALITY GOVERNOR
     ========================================================= */
  function loop(ts) {
    if (destroyed) return;
    const rawMs = Math.max(1, ts - lastTs);
    lastTs = ts;
    const dt = Math.min(0.05, rawMs * 0.001);

    // Uncapped smooth FPS & frame-time EMA (supports 60/90/120/144Hz natively!)
    if (rawMs < 250) {
      avgFrameMs = avgFrameMs * 0.92 + rawMs * 0.08;
      smoothFps = smoothFps * 0.88 + (1000 / rawMs) * 0.12;

      // Auto-quality governor: ONLY enable lowFxMode if avg frame time > 18ms
      if (qualityMode === 'auto' && state === 'playing') {
        if (!lowFxMode && avgFrameMs > 18) {
          slowFrameStreak += 1;
          fastFrameStreak = 0;
          if (slowFrameStreak >= 48) {
            lowFxMode = true;
            slowFrameStreak = 0;
            resize();
          }
        } else if (lowFxMode && avgFrameMs < 13.5) {
          fastFrameStreak += 1;
          slowFrameStreak = 0;
          if (fastFrameStreak >= 120) {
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
    } else if (state === 'selfdestruct') {
      updateSelfDestruct(dt);
    }
    render(ts * 0.001);
    rafId = requestAnimationFrame(loop);
  }

  /* =========================================================
     15. UNIFIED INPUT LISTENERS (Pointer Joystick + Keyboard)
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
        if (!e.repeat) setAbilityHeld(true);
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
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      setAbilityHeld(false);
    }
  }

  function onWindowBlur() {
    clearJoystick();
    clearAbilityHold();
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
  window.addEventListener('blur', onWindowBlur);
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
      pendingCredits: getPendingCredits(),
      timeSurvived: gameTime,
      bossesDefeated: bossesDefeatedThisRun,
      hp: player?.hp || 0,
      maxHp: player?.maxHp || 0,
      shieldHp: player?.shieldHp || 0,
      shieldMax: player?.shieldMax || 0,
      x: player?.x || 0,
      y: player?.y || 0,
      ability: buildAbilityHud(),
      revivesLeft: player?.revivesLeft || 0,
      perkCounts: computePerkCounts(player),
      sector: { ...currentSectorInfo },
      perks: player ? { ...player.perks } : {},
      quality: qualityMode,
      showFps,
      autoPickPerks,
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
    window.removeEventListener('blur', onWindowBlur);
    window.removeEventListener('resize', onResize);
  }

  return {
    startRun,
    pause,
    resume,
    stopToMenu,
    selfDestruct,
    getPendingCredits,
    triggerDash,
    setAbilityHeld,
    applyPerk,
    setQuality,
    setShowFps,
    setAutoPickPerks,
    getState,
    getRunSnapshot,
    rerollPerks,
    resize,
    destroy
  };
}
