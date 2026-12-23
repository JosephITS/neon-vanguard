// Neon Vanguard v4 — UI Controller, Mega Shop, Compact 1-Row Perk Strip, Hold-to-Nitro Ring & Wild RNG Drafts

import {
  SHIPS,
  WING_STYLES,
  COLOR_PRESETS,
  COLOR_SWATCHES,
  getShipCustomization,
  drawShipDetailed
} from './ships.js';
import {
  SHOP_UPGRADES,
  SHOP_RELICS,
  SHOP_COSMETICS,
  SHOP_MYTHIC_SHIPS,
  MAX_EQUIPPED_RELICS,
  normalizeShopSave,
  getUpgradeCost,
  isWingUnlocked,
  getUnlockedExoticPresets,
  computeShopBonuses,
  formatCredits,
  getTrailConfig
} from './shop.js';
import { PERKS, getPerkById } from './perks.js';
import { SFX } from './audio.js';
import { createGameEngine } from './engine.js';

const SAVE_KEY = 'neon_vanguard_save_v1';
const VALID_QUALITIES = new Set(['auto', 'high', 'performance']);
const VALID_SHOP_CATS = new Set(['upgrades', 'relics', 'cosmetics', 'mythics']);
const VALID_DRAFT_THEMES = ['standard', 'ai', 'ai_jackpot', 'epic', 'cursed', 'chaos'];
const RING_CIRC = 2 * Math.PI * 36; // Matches r="36" on #dashRingFill

const PERK_BY_ID = new Map(PERKS.map((p) => [p.id, p]));
const SHIP_BY_ID = new Map(SHIPS.map((s) => [s.id, s]));
const WING_BY_ID = new Map(WING_STYLES.map((w) => [w.id, w]));

/* =========================================================
   1. BACKWARDS-COMPATIBLE LOCAL PERSISTENCE (WITH V4 SHOP)
   ========================================================= */
function defaultSave() {
  return normalizeShopSave({
    pilotName: 'ACE-01',
    credits: 0,
    unlockedShips: ['star_dart'],
    selectedShip: 'star_dart',
    muted: false,
    shipCustomizations: {},
    quality: 'auto',
    showFps: false,
    autoPickPerks: false,
    stats: {
      bestScore: 0,
      bestWave: 0,
      bestLevel: 1,
      totalKills: 0,
      bossesDefeated: 0,
      runs: 0
    },
    leaderboard: []
  });
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    const base = defaultSave();
    const unlocked = Array.isArray(parsed.unlockedShips) && parsed.unlockedShips.length
      ? Array.from(new Set(['star_dart', ...parsed.unlockedShips.filter((id) => SHIP_BY_ID.has(id))]))
      : ['star_dart'];
    const selectedShip = unlocked.includes(parsed.selectedShip) ? parsed.selectedShip : 'star_dart';
    const quality = VALID_QUALITIES.has(parsed.quality) ? parsed.quality : 'auto';
    const customMap =
      parsed.shipCustomizations && typeof parsed.shipCustomizations === 'object' && !Array.isArray(parsed.shipCustomizations)
        ? parsed.shipCustomizations
        : {};

    return normalizeShopSave({
      ...base,
      ...parsed,
      credits: Math.max(0, Math.floor(Number(parsed.credits) || 0)),
      unlockedShips: unlocked,
      selectedShip,
      quality,
      showFps: Boolean(parsed.showFps),
      autoPickPerks: Boolean(parsed.autoPickPerks),
      shipCustomizations: customMap,
      stats: { ...base.stats, ...(parsed.stats || {}) },
      leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard.slice(0, 10) : []
    });
  } catch {
    return defaultSave();
  }
}

let saveData = loadSave();

function persistSave() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
  } catch {
    // Ignore storage quota or private-mode errors cleanly
  }
}

/* =========================================================
   2. DOM REFERENCES
   ========================================================= */
const el = {
  canvas: document.getElementById('gameCanvas'),

  // HUD
  hud: document.getElementById('hud'),
  xpFill: document.getElementById('xpFill'),
  xpLabel: document.getElementById('xpLabel'),
  hpText: document.getElementById('hpText'),
  hpFill: document.getElementById('hpFill'),
  shieldPill: document.getElementById('shieldPill'),
  shieldText: document.getElementById('shieldText'),
  shieldFill: document.getElementById('shieldFill'),
  waveText: document.getElementById('waveText'),
  scoreText: document.getElementById('scoreText'),
  revivePill: document.getElementById('revivePill'),
  reviveText: document.getElementById('reviveText'),
  comboPill: document.getElementById('comboPill'),
  comboText: document.getElementById('comboText'),
  buffPill: document.getElementById('buffPill'),
  sectorPill: document.getElementById('sectorPill'),
  sectorText: document.getElementById('sectorText'),
  sectorBonus: document.getElementById('sectorBonus'),
  fpsPill: document.getElementById('fpsPill'),
  bossBar: document.getElementById('bossBar'),
  bossName: document.getElementById('bossName'),
  bossHpText: document.getElementById('bossHpText'),
  bossFill: document.getElementById('bossFill'),
  perkStrip: document.getElementById('perkStrip'),
  dashBtn: document.getElementById('dashBtn'),
  dashRingFill: document.getElementById('dashRingFill'),
  dashLabel: document.getElementById('dashLabel'),
  dashSub: document.getElementById('dashSub'),
  banner: document.getElementById('banner'),
  muteBtn: document.getElementById('muteBtn'),
  pauseBtn: document.getElementById('pauseBtn'),

  // Main Menu / Hangar
  menuOverlay: document.getElementById('menuOverlay'),
  pilotName: document.getElementById('pilotName'),
  pilotSovereignBadge: document.getElementById('pilotSovereignBadge'),
  creditsDisplay: document.getElementById('creditsDisplay'),
  menuMuteBtn: document.getElementById('menuMuteBtn'),
  shipGrid: document.getElementById('shipGrid'),
  launchBtn: document.getElementById('launchBtn'),

  // Craft Customizer
  selectedCraftName: document.getElementById('selectedCraftName'),
  customizeToggleBtn: document.getElementById('customizeToggleBtn'),
  customizerPanel: document.getElementById('customizerPanel'),
  customizerCanvas: document.getElementById('customizerCanvas'),
  customizerCraftTitle: document.getElementById('customizerCraftTitle'),
  customizerWingDesc: document.getElementById('customizerWingDesc'),
  customizerTrailBtn: document.getElementById('customizerTrailBtn'),
  activeWingName: document.getElementById('activeWingName'),
  activeZoneLabel: document.getElementById('activeZoneLabel'),
  resetCustomBtn: document.getElementById('resetCustomBtn'),
  wingStyleGrid: document.getElementById('wingStyleGrid'),
  colorZoneTabs: document.getElementById('colorZoneTabs'),
  colorSwatchGrid: document.getElementById('colorSwatchGrid'),
  customColorPicker: document.getElementById('customColorPicker'),
  customColorHex: document.getElementById('customColorHex'),
  paintPresetGrid: document.getElementById('paintPresetGrid'),

  // Mega Shop
  shopCreditsDisplay: document.getElementById('shopCreditsDisplay'),
  shopRelicBadge: document.getElementById('shopRelicBadge'),
  shopTrailBadge: document.getElementById('shopTrailBadge'),
  shopRelicTabCount: document.getElementById('shopRelicTabCount'),
  shopSubTabs: document.getElementById('shopSubTabs'),
  shopGrid: document.getElementById('shopGrid'),

  // Records
  statBestScore: document.getElementById('statBestScore'),
  statBestWave: document.getElementById('statBestWave'),
  statTotalKills: document.getElementById('statTotalKills'),
  statShips: document.getElementById('statShips'),
  lbList: document.getElementById('lbList'),
  resetSaveBtn: document.getElementById('resetSaveBtn'),

  // Perk Draft
  perkOverlay: document.getElementById('perkOverlay'),
  perkModalPanel: document.getElementById('perkModalPanel'),
  draftBadge: document.getElementById('draftBadge'),
  levelUpTitle: document.getElementById('levelUpTitle'),
  perkCards: document.getElementById('perkCards'),
  rerollBtn: document.getElementById('rerollBtn'),

  // Pause
  pauseOverlay: document.getElementById('pauseOverlay'),
  pauseSummary: document.getElementById('pauseSummary'),
  pauseBuildToggleBtn: document.getElementById('pauseBuildToggleBtn'),
  pauseBuildTitle: document.getElementById('pauseBuildTitle'),
  pauseBuildChevron: document.getElementById('pauseBuildChevron'),
  pauseBuildDrawer: document.getElementById('pauseBuildDrawer'),
  pauseBuildList: document.getElementById('pauseBuildList'),
  resumeBtn: document.getElementById('resumeBtn'),
  selfDestructBtn: document.getElementById('selfDestructBtn'),
  restartFromPauseBtn: document.getElementById('restartFromPauseBtn'),
  quitToMenuBtn: document.getElementById('quitToMenuBtn'),

  // Game Over
  gameOverOverlay: document.getElementById('gameOverOverlay'),
  goShipLine: document.getElementById('goShipLine'),
  goUnlockBanner: document.getElementById('goUnlockBanner'),
  goScore: document.getElementById('goScore'),
  goCredits: document.getElementById('goCredits'),
  goWaveLvl: document.getElementById('goWaveLvl'),
  goKills: document.getElementById('goKills'),
  playAgainBtn: document.getElementById('playAgainBtn'),
  goHangarBtn: document.getElementById('goHangarBtn')
};

const qualityBtns = Array.from(document.querySelectorAll('.quality-btn'));
const showFpsToggles = Array.from(document.querySelectorAll('.show-fps-toggle'));
const autoPickToggles = Array.from(document.querySelectorAll('.auto-pick-toggle'));
const menuTabBtns = Array.from(document.querySelectorAll('.tab-btn'));
const menuTabPanes = Array.from(document.querySelectorAll('.tab-pane'));

/* =========================================================
   3. UTILITY HELPERS & AUDIO INIT
   ========================================================= */
function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[m]));
}

function normalizeHex(hex) {
  if (typeof hex !== 'string') return '#38bdf8';
  const trimmed = hex.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(trimmed)) return trimmed;
  if (/^#[0-9a-f]{3}$/.test(trimmed)) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`;
  }
  return '#38bdf8';
}

function playShopBuySfx() {
  if (typeof SFX.shopBuy === 'function') SFX.shopBuy();
  else SFX.unlock();
}

function playJackpotSfx() {
  if (typeof SFX.jackpotDraft === 'function') SFX.jackpotDraft();
  else SFX.levelUp();
}

SFX.init(saveData.muted);

function updateMuteIcons() {
  const icon = saveData.muted ? '🔇' : '🔊';
  el.muteBtn.textContent = icon;
  el.menuMuteBtn.textContent = icon;
}

function toggleMute() {
  saveData.muted = !saveData.muted;
  SFX.setMuted(saveData.muted);
  if (!saveData.muted) {
    SFX.unlockAudio();
    SFX.uiClick();
  }
  persistSave();
  updateMuteIcons();
}

el.muteBtn.addEventListener('click', toggleMute);
el.menuMuteBtn.addEventListener('click', toggleMute);
updateMuteIcons();

function syncHeaderMeta() {
  const exactCredits = saveData.credits.toLocaleString();
  el.creditsDisplay.textContent = exactCredits;
  if (el.shopCreditsDisplay) el.shopCreditsDisplay.textContent = exactCredits;

  const bonuses = computeShopBonuses(saveData);
  if (el.pilotSovereignBadge) {
    el.pilotSovereignBadge.style.display = bonuses.sovereignAura ? 'inline-flex' : 'none';
  }
}

/* =========================================================
   4. BANNER TOAST MANAGER (Flex-Flow, ZERO HUD Overlap)
   ========================================================= */
let bannerTimeout = null;

function showBanner(text, variant = 'normal') {
  el.banner.textContent = text;
  el.banner.classList.remove('boss', 'pickup', 'tactical');
  if (variant === 'boss') el.banner.classList.add('boss');
  else if (variant === 'pickup' || variant === 'tactical') el.banner.classList.add('pickup');
  el.banner.classList.add('show');

  if (bannerTimeout !== null) clearTimeout(bannerTimeout);
  const durationMs = variant === 'boss' ? 3000 : 2100;
  bannerTimeout = setTimeout(() => {
    el.banner.classList.remove('show');
    bannerTimeout = null;
  }, durationMs);
}

/* =========================================================
   5. GPU-ACCELERATED HUD UPDATES (scaleX + SVG Nitro/Ability Ring)
   ========================================================= */
let lastXpText = '';
let lastHpText = '';
let lastShieldText = '';
let lastShieldVisible = false;
let lastWaveText = '';
let lastScoreText = '';
let lastReviveCount = -1;
let lastComboText = '';
let lastComboVisible = false;
let lastBuffText = '';
let lastBuffVisible = false;
let lastSectorText = '';
let lastSectorBonusText = '';
let lastSectorBonusVisible = false;
let lastFpsText = '';
let lastFpsTier = '';
let lastFpsVisible = false;
let lastBossVisible = false;
let lastBossName = '';
let lastBossPct = '';

// Dynamic Nitro / Ability button state
let activeAbilityIsNitro = true;
let lastAbilityLabel = '';
let lastAbilitySub = '';
let lastAbilityModeClass = '';
let lastAbilityBurning = false;
let lastAbilityCooling = false;
let lastRingOffset = '';

// Cache metadata for dynamically synthesized AI perks + active run perks map
const aiPerkMeta = new Map();
let lastRunPerksMap = {};
let pauseBuildOpen = false;

function cachePerkMeta(pk) {
  if (!pk || !pk.id) return;
  if (pk.isAiGenerated || !PERK_BY_ID.has(pk.id)) {
    const isCursed = Boolean(pk.isCursed || pk.rarity === 'cursed');
    aiPerkMeta.set(pk.id, {
      id: pk.id,
      name: pk.name || 'AI Mod',
      icon: pk.icon || '✦',
      isCursed,
      isAiGenerated: Boolean(pk.isAiGenerated),
      aiTag: pk.aiTag || (isCursed ? '✦ AI MUTATION' : '✦ AI SYNTH')
    });
  }
}

function getAbilityClassForMode(mode, label) {
  const m = String(mode || '').toLowerCase();
  const l = String(label || '').toUpperCase();
  if (m.includes('solar') || l === 'SOLAR') return 'ability-solar';
  if (m.includes('chrono') || l === 'CHRONO') return 'ability-chrono';
  if (m.includes('warp') || l === 'WARP') return 'ability-warp';
  if (m.includes('emp') || m.includes('pulse') || l === 'PULSE') return 'ability-pulse';
  if (m.includes('nova') || m.includes('surge') || l === 'SURGE') return 'ability-surge';
  return '';
}

function applyAbilityButtonState(ability, fallbackDashTimer = 0) {
  const isNitro = ability ? Boolean(ability.isNitro) : activeAbilityIsNitro;
  activeAbilityIsNitro = isNitro;

  const label = ability?.label || (isNitro ? 'NITRO' : 'DASH');
  const modeClass = getAbilityClassForMode(ability?.mode, label);

  if (label !== lastAbilityLabel) {
    el.dashLabel.textContent = label;
    lastAbilityLabel = label;
  }

  el.dashBtn.classList.toggle('is-nitro', isNitro);

  if (modeClass !== lastAbilityModeClass) {
    el.dashBtn.classList.remove(
      'ability-solar',
      'ability-chrono',
      'ability-warp',
      'ability-pulse',
      'ability-surge'
    );
    if (modeClass) el.dashBtn.classList.add(modeClass);
    lastAbilityModeClass = modeClass;
  }

  let ringRatio = 1;
  let subText = 'READY';
  let burning = false;
  let cooling = false;

  if (isNitro) {
    const maxFuel = Math.max(1, Number(ability?.maxFuel) || 100);
    const fuel = Math.max(0, Math.min(maxFuel, Number(ability?.fuel ?? maxFuel)));
    ringRatio = clamp01(fuel / maxFuel);
    burning = Boolean(ability?.active);
    cooling = fuel < 2 && !burning;
    subText = `${Math.round(ringRatio * 100)}%`;
  } else {
    const cd = Math.max(0, Number(ability?.cd ?? fallbackDashTimer) || 0);
    const maxCd = Math.max(0.1, Number(ability?.maxCd) || 2.8);
    cooling = cd > 0.01;
    ringRatio = cooling ? clamp01(1 - cd / maxCd) : 1;
    subText = cooling ? `${cd.toFixed(1)}s` : 'READY';
  }

  if (burning !== lastAbilityBurning) {
    el.dashBtn.classList.toggle('burning', burning);
    lastAbilityBurning = burning;
  }
  if (cooling !== lastAbilityCooling) {
    el.dashBtn.classList.toggle('cooling', cooling);
    lastAbilityCooling = cooling;
  }
  if (subText !== lastAbilitySub) {
    el.dashSub.textContent = subText;
    lastAbilitySub = subText;
  }

  const nextOffset = (RING_CIRC * (1 - ringRatio)).toFixed(2);
  if (nextOffset !== lastRingOffset && el.dashRingFill) {
    el.dashRingFill.style.strokeDashoffset = nextOffset;
    lastRingOffset = nextOffset;
  }
}

function handleHudUpdate(data) {
  if (!data) return;

  // XP bar (scaleX)
  const xpRatio = clamp01(data.xpRatio ?? (data.xpNeeded ? data.xp / data.xpNeeded : 0));
  el.xpFill.style.transform = `scaleX(${xpRatio.toFixed(4)})`;
  const nextXpText = `LVL ${data.level} • ${data.xp} / ${data.xpNeeded} XP`;
  if (nextXpText !== lastXpText) {
    el.xpLabel.textContent = nextXpText;
    lastXpText = nextXpText;
  }

  // Hull HP bar (scaleX)
  const hpRatio = clamp01(data.hpRatio ?? (data.maxHp ? data.hp / data.maxHp : 0));
  el.hpFill.style.transform = `scaleX(${hpRatio.toFixed(4)})`;
  const nextHpText = `${Math.ceil(data.hp)} / ${Math.ceil(data.maxHp)}`;
  if (nextHpText !== lastHpText) {
    el.hpText.textContent = nextHpText;
    lastHpText = nextHpText;
  }

  // Aegis Energy Shield bar
  const hasShield = (data.shieldMax || 0) > 0;
  if (hasShield !== lastShieldVisible) {
    el.shieldPill.style.display = hasShield ? 'inline-flex' : 'none';
    lastShieldVisible = hasShield;
  }
  if (hasShield) {
    const shRatio =
      data.shieldHp > 0
        ? clamp01(data.shieldRatio ?? data.shieldHp / data.shieldMax)
        : clamp01(data.shieldRechargeRatio || 0);
    el.shieldFill.style.transform = `scaleX(${shRatio.toFixed(4)})`;
    const nextShText =
      data.shieldHp > 0
        ? `${Math.ceil(data.shieldHp)} / ${Math.ceil(data.shieldMax)}`
        : data.shieldRecharging
          ? 'RECH'
          : `0 / ${Math.ceil(data.shieldMax)}`;
    if (nextShText !== lastShieldText) {
      el.shieldText.textContent = nextShText;
      lastShieldText = nextShText;
    }
  }

  // Wave & Score
  const nextWave = String(data.wave);
  if (nextWave !== lastWaveText) {
    el.waveText.textContent = nextWave;
    lastWaveText = nextWave;
  }
  const nextScore = (data.score || 0).toLocaleString();
  if (nextScore !== lastScoreText) {
    el.scoreText.textContent = nextScore;
    lastScoreText = nextScore;
  }

  // Second Wind Revive Badge (♥ ×N)
  const revivesLeft = Math.max(0, Math.floor(Number(data.revivesLeft) || 0));
  if (revivesLeft !== lastReviveCount) {
    el.revivePill.style.display = revivesLeft > 0 ? 'inline-flex' : 'none';
    if (revivesLeft > 0) el.reviveText.textContent = String(revivesLeft);
    lastReviveCount = revivesLeft;
  }

  // Combo pill
  const showCombo = (data.combo || 0) >= 4;
  if (showCombo !== lastComboVisible) {
    el.comboPill.style.display = showCombo ? 'inline-flex' : 'none';
    lastComboVisible = showCombo;
  }
  if (showCombo) {
    const mult = data.comboMult || Math.min(5, 1 + Math.floor(data.combo / 8));
    const nextCombo = `${mult} (${data.combo})`;
    if (nextCombo !== lastComboText) {
      el.comboText.textContent = nextCombo;
      lastComboText = nextCombo;
    }
  }

  // Active tactical buff pill
  const buffs = Array.isArray(data.activeBuffs) ? data.activeBuffs : [];
  const showBuff = buffs.length > 0;
  if (showBuff !== lastBuffVisible) {
    el.buffPill.style.display = showBuff ? 'inline-flex' : 'none';
    lastBuffVisible = showBuff;
  }
  if (showBuff) {
    const buffStr = buffs
      .map((b) => `${b.icon || '⚡'} ${b.label || b.name || 'BUFF'} ${Number(b.remaining || 0).toFixed(1)}s`)
      .join(' • ');
    if (buffStr !== lastBuffText) {
      el.buffPill.textContent = buffStr;
      lastBuffText = buffStr;
    }
  }

  // Open-World Sector telemetry pill
  if (data.sector) {
    const sx = Number.isFinite(data.sector.sx) ? data.sector.sx : 0;
    const sy = Number.isFinite(data.sector.sy) ? data.sector.sy : 0;
    const biome = String(data.sector.biomeName || 'OBSIDIAN VOID').toUpperCase();
    const nextSectorText = `SEC ${sx},${sy} • ${biome}`;
    if (nextSectorText !== lastSectorText) {
      el.sectorText.textContent = nextSectorText;
      lastSectorText = nextSectorText;
    }

    const distBonus = Number(data.sector.distBonus || 1);
    const showBonus = distBonus > 1.05;
    if (showBonus !== lastSectorBonusVisible) {
      el.sectorBonus.style.display = showBonus ? 'inline-flex' : 'none';
      lastSectorBonusVisible = showBonus;
    }
    if (showBonus) {
      const nextBonusText = `×${distBonus.toFixed(1)} ✦`;
      if (nextBonusText !== lastSectorBonusText) {
        el.sectorBonus.textContent = nextBonusText;
        lastSectorBonusText = nextBonusText;
      }
    }
  }

  // Optional uncapped FPS pill
  const fpsVisible = Boolean(saveData.showFps);
  if (fpsVisible !== lastFpsVisible) {
    el.fpsPill.style.display = fpsVisible ? 'inline-flex' : 'none';
    lastFpsVisible = fpsVisible;
  }
  if (fpsVisible) {
    const fpsVal = Math.max(0, Math.round(data.fps || 60));
    const fpsText = `${fpsVal} FPS`;
    if (fpsText !== lastFpsText) {
      el.fpsPill.textContent = fpsText;
      lastFpsText = fpsText;
    }
    const fpsTier = fpsVal >= 90 ? 'fps-high' : fpsVal >= 55 ? 'fps-mid' : 'fps-low';
    if (fpsTier !== lastFpsTier) {
      el.fpsPill.classList.remove('fps-high', 'fps-mid', 'fps-low');
      el.fpsPill.classList.add(fpsTier);
      lastFpsTier = fpsTier;
    }
  }

  // Boss HP bar (scaleX)
  const boss = data.boss;
  const bossActive = Boolean(boss && boss.hp > 0);
  if (bossActive !== lastBossVisible) {
    el.bossBar.classList.toggle('active', bossActive);
    lastBossVisible = bossActive;
  }
  if (bossActive) {
    const bRatio = clamp01(boss.ratio ?? (boss.maxHp ? boss.hp / boss.maxHp : 0));
    el.bossFill.style.transform = `scaleX(${bRatio.toFixed(4)})`;
    const phaseTag = boss.phase && boss.phase > 1 ? ` • PH.${boss.phase}` : '';
    const nextBossName = `${boss.name || 'BOSS'}${phaseTag}`;
    if (nextBossName !== lastBossName) {
      el.bossName.textContent = nextBossName;
      lastBossName = nextBossName;
    }
    const nextBossPct = `${Math.ceil(bRatio * 100)}%`;
    if (nextBossPct !== lastBossPct) {
      el.bossHpText.textContent = nextBossPct;
      lastBossPct = nextBossPct;
    }
  }

  // Dynamic Hold-to-Nitro / Active Ability ring & status
  applyAbilityButtonState(data.ability, data.dashTimer || 0);
}

/* =========================================================
   5B. COMPACT 1-ROW PERK STRIP + PAUSE BUILD INSPECTOR
   ========================================================= */
function resolvePerkEntry(id, lvl) {
  const pk = PERK_BY_ID.get(id) || aiPerkMeta.get(id) || getPerkById(id);
  const isAi = Boolean(pk?.isAiGenerated || String(id).startsWith('ai_'));
  const isCursed = Boolean(pk?.isCursed || pk?.rarity === 'cursed');
  return {
    id,
    lvl,
    name: pk?.name || (isAi ? 'AI Synth Mod' : id),
    icon: pk?.icon || (isAi ? '✦' : isCursed ? '☢' : '⚡'),
    isAi,
    isCursed,
    aiTag: pk?.aiTag || (isCursed ? '✦ AI MUTATION' : '✦ AI SYNTH')
  };
}

function handlePerkStripUpdate(perksMap) {
  lastRunPerksMap = perksMap ? { ...perksMap } : {};
  el.perkStrip.innerHTML = '';
  if (!perksMap) return;

  const corePerks = [];
  let aiStacks = 0;
  let aiDistinct = 0;
  let cursedStacks = 0;
  let cursedDistinct = 0;

  for (const [id, rawLvl] of Object.entries(perksMap)) {
    const lvl = Math.floor(Number(rawLvl) || 0);
    if (lvl <= 0) continue;
    const item = resolvePerkEntry(id, lvl);
    if (item.isAi) {
      aiStacks += lvl;
      aiDistinct += 1;
    } else if (item.isCursed) {
      cursedStacks += lvl;
      cursedDistinct += 1;
    } else {
      corePerks.push(item);
    }
  }

  // Sort core perks by stack level descending so highest-impact perks show first
  corePerks.sort((a, b) => b.lvl - a.lvl);

  const hasAi = aiStacks > 0;
  const hasCursed = cursedStacks > 0;
  const specialCount = (hasAi ? 1 : 0) + (hasCursed ? 1 : 0);

  // Strictly keep <= 5 compact chips on 1 horizontal row so the arena is NEVER covered
  let maxCoreShown = 3;
  if (specialCount === 2 && corePerks.length > 2) {
    maxCoreShown = 2;
  }

  const visibleCore = corePerks.slice(0, maxCoreShown);
  const overflowCount = Math.max(0, corePerks.length - visibleCore.length);

  for (const item of visibleCore) {
    const chip = document.createElement('div');
    chip.className = 'perk-chip';
    chip.textContent = `${item.icon} ${item.lvl}`;
    chip.title = `${item.name} Lv.${item.lvl}`;
    el.perkStrip.appendChild(chip);
  }

  if (hasAi) {
    const chip = document.createElement('div');
    chip.className = 'perk-chip ai-synth';
    chip.textContent = `✦ AI ×${aiStacks}`;
    chip.title = `${aiDistinct} AI Synth perk${aiDistinct === 1 ? '' : 's'} (${aiStacks} total stacks) — inspect in Pause`;
    el.perkStrip.appendChild(chip);
  }

  if (hasCursed) {
    const chip = document.createElement('div');
    chip.className = 'perk-chip cursed';
    chip.textContent = `☢ ×${cursedStacks}`;
    chip.title = `${cursedDistinct} Overclock perk${cursedDistinct === 1 ? '' : 's'} (${cursedStacks} total stacks) — inspect in Pause`;
    el.perkStrip.appendChild(chip);
  }

  if (overflowCount > 0) {
    const chip = document.createElement('div');
    chip.className = 'perk-chip perk-overflow';
    chip.textContent = `+${overflowCount}`;
    chip.title = `+${overflowCount} more perks — open Pause to view full Active Build`;
    el.perkStrip.appendChild(chip);
  }

  // If Pause overlay is currently visible, keep the Active Build inspector synced live
  if (!el.pauseOverlay.classList.contains('hidden')) {
    renderPauseBuildInspector(lastRunPerksMap);
  }
}

function renderPauseBuildInspector(perksMap) {
  const source = perksMap && Object.keys(perksMap).length ? perksMap : lastRunPerksMap;
  const entries = [];
  let totalStacks = 0;

  for (const [id, rawLvl] of Object.entries(source || {})) {
    const lvl = Math.floor(Number(rawLvl) || 0);
    if (lvl <= 0) continue;
    totalStacks += lvl;
    entries.push(resolvePerkEntry(id, lvl));
  }

  // Sort: AI perks first, then Cursed, then Core by level descending
  entries.sort((a, b) => {
    const catA = a.isAi ? 0 : a.isCursed ? 1 : 2;
    const catB = b.isAi ? 0 : b.isCursed ? 1 : 2;
    if (catA !== catB) return catA - catB;
    return b.lvl - a.lvl;
  });

  const labelCount = entries.length;
  const stackSuffix = totalStacks > labelCount ? ` • ${totalStacks} Stacks` : '';
  el.pauseBuildTitle.textContent = `📋 Active Build (${labelCount} Perk${labelCount === 1 ? '' : 's'}${stackSuffix})`;

  el.pauseBuildList.innerHTML = '';
  if (!entries.length) {
    el.pauseBuildList.innerHTML = '<div class="pause-build-empty">No perks drafted yet this sortie.</div>';
    return;
  }

  for (const item of entries) {
    const row = document.createElement('div');
    let cls = 'pause-build-row';
    if (item.isAi) cls += ' is-ai';
    else if (item.isCursed) cls += ' is-cursed';
    row.className = cls;

    const badgeText = item.isAi
      ? item.aiTag
      : item.isCursed
        ? 'OVERCLOCK'
        : '';

    row.innerHTML = `
      <div class="pause-build-left">
        <span>${escapeHtml(item.icon)}</span>
        <span class="pause-build-name">${escapeHtml(item.name)}</span>
        ${badgeText ? `<span class="pause-build-tag">${escapeHtml(badgeText)}</span>` : ''}
      </div>
      <span class="pause-build-lvl">Lv.${item.lvl}</span>
    `;
    el.pauseBuildList.appendChild(row);
  }
}

el.pauseBuildToggleBtn.addEventListener('click', () => {
  pauseBuildOpen = !pauseBuildOpen;
  el.pauseBuildToggleBtn.classList.toggle('open', pauseBuildOpen);
  el.pauseBuildToggleBtn.setAttribute('aria-expanded', String(pauseBuildOpen));
  el.pauseBuildDrawer.classList.toggle('open', pauseBuildOpen);
  if (pauseBuildOpen) renderPauseBuildInspector(lastRunPerksMap);
  SFX.uiClick();
});

/* =========================================================
   6. WILD RNG LEVEL-UP PERK DRAFT MODAL (draftMeta THEMES)
   ========================================================= */
function handleLevelUp(level, choices, rerollsLeft, draftMeta) {
  engine.setAbilityHeld?.(false);

  const meta = draftMeta || {};
  const draftType = meta.draftType || choices?.draftType || 'standard';
  const rawTheme = meta.draftTheme || choices?.draftTheme || 'standard';
  const draftTheme = VALID_DRAFT_THEMES.includes(rawTheme) ? rawTheme : 'standard';
  const draftLabel = meta.draftLabel || choices?.draftLabel || 'TACTICAL UPGRADE DRAFT';

  // Style modal border, glow & badge according to Wild RNG draftTheme
  if (el.perkModalPanel) {
    VALID_DRAFT_THEMES.forEach((t) => el.perkModalPanel.classList.remove(`draft-${t}`));
    el.perkModalPanel.classList.add(`draft-${draftTheme}`);
  }
  if (el.draftBadge) {
    el.draftBadge.textContent = draftLabel;
  }

  // Celebrate jackpot drafts with dedicated SFX
  if (draftType === 'all_epic' || draftType === 'ai_jackpot' || draftTheme === 'epic' || draftTheme === 'ai_jackpot') {
    playJackpotSfx();
  }

  el.levelUpTitle.textContent = `LEVEL ${level} REACHED!`;
  el.perkCards.innerHTML = '';

  const snapshot = engine.getRunSnapshot();
  const ownedPerks = snapshot.perks || {};

  (choices || []).forEach((pk, idx) => {
    cachePerkMeta(pk);
    const currentLvl = ownedPerks[pk.id] || 0;
    const nextLvl = currentLvl + 1;
    const isAi = Boolean(pk.isAiGenerated);
    const isCursed = Boolean(pk.isCursed || pk.rarity === 'cursed');

    const btn = document.createElement('button');
    btn.type = 'button';
    if (isAi && isCursed) {
      btn.className = 'perk-card ai-synth ai-mutation';
    } else if (isAi) {
      btn.className = 'perk-card ai-synth';
    } else if (isCursed) {
      btn.className = 'perk-card cursed';
    } else {
      btn.className = `perk-card ${pk.rarity || 'common'}`;
    }

    const levelTag = currentLvl === 0 ? 'NEW' : `LV.${currentLvl} → ${nextLvl}`;
    const upsideText = typeof pk.upside === 'function' ? pk.upside(nextLvl) : (typeof pk.desc === 'function' ? pk.desc(nextLvl) : '');
    const drawbackText = typeof pk.drawback === 'function' ? pk.drawback(nextLvl) : null;

    if (isAi) {
      const aiLabel = pk.aiTag || (isCursed ? '✦ AI MUTATION' : '✦ AI SYNTH');
      btn.innerHTML = `
        <div class="perk-icon">${escapeHtml(pk.icon || '✦')}<span class="perk-key-hint">${idx + 1}</span></div>
        <div class="perk-body">
          <div class="perk-top">
            <span class="perk-name">${escapeHtml(pk.name)}</span>
            <span class="perk-badges">
              <span class="ai-badge${isCursed ? ' mutation' : ''}">${escapeHtml(aiLabel)}</span>
              <span class="perk-tag">${escapeHtml(levelTag)}</span>
            </span>
          </div>
          <div class="perk-upside">+ ${escapeHtml(upsideText)}</div>
          ${drawbackText ? `<div class="perk-drawback">− ${escapeHtml(drawbackText)}</div>` : ''}
        </div>
      `;
    } else if (isCursed) {
      btn.innerHTML = `
        <div class="perk-icon">${escapeHtml(pk.icon || '☣')}<span class="perk-key-hint">${idx + 1}</span></div>
        <div class="perk-body">
          <div class="perk-top">
            <span class="perk-name">${escapeHtml(pk.name)}</span>
            <span class="perk-badges">
              <span class="overclock-badge">⚠ OVERCLOCK</span>
              <span class="perk-tag">${escapeHtml(levelTag)}</span>
            </span>
          </div>
          <div class="perk-upside">+ ${escapeHtml(upsideText)}</div>
          ${drawbackText ? `<div class="perk-drawback">− ${escapeHtml(drawbackText)}</div>` : ''}
        </div>
      `;
    } else {
      btn.innerHTML = `
        <div class="perk-icon">${escapeHtml(pk.icon || '⚡')}<span class="perk-key-hint">${idx + 1}</span></div>
        <div class="perk-body">
          <div class="perk-top">
            <span class="perk-name">${escapeHtml(pk.name)}</span>
            <span class="perk-badges">
              <span class="perk-tag">${escapeHtml(levelTag)}</span>
            </span>
          </div>
          <div class="perk-desc">${escapeHtml(upsideText)}</div>
        </div>
      `;
    }

    btn.addEventListener('click', () => {
      cachePerkMeta(pk);
      el.perkOverlay.classList.add('hidden');
      engine.applyPerk(pk);
    });

    el.perkCards.appendChild(btn);
  });

  const left = Math.max(0, rerollsLeft || 0);
  el.rerollBtn.disabled = left <= 0;
  el.rerollBtn.style.opacity = left > 0 ? '1' : '0.45';
  el.rerollBtn.textContent = left > 0 ? `🎲 Reroll Perks (${left} left)` : '🎲 Reroll Used';
  el.perkOverlay.classList.remove('hidden');
}

/* =========================================================
   7. GAME OVER, MILESTONE UNLOCKS & LEADERBOARD
   ========================================================= */
function handleGameOver(summary) {
  engine.setAbilityHeld?.(false);

  const totalEarned = summary.totalEarned || 0;
  saveData.credits += totalEarned;

  saveData.stats.runs += 1;
  saveData.stats.totalKills += summary.kills || 0;
  saveData.stats.bossesDefeated += summary.bossesDefeated || 0;
  if (summary.score > saveData.stats.bestScore) saveData.stats.bestScore = summary.score;
  if (summary.wave > saveData.stats.bestWave) saveData.stats.bestWave = summary.wave;
  if (summary.level > saveData.stats.bestLevel) saveData.stats.bestLevel = summary.level;

  // Milestone ship unlocks (standard 6 ships; mythic ships unlock exclusively in Shop Mythic Vault)
  const newlyUnlocked = [];
  const checkUnlock = (id, cond) => {
    if (cond && !saveData.unlockedShips.includes(id)) {
      saveData.unlockedShips.push(id);
      const s = SHIP_BY_ID.get(id);
      if (s) newlyUnlocked.push(s.name);
    }
  };
  checkUnlock('aero_viper', summary.wave >= 3);
  checkUnlock('saucer_x9', summary.level >= 7);
  checkUnlock('sky_fortress', saveData.stats.bossesDefeated >= 1);
  checkUnlock('phantom_jet', summary.score >= 6500);
  checkUnlock('astral_mothership', summary.wave >= 7);

  const bonuses = computeShopBonuses(saveData);
  saveData.leaderboard.push({
    pilot: saveData.pilotName || 'ACE-01',
    score: summary.score || 0,
    wave: summary.wave || 1,
    level: summary.level || 1,
    kills: summary.kills || 0,
    shipName: summary.shipName || 'Star Dart',
    sovereign: Boolean(bonuses.sovereignAura),
    date: Date.now()
  });
  saveData.leaderboard.sort((a, b) => b.score - a.score);
  saveData.leaderboard = saveData.leaderboard.slice(0, 10);
  persistSave();
  syncHeaderMeta();

  el.perkOverlay.classList.add('hidden');
  el.pauseOverlay.classList.add('hidden');
  resetSelfDestructArm();

  const sovPrefix = bonuses.sovereignAura ? '👑 [SOVEREIGN] ' : '';
  el.goShipLine.textContent = `${summary.shipName} (${summary.shipCategory}) • ${sovPrefix}${saveData.pilotName}`;
  el.goScore.textContent = (summary.score || 0).toLocaleString();
  el.goCredits.textContent = `+${totalEarned.toLocaleString()} ✦`;
  el.goWaveLvl.textContent = `W${summary.wave} • Lv.${summary.level}`;
  el.goKills.textContent = (summary.kills || 0).toLocaleString();

  if (newlyUnlocked.length) {
    el.goUnlockBanner.style.display = 'block';
    el.goUnlockBanner.textContent = `🎉 NEW CRAFT UNLOCKED: ${newlyUnlocked.join(', ')}!`;
    SFX.unlock();
  } else {
    el.goUnlockBanner.style.display = 'none';
  }

  el.gameOverOverlay.classList.remove('hidden');
}

/* =========================================================
   7B. SELF-DESTRUCT & BANK CREDITS (2-TAP SAFETY CONFIRM)
   ========================================================= */
let selfDestructArmed = false;
let selfDestructResetTimer = null;
let lastPendingCredits = 0;

function updateSelfDestructButton(pendingCredits) {
  if (!el.selfDestructBtn) return;
  if (Number.isFinite(pendingCredits)) {
    lastPendingCredits = Math.max(0, Math.round(pendingCredits));
  }
  const amt = lastPendingCredits.toLocaleString();
  if (selfDestructArmed) {
    el.selfDestructBtn.classList.add('armed');
    el.selfDestructBtn.textContent = `⚠ TAP AGAIN TO DETONATE & BANK (+${amt} ✦)`;
  } else {
    el.selfDestructBtn.classList.remove('armed');
    el.selfDestructBtn.textContent = `💥 SELF-DESTRUCT & BANK (+${amt} ✦)`;
  }
}

function resetSelfDestructArm() {
  selfDestructArmed = false;
  if (selfDestructResetTimer !== null) {
    clearTimeout(selfDestructResetTimer);
    selfDestructResetTimer = null;
  }
  updateSelfDestructButton(lastPendingCredits);
}

/* =========================================================
   8. GAME ENGINE INITIALIZATION
   ========================================================= */
const engine = createGameEngine(el.canvas, {
  onHudUpdate: handleHudUpdate,
  onBanner: showBanner,
  onLevelUp: handleLevelUp,
  onPerkStripUpdate: handlePerkStripUpdate,
  onGameOver: handleGameOver,
  onPerkSelected: (perk) => {
    if (perk) cachePerkMeta(perk);
    el.perkOverlay.classList.add('hidden');
  },
  onPauseChange: (isPaused) => {
    engine.setAbilityHeld?.(false);
    if (isPaused) {
      const snap = engine.getRunSnapshot();
      const sectorTag = snap.sector
        ? ` • SEC ${snap.sector.sx},${snap.sector.sy}`
        : '';
      el.pauseSummary.textContent = `${snap.shipName} • Wave ${snap.wave} • Level ${snap.level} • Score ${snap.score.toLocaleString()}${sectorTag}`;
      if (snap.perks) lastRunPerksMap = { ...snap.perks };
      renderPauseBuildInspector(lastRunPerksMap);

      const pending = snap.pendingCredits ?? engine.getPendingCredits?.() ?? 0;
      lastPendingCredits = Math.max(0, Math.round(pending));
      resetSelfDestructArm();
      el.pauseOverlay.classList.remove('hidden');
    } else {
      resetSelfDestructArm();
      el.pauseOverlay.classList.add('hidden');
    }
  },
  onStateChange: (nextState) => {
    if (nextState === 'playing') {
      resetSelfDestructArm();
      el.perkOverlay.classList.add('hidden');
      el.pauseOverlay.classList.add('hidden');
      el.menuOverlay.classList.add('hidden');
      el.gameOverOverlay.classList.add('hidden');
      el.hud.style.display = 'flex';
      stopPreviewLoop();
    }
  }
});

engine.setQuality(saveData.quality);
engine.setShowFps(saveData.showFps);
engine.setAutoPickPerks(saveData.autoPickPerks);

/* =========================================================
   9. GRAPHICS / PERFORMANCE & AUTO-PICK CONTROLS
   ========================================================= */
function syncPerformanceControls() {
  qualityBtns.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.quality === saveData.quality);
  });
  showFpsToggles.forEach((toggle) => {
    toggle.checked = Boolean(saveData.showFps);
  });
  autoPickToggles.forEach((toggle) => {
    toggle.checked = Boolean(saveData.autoPickPerks);
  });
  el.fpsPill.style.display = saveData.showFps ? 'inline-flex' : 'none';
  lastFpsVisible = Boolean(saveData.showFps);
}

qualityBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.quality;
    if (!VALID_QUALITIES.has(mode)) return;
    saveData.quality = mode;
    persistSave();
    engine.setQuality(mode);
    syncPerformanceControls();
    SFX.uiClick();
  });
});

showFpsToggles.forEach((toggle) => {
  toggle.addEventListener('change', () => {
    saveData.showFps = toggle.checked;
    persistSave();
    engine.setShowFps(saveData.showFps);
    syncPerformanceControls();
    SFX.uiClick();
  });
});

autoPickToggles.forEach((toggle) => {
  toggle.addEventListener('change', () => {
    saveData.autoPickPerks = toggle.checked;
    persistSave();
    engine.setAutoPickPerks(saveData.autoPickPerks);
    syncPerformanceControls();
    SFX.uiClick();
  });
});

syncPerformanceControls();

/* =========================================================
   10. HANGAR + INTERACTIVE CRAFT CUSTOMIZER STUDIO (9 WINGS + EXOTIC PRESETS)
   ========================================================= */
let customizerOpen = false;
let activeColorZone = 'hull'; // 'hull' | 'wings' | 'cockpit' | 'glow'
let previewRafId = null;
let activeShopCat = 'upgrades';

function switchMenuTab(tabId, subShopCat = null) {
  menuTabBtns.forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
  menuTabPanes.forEach((p) => p.classList.toggle('active', p.id === `tab-${tabId}`));

  if (tabId === 'shop') {
    if (subShopCat && VALID_SHOP_CATS.has(subShopCat)) {
      activeShopCat = subShopCat;
    }
    renderShop();
    stopPreviewLoop();
  } else if (tabId === 'leaderboard') {
    renderLeaderboard();
    stopPreviewLoop();
  } else if (tabId === 'hangar') {
    renderHangar();
    if (customizerOpen) startPreviewLoop();
  } else {
    stopPreviewLoop();
  }
}

function getActiveShip() {
  return SHIP_BY_ID.get(saveData.selectedShip) || SHIPS[0];
}

function getActiveCustom() {
  return getShipCustomization(saveData, getActiveShip().id);
}

function canUseWingOnShip(wingId, ship) {
  return isWingUnlocked(saveData, wingId) || (ship && ship.defaultWing === wingId);
}

function updateSelectedShipCustom(mutator) {
  const ship = getActiveShip();
  const current = getShipCustomization(saveData, ship.id);
  const next = {
    wingStyle: current.wingStyle,
    colors: { ...current.colors }
  };
  mutator(next, ship);
  if (!saveData.shipCustomizations || typeof saveData.shipCustomizations !== 'object') {
    saveData.shipCustomizations = {};
  }
  saveData.shipCustomizations[ship.id] = next;
  persistSave();
  refreshCustomizerUI();
  updateShipCardThumbnail(ship.id);
}

function createShipMiniCanvas(ship, sizePx = 46, shipRadius = 13.5) {
  const c = document.createElement('canvas');
  c.width = sizePx * 2;
  c.height = sizePx * 2;
  c.style.width = `${sizePx}px`;
  c.style.height = `${sizePx}px`;
  c.dataset.shipMini = ship.id;
  drawShipMiniPreview(c, ship.id, sizePx, shipRadius);
  return c;
}

function drawShipMiniPreview(canvasEl, shipId, sizePx = 46, shipRadius = 13.5) {
  const g = canvasEl.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, canvasEl.width, canvasEl.height);
  g.save();
  g.scale(2, 2);
  g.translate(sizePx * 0.5, sizePx * 0.5);
  g.rotate(-Math.PI / 4);
  const custom = getShipCustomization(saveData, shipId);
  drawShipDetailed(g, shipId, custom, 0.75, shipRadius);
  g.restore();
}

function updateShipCardThumbnail(shipId) {
  const mini = el.shipGrid.querySelector(`canvas[data-ship-mini="${shipId}"]`);
  if (mini) drawShipMiniPreview(mini, shipId);
}

// Live animated customizer preview canvas (zero canvas blur overhead!)
function renderPreviewFrame(ts) {
  if (!customizerOpen || el.menuOverlay.classList.contains('hidden')) {
    previewRafId = null;
    return;
  }

  const canvas = el.customizerCanvas;
  const g = canvas.getContext('2d');
  if (g) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(120, Math.round((rect.width || 132) * dpr));
    const targetH = Math.max(100, Math.round((rect.height || 112) * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const cssW = targetW / dpr;
    const cssH = targetH / dpr;
    const t = ts * 0.001;
    const ship = getActiveShip();
    const custom = getActiveCustom();
    const bonuses = computeShopBonuses(saveData);

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, cssW, cssH);

    const cx = cssW * 0.5;
    const cy = cssH * 0.52 + Math.sin(t * 2.4) * 3.5;
    g.strokeStyle = 'rgba(56, 189, 248, 0.2)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(cx, cssH * 0.52, 41, 0, Math.PI * 2);
    g.stroke();

    const baseAngle = -Math.PI / 2 + Math.sin(t * 1.15) * 0.42 + t * 0.45;
    const bankScaleY = 0.88 + 0.12 * Math.cos(t * 2.1);
    const boosting = Math.sin(t * 2.5) > 0.45;

    g.save();
    g.translate(cx, cy);
    g.rotate(baseAngle);
    g.scale(1, bankScaleY);
    drawShipDetailed(g, ship.id, custom, t, 28, {
      boost: boosting,
      nitroActive: boosting && Boolean(ship.isNitro),
      sovereignAura: bonuses.sovereignAura
    });
    g.restore();
  }

  previewRafId = requestAnimationFrame(renderPreviewFrame);
}

function startPreviewLoop() {
  if (previewRafId === null && customizerOpen && !el.menuOverlay.classList.contains('hidden')) {
    previewRafId = requestAnimationFrame(renderPreviewFrame);
  }
}

function stopPreviewLoop() {
  if (previewRafId !== null) {
    cancelAnimationFrame(previewRafId);
    previewRafId = null;
  }
}

function renderWingStylePills() {
  const ship = getActiveShip();
  const custom = getActiveCustom();
  el.wingStyleGrid.innerHTML = '';

  WING_STYLES.forEach((w) => {
    const isExotic = Boolean(w.exotic);
    const unlocked = canUseWingOnShip(w.id, ship);
    const btn = document.createElement('button');
    btn.type = 'button';
    let cls = 'wing-pill';
    if (isExotic) cls += unlocked ? ' exotic' : ' exotic-locked';
    if (custom.wingStyle === w.id) cls += ' active';
    btn.className = cls;
    btn.dataset.wing = w.id;
    btn.title = unlocked ? w.desc : `${w.desc} — Unlock in Shop (Trails & Style)`;

    if (!unlocked) {
      btn.innerHTML = `<span>${escapeHtml(w.name)}</span><span class="wing-lock-tag">🔒 Shop</span>`;
      btn.addEventListener('click', () => {
        SFX.uiClick();
        switchMenuTab('shop', 'cosmetics');
      });
    } else {
      btn.textContent = isExotic ? `✦ ${w.name}` : w.name;
      btn.addEventListener('click', () => {
        updateSelectedShipCustom((next) => {
          next.wingStyle = w.id;
        });
        SFX.uiClick();
      });
    }
    el.wingStyleGrid.appendChild(btn);
  });
}

function renderPaintPresets() {
  el.paintPresetGrid.innerHTML = '';
  const exoticPresets = getUnlockedExoticPresets(saveData);
  const allPresets = [...COLOR_PRESETS, ...exoticPresets];

  allPresets.forEach((preset) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-btn' + (preset.exotic ? ' exotic-preset' : '');
    btn.dataset.preset = preset.id;
    btn.innerHTML = `
      <span>${preset.exotic ? '✦ ' : ''}${escapeHtml(preset.name)}</span>
      <span class="preset-dots">
        <i style="background:${preset.colors.hull}"></i>
        <i style="background:${preset.colors.wings}"></i>
        <i style="background:${preset.colors.cockpit}"></i>
        <i style="background:${preset.colors.glow}"></i>
      </span>
    `;
    btn.addEventListener('click', () => {
      updateSelectedShipCustom((next) => {
        next.colors = { ...preset.colors };
      });
      SFX.uiClick();
    });
    el.paintPresetGrid.appendChild(btn);
  });
}

function buildCustomizerStaticControls() {
  // 4-Part Color Zone Tabs
  el.colorZoneTabs.querySelectorAll('.zone-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeColorZone = tab.dataset.zone || 'hull';
      refreshCustomizerUI();
      SFX.uiClick();
    });
  });

  // 12 Neon Color Swatches
  el.colorSwatchGrid.innerHTML = '';
  COLOR_SWATCHES.forEach((hex) => {
    const sw = document.createElement('button');
    sw.type = 'button';
    sw.className = 'swatch-btn';
    sw.dataset.hex = normalizeHex(hex);
    sw.style.background = hex;
    sw.setAttribute('aria-label', `Select color ${hex}`);
    sw.addEventListener('click', () => {
      updateSelectedShipCustom((next) => {
        next.colors[activeColorZone] = normalizeHex(hex);
      });
      SFX.uiClick();
    });
    el.colorSwatchGrid.appendChild(sw);
  });

  // Native <input type="color"> picker
  el.customColorPicker.addEventListener('input', () => {
    const val = normalizeHex(el.customColorPicker.value);
    updateSelectedShipCustom((next) => {
      next.colors[activeColorZone] = val;
    });
  });

  // Quick Thruster Trail indicator -> jump to Shop Trails & Style
  el.customizerTrailBtn.addEventListener('click', () => {
    SFX.uiClick();
    switchMenuTab('shop', 'cosmetics');
  });

  // Reset Default button
  el.resetCustomBtn.addEventListener('click', () => {
    const ship = getActiveShip();
    if (saveData.shipCustomizations && saveData.shipCustomizations[ship.id]) {
      delete saveData.shipCustomizations[ship.id];
      persistSave();
    }
    refreshCustomizerUI();
    updateShipCardThumbnail(ship.id);
    SFX.uiClick();
  });

  // Toggle Customize Craft drawer
  el.customizeToggleBtn.addEventListener('click', () => {
    customizerOpen = !customizerOpen;
    el.customizerPanel.classList.toggle('open', customizerOpen);
    el.customizeToggleBtn.classList.toggle('open', customizerOpen);
    el.customizeToggleBtn.textContent = customizerOpen ? '✓ DONE CUSTOMIZING' : '🎨 CUSTOMIZE CRAFT';
    SFX.uiClick();
    if (customizerOpen) {
      refreshCustomizerUI();
      startPreviewLoop();
      el.customizerPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
      stopPreviewLoop();
    }
  });
}

function refreshCustomizerUI() {
  const ship = getActiveShip();
  const custom = getActiveCustom();
  const wingDef = WING_BY_ID.get(custom.wingStyle) || WING_STYLES[0];
  const trailCfg = getTrailConfig(saveData.shop?.equippedTrail);

  el.selectedCraftName.textContent = `${ship.name} • ${wingDef.name}`;
  el.customizerCraftTitle.textContent = `${ship.name} (${ship.category})`;
  el.customizerWingDesc.textContent = wingDef.desc;
  el.activeWingName.textContent = wingDef.name;
  if (el.customizerTrailBtn) {
    el.customizerTrailBtn.textContent = `${trailCfg.icon || '✨'} Trail: ${trailCfg.name}`;
  }

  renderWingStylePills();
  renderPaintPresets();

  const zoneLabels = { hull: 'HULL', wings: 'WINGS', cockpit: 'COCKPIT', glow: 'GLOW / THRUSTERS' };
  el.activeZoneLabel.textContent = zoneLabels[activeColorZone] || 'HULL';
  el.colorZoneTabs.querySelectorAll('.zone-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.zone === activeColorZone);
    const dot = tab.querySelector('.zone-dot');
    if (dot && custom.colors[tab.dataset.zone]) {
      dot.style.background = custom.colors[tab.dataset.zone];
    }
  });

  const activeHex = normalizeHex(custom.colors[activeColorZone]);
  el.customColorPicker.value = activeHex;
  el.customColorHex.textContent = activeHex.toUpperCase();

  el.colorSwatchGrid.querySelectorAll('.swatch-btn').forEach((sw) => {
    sw.classList.toggle('active', sw.dataset.hex === activeHex);
  });
}

function getShipAbilityBadgeInfo(ship) {
  const isNitro = Boolean(ship.isNitro);
  const label = ship.abilityName || (isNitro ? 'NITRO' : 'DASH');
  const mode = String(ship.abilityMode || '');
  if (mode === 'nitro_solar' || label === 'SOLAR') {
    return { text: '☀️ HOLD SOLAR NITRO', cls: 'solar' };
  }
  if (mode === 'nitro_chronos' || label === 'CHRONO') {
    return { text: '⏳ HOLD CHRONO NITRO', cls: 'chrono' };
  }
  if (isNitro) {
    return { text: `🔥 HOLD ${label}`, cls: 'nitro' };
  }
  const tapIcon = label === 'WARP' ? '⚡' : label === 'PULSE' ? '🛡' : '💥';
  return { text: `${tapIcon} TAP ${label}`, cls: '' };
}

function renderHangar() {
  syncHeaderMeta();
  el.shipGrid.innerHTML = '';

  SHIPS.forEach((ship) => {
    const unlocked = saveData.unlockedShips.includes(ship.id);
    const selected = saveData.selectedShip === ship.id;
    const isShopOnly = Boolean(ship.shopOnly);
    const canBuy = !unlocked && saveData.credits >= ship.cost;

    const card = document.createElement('div');
    card.className =
      'ship-card' +
      (selected ? ' selected' : '') +
      (isShopOnly ? ' mythic-ship' : '') +
      (!unlocked ? ' locked' : '');
    card.dataset.shipId = ship.id;

    const head = document.createElement('div');
    head.className = 'ship-head';
    const prev = document.createElement('div');
    prev.className = 'ship-preview';
    prev.appendChild(createShipMiniCanvas(ship));

    const cat = document.createElement('span');
    cat.className = 'ship-cat';
    cat.style.color = ship.color || ship.defaultColors?.wings || '#38bdf8';
    cat.textContent = isShopOnly ? `👑 ${ship.category}` : ship.category;

    head.append(prev, cat);

    const name = document.createElement('div');
    name.className = 'ship-name';
    name.textContent = (selected ? '✓ ' : '') + ship.name;

    const weapon = document.createElement('div');
    weapon.className = 'ship-weapon';
    weapon.textContent = `⚔ ${ship.weaponName}`;

    const abInfo = getShipAbilityBadgeInfo(ship);
    const abilityBadge = document.createElement('div');
    abilityBadge.className = 'ship-ability-badge' + (abInfo.cls ? ` ${abInfo.cls}` : '');
    abilityBadge.textContent = abInfo.text;
    if (ship.abilityDesc) abilityBadge.title = ship.abilityDesc;

    const passive = document.createElement('div');
    passive.className = 'ship-passive';
    passive.textContent = ship.passive;

    const bars = document.createElement('div');
    bars.className = 'stat-bars';
    bars.innerHTML = `
      <div class="stat-row"><span>HP</span><div class="stat-track"><div class="stat-fill" style="width:${ship.bars.hp}%;background:#34d399;"></div></div></div>
      <div class="stat-row"><span>SPD</span><div class="stat-track"><div class="stat-fill" style="width:${ship.bars.spd}%;background:#38bdf8;"></div></div></div>
      <div class="stat-row"><span>PWR</span><div class="stat-track"><div class="stat-fill" style="width:${ship.bars.pwr}%;background:#f472b6;"></div></div></div>
    `;

    card.append(head, name, weapon, abilityBadge, passive, bars);

    if (!unlocked) {
      const hint = document.createElement('div');
      hint.className = 'unlock-hint';
      hint.textContent = ship.milestoneText;

      const btn = document.createElement('button');
      btn.type = 'button';
      if (isShopOnly) {
        btn.className = 'unlock-btn ' + (canBuy ? 'can-buy' : 'vault-link');
        btn.textContent = canBuy
          ? `👑 BUY • ✦ ${formatCredits(ship.cost)}`
          : `👑 VAULT • ✦ ${formatCredits(ship.cost)}`;
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (saveData.credits >= ship.cost) {
            saveData.credits -= ship.cost;
            saveData.unlockedShips.push(ship.id);
            saveData.selectedShip = ship.id;
            persistSave();
            playShopBuySfx();
            renderHangar();
          } else {
            SFX.uiClick();
            switchMenuTab('shop', 'mythics');
          }
        });
      } else {
        btn.className = 'unlock-btn' + (canBuy ? ' can-buy' : '');
        btn.textContent = canBuy
          ? `UNLOCK NOW • ✦ ${formatCredits(ship.cost)}`
          : `🔒 ✦ ${formatCredits(ship.cost)}`;
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (saveData.credits >= ship.cost) {
            saveData.credits -= ship.cost;
            saveData.unlockedShips.push(ship.id);
            saveData.selectedShip = ship.id;
            persistSave();
            SFX.unlock();
            renderHangar();
          }
        });
      }
      card.append(hint, btn);
    } else {
      card.addEventListener('click', () => {
        saveData.selectedShip = ship.id;
        persistSave();
        SFX.uiClick();
        renderHangar();
      });
    }

    el.shipGrid.appendChild(card);
  });

  const activeShip = getActiveShip();
  el.launchBtn.textContent = `LAUNCH ${activeShip.name.toUpperCase()}`;
  refreshCustomizerUI();
}

/* =========================================================
   10B. FULL-FLEDGED 4-CATEGORY MEGA SHOP CONTROLLER
   ========================================================= */
function updateShopHeaderBadges() {
  syncHeaderMeta();
  normalizeShopSave(saveData);
  const eqRelics = saveData.shop.equippedRelics.length;
  const trailCfg = getTrailConfig(saveData.shop.equippedTrail);

  if (el.shopRelicBadge) el.shopRelicBadge.textContent = `🔮 Relics ${eqRelics}/${MAX_EQUIPPED_RELICS}`;
  if (el.shopRelicTabCount) el.shopRelicTabCount.textContent = `${eqRelics}/${MAX_EQUIPPED_RELICS}`;
  if (el.shopTrailBadge) el.shopTrailBadge.textContent = `${trailCfg.icon || '✨'} ${trailCfg.name}`;

  if (el.shopSubTabs) {
    el.shopSubTabs.querySelectorAll('.shop-subtab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.shopCat === activeShopCat);
    });
  }
}

function renderShopUpgrades() {
  const row = document.createElement('div');
  row.className = 'shop-cards-row cols-2';

  SHOP_UPGRADES.forEach((u) => {
    const rank = saveData.shop.upgrades[u.id] || 0;
    const isMax = rank >= u.maxRank;
    const nextCost = isMax ? 0 : getUpgradeCost(u, rank);
    const canBuy = !isMax && saveData.credits >= nextCost;

    const card = document.createElement('div');
    card.className = `shop-card rarity-${u.rarity || 'common'}`;
    card.dataset.shopItem = u.id;

    let pipsHtml = '';
    for (let i = 0; i < u.maxRank; i++) {
      pipsHtml += `<span class="rank-pip${i < rank ? ' filled' : ''}"></span>`;
    }

    card.innerHTML = `
      <div class="shop-card-top">
        <div class="shop-card-ident">
          <div class="shop-icon-box">${escapeHtml(u.icon)}</div>
          <div class="shop-card-title-wrap">
            <div class="shop-card-name">${escapeHtml(u.name)}</div>
            <div class="shop-card-meta">Lv ${rank} / ${u.maxRank}</div>
          </div>
        </div>
        <span class="shop-rarity-tag ${escapeHtml(u.rarity || 'common')}">${escapeHtml(u.rarity || 'common')}</span>
      </div>
      <div class="rank-pips">${pipsHtml}</div>
      <div class="shop-card-desc">${escapeHtml(u.perRankLabel)}</div>
      ${rank > 0 ? `<div class="shop-card-bonus">Active: ${escapeHtml(u.effectText(rank))}</div>` : ''}
    `;

    const btn = document.createElement('button');
    btn.type = 'button';
    if (isMax) {
      btn.className = 'shop-action-btn maxed-btn';
      btn.disabled = true;
      btn.textContent = '✓ MAX RANK';
    } else {
      btn.className = 'shop-action-btn' + (canBuy ? ' can-buy' : '');
      btn.disabled = !canBuy;
      btn.textContent = `UPGRADE • ✦ ${formatCredits(nextCost)}`;
      btn.addEventListener('click', () => {
        if (saveData.credits < nextCost) return;
        saveData.credits -= nextCost;
        saveData.shop.upgrades[u.id] = rank + 1;
        normalizeShopSave(saveData);
        persistSave();
        playShopBuySfx();
        renderShop();
      });
    }

    card.appendChild(btn);
    row.appendChild(card);
  });

  el.shopGrid.appendChild(row);
}

function renderShopRelics() {
  const row = document.createElement('div');
  row.className = 'shop-cards-row cols-2';

  const ownedSet = new Set(saveData.shop.ownedRelics);
  const equippedArr = saveData.shop.equippedRelics;

  SHOP_RELICS.forEach((relic) => {
    const owned = ownedSet.has(relic.id);
    const equipped = equippedArr.includes(relic.id);
    const canBuy = !owned && saveData.credits >= relic.cost;

    const card = document.createElement('div');
    card.className = `shop-card rarity-${relic.rarity || 'rare'}` + (equipped ? ' equipped' : '');
    card.dataset.shopItem = relic.id;

    card.innerHTML = `
      <div class="shop-card-top">
        <div class="shop-card-ident">
          <div class="shop-icon-box">${escapeHtml(relic.icon)}</div>
          <div class="shop-card-title-wrap">
            <div class="shop-card-name">${escapeHtml(relic.name)}</div>
            <div class="shop-card-meta">${escapeHtml(relic.shortEffect)}</div>
          </div>
        </div>
        <span class="shop-rarity-tag ${escapeHtml(relic.rarity || 'rare')}">${equipped ? 'EQUIPPED' : escapeHtml(relic.rarity || 'rare')}</span>
      </div>
      <div class="shop-card-desc">${escapeHtml(relic.desc)}</div>
    `;

    const btn = document.createElement('button');
    btn.type = 'button';

    if (!owned) {
      btn.className = 'shop-action-btn' + (canBuy ? ' can-buy' : '');
      btn.disabled = !canBuy;
      btn.textContent = `BUY RELIC • ✦ ${formatCredits(relic.cost)}`;
      btn.addEventListener('click', () => {
        if (saveData.credits < relic.cost) return;
        saveData.credits -= relic.cost;
        saveData.shop.ownedRelics.push(relic.id);
        if (saveData.shop.equippedRelics.length < MAX_EQUIPPED_RELICS) {
          saveData.shop.equippedRelics.push(relic.id);
        }
        normalizeShopSave(saveData);
        persistSave();
        playShopBuySfx();
        renderShop();
      });
    } else if (equipped) {
      btn.className = 'shop-action-btn equipped-btn';
      btn.textContent = '✓ EQUIPPED (TAP TO UNEQUIP)';
      btn.addEventListener('click', () => {
        saveData.shop.equippedRelics = saveData.shop.equippedRelics.filter((id) => id !== relic.id);
        normalizeShopSave(saveData);
        persistSave();
        SFX.uiClick();
        renderShop();
      });
    } else {
      const slotsFull = equippedArr.length >= MAX_EQUIPPED_RELICS;
      btn.className = 'shop-action-btn equip-btn';
      btn.textContent = slotsFull ? 'EQUIP (REPLACES SLOT 1)' : 'EQUIP RELIC';
      btn.addEventListener('click', () => {
        if (saveData.shop.equippedRelics.length >= MAX_EQUIPPED_RELICS) {
          saveData.shop.equippedRelics.shift();
        }
        saveData.shop.equippedRelics.push(relic.id);
        normalizeShopSave(saveData);
        persistSave();
        SFX.uiClick();
        renderShop();
      });
    }

    card.appendChild(btn);
    row.appendChild(card);
  });

  el.shopGrid.appendChild(row);
}

function renderShopCosmetics() {
  const ownedSet = new Set(saveData.shop.ownedCosmetics);
  const groups = [
    { subType: 'trail', title: '✨ THRUSTER TRAILS' },
    { subType: 'wing', title: '🪽 EXOTIC WING STYLES (CUSTOMIZER)' },
    { subType: 'finish', title: '🎨 EXOTIC PAINT FINISHES (CUSTOMIZER)' },
    { subType: 'aura', title: '👑 ULTIMATE PRESTIGE AURA' }
  ];

  groups.forEach((grp) => {
    const items = SHOP_COSMETICS.filter((c) => c.subType === grp.subType);
    if (!items.length) return;

    const heading = document.createElement('div');
    heading.className = 'shop-section-heading';
    heading.textContent = grp.title;
    el.shopGrid.appendChild(heading);

    const row = document.createElement('div');
    row.className = 'shop-cards-row' + (grp.subType === 'aura' ? '' : ' cols-2');

    items.forEach((item) => {
      const owned = ownedSet.has(item.id) || item.cost === 0;
      const isEquipped =
        (item.subType === 'trail' && saveData.shop.equippedTrail === item.id) ||
        (item.subType === 'aura' && saveData.shop.equippedAura === item.id);
      const canBuy = !owned && saveData.credits >= item.cost;

      const card = document.createElement('div');
      card.className = `shop-card rarity-${item.rarity || 'common'}` + (isEquipped ? ' equipped' : '');
      card.dataset.shopItem = item.id;

      const swatchDots = (item.previewColors || [])
        .map((c) => `<i style="background:${c}"></i>`)
        .join('');

      card.innerHTML = `
        <div class="shop-card-top">
          <div class="shop-card-ident">
            <div class="shop-icon-box">${escapeHtml(item.icon)}</div>
            <div class="shop-card-title-wrap">
              <div class="shop-card-name">${escapeHtml(item.name)}</div>
              ${swatchDots ? `<div class="shop-swatches">${swatchDots}</div>` : ''}
            </div>
          </div>
          <span class="shop-rarity-tag ${escapeHtml(item.rarity || 'common')}">${isEquipped ? 'ACTIVE' : escapeHtml(item.rarity || 'common')}</span>
        </div>
        <div class="shop-card-desc">${escapeHtml(item.desc)}</div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';

      if (!owned) {
        btn.className = 'shop-action-btn' + (canBuy ? ' can-buy' : '');
        btn.disabled = !canBuy;
        btn.textContent = `BUY • ✦ ${formatCredits(item.cost)}`;
        btn.addEventListener('click', () => {
          if (saveData.credits < item.cost) return;
          saveData.credits -= item.cost;
          saveData.shop.ownedCosmetics.push(item.id);
          if (item.subType === 'trail') {
            saveData.shop.equippedTrail = item.id;
          } else if (item.subType === 'aura') {
            saveData.shop.equippedAura = item.id;
          } else if (item.subType === 'finish' && item.presetColors) {
            updateSelectedShipCustom((next) => {
              next.colors = { ...item.presetColors };
            });
          }
          normalizeShopSave(saveData);
          persistSave();
          playShopBuySfx();
          renderShop();
          refreshCustomizerUI();
          renderLeaderboard();
        });
      } else if (item.subType === 'trail') {
        btn.className = 'shop-action-btn ' + (isEquipped ? 'equipped-btn' : 'equip-btn');
        btn.textContent = isEquipped ? '✓ EQUIPPED TRAIL' : 'EQUIP TRAIL';
        btn.addEventListener('click', () => {
          saveData.shop.equippedTrail = item.id;
          normalizeShopSave(saveData);
          persistSave();
          SFX.uiClick();
          renderShop();
          refreshCustomizerUI();
        });
      } else if (item.subType === 'wing') {
        btn.className = 'shop-action-btn equipped-btn';
        btn.textContent = '✓ Unlocked in Customizer! (Equip)';
        btn.addEventListener('click', () => {
          if (item.wingId) {
            updateSelectedShipCustom((next) => {
              next.wingStyle = item.wingId;
            });
          }
          SFX.uiClick();
          customizerOpen = true;
          el.customizerPanel.classList.add('open');
          el.customizeToggleBtn.classList.add('open');
          el.customizeToggleBtn.textContent = '✓ DONE CUSTOMIZING';
          switchMenuTab('hangar');
        });
      } else if (item.subType === 'finish') {
        btn.className = 'shop-action-btn equip-btn';
        btn.textContent = '✨ APPLY FINISH TO ACTIVE CRAFT';
        btn.addEventListener('click', () => {
          if (item.presetColors) {
            updateSelectedShipCustom((next) => {
              next.colors = { ...item.presetColors };
            });
          }
          SFX.uiClick();
          switchMenuTab('hangar');
        });
      } else if (item.subType === 'aura') {
        btn.className = 'shop-action-btn ' + (isEquipped ? 'equipped-btn' : 'equip-btn');
        btn.textContent = isEquipped ? '✓ SOVEREIGN AURA ACTIVE (HIDE)' : '👑 EQUIP SOVEREIGN AURA';
        btn.addEventListener('click', () => {
          saveData.shop.equippedAura = isEquipped ? null : item.id;
          normalizeShopSave(saveData);
          persistSave();
          SFX.uiClick();
          renderShop();
          renderLeaderboard();
        });
      }

      card.appendChild(btn);
      row.appendChild(card);
    });

    el.shopGrid.appendChild(row);
  });
}

function renderShopMythics() {
  const row = document.createElement('div');
  row.className = 'shop-cards-row';

  SHOP_MYTHIC_SHIPS.forEach((item) => {
    const shipSpec = SHIP_BY_ID.get(item.shipId);
    const owned = saveData.unlockedShips.includes(item.shipId);
    const canBuy = !owned && saveData.credits >= item.cost;

    const card = document.createElement('div');
    card.className = 'shop-card rarity-mythic' + (owned ? ' equipped' : '');
    card.dataset.shopItem = item.id;

    const head = document.createElement('div');
    head.className = 'shop-mythic-head';

    const prevBox = document.createElement('div');
    prevBox.className = 'shop-mythic-preview';
    if (shipSpec) {
      prevBox.appendChild(createShipMiniCanvas(shipSpec, 64, 19));
    }

    const titleCol = document.createElement('div');
    titleCol.className = 'shop-card-title-wrap';
    titleCol.style.flex = '1';

    const abInfo = shipSpec ? getShipAbilityBadgeInfo(shipSpec) : { text: '🔥 NITRO', cls: 'nitro' };
    titleCol.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
        <div class="shop-card-name" style="font-size:15px;">${escapeHtml(item.icon)} ${escapeHtml(item.name)}</div>
        <span class="shop-rarity-tag mythic">${owned ? 'OWNED' : 'MYTHIC'}</span>
      </div>
      <div class="shop-card-meta">${escapeHtml(shipSpec?.weaponName || item.subtitle)}</div>
      <div style="margin-top:3px;"><span class="ship-ability-badge ${escapeHtml(abInfo.cls)}">${escapeHtml(abInfo.text)}</span></div>
    `;

    head.append(prevBox, titleCol);

    const desc = document.createElement('div');
    desc.className = 'shop-card-desc';
    desc.textContent = item.desc;

    card.append(head, desc);

    const btn = document.createElement('button');
    btn.type = 'button';

    if (owned) {
      btn.className = 'shop-action-btn equipped-btn';
      btn.textContent = saveData.selectedShip === item.shipId
        ? '✓ EQUIPPED IN HANGAR'
        : '✓ OWNED — EQUIP IN HANGAR';
      btn.addEventListener('click', () => {
        saveData.selectedShip = item.shipId;
        persistSave();
        SFX.uiClick();
        switchMenuTab('hangar');
      });
    } else {
      btn.className = 'shop-action-btn' + (canBuy ? ' can-buy' : '');
      btn.disabled = !canBuy;
      btn.textContent = `👑 UNLOCK CRAFT • ✦ ${formatCredits(item.cost)}`;
      btn.addEventListener('click', () => {
        if (saveData.credits < item.cost) return;
        saveData.credits -= item.cost;
        if (!saveData.unlockedShips.includes(item.shipId)) {
          saveData.unlockedShips.push(item.shipId);
        }
        saveData.selectedShip = item.shipId;
        persistSave();
        playShopBuySfx();
        renderShop();
        renderHangar();
      });
    }

    card.appendChild(btn);
    row.appendChild(card);
  });

  el.shopGrid.appendChild(row);
}

function renderShop() {
  updateShopHeaderBadges();
  el.shopGrid.innerHTML = '';

  if (activeShopCat === 'upgrades') renderShopUpgrades();
  else if (activeShopCat === 'relics') renderShopRelics();
  else if (activeShopCat === 'cosmetics') renderShopCosmetics();
  else if (activeShopCat === 'mythics') renderShopMythics();
}

if (el.shopSubTabs) {
  el.shopSubTabs.querySelectorAll('.shop-subtab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.shopCat;
      if (!VALID_SHOP_CATS.has(cat)) return;
      activeShopCat = cat;
      SFX.uiClick();
      renderShop();
    });
  });
}

/* =========================================================
   10C. RECORDS & LEADERBOARD (WITH [SOVEREIGN] BADGE)
   ========================================================= */
function renderLeaderboard() {
  el.statBestScore.textContent = saveData.stats.bestScore.toLocaleString();
  el.statBestWave.textContent = saveData.stats.bestWave;
  el.statTotalKills.textContent = saveData.stats.totalKills.toLocaleString();
  el.statShips.textContent = `${saveData.unlockedShips.length} / ${SHIPS.length}`;

  const currentSovereign = computeShopBonuses(saveData).sovereignAura;
  const activePilotName = saveData.pilotName || 'ACE-01';

  el.lbList.innerHTML = '';
  if (!saveData.leaderboard.length) {
    el.lbList.innerHTML =
      '<div class="stat-card" style="text-align:center;color:#94a3b8;font-size:12px;">No sorties recorded yet. Launch a run to set your first record!</div>';
    return;
  }

  saveData.leaderboard.forEach((entry, idx) => {
    const showSovereign = Boolean(entry.sovereign) || (currentSovereign && entry.pilot === activePilotName);
    const sovBadge = showSovereign ? '<span class="lb-sovereign-tag">👑 [SOVEREIGN]</span>' : '';
    const row = document.createElement('div');
    row.className = 'lb-row';
    row.innerHTML = `
      <div class="lb-rank">#${idx + 1}</div>
      <div class="lb-main">
        <div class="lb-pilot">${escapeHtml(entry.pilot)}${sovBadge}</div>
        <div class="lb-sub">${escapeHtml(entry.shipName)} • Wave ${entry.wave} • Lv.${entry.level} • ${entry.kills} kills</div>
      </div>
      <div class="lb-score">${Number(entry.score || 0).toLocaleString()}</div>
    `;
    el.lbList.appendChild(row);
  });
}

/* =========================================================
   11. MENU TABS, PILOT INPUT & RUN CONTROLS
   ========================================================= */
el.pilotName.value = saveData.pilotName || 'ACE-01';
el.pilotName.addEventListener('input', () => {
  saveData.pilotName = el.pilotName.value.trim() || 'ACE-01';
  persistSave();
});

menuTabBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    SFX.uiClick();
    switchMenuTab(btn.dataset.tab);
  });
});

el.resetSaveBtn.addEventListener('click', () => {
  if (confirm('Reset all local unlocked crafts, shop upgrades, relics, paint jobs, credits, and records?')) {
    saveData = defaultSave();
    persistSave();
    el.pilotName.value = saveData.pilotName;
    SFX.setMuted(saveData.muted);
    engine.setQuality(saveData.quality);
    engine.setShowFps(saveData.showFps);
    engine.setAutoPickPerks(saveData.autoPickPerks);
    updateMuteIcons();
    syncPerformanceControls();
    renderHangar();
    renderShop();
    renderLeaderboard();
  }
});

function launchSortie() {
  SFX.unlockAudio();
  SFX.uiClick();
  const ship = getActiveShip();
  const custom = getShipCustomization(saveData, ship.id);
  const shopBonuses = computeShopBonuses(saveData);

  aiPerkMeta.clear();
  lastRunPerksMap = {};
  pauseBuildOpen = false;
  el.pauseBuildToggleBtn.classList.remove('open');
  el.pauseBuildToggleBtn.setAttribute('aria-expanded', 'false');
  el.pauseBuildDrawer.classList.remove('open');
  el.perkStrip.innerHTML = '';

  resetSelfDestructArm();
  lastSectorText = '';
  lastSectorBonusText = '';
  lastSectorBonusVisible = false;
  lastReviveCount = -1;
  lastAbilityLabel = '';
  lastAbilitySub = '';
  lastAbilityModeClass = '';
  lastAbilityBurning = false;
  lastAbilityCooling = false;
  lastRingOffset = '';

  // Initialize Nitro/Ability button immediately to match the launched craft
  activeAbilityIsNitro = Boolean(ship.isNitro);
  applyAbilityButtonState({
    mode: ship.abilityMode || (ship.isNitro ? 'nitro' : 'dash'),
    label: ship.abilityName || (ship.isNitro ? 'NITRO' : 'DASH'),
    isNitro: Boolean(ship.isNitro),
    active: false,
    fuel: 100,
    maxFuel: 100,
    ready: true,
    cd: 0,
    maxCd: ship.dashCd || 2.8
  });

  el.sectorText.textContent = 'SEC 0,0 • OBSIDIAN VOID';
  el.sectorBonus.style.display = 'none';
  el.revivePill.style.display = shopBonuses.revives > 0 ? 'inline-flex' : 'none';
  if (shopBonuses.revives > 0) el.reviveText.textContent = String(shopBonuses.revives);

  el.menuOverlay.classList.add('hidden');
  el.perkOverlay.classList.add('hidden');
  el.pauseOverlay.classList.add('hidden');
  el.gameOverOverlay.classList.add('hidden');
  el.hud.style.display = 'flex';
  el.bossBar.classList.remove('active');
  lastBossVisible = false;
  stopPreviewLoop();

  engine.startRun(ship, custom, {
    quality: saveData.quality,
    showFps: saveData.showFps,
    autoPickPerks: saveData.autoPickPerks,
    shopBonuses
  });
}

function returnToMenu() {
  SFX.uiClick();
  engine.setAbilityHeld?.(false);
  resetSelfDestructArm();
  engine.stopToMenu();
  el.hud.style.display = 'none';
  el.pauseOverlay.classList.add('hidden');
  el.perkOverlay.classList.add('hidden');
  el.gameOverOverlay.classList.add('hidden');
  el.menuOverlay.classList.remove('hidden');
  renderHangar();
  renderShop();
  renderLeaderboard();
  if (customizerOpen) startPreviewLoop();
}

el.launchBtn.addEventListener('click', launchSortie);
el.playAgainBtn.addEventListener('click', launchSortie);
el.restartFromPauseBtn.addEventListener('click', launchSortie);
el.goHangarBtn.addEventListener('click', returnToMenu);
el.quitToMenuBtn.addEventListener('click', returnToMenu);

el.selfDestructBtn.addEventListener('click', () => {
  const snap = engine.getRunSnapshot();
  const pending = snap.pendingCredits ?? engine.getPendingCredits?.() ?? 0;
  lastPendingCredits = Math.max(0, Math.round(pending));

  if (!selfDestructArmed) {
    selfDestructArmed = true;
    updateSelfDestructButton(lastPendingCredits);
    SFX.uiClick();
    if (selfDestructResetTimer !== null) clearTimeout(selfDestructResetTimer);
    selfDestructResetTimer = setTimeout(() => {
      resetSelfDestructArm();
    }, 3500);
    return;
  }

  resetSelfDestructArm();
  el.pauseOverlay.classList.add('hidden');
  engine.selfDestruct();
});

el.pauseBtn.addEventListener('click', () => {
  SFX.uiClick();
  engine.setAbilityHeld?.(false);
  engine.pause();
});

el.resumeBtn.addEventListener('click', () => {
  SFX.uiClick();
  resetSelfDestructArm();
  engine.resume();
});

el.rerollBtn.addEventListener('click', () => {
  engine.rerollPerks();
});

/* =========================================================
   11B. HOLD-TO-NITRO & TAP-ABILITY BUTTON HANDLERS
   ========================================================= */
let dashPointerId = null;

function releaseAbilityHold(e) {
  if (e && dashPointerId !== null && e.pointerId !== undefined && e.pointerId !== dashPointerId) {
    return;
  }
  dashPointerId = null;
  engine.setAbilityHeld?.(false);
}

el.dashBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  SFX.unlockAudio();

  if (activeAbilityIsNitro) {
    dashPointerId = e.pointerId ?? null;
    try {
      if (e.pointerId !== undefined && el.dashBtn.setPointerCapture) {
        el.dashBtn.setPointerCapture(e.pointerId);
      }
    } catch {
      // Synthetic pointer events in tests may not support pointer capture
    }
    engine.setAbilityHeld?.(true);
  } else {
    engine.triggerDash();
  }
});

el.dashBtn.addEventListener('pointerup', (e) => {
  e.stopPropagation();
  releaseAbilityHold(e);
});

el.dashBtn.addEventListener('pointercancel', (e) => {
  releaseAbilityHold(e);
});

el.dashBtn.addEventListener('pointerleave', (e) => {
  // Release on pointerleave if not pointer-captured (mouse drag-off or synthetic tests)
  if (!el.dashBtn.hasPointerCapture || !el.dashBtn.hasPointerCapture(e.pointerId)) {
    releaseAbilityHold(e);
  }
});

el.dashBtn.addEventListener('lostpointercapture', () => {
  releaseAbilityHold();
});

el.dashBtn.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('blur', () => releaseAbilityHold());

/* =========================================================
   12. BOOTSTRAP INITIAL UI
   ========================================================= */
buildCustomizerStaticControls();
renderHangar();
renderShop();
renderLeaderboard();
