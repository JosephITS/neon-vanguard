/* =========================================================
   NEON VANGUARD v3 — TACTICAL PICKUPS & ROGUELIKE PERK POOL
   ========================================================= */

import { generateAiPerk, getAiPerkById } from './ai-generator.js';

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
      p.extraProj += 1;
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
      p.fireRateMult *= 1.22;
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
      p.damageMult *= 1.26;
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
        ? 'Deploy 2 orbiting saw drones that slice foes & block enemy bolts.'
        : '+1 Orbital Saw Drone and +25% orbit speed & damage.',
    drawback: () => null,
    desc: (lvl) =>
      lvl === 1
        ? 'Deploy 2 orbiting saw drones that slice nearby foes & block enemy bolts.'
        : 'Add +1 Orbital Saw Drone and +25% orbit speed & damage.',
    apply: (p, lvl) => {
      p.droneCount += lvl === 1 ? 2 : 1;
      p.droneDmgMult += 0.25;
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
      p.missileLevel = lvl;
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
      p.lightningLevel = lvl;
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
      p.novaLevel = lvl;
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
      p.bonusPierce += 2;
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
      p.bounces += 1;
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
      p.critChance += 0.14;
      p.critMult += 0.35;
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
      p.laserSweepLevel = lvl;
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
      p.mineLevel = lvl;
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
      p.blackHoleLevel = lvl;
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
      p.shieldMax += 35;
      p.shieldHp = p.shieldMax;
      p.shieldCd = Math.max(4.5, 9 - lvl * 1.1);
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
      p.wingmanLevel = lvl;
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
      p.decoyLevel = lvl;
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
      p.maxHp += 30;
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.4);
      p.regen += 1.6;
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
      p.magnet *= 1.55;
      p.xpMult *= 1.2;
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
      p.empDashLevel = lvl;
      p.dashCd *= 0.82;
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
      p.rearTurretLevel = lvl;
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
      p.damageMult *= 1.65;
      p.maxHp = Math.max(35, Math.round(p.maxHp * 0.75));
      p.hp = Math.min(p.hp, p.maxHp);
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
      p.fireRateMult *= 1.48;
      p.speedMult *= 1.22;
      p.damageTakenMult *= 1.25;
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
      p.damageMult *= 1.52;
      p.bonusSplash += 45;
      p.speedMult *= 0.84;
      p.fireRateMult *= 0.88;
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
      p.xpMult *= 1.85;
      p.creditMult *= 1.6;
      p.enemySpeedMult *= 1.16;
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
      p.vampOnKill += 2.5;
      p.critMult += 0.45;
      p.hpDrainPerSec += 1.6;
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
      p.bonusPierce += 3;
      p.projSpeedMult *= 1.35;
      p.critChance += 0.3;
      p.dashCd *= 1.45;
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

/**
 * Roll `count` unique eligible perk choices for the player.
 * Every level-up draft and reroll includes at least 1 freshly synthesized unique
 * AI perk alongside curated/cursed perks, keeping Risk/Reward cards balanced.
 */
export function rollPerkChoices(player, count = 3, context = {}) {
  if (count <= 0) return [];

  const owned = player?.perks || {};
  const level = player?.level ?? 1;

  const eligible = PERKS.filter((pk) => (owned[pk.id] || 0) < pk.maxLevel);
  const safeEligible = shuffle(eligible.filter((pk) => !pk.isCursed));
  const cursedEligible = shuffle(eligible.filter((pk) => pk.isCursed));

  const picks = [];
  const pickedIds = new Set();

  // Always synthesize at least 1 brand-new unique AI perk on every draft / reroll
  const aiPerk = generateAiPerk(player, context);
  picks.push(aiPerk);
  pickedIds.add(aiPerk.id);

  // Include at most 1 cursed Risk/Reward card (avoid stacking two cursed cards when safe picks exist)
  const hasCursedAlready = Boolean(aiPerk.isCursed);
  const includeStaticCursed =
    !hasCursedAlready &&
    count >= 3 &&
    level >= 2 &&
    cursedEligible.length > 0 &&
    Math.random() < 0.45;

  if (includeStaticCursed) {
    const cursedPick = cursedEligible[0];
    picks.push(cursedPick);
    pickedIds.add(cursedPick.id);
  }

  for (const pk of safeEligible) {
    if (picks.length >= count) break;
    picks.push(pk);
    pickedIds.add(pk.id);
  }

  // Fallback if fewer than `count` safe static perks remain eligible (late-game cap):
  // synthesize additional unique AI perks so endless runs never stall on repeats!
  while (picks.length < count) {
    const extraAi = generateAiPerk(player, {
      ...context,
      allowDrawback: !hasCursedAlready && !includeStaticCursed
    });
    if (!pickedIds.has(extraAi.id)) {
      picks.push(extraAi);
      pickedIds.add(extraAi.id);
    } else {
      break;
    }
  }

  // Final safety fallback if ever needed
  if (picks.length < count) {
    const fallbackSafe = shuffle(PERKS.filter((pk) => !pk.isCursed && !pickedIds.has(pk.id)));
    for (const pk of fallbackSafe) {
      if (picks.length >= count) break;
      picks.push(pk);
      pickedIds.add(pk.id);
    }
  }

  return shuffle(picks);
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
 * Smartly scores `choices` for the player's current build & hull state
 * (used by the Pause Menu Auto-Pick Perks switch).
 * Returns the top-scoring perk from `choices` (fallback `choices[0]`).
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
  const droneCount = Number(player?.droneCount) || 0;
  const shieldMax = Number(player?.shieldMax) || 0;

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

    // Build-aware AI perk scoring
    if (isAi) {
      if (hints?.hasProc) {
        score += 14 + Math.min(14, (hints.procPower || 1) * 6);
      }
      const keys = hints?.statKeys || [];
      if (keys.includes('extraProj')) score += 14;
      if (keys.includes('damageMult') || keys.includes('fireRateMult')) score += 8;
      if (keys.includes('critBundle') && critChance >= 0.2) score += 11;
      if (keys.includes('droneOverclock') && droneCount > 0) score += 10;
      if (keys.includes('aegisBoost') && shieldMax === 0) score += 9;
    } else {
      // Static perk synergies
      if (pk.id === 'drones' && droneCount === 0) score += 10;
      if (pk.id === 'aegis_shield' && shieldMax === 0) score += 12;
      if (pk.id === 'crit' && critChance >= 0.2) score += 10;
      if (pk.id === 'magnet' && level <= 4) score += 10;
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
      else if (hasDefense) score += hpRatio < 0.3 ? 100 : 78;
    } else if (hpRatio < 0.65 && (hasHeal || hasDefense)) {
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

