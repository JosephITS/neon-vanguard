/* =========================================================
   NEON VANGUARD v2 — TACTICAL PICKUPS & ROGUELIKE PERK POOL
   ========================================================= */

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

/**
 * Roll `count` unique eligible perk choices for the player.
 * On level >= 2, ~50% chance to include exactly 1 'cursed' Risk/Reward overclock
 * card alongside safe options (never more than 1 cursed card when safe perks exist).
 */
export function rollPerkChoices(player, count = 3) {
  if (count <= 0) return [];

  const owned = player?.perks || {};
  const level = player?.level ?? 1;

  const eligible = PERKS.filter((pk) => (owned[pk.id] || 0) < pk.maxLevel);
  const safeEligible = shuffle(eligible.filter((pk) => !pk.isCursed));
  const cursedEligible = shuffle(eligible.filter((pk) => pk.isCursed));

  const picks = [];
  const pickedIds = new Set();

  const includeCursed = level >= 2 && cursedEligible.length > 0 && Math.random() < 0.5;
  if (includeCursed) {
    const cursedPick = cursedEligible[0];
    picks.push(cursedPick);
    pickedIds.add(cursedPick.id);
  }

  for (const pk of safeEligible) {
    if (picks.length >= count) break;
    picks.push(pk);
    pickedIds.add(pk.id);
  }

  // Fallback if fewer than `count` safe perks remain eligible (late-game cap)
  if (picks.length < count && !includeCursed && cursedEligible.length > 0) {
    const cursedPick = cursedEligible[0];
    picks.push(cursedPick);
    pickedIds.add(cursedPick.id);
  }

  // Final fallback if player has maxed nearly the entire pool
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
