/*==============================================================================
Hero Definitions (5 Distinct Heroes)
==============================================================================*/
$.definitions.heroOrder = [
  "vanguard",
  "bastion",
  "railgunner",
  "prism",
  "inferno",
];

$.definitions.heroes = {
  vanguard: {
    id: "vanguard",
    name: "先锋号",
    enName: "VANGUARD",
    role: "全能突击 / BALANCED",
    desc: "三核均衡脉冲战机，兼具高射速点射、位移无敌冲刺与连杀攻速成长。",
    unlockHint: "初始解锁",
    unlockCost: 0,
    colorTheme: { hue: 195, saturation: 100, lightness: 62 },
    visualType: "tri_wing",
    radar: [65, 65, 78, 75, 68, 60],
    stats: {
      lifeMax: 100,
      shieldMax: 30,
      shieldRegenDelay: 180,
      shieldRegenRate: 0.12,
      armor: 0,
      vmax: 6.0,
      accel: 0.75,
      radius: 10,
      magnetRadius: 48,
      invulnDuration: 12,
    },
    weapon: {
      mode: "projectile",
      name: "高频脉冲弹",
      desc: "高射速稳定单发脉冲激光，自带轻微暴击潜能。",
      fireRateTickMax: 5,
      spread: 0.28,
      count: 1,
      critChance: 0.08,
      critMult: 1.75,
      bullet: {
        size: 15,
        lineWidth: 2,
        damage: 1.0,
        speed: 11,
        piercing: 0,
        bounces: 0,
        homing: 0,
        knockback: 1.2,
        color: {
          hue: 195,
          saturation: 100,
          lightness: 70,
          value: "hsl(195, 100%, 70%)",
        },
      },
    },
    skill: {
      id: "overdrive_dash",
      name: "脉冲冲刺",
      enName: "OVERDRIVE DASH",
      cooldown: 180,
      charges: 1,
      desc: "朝移动方向高速突进并获得 0.3 秒无敌，沿途布设 3 枚延时爆裂电球。",
    },
    passive: {
      name: "战意装填",
      desc: "每次击杀叠加 1 层战意（最高 10 层），每层提升 3% 射速，持续 3 秒。",
      setup: function (hero) {
        hero._vanguardStacks = 0;
        hero._vanguardTimer = 0;
      },
      hooks: {
        onEnemyKill: function (ctx) {
          const hero = ctx.hero;
          if (!hero || hero.baseDef.id !== "vanguard") {
            return;
          }
          hero._vanguardStacks = Math.min(10, (hero._vanguardStacks || 0) + 1);
          hero._vanguardTimer = 180;
        },
        onTick: function (ctx) {
          const hero = ctx.hero;
          if (!hero || hero.baseDef.id !== "vanguard") {
            return;
          }
          if (hero._vanguardTimer > 0) {
            hero._vanguardTimer -= ctx.dt;
            if (hero._vanguardTimer <= 0) {
              hero._vanguardStacks = 0;
              hero._vanguardTimer = 0;
            }
          }
        },
      },
      dynamicBuff: {
        apply: function (mod, hero) {
          if (hero._vanguardStacks > 0) {
            mod.fireRateMult *= 1 + hero._vanguardStacks * 0.03;
          }
        },
      },
    },
    affixTags: ["projectile", "fire_rate", "dash", "crit"],
  },

  bastion: {
    id: "bastion",
    name: "裂星者",
    enName: "BASTION",
    role: "重装霰弹 / BRAWLER",
    desc: "六边形重甲近战舰，5 弹头高击退星爆霰弹搭配震荡新星，越贴脸越耐打。",
    unlockHint: "正式版: 150 星尘解锁",
    unlockCost: 150,
    colorTheme: { hue: 35, saturation: 100, lightness: 58 },
    visualType: "hex_bastion",
    radar: [95, 82, 42, 48, 52, 75],
    stats: {
      lifeMax: 150,
      shieldMax: 50,
      shieldRegenDelay: 180,
      shieldRegenRate: 0.16,
      armor: 0.15,
      vmax: 4.8,
      accel: 0.65,
      radius: 13,
      magnetRadius: 50,
      invulnDuration: 12,
    },
    weapon: {
      mode: "shotgun",
      name: "星爆霰弹炮",
      desc: "一次齐射 5 枚高击退重弹；140px 内近距离命中造成 1.4 倍伤害。",
      fireRateTickMax: 18,
      spread: 0.55,
      count: 5,
      critChance: 0.05,
      critMult: 1.75,
      closeRangeBonus: 1.4,
      bullet: {
        size: 13,
        lineWidth: 3,
        damage: 0.9,
        speed: 10,
        piercing: 0,
        bounces: 0,
        homing: 0,
        knockback: 4.5,
        color: {
          hue: 35,
          saturation: 100,
          lightness: 64,
          value: "hsl(35, 100%, 64%)",
        },
      },
    },
    skill: {
      id: "shockwave_nova",
      name: "震荡新星",
      enName: "SHOCKWAVE NOVA",
      cooldown: 300,
      charges: 1,
      desc: "爆发半径 210px 强力冲击环，大幅击退周围所有敌机并造成范围重击。",
    },
    passive: {
      name: "近战堡垒",
      desc: "180px 范围内每存在 1 名敌人，额外获得 5% 伤害减免（最高叠加 20%）。",
      dynamicBuff: {
        apply: function (mod, hero) {
          let nearby = 0;
          for (let i = 0; i < $.enemies.length; i++) {
            const e = $.enemies[i];
            if ($.util.distance(hero.x, hero.y, e.x, e.y) <= 180 + e.radius) {
              nearby++;
              if (nearby >= 4) {
                break;
              }
            }
          }
          if (nearby > 0) {
            mod.armorAdd += nearby * 0.05;
          }
        },
      },
    },
    affixTags: ["shotgun", "armor", "aoe", "knockback"],
  },

  railgunner: {
    id: "railgunner",
    name: "磁轨狙击",
    enName: "RAILGUNNER",
    role: "精密贯穿 / SNIPER",
    desc: "超高速磁轨狙击舰，天生 3 穿透与高暴击，低速瞄准时伤害与暴率大幅攀升。",
    unlockHint: "正式版: 通关 M1 或 250 星尘",
    unlockCost: 250,
    colorTheme: { hue: 280, saturation: 100, lightness: 66 },
    visualType: "rail_needle",
    radar: [48, 92, 38, 68, 98, 45],
    stats: {
      lifeMax: 80,
      shieldMax: 25,
      shieldRegenDelay: 180,
      shieldRegenRate: 0.1,
      armor: 0,
      vmax: 5.6,
      accel: 0.75,
      radius: 9,
      magnetRadius: 45,
      invulnDuration: 12,
    },
    weapon: {
      mode: "rail",
      name: "超高速磁轨弹",
      desc: "极速长激光弹，天然穿透 3 名敌人并拥有 25% 基础暴击率。",
      fireRateTickMax: 16,
      spread: 0.04,
      count: 1,
      critChance: 0.25,
      critMult: 2.0,
      bullet: {
        size: 34,
        lineWidth: 2.5,
        damage: 2.8,
        speed: 24,
        piercing: 3,
        bounces: 0,
        homing: 0,
        knockback: 1.5,
        color: {
          hue: 280,
          saturation: 100,
          lightness: 72,
          value: "hsl(280, 100%, 72%)",
        },
      },
    },
    skill: {
      id: "rail_lance",
      name: "超载聚能炮",
      enName: "RAIL LANCE",
      cooldown: 360,
      charges: 1,
      desc: "朝准星发射贯穿全图的高能激光射线，对沿途一切敌机造成巨额暴击穿透伤害。",
    },
    passive: {
      name: "稳态校准",
      desc: "当机身移动速度低于最大速度 30% 时，获得 +35% 暴击率与 +25% 伤害加成。",
      dynamicBuff: {
        apply: function (mod, hero) {
          const spd = Math.sqrt(hero.vx * hero.vx + hero.vy * hero.vy);
          hero._steadyAimActive = spd < hero.vmax * 0.3;
          if (hero._steadyAimActive) {
            mod.critChanceAdd += 0.35;
            mod.damageMult *= 1.25;
          }
        },
      },
    },
    affixTags: ["pierce", "crit", "precision", "rail"],
  },

  prism: {
    id: "prism",
    name: "棱镜织法者",
    enName: "PRISM",
    role: "索敌控场 / TECHNOMANCER",
    desc: "搭载三枚旋转光棱的科技战机，发射自动微追踪溅射光球并可部署浮游炮减速阵。",
    unlockHint: "正式版: 350 星尘解锁",
    unlockCost: 350,
    colorTheme: { hue: 155, saturation: 100, lightness: 60 },
    visualType: "prism_tri",
    radar: [68, 60, 65, 70, 88, 95],
    stats: {
      lifeMax: 90,
      shieldMax: 45,
      shieldRegenDelay: 150,
      shieldRegenRate: 0.15,
      armor: 0,
      vmax: 5.8,
      accel: 0.75,
      radius: 10,
      magnetRadius: 95,
      invulnDuration: 12,
    },
    weapon: {
      mode: "homing",
      name: "追踪光棱弹",
      desc: "双发微追踪光棱，命中敌机时引发小范围光晕溅射。",
      fireRateTickMax: 9,
      spread: 0.28,
      count: 2,
      critChance: 0.06,
      critMult: 1.75,
      splashRadius: 34,
      bullet: {
        size: 12,
        lineWidth: 2.5,
        damage: 0.85,
        speed: 8.5,
        piercing: 0,
        bounces: 0,
        homing: 0.08,
        knockback: 0.6,
        color: {
          hue: 155,
          saturation: 100,
          lightness: 65,
          value: "hsl(155, 100%, 65%)",
        },
      },
    },
    skill: {
      id: "orbital_drones",
      name: "时空棱镜",
      enName: "STASIS PRISM",
      cooldown: 420,
      charges: 1,
      desc: "展开持续 5 秒的 240px 减速力场（敌速 -50%）并部署 2 台自动索敌浮游炮。",
    },
    passive: {
      name: "能量亲和",
      desc: "所有场景道具（Powerup）持续时间延长 50%，初始拾取吸附半径翻倍。",
      apply: function (mod) {
        mod.powerupDurationMult *= 1.5;
      },
    },
    affixTags: ["homing", "aoe", "powerup", "control"],
  },

  inferno: {
    id: "inferno",
    name: "熔核狂战",
    enName: "INFERNO",
    role: "狂热双联 / BERSERKER",
    desc: "无护盾高机动双联等离子战机，以生命换取狂暴过载火力，血量越低越狂暴。",
    unlockHint: "正式版: 通关任意 2 图或 500 星尘",
    unlockCost: 500,
    colorTheme: { hue: 8, saturation: 100, lightness: 58 },
    visualType: "twin_inferno",
    radar: [52, 95, 92, 88, 58, 38],
    stats: {
      lifeMax: 110,
      shieldMax: 0,
      shieldRegenDelay: 0,
      shieldRegenRate: 0,
      armor: 0,
      vmax: 6.6,
      accel: 0.85,
      radius: 10,
      magnetRadius: 52,
      invulnDuration: 12,
    },
    weapon: {
      mode: "dual_stream",
      name: "双联等离子流",
      desc: "平行齐射双联高射速等离子弹，命中附带 2 秒灼烧持续伤害。",
      fireRateTickMax: 4.5,
      spread: 0.14,
      count: 2,
      critChance: 0.1,
      critMult: 1.8,
      burnDps: 0.4,
      burnTickMax: 120,
      bullet: {
        size: 14,
        lineWidth: 2.2,
        damage: 0.55,
        speed: 12,
        piercing: 0,
        bounces: 0,
        homing: 0,
        knockback: 0.8,
        color: {
          hue: 14,
          saturation: 100,
          lightness: 62,
          value: "hsl(14, 100%, 62%)",
        },
      },
    },
    skill: {
      id: "core_overload",
      name: "核心过载",
      enName: "CORE OVERLOAD",
      cooldown: 360,
      charges: 1,
      desc: "消耗当前 15% 生命（不致死），4 秒内射速 +80%、弹体增大 40% 并开启近身焚烧光环。",
    },
    passive: {
      name: "背水一战",
      desc: "每损失 1% 生命值，获得 0.8% 全伤害提升与 0.4% 移动速度加成。",
      dynamicBuff: {
        apply: function (mod, hero) {
          const missingRatio = Math.max(
            0,
            1 - hero.life / Math.max(1, hero.lifeMax)
          );
          const pct = missingRatio * 100;
          if (pct > 0) {
            mod.damageMult *= 1 + pct * 0.008;
            mod.vmaxMult *= 1 + pct * 0.004;
          }
          if (hero.overloadTick > 0) {
            mod.fireRateMult *= 1.8;
            mod.bulletSizeMult *= 1.4;
          }
        },
      },
    },
    affixTags: ["fire_rate", "damage", "berserk", "burn"],
  },
};
