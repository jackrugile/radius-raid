/*==============================================================================
Wave Pacing Table (W1~W10 + Endless Formulas) & Enemy Balance Extensions
==============================================================================*/

/**
 * Each wave: duration (seconds), weighted enemy pool [[type, weight], ...],
 * global hp/speed multipliers, base spawn interval (ms), soft cap of on-screen
 * enemies, and elite spawn times (seconds into the wave).
 */
$.definitions.waves = [
  {
    wave: 1,
    duration: 35,
    pool: [
      [0, 65],
      [1, 35],
    ],
    hpMult: 1.0,
    speedMult: 1.0,
    intervalMs: 720,
    softCap: 16,
    elites: [],
  },
  {
    wave: 2,
    duration: 40,
    pool: [
      [0, 30],
      [1, 35],
      [2, 35],
    ],
    hpMult: 1.12,
    speedMult: 1.04,
    intervalMs: 640,
    softCap: 20,
    elites: [],
  },
  {
    wave: 3,
    duration: 40,
    pool: [
      [1, 25],
      [2, 30],
      [3, 20],
      [4, 25],
    ],
    hpMult: 1.25,
    speedMult: 1.09,
    intervalMs: 580,
    softCap: 24,
    elites: [],
  },
  {
    wave: 4,
    duration: 45,
    pool: [
      [2, 25],
      [3, 20],
      [4, 25],
      [5, 30],
    ],
    hpMult: 1.4,
    speedMult: 1.14,
    intervalMs: 520,
    softCap: 28,
    elites: [25],
  },
  {
    wave: 5,
    duration: 50,
    pool: [
      [6, 18],
      [7, 32],
      [2, 25],
      [5, 25],
    ],
    hpMult: 1.58,
    speedMult: 1.19,
    intervalMs: 460,
    softCap: 34,
    elites: [20],
  },
  {
    wave: 6,
    duration: 45,
    pool: [
      [7, 25],
      [8, 25],
      [9, 30],
      [3, 20],
    ],
    hpMult: 1.78,
    speedMult: 1.24,
    intervalMs: 430,
    softCap: 38,
    elites: [20],
  },
  {
    wave: 7,
    duration: 50,
    pool: [
      [8, 20],
      [9, 25],
      [10, 20],
      [11, 15],
      [6, 20],
    ],
    hpMult: 2.0,
    speedMult: 1.29,
    intervalMs: 400,
    softCap: 42,
    elites: [15, 35],
  },
  {
    wave: 8,
    duration: 50,
    pool: [
      [5, 20],
      [7, 20],
      [10, 18],
      [11, 12],
      [12, 30],
    ],
    hpMult: 2.25,
    speedMult: 1.35,
    intervalMs: 360,
    softCap: 48,
    elites: [15, 35],
  },
  {
    wave: 9,
    duration: 55,
    pool: [
      [3, 11],
      [5, 11],
      [6, 11],
      [7, 11],
      [8, 11],
      [9, 11],
      [10, 11],
      [11, 11],
      [12, 12],
    ],
    hpMult: 2.55,
    speedMult: 1.4,
    intervalMs: 320,
    softCap: 56,
    elites: [18, 36, 54],
  },
  {
    wave: 10,
    boss: true,
    duration: 0,
    pool: [],
    hpMult: 2.55,
    speedMult: 1.4,
    intervalMs: 0,
    softCap: 14,
    supportEverySec: 12,
    supportCount: [3, 4],
    supportPool: [
      [0, 50],
      [1, 50],
    ],
    elites: [],
  },
];

/** Pool used by endless waves (wave 11+). */
$.definitions.endlessPool = [
  [3, 10],
  [5, 10],
  [6, 12],
  [7, 12],
  [8, 12],
  [9, 11],
  [10, 11],
  [11, 10],
  [12, 12],
];

/*==============================================================================
Enemy Balance Extensions (Contact Damage / Names / Elite Affixes)
==============================================================================*/
$.definitions.enemyExt = [
  { type: 0, name: "巡航侦察机", enName: "SCOUT", contactDamage: 8, value: 5 },
  { type: 1, name: "斜掠截击机", enName: "SKIMMER", contactDamage: 10, value: 10 },
  { type: 2, name: "追踪猎犬", enName: "HOUND", contactDamage: 11, value: 15 },
  {
    type: 3,
    name: "分裂母体",
    enName: "SPLITTER",
    contactDamage: 15,
    childContactDamage: 7,
    value: 20,
  },
  { type: 4, name: "幽摆游荡者", enName: "WANDERER", contactDamage: 12, value: 25 },
  {
    type: 5,
    name: "暗影潜行者",
    enName: "STALKER",
    contactDamage: 13,
    value: 30,
    ghost: true,
  },
  { type: 6, name: "泰坦堡垒舰", enName: "TITAN", contactDamage: 18, value: 35 },
  { type: 7, name: "蛇形突袭者", enName: "SERPENT", contactDamage: 12, value: 40 },
  { type: 8, name: "虹暴吞噬体", enName: "DEVOURER", contactDamage: 16, value: 45 },
  { type: 9, name: "黄道环绕者", enName: "ORBITER", contactDamage: 11, value: 50 },
  {
    type: 10,
    name: "红巢母舰",
    enName: "HIVE",
    contactDamage: 15,
    childContactDamage: 8,
    value: 55,
  },
  { type: 11, name: "跃迁哨塔", enName: "PYLON", contactDamage: 14, value: 60 },
  { type: 12, name: "虹彩流星", enName: "COMET", contactDamage: 15, value: 65 },
];

/** Elite mutation affixes (wave 4+). */
$.definitions.eliteAffixes = {
  swift: {
    id: "swift",
    name: "疾行者",
    enName: "SWIFT",
    hue: 185,
    speedMult: 1.45,
    stasisResist: 0.5,
  },
  shielded: {
    id: "shielded",
    name: "偏导护甲",
    enName: "SHIELDED",
    hue: 45,
    shieldRatio: 0.5,
  },
  splitter: {
    id: "splitter",
    name: "裂变核心",
    enName: "SPLITTER",
    hue: 14,
    deathSpawns: 4,
  },
};

$.definitions.eliteBase = {
  lifeMult: 3.5,
  radiusMult: 1.25,
  contactDamageMult: 1.3,
  valueMult: 3,
  powerupChance: 0.5,
};
