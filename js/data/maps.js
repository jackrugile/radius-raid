/*==============================================================================
Star Sector Map Definitions (5 Maps with Terrain & Hazards)
==============================================================================*/
$.definitions.mapOrder = [
  "sector_01",
  "asteroid_belt",
  "singularity",
  "cyber_matrix",
  "solar_forge",
];

$.definitions.maps = {
  /*============================================================================
  M1 - Deep Space Outpost (baseline open arena)
  ============================================================================*/
  sector_01: {
    id: "sector_01",
    name: "深空前哨",
    enName: "SECTOR 01",
    desc: "经典无障碍开阔空域，适合熟悉操作与构筑流派。",
    ruleText: "标准难度与刷怪频率，无地形干扰。",
    worldSize: { w: 1600, h: 1200 },
    heroSpawn: { x: 800, y: 600 },
    theme: {
      starHue: 0,
      starSaturation: 0,
      gridHue: 0,
      gridAlpha: 0.05,
      coreHue: 0,
      coreSaturation: 0,
      coreLightness: 100,
      coreAlpha: 0.1,
      accent: "#38d9ff",
    },
    unlock: { clearPrev: null, cost: 0 },
    firstClearBonus: 150,
    obstacles: [],
    hazards: [],
    rules: {},
    bossId: "alpha_sentinel",
    heroModifiers: function () {},
  },

  /*============================================================================
  M2 - Shattered Asteroid Rift (rocks + destructible ore)
  ============================================================================*/
  asteroid_belt: {
    id: "asteroid_belt",
    name: "碎星裂谷",
    enName: "ASTEROID BELT",
    desc: "6 颗不可破坏巨岩构成掩体走廊，10 颗可破坏晶体矿定时再生。",
    ruleText: "高速敌机权重提升；击碎晶体矿掉落大量经验与道具。",
    worldSize: { w: 2000, h: 1500 },
    heroSpawn: { x: 1000, y: 750 },
    theme: {
      starHue: 38,
      starSaturation: 55,
      gridHue: 34,
      gridAlpha: 0.045,
      coreHue: 32,
      coreSaturation: 70,
      coreLightness: 60,
      coreAlpha: 0.09,
      accent: "#ffb84d",
    },
    unlock: { clearPrev: "sector_01", cost: 100 },
    firstClearBonus: 220,
    obstacles: [
      { kind: "rock", shape: "circle", x: 480, y: 420, r: 55, blockBullet: "destroy" },
      { kind: "rock", shape: "circle", x: 1520, y: 420, r: 55, blockBullet: "destroy" },
      { kind: "rock", shape: "circle", x: 480, y: 1080, r: 55, blockBullet: "destroy" },
      { kind: "rock", shape: "circle", x: 1520, y: 1080, r: 55, blockBullet: "destroy" },
      { kind: "rock", shape: "circle", x: 1000, y: 320, r: 48, blockBullet: "destroy" },
      { kind: "rock", shape: "circle", x: 1000, y: 1180, r: 48, blockBullet: "destroy" },
    ],
    oreSpawn: {
      count: 10,
      r: 24,
      life: 12,
      respawnTick: 2700,
      minHeroDist: 200,
      minRockDist: 120,
      xpValue: 15,
    },
    hazards: [],
    rules: {
      fastWeightMult: 1.6,
      fastTypes: [7, 12],
    },
    bossId: "crag_titan",
    heroModifiers: function () {},
  },

  /*============================================================================
  M3 - Singularity Core (central black hole + 4 boost rings)
  ============================================================================*/
  singularity: {
    id: "singularity",
    name: "奇点核心",
    enName: "SINGULARITY CORE",
    desc: "中央黑洞持续牵引全场，4 座跃迁加速环助你甩开引力。",
    ruleText: "中央高危圈（半径 360）内击杀额外 +35% 经验与积分。",
    worldSize: { w: 1800, h: 1800 },
    heroSpawn: { x: 900, y: 1280 },
    theme: {
      starHue: 275,
      starSaturation: 70,
      gridHue: 268,
      gridAlpha: 0.05,
      coreHue: 280,
      coreSaturation: 80,
      coreLightness: 55,
      coreAlpha: 0.12,
      accent: "#b06bff",
    },
    unlock: { clearPrev: "asteroid_belt", cost: 250 },
    firstClearBonus: 280,
    obstacles: [],
    hazards: [
      {
        type: "blackhole",
        x: 900,
        y: 900,
        coreRadius: 40,
        pullRadius: 560,
        pullStrength: 0.22,
        coreDps: 24,
        bonusZoneRadius: 360,
      },
      { type: "boost_ring", x: 420, y: 420, r: 45, boostMult: 1.55, duration: 108 },
      { type: "boost_ring", x: 1380, y: 420, r: 45, boostMult: 1.55, duration: 108 },
      { type: "boost_ring", x: 420, y: 1380, r: 45, boostMult: 1.55, duration: 108 },
      { type: "boost_ring", x: 1380, y: 1380, r: 45, boostMult: 1.55, duration: 108 },
    ],
    rules: {},
    bossId: "event_horizon",
    heroModifiers: function () {},
  },

  /*============================================================================
  M4 - Cyber Matrix (energy walls + portals + laser gates, global ricochet)
  ============================================================================*/
  cyber_matrix: {
    id: "cyber_matrix",
    name: "赛博矩阵",
    enName: "CYBER MATRIX",
    desc: "对称 L 型能量墙、对角传送门与周期激光闸门构成的电路迷宫。",
    ruleText: "所有玩家子弹天生 +1 次弹射。",
    worldSize: { w: 2000, h: 1400 },
    heroSpawn: { x: 1000, y: 700 },
    theme: {
      starHue: 140,
      starSaturation: 80,
      gridHue: 135,
      gridAlpha: 0.08,
      coreHue: 140,
      coreSaturation: 90,
      coreLightness: 50,
      coreAlpha: 0.1,
      accent: "#4dff9d",
    },
    unlock: { clearPrev: "singularity", cost: 400 },
    firstClearBonus: 350,
    obstacles: [
      { kind: "wall", shape: "rect", x: 380, y: 360, w: 320, h: 36, blockBullet: "ricochet" },
      { kind: "wall", shape: "rect", x: 380, y: 360, w: 36, h: 220, blockBullet: "ricochet" },
      { kind: "wall", shape: "rect", x: 1300, y: 360, w: 320, h: 36, blockBullet: "ricochet" },
      { kind: "wall", shape: "rect", x: 1584, y: 360, w: 36, h: 220, blockBullet: "ricochet" },
      { kind: "wall", shape: "rect", x: 380, y: 1004, w: 320, h: 36, blockBullet: "ricochet" },
      { kind: "wall", shape: "rect", x: 380, y: 820, w: 36, h: 220, blockBullet: "ricochet" },
      { kind: "wall", shape: "rect", x: 1300, y: 1004, w: 320, h: 36, blockBullet: "ricochet" },
      { kind: "wall", shape: "rect", x: 1584, y: 820, w: 36, h: 220, blockBullet: "ricochet" },
      { kind: "pillar", shape: "circle", x: 760, y: 700, r: 42, blockBullet: "ricochet" },
      { kind: "pillar", shape: "circle", x: 1240, y: 700, r: 42, blockBullet: "ricochet" },
    ],
    hazards: [
      { type: "portal", id: "P1", x: 220, y: 220, r: 30, cooldown: 45, partner: "P2" },
      { type: "portal", id: "P2", x: 1780, y: 1180, r: 30, cooldown: 45, partner: "P1" },
      { type: "portal", id: "P3", x: 1780, y: 220, r: 30, cooldown: 45, partner: "P4" },
      { type: "portal", id: "P4", x: 220, y: 1180, r: 30, cooldown: 45, partner: "P3" },
      {
        type: "laser_gate",
        x1: 1000,
        y1: 100,
        x2: 1000,
        y2: 420,
        period: 360,
        warn: 90,
        active: 90,
        damage: 15,
      },
      {
        type: "laser_gate",
        x1: 1000,
        y1: 980,
        x2: 1000,
        y2: 1300,
        period: 360,
        warn: 90,
        active: 90,
        damage: 15,
      },
    ],
    rules: {
      globalBounce: 1,
    },
    bossId: "cyber_weaver",
    heroModifiers: function (mod) {
      mod.bounceAdd += 1;
    },
  },

  /*============================================================================
  M5 - Solar Forge (heat pillars + periodic solar flares)
  ============================================================================*/
  solar_forge: {
    id: "solar_forge",
    name: "恒星熔炉",
    enName: "SOLAR FORGE",
    desc: "4 座隔热石柱可遮挡日冕射线，每 12 秒爆发 3 个敌我皆伤的耀斑圈。",
    ruleText: "刷怪 +20%，精英翻倍，星尘与积分 ×1.5。",
    worldSize: { w: 1600, h: 1600 },
    heroSpawn: { x: 800, y: 800 },
    theme: {
      starHue: 14,
      starSaturation: 85,
      gridHue: 8,
      gridAlpha: 0.06,
      coreHue: 18,
      coreSaturation: 95,
      coreLightness: 55,
      coreAlpha: 0.13,
      accent: "#ff7a3d",
    },
    unlock: { clearPrev: "cyber_matrix", cost: 600 },
    firstClearBonus: 450,
    obstacles: [
      { kind: "pillar", shape: "circle", x: 520, y: 520, r: 45, blockBullet: "destroy" },
      { kind: "pillar", shape: "circle", x: 1080, y: 520, r: 45, blockBullet: "destroy" },
      { kind: "pillar", shape: "circle", x: 520, y: 1080, r: 45, blockBullet: "destroy" },
      { kind: "pillar", shape: "circle", x: 1080, y: 1080, r: 45, blockBullet: "destroy" },
    ],
    hazards: [
      {
        type: "solar_flares",
        everyTick: 720,
        count: 3,
        r: 95,
        warnTick: 120,
        activeTick: 180,
        heroDps: 16,
        enemyDps: 12,
      },
    ],
    rules: {
      spawnRateMult: 1.2,
      eliteMult: 2,
      scoreMult: 1.5,
      stardustMult: 1.5,
    },
    bossId: "helios_prime",
    heroModifiers: function () {},
  },
};
