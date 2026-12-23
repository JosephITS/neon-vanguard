// Neon Vanguard v4 — Full-Fledged Shop Catalog, Progression Scaling & Bonus Engine

/* =========================================================
   1. CONSTANTS & SHOP CATEGORIES
   ========================================================= */
export const MAX_EQUIPPED_RELICS = 2;

export const STANDARD_WINGS = [
  'swept',
  'delta',
  'forward',
  'xwing',
  'saucer',
  'vtol',
];

const STANDARD_WING_SET = new Set(STANDARD_WINGS);

export const SHOP_CATEGORIES = [
  { id: 'upgrades', label: 'Core Upgrades', icon: '⚡' },
  { id: 'relics', label: 'Combat Relics', icon: '🔮' },
  { id: 'cosmetics', label: 'Trails & Style', icon: '🎨' },
  { id: 'mythics', label: 'Mythic Vault', icon: '👑' },
];

/* =========================================================
   2. PERMANENT MULTI-RANK CORE UPGRADES (8)
   ========================================================= */
export const SHOP_UPGRADES = [
  {
    id: 'hull_plating',
    name: 'Titanium Hull Plating',
    icon: '🛡️',
    category: 'upgrades',
    rarity: 'common',
    maxRank: 10,
    baseCost: 600,
    costMult: 2.15,
    desc: 'Reinforces every craft with layered titanium-carbide hull plates for higher Max HP and flat damage reduction.',
    perRankLabel: '+14 Max HP & +1.5% Armor per rank',
    perRank: { hp: 14, armor: 0.015 },
    effectText: (rank) => {
      const r = Math.max(0, Math.floor(Number(rank) || 0));
      const armorPct = (r * 1.5).toFixed(1).replace(/\.0$/, '');
      return `+${r * 14} Max HP & +${armorPct}% Armor`;
    },
  },
  {
    id: 'plasma_core',
    name: 'Plasma Core Overclock',
    icon: '⚡',
    category: 'upgrades',
    rarity: 'common',
    maxRank: 10,
    baseCost: 800,
    costMult: 2.2,
    desc: 'Overvolts weapon plasma conduits across your entire hangar for permanently amplified firepower.',
    perRankLabel: '+8% Base Damage per rank',
    perRank: { damagePct: 8 },
    effectText: (rank) => {
      const r = Math.max(0, Math.floor(Number(rank) || 0));
      return `+${r * 8}% Base Damage`;
    },
  },
  {
    id: 'nitro_injector',
    name: 'Nitro & Thruster Injector',
    icon: '🚀',
    category: 'upgrades',
    rarity: 'common',
    maxRank: 8,
    baseCost: 750,
    costMult: 2.25,
    desc: 'Tunes twin vector thrusters and fuel cells for superior agility, longer Nitro burn, and faster ability recharge.',
    perRankLabel: '+4% Speed & +12% Nitro/Dash Efficiency per rank',
    perRank: { speedPct: 4, nitroPct: 12 },
    effectText: (rank) => {
      const r = Math.max(0, Math.floor(Number(rank) || 0));
      return `+${r * 4}% Speed & +${r * 12}% Nitro/Dash Efficiency`;
    },
  },
  {
    id: 'credit_extractor',
    name: 'Quantum Credit Extractor',
    icon: '💎',
    category: 'upgrades',
    rarity: 'rare',
    maxRank: 8,
    baseCost: 1200,
    costMult: 2.35,
    desc: 'Extracts hyper-dense salvage isotopes from destroyed vessels, permanently multiplying all Credit earnings.',
    perRankLabel: '+15% Permanent Credit Gain per rank',
    perRank: { creditPct: 15 },
    effectText: (rank) => {
      const r = Math.max(0, Math.floor(Number(rank) || 0));
      return `+${r * 15}% Credit Gain`;
    },
  },
  {
    id: 'reroll_dice',
    name: 'Tactical Reroll Matrix',
    icon: '🎲',
    category: 'upgrades',
    rarity: 'rare',
    maxRank: 5,
    baseCost: 2500,
    costMult: 2.8,
    desc: 'Expands onboard quantum forecasting to grant additional free perk draft rerolls on every level-up.',
    perRankLabel: '+1 Free Perk Reroll per level-up',
    perRank: { extraRerolls: 1 },
    effectText: (rank) => {
      const r = Math.max(0, Math.floor(Number(rank) || 0));
      return `+${r} Free Reroll${r === 1 ? '' : 's'} per level-up`;
    },
  },
  {
    id: 'aegis_precharge',
    name: 'Aegis Pre-Charger',
    icon: '💠',
    category: 'upgrades',
    rarity: 'epic',
    maxRank: 6,
    baseCost: 3000,
    costMult: 2.6,
    desc: 'Launches every sortie with a pre-charged, rechargeable Aegis barrier that absorbs incoming fire.',
    perRankLabel: 'Start every run with +25 rechargeable Aegis Shield per rank',
    perRank: { startShield: 25 },
    effectText: (rank) => {
      const r = Math.max(0, Math.floor(Number(rank) || 0));
      return `+${r * 25} Starting Aegis Shield`;
    },
  },
  {
    id: 'magnet_coil',
    name: 'Deep-Space Magnet Coil',
    icon: '🧲',
    category: 'upgrades',
    rarity: 'common',
    maxRank: 6,
    baseCost: 900,
    costMult: 2.3,
    desc: 'Boosts tractor field harmonics to sweep up distant XP shards, credits, and tactical drops effortlessly.',
    perRankLabel: '+22 Pickup Magnet Radius per rank',
    perRank: { magnetBonus: 22 },
    effectText: (rank) => {
      const r = Math.max(0, Math.floor(Number(rank) || 0));
      return `+${r * 22} Pickup Magnet Radius`;
    },
  },
  {
    id: 'second_wind',
    name: 'Emergency Revive Core',
    icon: '❤️‍🔥',
    category: 'upgrades',
    rarity: 'mythic',
    maxRank: 3,
    baseCost: 45000,
    costMult: 4.5,
    desc: 'Triggers an emergency nanite reconstruction upon fatal damage — restores 60% HP and unleashes a bullet-clearing EMP blast!',
    perRankLabel: '+1 Second Wind Revive per run (60% HP + EMP)',
    perRank: { revives: 1 },
    effectText: (rank) => {
      const r = Math.max(0, Math.floor(Number(rank) || 0));
      return `+${r} Second Wind Revive${r === 1 ? '' : 's'} per run`;
    },
  },
];

/* =========================================================
   3. EQUIPPABLE COMBAT RELICS (6, MAX 2 EQUIPPED)
   ========================================================= */
export const SHOP_RELICS = [
  {
    id: 'bounty_chip',
    name: 'Bounty Hunter Chip',
    icon: '🪙',
    category: 'relics',
    rarity: 'rare',
    cost: 40000,
    accent: '#38bdf8',
    shortEffect: '+70% Boss & Fused Credits',
    desc: 'Bosses & Fused Super-Ships drop +70% more Credits.',
  },
  {
    id: 'medic_pod',
    name: 'Autonomous Medic Pod',
    icon: '🩺',
    category: 'relics',
    rarity: 'rare',
    cost: 85000,
    accent: '#34d399',
    shortEffect: 'Healer Drone (+3 HP / 4s)',
    desc: 'Deploys an autonomous Healer Drone alongside ANY craft that repairs +3 HP every 4s.',
  },
  {
    id: 'lucky_dice',
    name: 'Quantum Lucky Dice',
    icon: '🎰',
    category: 'relics',
    rarity: 'epic',
    cost: 180000,
    accent: '#c084fc',
    shortEffect: '2× All-Epic & AI Jackpot Odds',
    desc: 'Doubles odds of All-Epic & AI Jackpot perk drafts!',
  },
  {
    id: 'vampire_fang',
    name: 'Crimson Vampire Fang',
    icon: '🩸',
    category: 'relics',
    rarity: 'epic',
    cost: 350000,
    accent: '#f43f5e',
    shortEffect: '+18 HP Boss/Elite & +0.6 HP/Crit',
    desc: 'Critical hits & Boss/Fused kills siphon Hull HP (+18 HP on elite/boss kill, +0.6 HP per crit).',
  },
  {
    id: 'overlord_crown',
    name: 'Overlord Command Crown',
    icon: '👑',
    category: 'relics',
    rarity: 'mythic',
    cost: 1200000,
    accent: '#fbbf24',
    shortEffect: 'Start Lv.3 & +18% All DMG',
    desc: 'Start every run at Level 3 with +18% all weapon damage & golden command aura.',
  },
  {
    id: 'singularity_engine',
    name: 'Singularity Core Engine',
    icon: '🕳️',
    category: 'relics',
    rarity: 'mythic',
    cost: 3500000,
    accent: '#e879f9',
    shortEffect: 'Mini Black Holes & +30% DMG',
    desc: 'Periodically spawns devastating miniature Black Holes + +30% Global Damage!',
  },
];

/* =========================================================
   4. COSMETICS: TRAILS, EXOTIC WINGS, FINISHES & AURA (13)
   ========================================================= */
export const SHOP_COSMETICS = [
  // --- Thruster Trails ---
  {
    id: 'plasma_blue',
    subType: 'trail',
    category: 'cosmetics',
    name: 'Plasma Blue',
    icon: '💧',
    rarity: 'common',
    cost: 0,
    defaultOwned: true,
    desc: 'Standard cyan plasma trail.',
    previewColors: ['#38bdf8', '#22d3ee', '#e0f2fe'],
  },
  {
    id: 'inferno_flame',
    subType: 'trail',
    category: 'cosmetics',
    name: 'Inferno Flame',
    icon: '🔥',
    rarity: 'common',
    cost: 8000,
    desc: 'Blazing orange-amber afterburner fire trail.',
    previewColors: ['#f97316', '#fbbf24', '#fef08a'],
  },
  {
    id: 'void_lightning',
    subType: 'trail',
    category: 'cosmetics',
    name: 'Void Lightning',
    icon: '⚡',
    rarity: 'rare',
    cost: 35000,
    desc: 'Crackling violet-cyan electric arcs behind thrusters.',
    previewColors: ['#8b5cf6', '#22d3ee', '#e0e7ff'],
  },
  {
    id: 'sakura_cyber',
    subType: 'trail',
    category: 'cosmetics',
    name: 'Cyber Sakura',
    icon: '🌸',
    rarity: 'rare',
    cost: 95000,
    desc: 'Neon magenta-rose cyber blossom sparks.',
    previewColors: ['#ec4899', '#fb7185', '#fbcfe8'],
  },
  {
    id: 'prismatic_hyper',
    subType: 'trail',
    category: 'cosmetics',
    name: 'Prismatic Hyper',
    icon: '🌈',
    rarity: 'epic',
    cost: 280000,
    desc: 'Shifting full-spectrum rainbow hyper-trail.',
    previewColors: ['#f43f5e', '#facc15', '#22d3ee', '#a855f7'],
  },
  {
    id: 'stardust_galaxy',
    subType: 'trail',
    category: 'cosmetics',
    name: 'Stardust Galaxy',
    icon: '🌌',
    rarity: 'mythic',
    cost: 680000,
    desc: 'Deep cosmos gold-indigo stardust nebula wake.',
    previewColors: ['#312e81', '#818cf8', '#fbbf24', '#fef3c7'],
  },

  // --- Exotic Unlockable Wings (matching ships.js WING_STYLES) ---
  {
    id: 'wing_seraphim',
    subType: 'wing',
    category: 'cosmetics',
    wingId: 'seraphim',
    name: 'Seraphim Wing Array',
    icon: '🪽',
    rarity: 'epic',
    cost: 120000,
    desc: 'Angelic multi-feather neon seraphim wing array unlocked for every ship in the Craft Customizer.',
    previewColors: ['#fef08a', '#fbbf24', '#38bdf8'],
  },
  {
    id: 'wing_scythe',
    subType: 'wing',
    category: 'cosmetics',
    wingId: 'scythe',
    name: 'Reaper Scythe Blades',
    icon: '⚔️',
    rarity: 'epic',
    cost: 320000,
    desc: 'Swept twin obsidian-plasma reaper blades unlocked for every ship in the Craft Customizer.',
    previewColors: ['#1e293b', '#f43f5e', '#fb7185'],
  },
  {
    id: 'wing_quantum_crown',
    subType: 'wing',
    category: 'cosmetics',
    wingId: 'quantum_crown',
    name: 'Quantum Crown Wings',
    icon: '💠',
    rarity: 'mythic',
    cost: 850000,
    desc: 'Floating segmented holographic energy ring-wings unlocked for every ship in the Craft Customizer.',
    previewColors: ['#22d3ee', '#a855f7', '#fef08a'],
  },

  // --- Exotic Paint Finishes (unlockable palettes for Craft Customizer) ---
  {
    id: 'finish_liquid_gold',
    subType: 'finish',
    category: 'cosmetics',
    name: 'Liquid Gold Finish',
    icon: '🥇',
    rarity: 'epic',
    cost: 150000,
    desc: 'Molten metallic gold hull coating with radiant solar trim for the Craft Customizer.',
    previewColors: ['#f59e0b', '#fde047', '#fffbeb', '#fbbf24'],
    presetColors: {
      hull: '#f59e0b',
      wings: '#fde047',
      cockpit: '#fffbeb',
      glow: '#fbbf24',
    },
  },
  {
    id: 'finish_obsidian_crimson',
    subType: 'finish',
    category: 'cosmetics',
    name: 'Obsidian Crimson Finish',
    icon: '♦️',
    rarity: 'epic',
    cost: 220000,
    desc: 'Stealth obsidian armor plating paired with razor-bright crimson plasma trim.',
    previewColors: ['#1e293b', '#e11d48', '#fda4af', '#f43f5e'],
    presetColors: {
      hull: '#1e293b',
      wings: '#e11d48',
      cockpit: '#fda4af',
      glow: '#f43f5e',
    },
  },
  {
    id: 'finish_holo_prism',
    subType: 'finish',
    category: 'cosmetics',
    name: 'Holo Prism Finish',
    icon: '✨',
    rarity: 'mythic',
    cost: 500000,
    desc: 'Iridescent violet-cyan holographic spectrum finish forged in deep-space prism vaults.',
    previewColors: ['#a855f7', '#22d3ee', '#fef08a', '#f472b6'],
    presetColors: {
      hull: '#a855f7',
      wings: '#22d3ee',
      cockpit: '#fef08a',
      glow: '#f472b6',
    },
  },

  // --- Ultimate Prestige Aura ---
  {
    id: 'sovereign_aura',
    subType: 'aura',
    category: 'cosmetics',
    name: 'Galactic Sovereign Aura',
    icon: '👑',
    rarity: 'mythic',
    cost: 5000000,
    desc: 'Ultimate Galactic Sovereign Status — radiant golden orbital crown around your ship, rainbow nova explosions, +15% global credits & [SOVEREIGN] badge on Leaderboard!',
    previewColors: ['#fbbf24', '#fef08a', '#22d3ee', '#f472b6'],
  },
];

/* =========================================================
   5. MYTHIC VAULT EXCLUSIVE SHIPS (2, LINKED TO ships.js)
   ========================================================= */
export const SHOP_MYTHIC_SHIPS = [
  {
    id: 'solaris_apex',
    shipId: 'solaris_apex',
    category: 'mythics',
    name: 'Solaris Apex',
    subtitle: 'Solar Striker',
    icon: '☀️',
    rarity: 'mythic',
    cost: 500000,
    defaultWing: 'seraphim',
    desc: 'Twin Prismatic Continuous Lasers + Built-In Solar Healer Drone + Hold-to-Nitro Solar Flare.',
    highlights: [
      'Twin Prismatic Continuous Lasers',
      'Built-In Solar Healer Drone',
      'Hold-to-Nitro Solar Flare',
    ],
    previewColors: ['#f59e0b', '#fde047', '#fffbeb', '#fb923c'],
  },
  {
    id: 'chronos_sovereign',
    shipId: 'chronos_sovereign',
    category: 'mythics',
    name: 'Chronos Sovereign',
    subtitle: 'Relic Super-Fighter',
    icon: '⏳',
    rarity: 'mythic',
    cost: 2500000,
    defaultWing: 'quantum_crown',
    desc: 'Auto-Lock Void Lance + Dual Quantum Beams + Periodic Rift Wave AoE + Time-Slow Chronos Nitro!',
    highlights: [
      'Auto-Lock Void Lance + Dual Quantum Beams',
      'Periodic 3.2s Rift Wave AoE',
      'Time-Slow Chronos Nitro & Healer Drone',
    ],
    previewColors: ['#1e1b4b', '#22d3ee', '#fef08a', '#e879f9'],
  },
];

/* =========================================================
   6. INTERNAL LOOKUP MAPS
   ========================================================= */
const UPGRADE_BY_ID = new Map(SHOP_UPGRADES.map((u) => [u.id, u]));
const RELIC_BY_ID = new Map(SHOP_RELICS.map((r) => [r.id, r]));
const COSMETIC_BY_ID = new Map(SHOP_COSMETICS.map((c) => [c.id, c]));
const MYTHIC_SHIP_BY_ID = new Map(SHOP_MYTHIC_SHIPS.map((s) => [s.id, s]));

const EXOTIC_WING_COSMETIC_BY_WING_ID = new Map(
  SHOP_COSMETICS
    .filter((c) => c.subType === 'wing' && c.wingId)
    .map((c) => [c.wingId, c.id])
);

const DEFAULT_TRAIL_ID = 'plasma_blue';

/* =========================================================
   7. LOOKUP & SAVE NORMALIZATION HELPERS
   ========================================================= */
export function getUpgradeById(id) {
  return UPGRADE_BY_ID.get(id) || null;
}

export function getRelicById(id) {
  return RELIC_BY_ID.get(id) || null;
}

export function getCosmeticById(id) {
  return COSMETIC_BY_ID.get(id) || null;
}

export function getMythicShipById(id) {
  return MYTHIC_SHIP_BY_ID.get(id) || null;
}

export function getTrailConfig(trailId) {
  const item = COSMETIC_BY_ID.get(trailId);
  if (item && item.subType === 'trail') return item;
  return COSMETIC_BY_ID.get(DEFAULT_TRAIL_ID);
}

/**
 * Ensures `saveData.shop` exists and is cleanly normalized without clobbering
 * any existing fields on `saveData`. Mutates `saveData.shop` in-place when
 * passed an object and returns `saveData`.
 */
export function normalizeShopSave(saveData) {
  const target =
    saveData && typeof saveData === 'object' && !Array.isArray(saveData)
      ? saveData
      : {};

  const raw =
    target.shop && typeof target.shop === 'object' && !Array.isArray(target.shop)
      ? target.shop
      : {};

  // Sanitize upgrade ranks (clamped integers within 0..maxRank)
  const upgrades = {};
  if (raw.upgrades && typeof raw.upgrades === 'object' && !Array.isArray(raw.upgrades)) {
    for (const [id, val] of Object.entries(raw.upgrades)) {
      const def = UPGRADE_BY_ID.get(id);
      if (!def) continue;
      const clamped = Math.max(0, Math.min(def.maxRank, Math.floor(Number(val) || 0)));
      if (clamped > 0) {
        upgrades[id] = clamped;
      }
    }
  }

  // Sanitize owned & equipped relics
  const ownedRelicSet = new Set();
  if (Array.isArray(raw.ownedRelics)) {
    for (const id of raw.ownedRelics) {
      if (typeof id === 'string' && RELIC_BY_ID.has(id)) {
        ownedRelicSet.add(id);
      }
    }
  }
  const ownedRelics = Array.from(ownedRelicSet);

  const equippedRelics = [];
  if (Array.isArray(raw.equippedRelics)) {
    const seenEquipped = new Set();
    for (const id of raw.equippedRelics) {
      if (
        typeof id === 'string' &&
        ownedRelicSet.has(id) &&
        !seenEquipped.has(id) &&
        equippedRelics.length < MAX_EQUIPPED_RELICS
      ) {
        seenEquipped.add(id);
        equippedRelics.push(id);
      }
    }
  }

  // Sanitize owned cosmetics (always includes default 'plasma_blue' trail)
  const ownedCosmeticSet = new Set([DEFAULT_TRAIL_ID]);
  if (Array.isArray(raw.ownedCosmetics)) {
    for (const id of raw.ownedCosmetics) {
      if (typeof id === 'string' && COSMETIC_BY_ID.has(id)) {
        ownedCosmeticSet.add(id);
      }
    }
  }
  const ownedCosmetics = Array.from(ownedCosmeticSet);

  // Sanitize equipped trail
  const rawTrail = typeof raw.equippedTrail === 'string' ? raw.equippedTrail : DEFAULT_TRAIL_ID;
  const trailItem = COSMETIC_BY_ID.get(rawTrail);
  const equippedTrail =
    trailItem && trailItem.subType === 'trail' && ownedCosmeticSet.has(rawTrail)
      ? rawTrail
      : DEFAULT_TRAIL_ID;

  // Sanitize equipped prestige aura
  const rawAura = typeof raw.equippedAura === 'string' ? raw.equippedAura : null;
  const auraItem = rawAura ? COSMETIC_BY_ID.get(rawAura) : null;
  const equippedAura =
    auraItem && auraItem.subType === 'aura' && ownedCosmeticSet.has(rawAura)
      ? rawAura
      : null;

  target.shop = {
    upgrades,
    ownedRelics,
    equippedRelics,
    ownedCosmetics,
    equippedTrail,
    equippedAura,
  };

  return target;
}

/**
 * Returns the integer credit cost for upgrading `upgrade` from `currentRank` to `currentRank + 1`.
 * Accepts either an upgrade definition object or an upgrade ID string.
 */
export function getUpgradeCost(upgrade, currentRank = 0) {
  const def = typeof upgrade === 'string' ? UPGRADE_BY_ID.get(upgrade) : upgrade;
  if (!def || typeof def.baseCost !== 'number' || typeof def.costMult !== 'number') {
    return 0;
  }
  const rank = Math.max(0, Math.floor(Number(currentRank) || 0));
  return Math.round(def.baseCost * Math.pow(def.costMult, rank));
}

/**
 * Returns true if the given wingId is available in the Craft Customizer.
 * Standard wings (swept, delta, forward, xwing, saucer, vtol) are always unlocked.
 * Exotic wings (seraphim, scythe, quantum_crown) require owning their matching shop cosmetic.
 */
export function isWingUnlocked(saveData, wingId) {
  if (typeof wingId !== 'string') return false;
  if (STANDARD_WING_SET.has(wingId)) return true;

  const cosmeticId = EXOTIC_WING_COSMETIC_BY_WING_ID.get(wingId);
  if (!cosmeticId) return false;

  const owned = saveData?.shop?.ownedCosmetics;
  return Array.isArray(owned) && owned.includes(cosmeticId);
}

/**
 * Returns true if the given exotic paint finish cosmetic ID is owned.
 */
export function isFinishUnlocked(saveData, finishId) {
  const item = COSMETIC_BY_ID.get(finishId);
  if (!item || item.subType !== 'finish') return false;
  const owned = saveData?.shop?.ownedCosmetics;
  return Array.isArray(owned) && owned.includes(finishId);
}

/**
 * Returns owned exotic paint finishes formatted for the Craft Customizer preset grid.
 */
export function getUnlockedExoticPresets(saveData) {
  const owned = Array.isArray(saveData?.shop?.ownedCosmetics)
    ? new Set(saveData.shop.ownedCosmetics)
    : new Set();

  return SHOP_COSMETICS
    .filter((c) => c.subType === 'finish' && c.presetColors && owned.has(c.id))
    .map((c) => ({
      id: c.id,
      name: c.name.replace(/\s+Finish$/i, ''),
      colors: { ...c.presetColors },
      exotic: true,
      rarity: c.rarity,
    }));
}

/**
 * Computes all gameplay & cosmetic bonuses granted by purchased upgrades,
 * equipped combat relics (max 2), and equipped cosmetics/aura.
 * Does not mutate `saveData`.
 */
export function computeShopBonuses(saveData) {
  const rawShop =
    saveData && typeof saveData.shop === 'object' && saveData.shop !== null
      ? saveData.shop
      : {};
  const rawUpgrades =
    rawShop.upgrades && typeof rawShop.upgrades === 'object' ? rawShop.upgrades : {};

  const getRank = (id) => {
    const def = UPGRADE_BY_ID.get(id);
    if (!def) return 0;
    return Math.max(0, Math.min(def.maxRank, Math.floor(Number(rawUpgrades[id]) || 0)));
  };

  // Resolve valid active relics (respecting ownership if ownedRelics is present, capped at MAX_EQUIPPED_RELICS)
  const hasOwnedRelicsArray = Array.isArray(rawShop.ownedRelics);
  const ownedRelicSet = hasOwnedRelicsArray
    ? new Set(rawShop.ownedRelics.filter((id) => RELIC_BY_ID.has(id)))
    : null;

  const activeRelics = new Set();
  if (Array.isArray(rawShop.equippedRelics)) {
    for (const id of rawShop.equippedRelics) {
      if (activeRelics.size >= MAX_EQUIPPED_RELICS) break;
      if (typeof id !== 'string' || !RELIC_BY_ID.has(id)) continue;
      if (ownedRelicSet && !ownedRelicSet.has(id)) continue;
      activeRelics.add(id);
    }
  }

  // Resolve valid equipped trail & prestige aura
  const hasOwnedCosmeticsArray = Array.isArray(rawShop.ownedCosmetics);
  const ownedCosmeticSet = hasOwnedCosmeticsArray
    ? new Set([DEFAULT_TRAIL_ID, ...rawShop.ownedCosmetics])
    : null;

  const rawTrail = typeof rawShop.equippedTrail === 'string' ? rawShop.equippedTrail : DEFAULT_TRAIL_ID;
  const trailDef = COSMETIC_BY_ID.get(rawTrail);
  const equippedTrail =
    trailDef && trailDef.subType === 'trail' && (!ownedCosmeticSet || ownedCosmeticSet.has(rawTrail))
      ? rawTrail
      : DEFAULT_TRAIL_ID;

  const rawAura = typeof rawShop.equippedAura === 'string' ? rawShop.equippedAura : null;
  const auraDef = rawAura ? COSMETIC_BY_ID.get(rawAura) : null;
  const sovereignAura = Boolean(
    rawAura === 'sovereign_aura' &&
    auraDef &&
    auraDef.subType === 'aura' &&
    (!ownedCosmeticSet || ownedCosmeticSet.has('sovereign_aura'))
  );

  // Core upgrade ranks
  const rHull = getRank('hull_plating');
  const rPlasma = getRank('plasma_core');
  const rNitro = getRank('nitro_injector');
  const rCredit = getRank('credit_extractor');
  const rReroll = getRank('reroll_dice');
  const rAegis = getRank('aegis_precharge');
  const rMagnet = getRank('magnet_coil');
  const rRevive = getRank('second_wind');

  // Equipped relic flags
  const hasBountyChip = activeRelics.has('bounty_chip');
  const hasMedicPod = activeRelics.has('medic_pod');
  const luckyDice = activeRelics.has('lucky_dice');
  const vampireRelic = activeRelics.has('vampire_fang');
  const overlordCrown = activeRelics.has('overlord_crown');
  const singularityRelic = activeRelics.has('singularity_engine');

  // Stat calculations (cleanly rounded to avoid floating-point noise)
  const bonusHp = rHull * 14;
  const bonusArmor = Number((rHull * 0.015).toFixed(4));

  let damageMult = 1 + rPlasma * 0.08;
  if (overlordCrown) damageMult *= 1.18;
  if (singularityRelic) damageMult *= 1.3;
  damageMult = Number(damageMult.toFixed(4));

  const speedMult = Number((1 + rNitro * 0.04).toFixed(4));
  const nitroMult = Number((1 + rNitro * 0.12).toFixed(4));

  let creditMult = 1 + rCredit * 0.15;
  if (sovereignAura) creditMult *= 1.15;
  creditMult = Number(creditMult.toFixed(4));

  const extraRerolls = rReroll;
  const startShield = rAegis * 25;
  const magnetBonus = rMagnet * 22;
  const revives = rRevive;

  const startLevel = overlordCrown ? 3 : 1;
  const bountyBossMult = hasBountyChip ? 1.7 : 1;

  return {
    bonusHp,
    bonusArmor,
    damageMult,
    speedMult,
    nitroMult,
    creditMult,
    extraRerolls,
    startShield,
    magnetBonus,
    revives,
    startLevel,
    luckyDice,
    bountyBossMult,
    hasMedicPod,
    vampireRelic,
    singularityRelic,
    overlordCrown,
    sovereignAura,
    equippedTrail,
  };
}

/* =========================================================
   8. CREDIT FORMATTING HELPERS
   ========================================================= */
function formatScaled(value, decimals) {
  return value.toFixed(decimals).replace(/\.?0+$/, '');
}

/**
 * Formats credit numbers cleanly.
 * - Default (`compact = true`): `1,250`, `45K`, `450K`, `2.5M`, `5M` for compact pills/buttons.
 * - Exact (`compact = false` or `{ compact: false }`): full comma-separated string (`2,500,000`).
 */
export function formatCredits(n, options = true) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '0';

  const compact =
    typeof options === 'boolean'
      ? options
      : options && typeof options === 'object' && 'compact' in options
        ? Boolean(options.compact)
        : true;

  const sign = num < 0 ? '-' : '';
  const abs = Math.floor(Math.abs(num));

  if (!compact || abs < 10000) {
    return `${sign}${abs.toLocaleString('en-US')}`;
  }

  if (abs >= 999_950_000) {
    return `${sign}${formatScaled(abs / 1_000_000_000, 2)}B`;
  }

  if (abs >= 999_950) {
    return `${sign}${formatScaled(abs / 1_000_000, 2)}M`;
  }

  return `${sign}${formatScaled(abs / 1_000, 1)}K`;
}
