/* =========================================================
   NEON VANGUARD v4 — TACTICAL PICKUPS, STAT CAPS & RNG PERK DRAFTS
   ========================================================= */

import {
  STAT_CAPS,
  clampPlayerStats,
  applyDiminishingMult,
  applyDiminishingAdd,
  applyDronePerk,
  generateAiPerk,
  getAiPerkById
} from './ai-generator.js';

export { STAT_CAPS, clampPlayerStats };

export const TACTICAL_PICKUPS = {
  magnet: {
    id: 'magnet',
    name: 'MAGNET STORM',
    color: '#38bdf8',
    icon: 'M',
    desc: 'Vacuums every XP shard & credit on the map!'
  },
  frenzy: {
    id: 'frenzy',
    name: 'OVERDRIVE FRENZY',
    color: '#f97316',
    icon: '⚡',
    duration: 7,
    desc: '+80% fire rate & +25% move speed for 7s'
  },
  nuke: {
    id: 'nuke',
    name: 'EMP NOVA CORE',
    color: '#f43f5e',
    icon: '✦',
    desc: 'Massive shockwave vaporizing nearby foes & bullets'
  },
  repair: {
    id: 'repair',
    name: 'REPAIR CRATE',
    color: '#4ade80',
    icon: '+',
    desc: 'Restores 35% Hull HP'
  }
};

export const PERKS = [
  /* -------------------------------------------------------
     A. CORE & UPGRADED CLASSICS (10)
     ------------------------------------------------------- */
  {
    id: 'multishot',
    name: 'Split Volley',
    icon: '🔱',
    rarity: 'epic',
    isCursed: false,
    maxLevel: 4,
    upside: (lvl) => `+1 extra primary projectile per shot (Total bonus: +${lvl}).`,
    drawback: () => null,
    desc: (lvl) => `Add +1 extra primary projectile per shot (Total bonus: +${lvl}).`,
    apply: (p) => {
      if ((p.extraProj || 0) >= STAT_CAPS.maxExtraProj) {
        p.extraProj = STAT_CAPS.maxExtraProj;
        p.damageMult = applyDiminishingMult(p.damageMult || 1, 0.14, STAT_CAPS.maxDamageMult, 1);
      } else {
        p.extraProj = (p.extraProj || 0) + 1;
      }
      clampPlayerStats(p);
    }
  },
  {
    id: 'firerate',
    name: 'Overclocked Loader',
    icon: '⚡',
    rarity: 'common',
    isCursed: false,
    maxLevel: 6,
    upside: () => '+22% weapon fire rate.',
    drawback: () => null,
    desc: () => '+22% weapon fire rate.',
    apply: (p) => {
      p.fireRateMult = applyDiminishingMult(p.fireRateMult || 1, 0.22, STAT_CAPS.maxFireRateMult, 1);
      clampPlayerStats(p);
    }
  },
  {
    id: 'damage',
    name: 'Plasma Amplifier',
    icon: '🔥',
    rarity: 'common',
    isCursed: false,
    maxLevel: 6,
    upside: () => '+26% all weapon & ability damage.',
    drawback: () => null,
    desc: () => '+26% all weapon & ability damage.',
    apply: (p) => {
      p.damageMult = applyDiminishingMult(p.damageMult || 1, 0.26, STAT_CAPS.maxDamageMult, 1);
      clampPlayerStats(p);
    }
  },
  {
    id: 'drones',
    name: 'Orbital Saw Drones',
    icon: '🛸',
    rarity: 'rare',
    isCursed: false,
    maxLevel: 5,
    upside: (lvl) =>
      lvl === 1
        ? 'Deploy 2 orbiting saw drones that slice foes & block enemy bolts (Max 8; overflow boosts +32% drone DMG).'
        : '+1 Orbital Saw Drone and +25% orbit speed & damage (Max 8; overflow grants +32% drone DMG).',
    drawback: () => null,
    desc: (lvl) =>
      lvl === 1
        ? 'Deploy 2 orbiting saw drones that slice nearby foes & block enemy bolts.'
        : 'Add +1 Orbital Saw Drone and +25% orbit speed & damage.',
    apply: (p, lvl) => {
      applyDronePerk(p, lvl === 1 ? 2 : 1, 0.25);
      clampPlayerStats(p);
    }
  },
  {
    id: 'missiles',
    name: 'Homing Micro-Missiles',
    icon: '🚀',
    rarity: 'rare',
    isCursed: false,
    maxLevel: 5,
    upside: (lvl) =>
      lvl === 1
        ? 'Periodically launch curving heat-seeking micro-missile salvos.'
        : '+1 missile per salvo, tighter homing & faster reload.',
    drawback: () => null,
    desc: (lvl) =>
      lvl === 1
        ? 'Auto-launch curving heat-seeking neon missile salvos every 2.2s.'
        : 'Launch +1 extra missile per salvo with faster reload & higher blast damage.',
    apply: (p, lvl) => {
      p.missileLevel = Math.min(5, lvl);
      clampPlayerStats(p);
    }
  },
  {
    id: 'lightning',
    name: 'Arc Chain Lightning',
    icon: '🌩️',
    rarity: 'epic',
    isCursed: false,
    maxLevel: 4,
    upside: (lvl) =>
      lvl === 1
        ? '35% chance on hit to chain electric bolts across 3 nearby foes.'
        : '+12% arc chance, +2 chain jumps & +25% shock damage.',
    drawback: () => null,
    desc: (lvl) =>
      lvl === 1
        ? '35% chance on hit to arc chain lightning to 3 nearby enemies.'
        : '+12% arc chance, +2 chain jumps & +25% shock damage.',
    apply: (p, lvl) => {
      p.lightningLevel = Math.min(4, lvl);
      clampPlayerStats(p);
    }
  },
  {
    id: 'cryo_nova',
    name: 'Cryo Nova Pulse',
    icon: '❄️',
    rarity: 'rare',
    isCursed: false,
    maxLevel: 4,
    upside: (lvl) =>
      lvl === 1
        ? 'Emit a periodic freezing shockwave that damages & slows foes.'
        : 'Larger cryo blast radius, faster pulse & deeper freeze damage.',
    drawback: () => null,
    desc: (lvl) =>
      lvl === 1
        ? 'Emit a freezing shockwave every 4.2s that damages and slows nearby foes.'
        : 'Larger frost blast radius, faster pulse cooldown & higher shatter damage.',
    apply: (p, lvl) => {
      p.novaLevel = Math.min(4, lvl);
      clampPlayerStats(p);
    }
  },
  {
    id: 'pierce',
    name: 'Hyper-Pierce Rounds',
    icon: '🗡️',
    rarity: 'common',
    isCursed: false,
    maxLevel: 4,
    upside: () => '+2 primary projectile pierce.',
    drawback: () => null,
    desc: () => 'Primary projectiles punch through +2 additional enemies.',
    apply: (p) => {
      p.bonusPierce = (p.bonusPierce || 0) + 2;
      clampPlayerStats(p);
    }
  },
  {
    id: 'ricochet',
    name: 'Ricochet Matrix',
    icon: '💎',
    rarity: 'rare',
    isCursed: false,
    maxLevel: 3,
    upside: () => '+1 shot bounce to a nearby target on impact.',
    drawback: () => null,
    desc: () => 'Shots ricochet to another nearby enemy on impact (+1 bounce).',
    apply: (p) => {
      p.bounces = (p.bounces || 0) + 1;
      clampPlayerStats(p);
    }
  },
  {
    id: 'crit',
    name: 'Critical Overdrive',
    icon: '🎯',
    rarity: 'common',
    isCursed: false,
    maxLevel: 5,
    upside: () => '+14% Critical Chance & +35% Critical Damage.',
    drawback: () => null,
    desc: () => '+14% Critical Hit Chance & +35% Critical Damage.',
    apply: (p) => {
      p.critChance = applyDiminishingAdd(p.critChance || 0, 0.14, STAT_CAPS.maxCritChance, 0.25);
      p.critMult = applyDiminishingAdd(p.critMult || 1.9, 0.35, STAT_CAPS.maxCritMult, 2.2);
      clampPlayerStats(p);
    }
  },

  /* -------------------------------------------------------
     B. NEW MECHANICAL POWER-UPS & TACTICAL SYSTEMS (10)
     ------------------------------------------------------- */
  {
    id: 'laser_sweep',
    name: 'Orbital Sweep Laser',
    icon: '🔆',
    rarity: 'epic',
    isCursed: false,
    maxLevel: 4,
    upside: (lvl) =>
      lvl === 1
        ? 'Project a continuous rotating neon laser beam slicing nearby foes.'
        : `Upgrade to ${Math.min(4, lvl)} rotating sweep beams with wider cut & higher DPS.`,
    drawback: () => null,
    desc: (lvl) =>
      lvl === 1
        ? 'Continuous rotating neon laser beam slicing enemies around your ship.'
        : `Add another rotating sweep beam (${Math.min(4, lvl)} total) with increased width & burn DPS.`,
    apply: (p, lvl) => {
      p.laserSweepLevel = Math.min(4, lvl);
      clampPlayerStats(p);
    }
  },
  {
    id: 'mines',
    name: 'Tesla Shock Mines',
    icon: '💣',
    rarity: 'rare',
    isCursed: false,
    maxLevel: 4,
    upside: (lvl) =>
      lvl === 1
        ? 'Periodically drop glowing proximity mines that erupt in huge electric AoE.'
        : 'Faster mine deployment, wider shock blast & stronger voltage damage.',
    drawback: () => null,
    desc: (lvl) =>
      lvl === 1
        ? 'Periodically drops glowing proximity mines behind you that detonate in huge electric AoE.'
        : 'Faster mine drop rate, expanded blast radius & higher shock damage.',
    apply: (p, lvl) => {
      p.mineLevel = Math.min(4, lvl);
      clampPlayerStats(p);
    }
  },
  {
    id: 'black_hole',
    name: 'Singularity Launcher',
    icon: '🌀',
    rarity: 'epic',
    isCursed: false,
    maxLevel: 4,
    upside: (lvl) =>
      lvl === 1
        ? 'Fire a miniature black hole every few seconds that pulls & crushes foes.'
        : 'Stronger gravity pull, larger event horizon & faster singularity recharge.',
    drawback: () => null,
    desc: (lvl) =>
      lvl === 1
        ? 'Fires a miniature black hole every few seconds that drags enemies inward & crushes them.'
        : 'Larger gravitational vortex, higher crush DPS & shorter cooldown.',
    apply: (p, lvl) => {
      p.blackHoleLevel = Math.min(4, lvl);
      clampPlayerStats(p);
    }
  },
  {
    id: 'aegis_shield',
    name: 'Aegis Energy Shield',
    icon: '🔰',
    rarity: 'rare',
    isCursed: false,
    maxLevel: 4,
    upside: (lvl) =>
      lvl === 1
        ? 'Gain a rechargeable +35 Energy Shield that bursts outward when broken.'
        : `+35 Max Shield capacity & faster recharge (${Math.max(4.5, 9 - lvl * 1.1).toFixed(1)}s).`,
    drawback: () => null,
    desc: (lvl) =>
      lvl === 1
        ? 'Rechargeable +35 energy shield absorbing damage & blasting enemies when shattered.'
        : `+35 Shield capacity, instant refill & faster recharge (${Math.max(4.5, 9 - lvl * 1.1).toFixed(1)}s).`,
    apply: (p, lvl) => {
      p.shieldMax = Math.round(applyDiminishingAdd(p.shieldMax || 0, 35, STAT_CAPS.maxShield, 105));
      p.shieldHp = p.shieldMax;
      p.shieldCd = Math.max(4.5, 9 - lvl * 1.1);
      clampPlayerStats(p);
    }
  },
  {
    id: 'wingman',
    name: 'Autonomous Wingman',
    icon: '✈️',
    rarity: 'epic',
    isCursed: false,
    maxLevel: 4,
    upside: (lvl) =>
      lvl === 1
        ? 'Deploy an AI mini-fighter flying in formation and firing at targets.'
        : lvl === 2
          ? 'Deploy a 2nd AI Wingman fighter on your opposite flank!'
          : 'Overclock both AI Wingmen with faster cannons & heavier bolts.',
    drawback: () => null,
    desc: (lvl) =>
      lvl === 1
        ? 'Deploys an AI mini-fighter flying in formation beside you and firing at nearby foes.'
        : lvl === 2
          ? 'Adds a 2nd autonomous wingman to complete a dual escort formation!'
          : 'Boosts autonomous wingman fire rate, range & plasma damage.',
    apply: (p, lvl) => {
      p.wingmanLevel = Math.min(4, lvl);
      clampPlayerStats(p);
    }
  },
  {
    id: 'phantom_decoy',
    name: 'Phantom Dash Decoy',
    icon: '👻',
    rarity: 'rare',
    isCursed: false,
    maxLevel: 4,
    upside: (lvl) =>
      lvl === 1
        ? 'Dashing leaves a glowing holo-clone that taunts foes & explodes.'
        : 'Longer decoy taunt duration, wider blast radius & heavier detonation.',
    drawback: () => null,
    desc: (lvl) =>
      lvl === 1
        ? 'Dashing deploys a holographic decoy that lures enemies in before detonating.'
        : 'Stronger decoy taunt pull, larger explosion radius & bonus blast damage.',
    apply: (p, lvl) => {
      p.decoyLevel = Math.min(4, lvl);
      clampPlayerStats(p);
    }
  },
  {
    id: 'hull',
    name: 'Nano-Repair Hull',
    icon: '🛡️',
    rarity: 'common',
    isCursed: false,
    maxLevel: 5,
    upside: () => 'Heal 40% HP, +30 Max HP & +1.6 HP/sec regeneration.',
    drawback: () => null,
    desc: () => 'Restores 40% Hull HP immediately, +30 Max HP & +1.6 HP/sec regen.',
    apply: (p) => {
      p.maxHp = (p.maxHp || 100) + 30;
      p.hp = Math.min(p.maxHp, (p.hp || 0) + p.maxHp * 0.4);
      p.regen = applyDiminishingAdd(p.regen || 0, 1.6, STAT_CAPS.maxRegen, 3.2);
      clampPlayerStats(p);
    }
  },
  {
    id: 'magnet',
    name: 'Gravity Siphon',
    icon: '🧲',
    rarity: 'common',
    isCursed: false,
    maxLevel: 4,
    upside: () => '+55% pickup radius & +20% XP gain.',
    drawback: () => null,
    desc: () => '+55% pickup radius & +20% bonus XP earned.',
    apply: (p) => {
      p.magnet = applyDiminishingMult(p.magnet || 96, 0.55, STAT_CAPS.maxMagnet, 96);
      p.xpMult = applyDiminishingMult(p.xpMult || 1, 0.2, STAT_CAPS.maxXpMult, 1);
      clampPlayerStats(p);
    }
  },
  {
    id: 'emp_dash',
    name: 'EMP Afterburner',
    icon: '💥',
    rarity: 'rare',
    isCursed: false,
    maxLevel: 4,
    upside: (lvl) =>
      lvl === 1
        ? 'Dashing triggers an EMP shockwave & -18% dash cooldown.'
        : 'Wider, deadlier EMP dash blast & -18% dash cooldown.',
    drawback: () => null,
    desc: (lvl) =>
      lvl === 1
        ? 'Dashing blasts nearby enemies with an EMP shockwave & cuts dash cooldown by 18%.'
        : 'Stronger EMP dash shockwave radius & damage, plus -18% dash cooldown.',
    apply: (p, lvl) => {
      p.empDashLevel = Math.min(4, lvl);
      p.dashCd = (p.dashCd || 2.8) * 0.82;
      clampPlayerStats(p);
    }
  },
  {
    id: 'rear_turret',
    name: 'Tail Defense Turret',
    icon: '🔫',
    rarity: 'common',
    isCursed: false,
    maxLevel: 4,
    upside: (lvl) =>
      lvl === 1
        ? 'Auto-fires twin rear plasma bursts behind your ship.'
        : 'Faster rear turret cadence & +30% tail plasma damage.',
    drawback: () => null,
    desc: (lvl) =>
      lvl === 1
        ? 'Auto-fires twin rear plasma bursts at pursuing enemies behind you.'
        : 'Faster tail turret fire rate & heavier rear plasma bolts.',
    apply: (p, lvl) => {
      p.rearTurretLevel = Math.min(4, lvl);
      clampPlayerStats(p);
    }
  },

  /* -------------------------------------------------------
     C. RISK/REWARD "CORRUPTED OVERCLOCK" PERKS (6)
     ------------------------------------------------------- */
  {
    id: 'glass_cannon',
    name: 'Glass Cannon Core',
    icon: '☠️',
    rarity: 'cursed',
    isCursed: true,
    maxLevel: 3,
    upside: () => '+65% all weapon & ability damage.',
    drawback: () => '-25% Max Hull HP (min 35 HP).',
    desc: () => '+65% all weapon damage | Drawback: -25% Max Hull HP.',
    apply: (p) => {
      p.damageMult = applyDiminishingMult(p.damageMult || 1, 0.65, STAT_CAPS.maxDamageMult, 1);
      p.maxHp = Math.max(35, Math.round((p.maxHp || 100) * 0.75));
      p.hp = Math.min(p.hp || p.maxHp, p.maxHp);
      clampPlayerStats(p);
    }
  },
  {
    id: 'berserker',
    name: 'Berserker Overdrive',
    icon: '💢',
    rarity: 'cursed',
    isCursed: true,
    maxLevel: 3,
    upside: () => '+48% fire rate & +22% move speed.',
    drawback: () => 'Take +25% incoming damage.',
    desc: () => '+48% fire rate & +22% move speed | Drawback: +25% incoming damage.',
    apply: (p) => {
      p.fireRateMult = applyDiminishingMult(p.fireRateMult || 1, 0.48, STAT_CAPS.maxFireRateMult, 1);
      p.speedMult = applyDiminishingMult(p.speedMult || 1, 0.22, STAT_CAPS.maxSpeedMult, 1);
      p.damageTakenMult = (p.damageTakenMult || 1) * 1.25;
      clampPlayerStats(p);
    }
  },
  {
    id: 'heavy_ordnance',
    name: 'Siege Munitions',
    icon: '☄️',
    rarity: 'cursed',
    isCursed: true,
    maxLevel: 3,
    upside: () => '+52% damage & +45 explosive splash radius on primary shots.',
    drawback: () => '-16% move speed & -12% fire rate.',
    desc: () => '+52% damage & +45 explosive splash | Drawback: -16% move speed & -12% fire rate.',
    apply: (p) => {
      p.damageMult = applyDiminishingMult(p.damageMult || 1, 0.52, STAT_CAPS.maxDamageMult, 1);
      p.bonusSplash = (p.bonusSplash || 0) + 45;
      p.speedMult = (p.speedMult || 1) * 0.84;
      p.fireRateMult = (p.fireRateMult || 1) * 0.88;
      clampPlayerStats(p);
    }
  },
  {
    id: 'greed_protocol',
    name: 'Singularity Greed',
    icon: '💰',
    rarity: 'cursed',
    isCursed: true,
    maxLevel: 3,
    upside: () => '+85% XP gain & +60% Credit gain.',
    drawback: () => 'All enemies move +16% faster.',
    desc: () => '+85% XP & +60% Credit gain | Drawback: Enemies move +16% faster.',
    apply: (p) => {
      p.xpMult = applyDiminishingMult(p.xpMult || 1, 0.85, STAT_CAPS.maxXpMult, 1);
      p.creditMult = applyDiminishingMult(p.creditMult || 1, 0.6, STAT_CAPS.maxCreditMult, 1);
      p.enemySpeedMult = (p.enemySpeedMult || 1) * 1.16;
      clampPlayerStats(p);
    }
  },
  {
    id: 'blood_reactor',
    name: 'Blood Reactor',
    icon: '🩸',
    rarity: 'cursed',
    isCursed: true,
    maxLevel: 3,
    upside: () => 'Every kill restores +2.5 HP & +45% Crit Damage.',
    drawback: () => 'Hull drains 1.6 HP/sec continuously.',
    desc: () => '+2.5 HP on kill & +45% Crit Damage | Drawback: Drains 1.6 HP/sec.',
    apply: (p) => {
      p.vampOnKill = applyDiminishingAdd(p.vampOnKill || 0, 2.5, 14, 4);
      p.critMult = applyDiminishingAdd(p.critMult || 1.9, 0.45, STAT_CAPS.maxCritMult, 2.2);
      p.hpDrainPerSec = (p.hpDrainPerSec || 0) + 1.6;
      clampPlayerStats(p);
    }
  },
  {
    id: 'unstable_rail',
    name: 'Unstable Capacitor',
    icon: '☢️',
    rarity: 'cursed',
    isCursed: true,
    maxLevel: 3,
    upside: () => '+3 Pierce, +35% Projectile Speed & +30% Crit Chance.',
    drawback: () => 'Dash cooldown +45% longer.',
    desc: () => '+3 Pierce, +35% Shot Speed & +30% Crit Chance | Drawback: +45% Dash cooldown.',
    apply: (p) => {
      p.bonusPierce = (p.bonusPierce || 0) + 3;
      p.projSpeedMult = applyDiminishingMult(p.projSpeedMult || 1, 0.35, 2.6, 1);
      p.critChance = applyDiminishingAdd(p.critChance || 0, 0.3, STAT_CAPS.maxCritChance, 0.25);
      p.dashCd = (p.dashCd || 2.8) * 1.45;
      clampPlayerStats(p);
    }
  }
];

function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const STATIC_PERK_BY_ID = new Map(PERKS.map((pk) => [pk.id, pk]));

/**
 * Resolve either a static curated perk or a dynamically synthesized AI perk by ID.
 */
export function getPerkById(id) {
  return STATIC_PERK_BY_ID.get(id) || getAiPerkById(id) || null;
}

/* =========================================================
   WILD RNG PERK DRAFT EVENTS
   ========================================================= */

export const DRAFT_EVENTS = Object.freeze({
  standard: {
    type: 'standard',
    label: 'TACTICAL UPGRADE DRAFT',
    theme: 'standard',
    weight: 40,
    luckyWeight: 28
  },
  ai_anomaly: {
    type: 'ai_anomaly',
    label: '✦ AI ANOMALY DETECTED',
    theme: 'ai',
    weight: 22,
    luckyWeight: 18
  },
  all_epic: {
    type: 'all_epic',
    label: '👑 JACKPOT: ALL-EPIC DRAFT!',
    theme: 'epic',
    weight: 12,
    luckyWeight: 22
  },
  corrupted: {
    type: 'corrupted',
    label: '⚠ CORRUPTED OVERCLOCK DRAFT',
    theme: 'cursed',
    weight: 13,
    luckyWeight: 12
  },
  ai_jackpot: {
    type: 'ai_jackpot',
    label: '✦ FULL AI SYNTHESIS SURGE!',
    theme: 'ai_jackpot',
    weight: 6,
    luckyWeight: 12
  },
  chaos: {
    type: 'chaos',
    label: '⚡ CHAOS WILDCARD DRAFT',
    theme: 'chaos',
    weight: 7,
    luckyWeight: 8
  }
});

const DRAFT_EVENT_LIST = Object.values(DRAFT_EVENTS);

function rollDraftEvent(context = {}) {
  const forced = context?.forceDraftType;
  if (forced && DRAFT_EVENTS[forced]) {
    return DRAFT_EVENTS[forced];
  }

  const lucky = Boolean(context?.luckyDice);
  let totalWeight = 0;
  for (let i = 0; i < DRAFT_EVENT_LIST.length; i++) {
    totalWeight += lucky ? DRAFT_EVENT_LIST[i].luckyWeight : DRAFT_EVENT_LIST[i].weight;
  }
  let roll = Math.random() * totalWeight;
  for (let i = 0; i < DRAFT_EVENT_LIST.length; i++) {
    const ev = DRAFT_EVENT_LIST[i];
    roll -= lucky ? ev.luckyWeight : ev.weight;
    if (roll <= 0) return ev;
  }
  return DRAFT_EVENTS.standard;
}

function pushUnique(picks, pickedIds, perk) {
  if (!perk || pickedIds.has(perk.id)) return false;
  picks.push(perk);
  pickedIds.add(perk.id);
  return true;
}

/**
 * Roll a randomized Draft Event + `count` unique perk choices.
 * Returns `{ draftType, draftLabel, draftTheme, choices }` with draft metadata
 * also attached onto the `choices` array for full backwards compatibility.
 */
export function rollPerkDraft(player, count = 3, context = {}) {
  const event = rollDraftEvent(context);
  const draftType = event.type;
  const draftLabel = event.label;
  const draftTheme = event.theme;

  if (count <= 0) {
    const empty = [];
    empty.draftType = draftType;
    empty.draftLabel = draftLabel;
    empty.draftTheme = draftTheme;
    return { draftType, draftLabel, draftTheme, choices: empty };
  }

  const owned = player?.perks || {};
  const level = player?.level ?? 1;

  const eligible = PERKS.filter((pk) => (owned[pk.id] || 0) < pk.maxLevel);
  const safeEligible = shuffle(eligible.filter((pk) => !pk.isCursed));
  const epicEligible = shuffle(safeEligible.filter((pk) => pk.rarity === 'epic'));
  const cursedEligible = shuffle(eligible.filter((pk) => pk.isCursed));

  const picks = [];
  const pickedIds = new Set();

  if (draftType === 'standard') {
    // Classic randomized mix: Common / Rare / Epic, small chance of 1 Cursed (no forced AI perk!)
    const includeCursed =
      count >= 3 && level >= 2 && cursedEligible.length > 0 && Math.random() < 0.18;
    if (includeCursed) {
      pushUnique(picks, pickedIds, cursedEligible[0]);
    }
    for (const pk of safeEligible) {
      if (picks.length >= count) break;
      pushUnique(picks, pickedIds, pk);
    }
    // Late-game exhaustion fallback: only synthesize AI perks when classic pool runs dry
    while (picks.length < count) {
      const aiFallback = generateAiPerk(player, {
        ...context,
        allowDrawback: !includeCursed && level >= 2
      });
      if (!pushUnique(picks, pickedIds, aiFallback)) break;
    }
  } else if (draftType === 'ai_anomaly') {
    // 1-2 freshly synthesized AI perks alongside regular perks
    const maxAi = safeEligible.length > 0 && count >= 2 ? Math.min(2, count - 1) : count;
    const aiTarget = maxAi >= 2 ? (Math.random() < 0.5 ? 2 : 1) : Math.max(1, maxAi);
    let hasCursed = false;
    for (let i = 0; i < aiTarget && picks.length < count; i++) {
      const aiPerk = generateAiPerk(player, {
        ...context,
        allowDrawback: !hasCursed && level >= 2
      });
      if (pushUnique(picks, pickedIds, aiPerk) && aiPerk.isCursed) {
        hasCursed = true;
      }
    }
    for (const pk of safeEligible) {
      if (picks.length >= count) break;
      pushUnique(picks, pickedIds, pk);
    }
    while (picks.length < count) {
      const extraAi = generateAiPerk(player, { ...context, allowDrawback: !hasCursed });
      if (!pushUnique(picks, pickedIds, extraAi)) break;
      if (extraAi.isCursed) hasCursed = true;
    }
  } else if (draftType === 'all_epic') {
    // ALL choices guaranteed Epic or ultra-tier Epic AI perks
    const wantUltraAiSlot = count >= 3 && Math.random() < 0.45 ? 1 : 0;
    const staticEpicLimit = Math.max(0, count - wantUltraAiSlot);
    for (const pk of epicEligible) {
      if (picks.length >= staticEpicLimit) break;
      pushUnique(picks, pickedIds, pk);
    }
    while (picks.length < count) {
      const ultraEpic = generateAiPerk(player, {
        ...context,
        forceEpic: true,
        allowDrawback: false
      });
      if (!pushUnique(picks, pickedIds, ultraEpic)) break;
    }
  } else if (draftType === 'corrupted') {
    // High-stakes Hazard Draft: 2-3 Cursed Overclock / AI Mutation perks
    const cursedTarget =
      count >= 3 ? (Math.random() < 0.62 ? 3 : 2) : count;
    // Blend static cursed + AI mutations for spicy variety
    const useAiFirst = cursedEligible.length === 0 || Math.random() < 0.45;
    if (useAiFirst && picks.length < cursedTarget) {
      const aiMut = generateAiPerk(player, {
        ...context,
        forceDrawback: true,
        allowDrawback: true
      });
      pushUnique(picks, pickedIds, aiMut);
    }
    let staticUsed = 0;
    const maxStaticCursed = cursedTarget >= 3 ? 2 : 1;
    for (const pk of cursedEligible) {
      if (picks.length >= cursedTarget || staticUsed >= maxStaticCursed) break;
      if (pushUnique(picks, pickedIds, pk)) staticUsed++;
    }
    while (picks.length < cursedTarget) {
      const aiMut = generateAiPerk(player, {
        ...context,
        forceDrawback: true,
        allowDrawback: true
      });
      if (!pushUnique(picks, pickedIds, aiMut)) break;
    }
    // Optional safe escape-hatch card if cursedTarget < count
    for (const pk of safeEligible) {
      if (picks.length >= count) break;
      pushUnique(picks, pickedIds, pk);
    }
    while (picks.length < count) {
      const safeAi = generateAiPerk(player, { ...context, allowDrawback: false });
      if (!pushUnique(picks, pickedIds, safeAi)) break;
    }
  } else if (draftType === 'ai_jackpot') {
    // ALL choices are freshly synthesized unique AI perks with Surge bonus
    let hasMutation = false;
    for (let i = 0; i < count; i++) {
      const aiPerk = generateAiPerk(player, {
        ...context,
        surgeBonus: true,
        allowDrawback: !hasMutation && i === count - 1 && Math.random() < 0.35
      });
      if (pushUnique(picks, pickedIds, aiPerk) && aiPerk.isCursed) {
        hasMutation = true;
      }
    }
  } else if (draftType === 'chaos') {
    // Guaranteed 1 Epic + 1 Cursed + 1 AI Mutation wildcard!
    // 1. Epic slot
    if (picks.length < count) {
      if (epicEligible.length > 0) {
        pushUnique(picks, pickedIds, epicEligible[0]);
      } else {
        pushUnique(
          picks,
          pickedIds,
          generateAiPerk(player, { ...context, forceEpic: true, allowDrawback: false })
        );
      }
    }
    // 2. Cursed Overclock slot
    if (picks.length < count) {
      if (cursedEligible.length > 0) {
        pushUnique(picks, pickedIds, cursedEligible[0]);
      } else {
        pushUnique(
          picks,
          pickedIds,
          generateAiPerk(player, { ...context, forceDrawback: true, allowDrawback: true })
        );
      }
    }
    // 3. AI Mutation wildcard slot
    if (picks.length < count) {
      pushUnique(
        picks,
        pickedIds,
        generateAiPerk(player, { ...context, forceDrawback: true, allowDrawback: true })
      );
    }
    // Extra slots if count > 3
    for (const pk of safeEligible) {
      if (picks.length >= count) break;
      pushUnique(picks, pickedIds, pk);
    }
    while (picks.length < count) {
      const wild = generateAiPerk(player, { ...context, allowDrawback: true });
      if (!pushUnique(picks, pickedIds, wild)) break;
    }
  }

  // Final safety fallback if anything ever fell short
  if (picks.length < count) {
    const fallbackSafe = shuffle(PERKS.filter((pk) => !pk.isCursed && !pickedIds.has(pk.id)));
    for (const pk of fallbackSafe) {
      if (picks.length >= count) break;
      pushUnique(picks, pickedIds, pk);
    }
  }

  const choices = shuffle(picks);
  choices.draftType = draftType;
  choices.draftLabel = draftLabel;
  choices.draftTheme = draftTheme;

  return { draftType, draftLabel, draftTheme, choices };
}

/**
 * Backwards-compatible wrapper returning the `choices` array with
 * `choices.draftType`, `choices.draftLabel`, and `choices.draftTheme` attached.
 */
export function rollPerkChoices(player, count = 3, context = {}) {
  return rollPerkDraft(player, count, context).choices;
}

const CORE_PERK_SCORES = {
  multishot: 60,
  damage: 50,
  firerate: 48,
  laser_sweep: 48,
  lightning: 47,
  drones: 46,
  wingman: 46,
  black_hole: 45,
  missiles: 44,
  cryo_nova: 39,
  crit: 39,
  ricochet: 37,
  mines: 37,
  aegis_shield: 37,
  pierce: 35,
  emp_dash: 34,
  hull: 33,
  phantom_decoy: 31,
  rear_turret: 30,
  magnet: 28,
  glass_cannon: 42,
  berserker: 40,
  heavy_ordnance: 36,
  greed_protocol: 32,
  blood_reactor: 38,
  unstable_rail: 38
};

const HEAL_TEXT_RE = /heal|restore|regen|nanite|vamp|\bhp on\b|hp\/s/i;
const DEFENSE_TEXT_RE = /shield|max hp|max hull|mitigation|armor|aegis/i;
const DRAIN_OR_HP_LOSS_RE = /drain|-.*max.*hp|incoming damage/i;

/**
 * Smartly scores `choices` for the player's current build, hull state, and STAT_CAPS
 * (used by the Pause Menu Auto-Pick Perks switch).
 * Avoids wasting picks on maxed-out XP/drone/shield/rate stats when better options exist.
 */
export function pickRecommendedPerk(player, choices) {
  if (!Array.isArray(choices) || choices.length === 0) return null;
  if (choices.length === 1) return choices[0];

  const maxHp = Math.max(1, Number(player?.maxHp) || 100);
  const hp = player?.hp !== undefined ? Number(player.hp) : maxHp;
  const hpRatio = hp / maxHp;
  const level = Number(player?.level) || 1;
  const owned = player?.perks || {};

  const critChance = Number(player?.critChance) || 0;
  const critMult = Number(player?.critMult) || 1.9;
  const droneCount = Number(player?.droneCount) || 0;
  const shieldMax = Number(player?.shieldMax) || 0;
  const shieldHp = Number(player?.shieldHp) || 0;
  const xpMult = Number(player?.xpMult) || 1;
  const creditMult = Number(player?.creditMult) || 1;
  const magnet = Number(player?.magnet) || 96;
  const fireRateMult = Number(player?.fireRateMult) || 1;
  const damageMult = Number(player?.damageMult) || 1;
  const speedMult = Number(player?.speedMult) || 1;
  const armor = Number(player?.armor) || 0;
  const extraProj = Number(player?.extraProj) || 0;
  const regen = Number(player?.regen) || 0;
  const aiProcCount = Array.isArray(player?.aiProcs) ? player.aiProcs.length : 0;

  // Cap awareness flags
  const xpCapped = xpMult >= STAT_CAPS.maxXpMult * 0.95;
  const creditCapped = creditMult >= STAT_CAPS.maxCreditMult * 0.95;
  const magnetCapped = magnet >= STAT_CAPS.maxMagnet * 0.95;
  const dronesCapped = droneCount >= STAT_CAPS.maxDrones;
  const shieldCapped = shieldMax >= STAT_CAPS.maxShield;
  const fireRateCapped = fireRateMult >= STAT_CAPS.maxFireRateMult * 0.95;
  const damageCapped = damageMult >= STAT_CAPS.maxDamageMult * 0.95;
  const speedCapped = speedMult >= STAT_CAPS.maxSpeedMult * 0.95;
  const critRateCapped = critChance >= STAT_CAPS.maxCritChance * 0.95;
  const critMultCapped = critMult >= STAT_CAPS.maxCritMult * 0.95;
  const armorCapped = armor >= STAT_CAPS.maxArmor * 0.95;
  const extraProjCapped = extraProj >= STAT_CAPS.maxExtraProj;
  const regenCapped = regen >= STAT_CAPS.maxRegen * 0.95;
  const procsCapped = aiProcCount >= STAT_CAPS.maxAiProcs;

  let bestPerk = choices[0];
  let bestScore = -Infinity;

  for (let i = 0; i < choices.length; i++) {
    const pk = choices[i];
    if (!pk) continue;

    const currentLvl = owned[pk.id] || 0;
    const nextLvl = currentLvl + 1;
    const isCursed = Boolean(pk.isCursed || pk.rarity === 'cursed');
    const isAi = Boolean(pk.isAiGenerated);
    const hints = pk.aiHints || null;

    const upsideStr =
      typeof pk.upside === 'function'
        ? pk.upside(nextLvl) || ''
        : typeof pk.desc === 'function'
          ? pk.desc(nextLvl) || ''
          : '';
    const drawbackStr = typeof pk.drawback === 'function' ? pk.drawback(nextLvl) || '' : '';

    const hasHeal =
      pk.id === 'hull' ||
      Boolean(hints?.hasHeal) ||
      HEAL_TEXT_RE.test(upsideStr);
    const hasDefense =
      pk.id === 'hull' ||
      pk.id === 'aegis_shield' ||
      Boolean(hints?.hasDefense) ||
      DEFENSE_TEXT_RE.test(upsideStr);

    let score = CORE_PERK_SCORES[pk.id] ?? (isAi ? 46 : 30);

    // Rarity baseline
    if (pk.rarity === 'epic' || pk.rarity === 'ai') score += 10;
    else if (pk.rarity === 'rare') score += 6;
    else if (pk.rarity === 'common') score += 2;
    if (pk.isUltraTier) score += 8;

    // Build-aware & cap-aware scoring
    if (isAi) {
      if (hints?.hasProc) {
        score += procsCapped ? 8 : 14 + Math.min(14, (hints.procPower || 1) * 6);
      }
      const keys = hints?.statKeys || [];
      if (keys.includes('extraProj')) score += extraProjCapped ? -22 : 14;
      if (keys.includes('damageMult')) score += damageCapped ? -26 : 8;
      if (keys.includes('fireRateMult')) score += fireRateCapped ? -26 : 8;
      if (keys.includes('critBundle')) {
        if (critRateCapped && critMultCapped) score -= 32;
        else if (critRateCapped) score -= 10;
        else if (critChance >= 0.2) score += 11;
      }
      if (keys.includes('droneOverclock')) {
        score += dronesCapped ? -20 : droneCount > 0 ? 10 : 2;
      }
      if (keys.includes('aegisBoost')) {
        if (shieldCapped) score -= shieldHp < shieldMax * 0.4 && hpRatio < 0.55 ? 4 : 22;
        else if (shieldMax === 0) score += 9;
      }
      if (keys.includes('armorPlating') && armorCapped) score -= 28;
      if (keys.includes('speedDash') && speedCapped) score -= 14;
      if (keys.includes('magnetXp')) {
        if (xpCapped && creditCapped && magnetCapped) score -= 45;
        else if (xpCapped && creditCapped) score -= 35;
        else if (xpCapped) score -= 20;
      }
    } else {
      // Static perk synergies & cap avoidance
      if (pk.id === 'drones') {
        if (dronesCapped) score -= 26;
        else if (droneCount === 0) score += 10;
      }
      if (pk.id === 'aegis_shield') {
        if (shieldCapped) score -= shieldHp < shieldMax * 0.4 && hpRatio < 0.55 ? 6 : 30;
        else if (shieldMax === 0) score += 12;
      }
      if (pk.id === 'crit') {
        if (critRateCapped && critMultCapped) score -= 48;
        else if (critRateCapped) score -= 18;
        else if (critChance >= 0.2) score += 10;
      }
      if (pk.id === 'magnet') {
        if (xpCapped && magnetCapped) score -= 50;
        else if (xpCapped) score -= 26;
        else if (magnetCapped) score -= 14;
        else if (level <= 4) score += 10;
      }
      if (pk.id === 'greed_protocol') {
        if (xpCapped && creditCapped) score -= 55;
        else if (xpCapped) score -= 26;
      }
      if (pk.id === 'firerate' && fireRateCapped) score -= 44;
      if (pk.id === 'damage' && damageCapped) score -= 44;
      if (pk.id === 'multishot' && extraProjCapped) score -= 36;
      if (pk.id === 'glass_cannon' && damageCapped) score -= 52;
      if (pk.id === 'berserker' && fireRateCapped && speedCapped) score -= 48;
      if (pk.id === 'hull' && regenCapped && hpRatio >= 0.75) score -= 12;
      if (pk.id === 'wingman' && currentLvl === 1) score += 10;
      if (
        currentLvl === 0 &&
        (pk.id === 'multishot' || pk.id === 'laser_sweep' || pk.id === 'lightning' || pk.id === 'black_hole')
      ) {
        score += 8;
      }
    }

    // Emergency survival priority when HP < 48%
    if (hpRatio < 0.48) {
      if (hasHeal) score += hpRatio < 0.3 ? 125 : 95;
      else if (hasDefense && !(pk.id === 'aegis_shield' && shieldCapped && shieldHp >= shieldMax * 0.6)) {
        score += hpRatio < 0.3 ? 100 : 78;
      }
    } else if (hpRatio < 0.65 && (hasHeal || hasDefense) && !(pk.id === 'aegis_shield' && shieldCapped)) {
      score += 22;
    }

    // Strongly avoid risky cursed drawbacks when HP < 58%
    if (isCursed) {
      if (hpRatio < 0.48) {
        score -= 115;
        if (DRAIN_OR_HP_LOSS_RE.test(drawbackStr)) score -= 40;
      } else if (hpRatio < 0.58) {
        score -= 75;
        if (DRAIN_OR_HP_LOSS_RE.test(drawbackStr)) score -= 30;
      } else if (hpRatio >= 0.72) {
        // Healthy build can capitalize on strong risk/reward mutations
        score += 12;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestPerk = pk;
    }
  }

  return bestPerk || choices[0];
}


