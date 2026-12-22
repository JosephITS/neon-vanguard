// Neon Vanguard v3 — UI Controller, AI Perk Cards, Open-World Sector HUD, Auto-Pick & Self-Destruct

import {
  SHIPS,
  WING_STYLES,
  COLOR_PRESETS,
  COLOR_SWATCHES,
  getShipCustomization,
  drawShipDetailed
} from './ships.js';
import { PERKS, getPerkById } from './perks.js';
import { SFX } from './audio.js';
import { createGameEngine } from './engine.js';

const SAVE_KEY = 'neon_vanguard_save_v1';
const VALID_QUALITIES = new Set(['auto', 'high', 'performance']);
const PERK_BY_ID = new Map(PERKS.map((p) => [p.id, p]));
const SHIP_BY_ID = new Map(SHIPS.map((s) => [s.id, s]));
const WING_BY_ID = new Map(WING_STYLES.map((w) => [w.id, w]));

/* =========================================================
   1. BACKWARDS-COMPATIBLE LOCAL PERSISTENCE
   ========================================================= */
function defaultSave() {
  return {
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
  };
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    const base = defaultSave();
    const unlocked = Array.isArray(parsed.unlockedShips) && parsed.unlockedShips.length
      ? Array.from(new Set(['star_dart', ...parsed.unlockedShips]))
      : ['star_dart'];
    const selectedShip = unlocked.includes(parsed.selectedShip) ? parsed.selectedShip : 'star_dart';
    const quality = VALID_QUALITIES.has(parsed.quality) ? parsed.quality : 'auto';
    const customMap =
      parsed.shipCustomizations && typeof parsed.shipCustomizations === 'object' && !Array.isArray(parsed.shipCustomizations)
        ? parsed.shipCustomizations
        : {};

    return {
      ...base,
      ...parsed,
      unlockedShips: unlocked,
      selectedShip,
      quality,
      showFps: Boolean(parsed.showFps),
      autoPickPerks: Boolean(parsed.autoPickPerks),
      shipCustomizations: customMap,
      stats: { ...base.stats, ...(parsed.stats || {}) },
      leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard.slice(0, 10) : []
    };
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
  dashSub: document.getElementById('dashSub'),
  banner: document.getElementById('banner'),
  muteBtn: document.getElementById('muteBtn'),
  pauseBtn: document.getElementById('pauseBtn'),

  // Main Menu / Hangar
  menuOverlay: document.getElementById('menuOverlay'),
  pilotName: document.getElementById('pilotName'),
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
  activeWingName: document.getElementById('activeWingName'),
  activeZoneLabel: document.getElementById('activeZoneLabel'),
  resetCustomBtn: document.getElementById('resetCustomBtn'),
  wingStyleGrid: document.getElementById('wingStyleGrid'),
  colorZoneTabs: document.getElementById('colorZoneTabs'),
  colorSwatchGrid: document.getElementById('colorSwatchGrid'),
  customColorPicker: document.getElementById('customColorPicker'),
  customColorHex: document.getElementById('customColorHex'),
  paintPresetGrid: document.getElementById('paintPresetGrid'),

  // Records
  statBestScore: document.getElementById('statBestScore'),
  statBestWave: document.getElementById('statBestWave'),
  statTotalKills: document.getElementById('statTotalKills'),
  statShips: document.getElementById('statShips'),
  lbList: document.getElementById('lbList'),
  resetSaveBtn: document.getElementById('resetSaveBtn'),

  // Perk Draft
  perkOverlay: document.getElementById('perkOverlay'),
  levelUpTitle: document.getElementById('levelUpTitle'),
  perkCards: document.getElementById('perkCards'),
  rerollBtn: document.getElementById('rerollBtn'),

  // Pause
  pauseOverlay: document.getElementById('pauseOverlay'),
  pauseSummary: document.getElementById('pauseSummary'),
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

/* =========================================================
   4. BANNER TOAST MANAGER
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
   5. GPU-ACCELERATED HUD UPDATES (scaleX, zero layout thrash)
   ========================================================= */
let lastXpText = '';
let lastHpText = '';
let lastShieldText = '';
let lastShieldVisible = false;
let lastWaveText = '';
let lastScoreText = '';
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
let lastDashText = '';
let lastDashCooling = false;

// Cache metadata for dynamically synthesized AI perks so #perkStrip renders exact icon/name/style
const aiPerkMeta = new Map();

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

  // Aegis Energy Shield bar (shown alongside Hull when shieldMax > 0)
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

  // Active tactical buff pill (e.g. "⚡ FRENZY 5.2s")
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

  // Open-World Sector telemetry pill ("SEC 0,0 • OBSIDIAN VOID" + gold ×1.4 ✦ bonus)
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

  // Optional uncapped FPS pill (green >= 90, cyan >= 55, amber < 55)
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

  // Dash cooldown
  const cooling = (data.dashTimer || 0) > 0;
  if (cooling !== lastDashCooling) {
    el.dashBtn.classList.toggle('cooling', cooling);
    lastDashCooling = cooling;
  }
  const nextDashText = cooling ? `${Number(data.dashTimer).toFixed(1)}s` : 'READY';
  if (nextDashText !== lastDashText) {
    el.dashSub.textContent = nextDashText;
    lastDashText = nextDashText;
  }
}

function handlePerkStripUpdate(perksMap) {
  el.perkStrip.innerHTML = '';
  if (!perksMap) return;
  for (const [id, lvl] of Object.entries(perksMap)) {
    if (!lvl) continue;
    const pk = PERK_BY_ID.get(id) || aiPerkMeta.get(id) || getPerkById(id);
    if (!pk) continue;
    const isAi = Boolean(pk.isAiGenerated);
    const isCursed = Boolean(pk.isCursed || pk.rarity === 'cursed');
    const chip = document.createElement('div');
    let chipClass = 'perk-chip';
    if (isAi && isCursed) chipClass += ' ai-synth ai-mutation';
    else if (isAi) chipClass += ' ai-synth';
    else if (isCursed) chipClass += ' cursed';
    chip.className = chipClass;
    chip.textContent = `${pk.icon || '✦'} ${lvl}`;
    const suffix = isAi
      ? ` (${pk.aiTag || (isCursed ? '✦ AI MUTATION' : '✦ AI SYNTH')})`
      : isCursed
        ? ' (Overclock)'
        : '';
    chip.title = `${pk.name} Lv.${lvl}${suffix}`;
    el.perkStrip.appendChild(chip);
  }
}

/* =========================================================
   6. ENHANCED LEVEL-UP PERK DRAFT MODAL (Common/Rare/Epic/OVERCLOCK/AI SYNTH)
   ========================================================= */
function handleLevelUp(level, choices, rerollsLeft) {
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
  const totalEarned = summary.totalEarned || 0;
  saveData.credits += totalEarned;

  saveData.stats.runs += 1;
  saveData.stats.totalKills += summary.kills || 0;
  saveData.stats.bossesDefeated += summary.bossesDefeated || 0;
  if (summary.score > saveData.stats.bestScore) saveData.stats.bestScore = summary.score;
  if (summary.wave > saveData.stats.bestWave) saveData.stats.bestWave = summary.wave;
  if (summary.level > saveData.stats.bestLevel) saveData.stats.bestLevel = summary.level;

  // Milestone ship unlocks (backwards-compatible with v1!)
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

  saveData.leaderboard.push({
    pilot: saveData.pilotName || 'ACE-01',
    score: summary.score || 0,
    wave: summary.wave || 1,
    level: summary.level || 1,
    kills: summary.kills || 0,
    shipName: summary.shipName || 'Star Dart',
    date: Date.now()
  });
  saveData.leaderboard.sort((a, b) => b.score - a.score);
  saveData.leaderboard = saveData.leaderboard.slice(0, 10);
  persistSave();

  el.perkOverlay.classList.add('hidden');
  el.pauseOverlay.classList.add('hidden');
  resetSelfDestructArm();

  el.goShipLine.textContent = `${summary.shipName} (${summary.shipCategory}) • Pilot ${saveData.pilotName}`;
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
    if (isPaused) {
      const snap = engine.getRunSnapshot();
      const sectorTag = snap.sector
        ? ` • SEC ${snap.sector.sx},${snap.sector.sy}`
        : '';
      el.pauseSummary.textContent = `${snap.shipName} • Wave ${snap.wave} • Level ${snap.level} • Score ${snap.score.toLocaleString()}${sectorTag}`;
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
   9. GRAPHICS / PERFORMANCE & AUTO-PICK CONTROLS (Synced in Guide & Pause)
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
   10. HANGAR + INTERACTIVE CRAFT CUSTOMIZER STUDIO
   ========================================================= */
let customizerOpen = false;
let activeColorZone = 'hull'; // 'hull' | 'wings' | 'cockpit' | 'glow'
let previewRafId = null;

function getActiveShip() {
  return SHIP_BY_ID.get(saveData.selectedShip) || SHIPS[0];
}

function getActiveCustom() {
  return getShipCustomization(saveData, getActiveShip().id);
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

function createShipMiniCanvas(ship) {
  const c = document.createElement('canvas');
  c.width = 92;
  c.height = 92;
  c.style.width = '46px';
  c.style.height = '46px';
  c.dataset.shipMini = ship.id;
  drawShipMiniPreview(c, ship.id);
  return c;
}

function drawShipMiniPreview(canvasEl, shipId) {
  const g = canvasEl.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, canvasEl.width, canvasEl.height);
  g.save();
  g.scale(2, 2);
  g.translate(23, 23);
  g.rotate(-Math.PI / 4);
  const custom = getShipCustomization(saveData, shipId);
  drawShipDetailed(g, shipId, custom, 0.75, 13.5);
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

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, cssW, cssH);

    // Subtle concentric holographic ring under the craft
    const cx = cssW * 0.5;
    const cy = cssH * 0.52 + Math.sin(t * 2.4) * 3.5;
    g.strokeStyle = 'rgba(56, 189, 248, 0.2)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(cx, cssH * 0.52, 41, 0, Math.PI * 2);
    g.stroke();

    // Live rotating + banking motion so wings, hull, cockpit & thrusters shine
    const baseAngle = -Math.PI / 2 + Math.sin(t * 1.15) * 0.42 + t * 0.45;
    const bankScaleY = 0.88 + 0.12 * Math.cos(t * 2.1);

    g.save();
    g.translate(cx, cy);
    g.rotate(baseAngle);
    g.scale(1, bankScaleY);
    drawShipDetailed(g, ship.id, custom, t, 28, { boost: Math.sin(t * 2.5) > 0.45 });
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

function buildCustomizerStaticControls() {
  // Wing Style Pills (all 6 WING_STYLES)
  el.wingStyleGrid.innerHTML = '';
  WING_STYLES.forEach((w) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wing-pill';
    btn.dataset.wing = w.id;
    btn.textContent = w.name;
    btn.title = w.desc;
    btn.addEventListener('click', () => {
      updateSelectedShipCustom((next) => {
        next.wingStyle = w.id;
      });
      SFX.uiClick();
    });
    el.wingStyleGrid.appendChild(btn);
  });

  // 4-Part Color Zone Tabs (Hull, Wings, Cockpit, Glow)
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

  // Native <input type="color"> picker for unlimited custom colors
  el.customColorPicker.addEventListener('input', () => {
    const val = normalizeHex(el.customColorPicker.value);
    updateSelectedShipCustom((next) => {
      next.colors[activeColorZone] = val;
    });
  });

  // 6 Quick Paint Presets
  el.paintPresetGrid.innerHTML = '';
  COLOR_PRESETS.forEach((preset) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-btn';
    btn.dataset.preset = preset.id;
    btn.innerHTML = `
      <span>${escapeHtml(preset.name)}</span>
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

  el.selectedCraftName.textContent = `${ship.name} • ${wingDef.name}`;
  el.customizerCraftTitle.textContent = `${ship.name} (${ship.category})`;
  el.customizerWingDesc.textContent = wingDef.desc;
  el.activeWingName.textContent = wingDef.name;

  // Highlight active wing pill
  el.wingStyleGrid.querySelectorAll('.wing-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.wing === custom.wingStyle);
  });

  // Update 4-zone color dots & active zone tab
  const zoneLabels = { hull: 'HULL', wings: 'WINGS', cockpit: 'COCKPIT', glow: 'GLOW / THRUSTERS' };
  el.activeZoneLabel.textContent = zoneLabels[activeColorZone] || 'HULL';
  el.colorZoneTabs.querySelectorAll('.zone-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.zone === activeColorZone);
    const dot = tab.querySelector('.zone-dot');
    if (dot && custom.colors[tab.dataset.zone]) {
      dot.style.background = custom.colors[tab.dataset.zone];
    }
  });

  // Sync swatches & native color input to active zone's hex
  const activeHex = normalizeHex(custom.colors[activeColorZone]);
  el.customColorPicker.value = activeHex;
  el.customColorHex.textContent = activeHex.toUpperCase();

  el.colorSwatchGrid.querySelectorAll('.swatch-btn').forEach((sw) => {
    sw.classList.toggle('active', sw.dataset.hex === activeHex);
  });
}

function renderHangar() {
  el.creditsDisplay.textContent = saveData.credits.toLocaleString();
  el.shipGrid.innerHTML = '';

  SHIPS.forEach((ship) => {
    const unlocked = saveData.unlockedShips.includes(ship.id);
    const selected = saveData.selectedShip === ship.id;
    const canBuy = !unlocked && saveData.credits >= ship.cost;

    const card = document.createElement('div');
    card.className = 'ship-card' + (selected ? ' selected' : '') + (!unlocked ? ' locked' : '');
    card.dataset.shipId = ship.id;

    const head = document.createElement('div');
    head.className = 'ship-head';
    const prev = document.createElement('div');
    prev.className = 'ship-preview';
    prev.appendChild(createShipMiniCanvas(ship));

    const cat = document.createElement('span');
    cat.className = 'ship-cat';
    cat.style.color = ship.color || ship.defaultColors?.wings || '#38bdf8';
    cat.textContent = ship.category;

    head.append(prev, cat);

    const name = document.createElement('div');
    name.className = 'ship-name';
    name.textContent = (selected ? '✓ ' : '') + ship.name;

    const weapon = document.createElement('div');
    weapon.className = 'ship-weapon';
    weapon.textContent = ship.weaponName;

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

    card.append(head, name, weapon, passive, bars);

    if (!unlocked) {
      const hint = document.createElement('div');
      hint.className = 'unlock-hint';
      hint.textContent = ship.milestoneText;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'unlock-btn' + (canBuy ? ' can-buy' : '');
      btn.textContent = canBuy ? `UNLOCK NOW • ✦ ${ship.cost}` : `🔒 ✦ ${ship.cost}`;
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

function renderLeaderboard() {
  el.statBestScore.textContent = saveData.stats.bestScore.toLocaleString();
  el.statBestWave.textContent = saveData.stats.bestWave;
  el.statTotalKills.textContent = saveData.stats.totalKills.toLocaleString();
  el.statShips.textContent = `${saveData.unlockedShips.length} / ${SHIPS.length}`;

  el.lbList.innerHTML = '';
  if (!saveData.leaderboard.length) {
    el.lbList.innerHTML =
      '<div class="stat-card" style="text-align:center;color:#94a3b8;font-size:12px;">No sorties recorded yet. Launch a run to set your first record!</div>';
    return;
  }

  saveData.leaderboard.forEach((entry, idx) => {
    const row = document.createElement('div');
    row.className = 'lb-row';
    row.innerHTML = `
      <div class="lb-rank">#${idx + 1}</div>
      <div class="lb-main">
        <div class="lb-pilot">${escapeHtml(entry.pilot)}</div>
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

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    const target = document.getElementById('tab-' + btn.dataset.tab);
    if (target) target.classList.add('active');
    SFX.uiClick();
    if (btn.dataset.tab === 'leaderboard') renderLeaderboard();
    if (btn.dataset.tab === 'hangar' && customizerOpen) startPreviewLoop();
    else stopPreviewLoop();
  });
});

el.resetSaveBtn.addEventListener('click', () => {
  if (confirm('Reset all local unlocked crafts, paint jobs, credits, and records?')) {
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
    renderLeaderboard();
  }
});

function launchSortie() {
  SFX.unlockAudio();
  SFX.uiClick();
  const ship = getActiveShip();
  const custom = getShipCustomization(saveData, ship.id);

  aiPerkMeta.clear();
  resetSelfDestructArm();
  lastSectorText = '';
  lastSectorBonusText = '';
  lastSectorBonusVisible = false;
  el.sectorText.textContent = 'SEC 0,0 • OBSIDIAN VOID';
  el.sectorBonus.style.display = 'none';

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
    autoPickPerks: saveData.autoPickPerks
  });
}

function returnToMenu() {
  SFX.uiClick();
  resetSelfDestructArm();
  engine.stopToMenu();
  el.hud.style.display = 'none';
  el.pauseOverlay.classList.add('hidden');
  el.perkOverlay.classList.add('hidden');
  el.gameOverOverlay.classList.add('hidden');
  el.menuOverlay.classList.remove('hidden');
  renderHangar();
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

// Zero-latency mobile Dash tap (prevent canvas joystick hijack)
el.dashBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  engine.triggerDash();
});

/* =========================================================
   12. BOOTSTRAP INITIAL UI
   ========================================================= */
buildCustomizerStaticControls();
renderHangar();
renderLeaderboard();
