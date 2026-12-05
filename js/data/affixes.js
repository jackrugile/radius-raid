/*==============================================================================
Roguelike Affixes (29 Base/Signature Affixes + 7 Synergy Evolutions)
==============================================================================*/
$.definitions.affixOrder = [
  // A. Weapon & Bullet Evolutions (9)
  "multishot",
  "focus_lens",
  "ricochet_shot",
  "pierce_core",
  "split_on_hit",
  "homing_matrix",
  "chain_lightning",
  "explosive_tip",
  "orbit_blades",
  // B. Core Stats & Survival (7)
  "overclock",
  "heavy_caliber",
  "thruster_boost",
  "deflector_shield",
  "vampiric_core",
  "magnet_field",
  "titan_hull",
  // C. Skill & Powerup Synergy (6)
  "quick_charge",
  "double_charge",
  "skill_nova",
  "power_matrix",
  "pickup_shockwave",
  "stasis_touch",
  // D. Cursed & Hero Signatures (7)
  "glass_cannon",
  "static_turret",
  "sig_vanguard",
  "sig_bastion",
  "sig_railgunner",
  "sig_prism",
  "sig_inferno",
  // E. Synergy Evolutions (7)
  "evo_thunderstorm",
  "evo_blade_vortex",
  "evo_prism_hell",
  "evo_plasma_cannon",
  "evo_rail_singularity",
  "evo_blood_overdrive",
  "evo_emp_nova",
];

$.definitions.affixes = {
  /*----------------------------------------------------------------------------
  A. Weapon & Bullet Evolutions
  ----------------------------------------------------------------------------*/
  multishot: {
    id: "multishot",
    name: "多重齐射",
    shortCode: "MS",
    category: "weapon",
    rarity: "rare",
    maxStacks: 3,
    tags: ["projectile", "shotgun", "fire_rate"],
    synergyHint: "Lv3 + 电弧连锁 -> 【超武·雷神千鸟风暴】",
    desc: "主武器每次发射额外增加 1 枚弹道（散射角度微增 +0.08）。",
    apply: function (mod, stacks) {
      mod.bulletCountAdd += stacks;
      mod.spreadAdd += 0.08 * stacks;
    },
  },

  focus_lens: {
    id: "focus_lens",
    name: "聚束透镜",
    shortCode: "FL",
    category: "weapon",
    rarity: "common",
    maxStacks: 3,
    tags: ["precision", "crit", "pierce"],
    synergyHint: "Lv2+ + 穿甲弹芯 Lv3 -> 【超武·超导穿云破甲】",
    desc: "散射范围 ×0.7、弹道速度 +15%、暴击率 +5%。",
    apply: function (mod, stacks) {
      mod.spreadMult *= Math.pow(0.7, stacks);
      mod.bulletSpeedMult *= Math.pow(1.15, stacks);
      mod.critChanceAdd += 0.05 * stacks;
    },
  },

  ricochet_shot: {
    id: "ricochet_shot",
    name: "折光弹射",
    shortCode: "RC",
    category: "weapon",
    rarity: "rare",
    maxStacks: 3,
    tags: ["ricochet", "projectile", "control"],
    synergyHint: "Lv1+ + 棱镜分裂 Lv2 -> 【超武·万花筒弹幕矩阵】",
    desc: "子弹弹射次数 +1（撞击边界或命中敌机后自动折射向下一目标）。",
    apply: function (mod, stacks) {
      mod.bounceAdd += stacks;
    },
  },

  pierce_core: {
    id: "pierce_core",
    name: "穿甲弹芯",
    shortCode: "PC",
    category: "weapon",
    rarity: "rare",
    maxStacks: 3,
    tags: ["pierce", "precision", "rail"],
    synergyHint: "Lv3 + 聚束透镜 Lv2 -> 【超武·超导穿云破甲】",
    desc: "子弹穿透次数 +1（穿透后续敌人造成 85% 伤害）。",
    apply: function (mod, stacks) {
      mod.piercingAdd += stacks;
    },
    hooks: {
      onBulletHit: function (ctx) {
        const b = ctx.bullet;
        if (!b || !b.enemiesHit || b.enemiesHit.length <= 1) {
          return;
        }
        const evo = $.affixEngine && $.affixEngine.hasAffix("evo_rail_singularity");
        const pierceCount = b.enemiesHit.length - 1;
        if (evo) {
          ctx.damage *= 1 + pierceCount * 0.25;
        } else {
          ctx.damage *= Math.pow(0.85, pierceCount);
        }
      },
    },
  },

  split_on_hit: {
    id: "split_on_hit",
    name: "棱镜分裂",
    shortCode: "SP",
    category: "weapon",
    rarity: "epic",
    maxStacks: 2,
    tags: ["projectile", "aoe", "ricochet"],
    synergyHint: "Lv2 + 折光弹射 Lv1 -> 【超武·万花筒弹幕矩阵】",
    desc: "子弹首次命中后分裂 2 枚飞弹（1/2层继承 45%/65% 伤害）。",
    hooks: {
      onBulletHit: function (ctx) {
        const b = ctx.bullet;
        if (!b || (b.splitDepth || 0) >= 1) {
          return;
        }
        if ($.bullets.length >= $.affixEngine.MAX_BULLETS) {
          return;
        }
        const stacks = $.affixEngine.getStacks("split_on_hit");
        const evo = $.affixEngine.hasAffix("evo_prism_hell");
        const dmgRatio = evo ? 0.75 : stacks >= 2 ? 0.65 : 0.45;
        const extraBounces = evo ? 2 : 0;

        for (let s = -1; s <= 1; s += 2) {
          if ($.bullets.length >= $.affixEngine.MAX_BULLETS) {
            break;
          }
          const childDir = b.direction + s * 0.56;
          const child = new $.Bullet({
            x: ctx.enemy.x,
            y: ctx.enemy.y,
            speed: Math.max(7, b.speed * 0.9),
            direction: childDir,
            damage: Math.max(0.25, ctx.damage * dmgRatio),
            isCrit: false,
            sourceId: "split_bullet",
            splitDepth: (b.splitDepth || 0) + 1,
            size: Math.max(8, b.size * 0.75),
            lineWidth: Math.max(1.5, b.lineWidth * 0.85),
            strokeStyle: evo ? "hsl(155, 100%, 75%)" : b.strokeStyle,
            hue: evo ? 155 : b.hue,
            saturation: b.saturation,
            lightness: b.lightness,
            piercing: 0,
            bounces: extraBounces,
            homing: b.homing || 0,
            knockback: (b.knockback || 0) * 0.5,
          });
          child.enemiesHit.push(ctx.enemy.index);
          $.bullets.push(child);
        }
      },
    },
  },

  homing_matrix: {
    id: "homing_matrix",
    name: "智能制导",
    shortCode: "HM",
    category: "weapon",
    rarity: "epic",
    maxStacks: 2,
    tags: ["homing", "control", "projectile"],
    synergyHint: "搭配霰弹或分裂弹幕，全自动锁敌清屏",
    desc: "赋予所有子弹微追踪转向力，自动锁定 320px 内最近敌机。",
    apply: function (mod, stacks) {
      mod.homingAdd += 0.065 * stacks;
    },
  },

  chain_lightning: {
    id: "chain_lightning",
    name: "电弧连锁",
    shortCode: "CL",
    category: "weapon",
    rarity: "epic",
    maxStacks: 2,
    tags: ["aoe", "fire_rate", "projectile"],
    synergyHint: "Lv1+ + 多重齐射 Lv3 -> 【超武·雷神千鸟风暴】",
    desc: "命中时 35%/60% 概率向周围最多 2 名敌机释放 60% 伤害的青色闪电链。",
    hooks: {
      onBulletHit: function (ctx) {
        if (!ctx.bullet || ctx.bullet.isChain) {
          return;
        }
        const stacks = $.affixEngine.getStacks("chain_lightning");
        const evo = $.affixEngine.hasAffix("evo_thunderstorm");
        const chance = evo ? 1.0 : stacks >= 2 ? 0.6 : 0.35;
        if (Math.random() > chance) {
          return;
        }

        const maxJumps = evo ? 3 : 2;
        const dmgRatio = evo ? 1.0 : 0.6;
        const jumpDmg = Math.max(0.3, ctx.damage * dmgRatio);
        const candidates = [];

        for (let i = 0; i < $.enemies.length; i++) {
          const e = $.enemies[i];
          if (e.index === ctx.enemy.index) {
            continue;
          }
          const d = $.util.distance(ctx.enemy.x, ctx.enemy.y, e.x, e.y);
          if (d <= 175 + e.radius) {
            candidates.push({ enemy: e, dist: d });
          }
        }
        candidates.sort((a, b) => a.dist - b.dist);

        let prevX = ctx.enemy.x;
        let prevY = ctx.enemy.y;
        const jumps = Math.min(maxJumps, candidates.length);
        for (let j = 0; j < jumps; j++) {
          const target = candidates[j].enemy;
          const idx = $.enemies.indexOf(target);
          if (idx === -1) {
            continue;
          }
          $.affixEngine.addLightningArc(prevX, prevY, target.x, target.y, evo ? 48 : 190);
          prevX = target.x;
          prevY = target.y;
          target.receiveDamage(idx, jumpDmg, "chain_lightning", {
            noAudio: true,
          });
          if (evo && target.life <= 0) {
            $.affixEngine.triggerAoE(
              target.x,
              target.y,
              75,
              jumpDmg * 0.9,
              "chain_lightning",
              190
            );
          }
        }
      },
    },
  },

  explosive_tip: {
    id: "explosive_tip",
    name: "爆裂弹头",
    shortCode: "EX",
    category: "weapon",
    rarity: "legendary",
    maxStacks: 2,
    tags: ["aoe", "damage", "burn"],
    synergyHint: "Lv1+ + 重型口径 Lv4 -> 【超武·聚变重型加农】",
    desc: "命中引爆半径 60px 高热冲击波，对周围敌机造成 50% × 层数溅射伤害。",
    hooks: {
      onBulletHit: function (ctx) {
        if (!ctx.bullet || (ctx.bullet.splitDepth || 0) > 0) {
          return;
        }
        const stacks = $.affixEngine.getStacks("explosive_tip");
        const blastDmg = Math.max(0.4, ctx.damage * 0.5 * stacks);
        $.affixEngine.triggerAoE(
          ctx.enemy.x,
          ctx.enemy.y,
          62,
          blastDmg,
          "explosive_tip",
          24,
          ctx.enemy.index
        );
      },
    },
  },

  orbit_blades: {
    id: "orbit_blades",
    name: "环绕脉冲刃",
    shortCode: "OB",
    category: "weapon",
    rarity: "epic",
    maxStacks: 3,
    tags: ["aoe", "control", "armor"],
    synergyHint: "Lv3 + 极速冷却 Lv1 -> 【超武·无尽光剑矩阵】",
    desc: "每层生成 2 把绕战机高速公转的几何光刃，自动切割触碰的一切敌机。",
  },

  /*----------------------------------------------------------------------------
  B. Core Stats & Survival
  ----------------------------------------------------------------------------*/
  overclock: {
    id: "overclock",
    name: "超频射控",
    shortCode: "OC",
    category: "survival",
    rarity: "common",
    maxStacks: 5,
    tags: ["fire_rate", "berserk"],
    synergyHint: "Lv5 + 纳米虹吸 Lv1 -> 【超武·血色狂热过载】",
    desc: "主武器射击频率每层乘算提升 +18%。",
    apply: function (mod, stacks) {
      mod.fireRateMult *= Math.pow(1.18, stacks);
    },
  },

  heavy_caliber: {
    id: "heavy_caliber",
    name: "重型口径",
    shortCode: "HC",
    category: "survival",
    rarity: "common",
    maxStacks: 4,
    tags: ["damage", "knockback", "shotgun"],
    synergyHint: "Lv4 + 爆裂弹头 Lv1 -> 【超武·聚变重型加农】",
    desc: "每层伤害 +22%，弹体尺寸 +15%，击退力度 +1.0。",
    apply: function (mod, stacks) {
      mod.damageMult *= Math.pow(1.22, stacks);
      mod.bulletSizeMult *= Math.pow(1.15, stacks);
      mod.knockbackAdd += 1.0 * stacks;
    },
  },

  thruster_boost: {
    id: "thruster_boost",
    name: "矢量推进",
    shortCode: "TB",
    category: "survival",
    rarity: "common",
    maxStacks: 4,
    tags: ["dash", "berserk"],
    desc: "每层最大移动速度 +12%，加减速响应 +20%。",
    apply: function (mod, stacks) {
      mod.vmaxMult *= Math.pow(1.12, stacks);
      mod.accelMult *= Math.pow(1.2, stacks);
    },
  },

  deflector_shield: {
    id: "deflector_shield",
    name: "偏导护盾",
    shortCode: "DS",
    category: "survival",
    rarity: "rare",
    maxStacks: 3,
    tags: ["armor", "control"],
    desc: "护盾上限 +25，护盾回复速率 +25%，并立即充能 25 点护盾。",
    apply: function (mod, stacks) {
      mod.shieldMaxAdd += 25 * stacks;
      mod.shieldRegenMult *= Math.pow(1.25, stacks);
    },
    onAcquire: function (hero) {
      hero.shield = Math.min(hero.shieldMax, (hero.shield || 0) + 25);
    },
  },

  vampiric_core: {
    id: "vampiric_core",
    name: "纳米虹吸",
    shortCode: "VC",
    category: "survival",
    rarity: "epic",
    maxStacks: 2,
    tags: ["berserk", "burn"],
    synergyHint: "Lv1+ + 超频射控 Lv5 -> 【超武·血色狂热过载】",
    desc: "每次击杀敌机恢复 1.5 × 层数点生命值。",
    hooks: {
      onEnemyKill: function (ctx) {
        const hero = ctx.hero;
        if (!hero || hero.life <= 0) {
          return;
        }
        const stacks = $.affixEngine.getStacks("vampiric_core");
        const heal = 1.5 * stacks;
        if (hero.life < hero.lifeMax) {
          hero.life = Math.min(hero.lifeMax, hero.life + heal);
        } else if (
          $.affixEngine.hasAffix("evo_blood_overdrive") &&
          hero.shieldMax > 0
        ) {
          hero.shield = Math.min(hero.shieldMax, hero.shield + heal);
        }
      },
    },
  },

  magnet_field: {
    id: "magnet_field",
    name: "引力磁铁",
    shortCode: "MF",
    category: "survival",
    rarity: "common",
    maxStacks: 3,
    tags: ["powerup", "control"],
    synergyHint: "Lv2+ + 共鸣脉冲 Lv1 -> 【超武·全频共鸣电磁场】",
    desc: "经验与道具吸附半径 ×1.6，并提高场景道具掉落概率 +3%。",
    apply: function (mod, stacks) {
      mod.magnetRadiusMult *= Math.pow(1.6, stacks);
    },
  },

  titan_hull: {
    id: "titan_hull",
    name: "泰坦装甲",
    shortCode: "TH",
    category: "survival",
    rarity: "rare",
    maxStacks: 3,
    tags: ["armor", "shotgun"],
    desc: "最大生命 +35、全伤害减免 +8%，并立即回复 35 点生命。",
    apply: function (mod, stacks) {
      mod.lifeMaxAdd += 35 * stacks;
      mod.armorAdd += 0.08 * stacks;
    },
  },

  /*----------------------------------------------------------------------------
  C. Skill & Powerup Synergy
  ----------------------------------------------------------------------------*/
  quick_charge: {
    id: "quick_charge",
    name: "极速冷却",
    shortCode: "QC",
    category: "synergy",
    rarity: "common",
    maxStacks: 3,
    tags: ["dash", "control"],
    synergyHint: "Lv1+ + 环绕脉冲刃 Lv3 -> 【超武·无尽光剑矩阵】",
    desc: "主动技能冷却时间 ×0.82。",
    apply: function (mod, stacks) {
      mod.skillCooldownMult *= Math.pow(0.82, stacks);
    },
  },

  double_charge: {
    id: "double_charge",
    name: "双核充能",
    shortCode: "DC",
    category: "synergy",
    rarity: "legendary",
    maxStacks: 1,
    tags: ["dash", "control"],
    desc: "主动技能最大充能次数 +1，并立即恢复 1 次可用充能。",
    apply: function (mod) {
      mod.skillChargesAdd += 1;
    },
    onAcquire: function (hero) {
      hero.skillCharges = Math.min(hero.skillMaxCharges, hero.skillCharges + 1);
    },
  },

  skill_nova: {
    id: "skill_nova",
    name: "释放余震",
    shortCode: "SN",
    category: "synergy",
    rarity: "rare",
    maxStacks: 2,
    tags: ["homing", "dash", "aoe"],
    desc: "释放主动技能时朝四周齐射 8 × 层数枚追踪脉冲弹。",
    hooks: {
      onHeroSkill: function (ctx) {
        const hero = ctx.hero;
        const stacks = $.affixEngine.getStacks("skill_nova");
        const count = 8 * stacks;
        for (let i = 0; i < count; i++) {
          if ($.bullets.length >= $.affixEngine.MAX_BULLETS) {
            break;
          }
          const dir = (i * $.tau) / count;
          $.bullets.push(
            new $.Bullet({
              x: hero.x,
              y: hero.y,
              speed: 10,
              direction: dir,
              damage: Math.max(0.8, hero.weapon.bullet.damage * 1.1),
              sourceId: "active_skill",
              size: 12,
              lineWidth: 2,
              strokeStyle: hero.fillStyle,
              hue: hero.colorTheme.hue,
              saturation: hero.colorTheme.saturation,
              lightness: 72,
              piercing: 0,
              homing: 0.1,
            })
          );
        }
      },
    },
  },

  power_matrix: {
    id: "power_matrix",
    name: "强效矩阵",
    shortCode: "PM",
    category: "synergy",
    rarity: "rare",
    maxStacks: 3,
    tags: ["powerup", "control"],
    desc: "所有场景道具（Powerup）持续时间延长 +35%。",
    apply: function (mod, stacks) {
      mod.powerupDurationMult *= Math.pow(1.35, stacks);
    },
  },

  pickup_shockwave: {
    id: "pickup_shockwave",
    name: "共鸣脉冲",
    shortCode: "PS",
    category: "synergy",
    rarity: "epic",
    maxStacks: 1,
    tags: ["powerup", "aoe", "control"],
    synergyHint: "Lv1 + 引力磁铁 Lv2 -> 【超武·全频共鸣电磁场】",
    desc: "拾取任何场景道具时爆发 380px 全域电磁冲击波，击退敌机并造成高额范围伤害。",
    hooks: {
      onPowerupCollect: function (ctx) {
        const hero = ctx.hero;
        if (!hero) {
          return;
        }
        $.affixEngine.triggerAoE(
          hero.x,
          hero.y,
          380,
          Math.max(3, hero.weapon.bullet.damage * 3.5),
          "emp_shockwave",
          210,
          null,
          36
        );
      },
    },
  },

  stasis_touch: {
    id: "stasis_touch",
    name: "低温场域",
    shortCode: "ST",
    category: "synergy",
    rarity: "rare",
    maxStacks: 2,
    tags: ["control", "homing", "precision"],
    desc: "子弹命中敌机使其进入 2 秒减速冻结状态（移动速度 -50%）。",
    hooks: {
      onBulletHit: function (ctx) {
        if (ctx.enemy) {
          const stacks = $.affixEngine.getStacks("stasis_touch");
          ctx.enemy.stasisSlowTick = Math.max(
            ctx.enemy.stasisSlowTick || 0,
            120 * stacks
          );
        }
      },
    },
  },

  /*----------------------------------------------------------------------------
  D. Cursed Trade-offs & Hero Signatures
  ----------------------------------------------------------------------------*/
  glass_cannon: {
    id: "glass_cannon",
    name: "玻璃大炮",
    shortCode: "GC",
    category: "cursed",
    rarity: "cursed",
    maxStacks: 1,
    tags: ["damage", "crit", "precision"],
    desc: "【禁忌】全武器伤害 +75%、暴击率 +15%，但最大生命值上限 ×0.6。",
    apply: function (mod) {
      mod.damageMult *= 1.75;
      mod.critChanceAdd += 0.15;
      mod.lifeMaxMult *= 0.6;
    },
  },

  static_turret: {
    id: "static_turret",
    name: "不动如山",
    shortCode: "TU",
    category: "cursed",
    rarity: "cursed",
    maxStacks: 1,
    tags: ["fire_rate", "precision", "armor"],
    desc: "【禁忌】静止站立超过 0.5 秒后射速翻倍且护甲 +20%；移动期间全伤害 -15%。",
    hooks: {
      onTick: function (ctx) {
        const hero = ctx.hero;
        if (!hero) {
          return;
        }
        if (!ctx.isMoving) {
          hero._stillTimer = (hero._stillTimer || 0) + ctx.dt;
        } else {
          hero._stillTimer = 0;
        }
      },
    },
    dynamicBuff: {
      apply: function (mod, hero) {
        if ((hero._stillTimer || 0) >= 30) {
          mod.fireRateMult *= 2.0;
          mod.armorAdd += 0.2;
        } else {
          mod.damageMult *= 0.85;
        }
      },
    },
  },

  sig_vanguard: {
    id: "sig_vanguard",
    name: "超维剑雨",
    shortCode: "SV",
    category: "signature",
    rarity: "legendary",
    maxStacks: 1,
    heroWhitelist: ["vanguard"],
    tags: ["dash", "pierce"],
    desc: "【先锋号专属】脉冲冲刺终点向 360° 齐射 18 枚可穿透的高速青色光矛。",
    hooks: {
      onHeroSkill: function (ctx) {
        if (ctx.skillId !== "overdrive_dash") {
          return;
        }
        const hero = ctx.hero;
        for (let i = 0; i < 18; i++) {
          if ($.bullets.length >= $.affixEngine.MAX_BULLETS) {
            break;
          }
          const dir = (i * $.tau) / 18;
          $.bullets.push(
            new $.Bullet({
              x: hero.x,
              y: hero.y,
              speed: 14,
              direction: dir,
              damage: Math.max(1.2, hero.weapon.bullet.damage * 1.4),
              sourceId: "active_skill",
              size: 20,
              lineWidth: 2.5,
              strokeStyle: "hsl(195, 100%, 78%)",
              hue: 195,
              saturation: 100,
              lightness: 78,
              piercing: 2,
            })
          );
        }
      },
    },
  },

  sig_bastion: {
    id: "sig_bastion",
    name: "绝对零度防线",
    shortCode: "SB",
    category: "signature",
    rarity: "legendary",
    maxStacks: 1,
    heroWhitelist: ["bastion"],
    tags: ["armor", "aoe", "knockback"],
    desc: "【裂星者专属】震荡新星影响范围扩大至 340px 并冰冻敌机 3 秒，撞击边界额外承受 200% 重伤。",
    hooks: {
      onHeroSkill: function (ctx) {
        if (ctx.skillId !== "shockwave_nova") {
          return;
        }
        const hero = ctx.hero;
        const frostRadius = 340;
        const wallBonusDmg = Math.max(6, hero.weapon.bullet.damage * 8);
        let k = $.enemies.length;
        while (k--) {
          const e = $.enemies[k];
          const d = $.util.distance(hero.x, hero.y, e.x, e.y);
          if (d <= frostRadius + e.radius) {
            e.stasisSlowTick = Math.max(e.stasisSlowTick || 0, 180);
            const ang = Math.atan2(e.y - hero.y, e.x - hero.x);
            e.x += Math.cos(ang) * 35;
            e.y += Math.sin(ang) * 35;
            const nearEdge =
              e.x <= $.edgeSize + e.radius + 14 ||
              e.x >= $.ww - $.edgeSize - e.radius - 14 ||
              e.y <= $.edgeSize + e.radius + 14 ||
              e.y >= $.wh - $.edgeSize - e.radius - 14;
            if (nearEdge) {
              e.receiveDamage(k, wallBonusDmg, "active_skill");
            }
          }
        }
      },
    },
  },

  sig_railgunner: {
    id: "sig_railgunner",
    name: "连环折射",
    shortCode: "SR",
    category: "signature",
    rarity: "legendary",
    maxStacks: 1,
    heroWhitelist: ["railgunner"],
    tags: ["pierce", "crit", "precision"],
    desc: "【磁轨狙击专属】暴击击杀敌机时，自动向 380px 内另一敌机发射一道次级穿透磁轨弹。",
    hooks: {
      onEnemyKill: function (ctx) {
        if (!ctx.hitMeta || !ctx.hitMeta.isCrit) {
          return;
        }
        if ($.bullets.length >= $.affixEngine.MAX_BULLETS) {
          return;
        }
        let target = null;
        let minDist = 380;
        for (let i = 0; i < $.enemies.length; i++) {
          const e = $.enemies[i];
          if (e.index === ctx.enemy.index) {
            continue;
          }
          const d = $.util.distance(ctx.enemy.x, ctx.enemy.y, e.x, e.y);
          if (d < minDist) {
            minDist = d;
            target = e;
          }
        }
        if (target) {
          const dir = Math.atan2(target.y - ctx.enemy.y, target.x - ctx.enemy.x);
          $.bullets.push(
            new $.Bullet({
              x: ctx.enemy.x,
              y: ctx.enemy.y,
              speed: 22,
              direction: dir,
              damage: Math.max(1.5, ctx.hero.weapon.bullet.damage * 0.9),
              isCrit: true,
              sourceId: "primary_weapon",
              size: 26,
              lineWidth: 2,
              strokeStyle: "hsl(280, 100%, 82%)",
              hue: 280,
              saturation: 100,
              lightness: 82,
              piercing: 2,
            })
          );
        }
      },
    },
  },

  sig_prism: {
    id: "sig_prism",
    name: "星阵光束网",
    shortCode: "SPZ",
    category: "signature",
    rarity: "legendary",
    maxStacks: 1,
    heroWhitelist: ["prism"],
    tags: ["control", "aoe"],
    desc: "【棱镜专属】活跃浮游炮之间会连接高能切割激光线，对穿越其中的敌机造成高频持续伤害。",
  },

  sig_inferno: {
    id: "sig_inferno",
    name: "焦土超新星",
    shortCode: "SI",
    category: "signature",
    rarity: "legendary",
    maxStacks: 1,
    heroWhitelist: ["inferno"],
    tags: ["berserk", "burn", "aoe"],
    desc: "【熔核狂战专属】核心过载期间击杀敌机触发 80px 烈焰爆破，并返还 2% 最大生命值。",
    hooks: {
      onEnemyKill: function (ctx) {
        const hero = ctx.hero;
        if (!hero || hero.overloadTick <= 0) {
          return;
        }
        hero.life = Math.min(hero.lifeMax, hero.life + hero.lifeMax * 0.02);
        $.affixEngine.triggerAoE(
          ctx.enemy.x,
          ctx.enemy.y,
          80,
          Math.max(1.2, hero.weapon.bullet.damage * 3),
          "active_skill",
          14,
          ctx.enemy.index
        );
      },
    },
  },

  /*----------------------------------------------------------------------------
  E. 7 Synergy Evolutions (Unlocked when Primary Maxed + Catalyst Owned)
  ----------------------------------------------------------------------------*/
  evo_thunderstorm: {
    id: "evo_thunderstorm",
    name: "★ 雷神千鸟风暴",
    shortCode: "EV1",
    category: "evolution",
    rarity: "evolution",
    maxStacks: 1,
    requires: { primaryId: "multishot", catalystId: "chain_lightning", catalystMin: 1 },
    tags: ["projectile", "aoe"],
    desc: "【超武进化】主武器命中 100% 触发 3 链高伤闪电，击杀感电敌机引爆落雷震波。",
  },

  evo_blade_vortex: {
    id: "evo_blade_vortex",
    name: "★ 无尽光剑矩阵",
    shortCode: "EV2",
    category: "evolution",
    rarity: "evolution",
    maxStacks: 1,
    requires: { primaryId: "orbit_blades", catalystId: "quick_charge", catalystMin: 1 },
    tags: ["aoe", "control"],
    desc: "【超武进化】环绕飞刃扩至 8 把并倍速旋转，每 2 秒向外射出 8 道穿透剑气！",
  },

  evo_prism_hell: {
    id: "evo_prism_hell",
    name: "★ 万花筒弹幕矩阵",
    shortCode: "EV3",
    category: "evolution",
    rarity: "evolution",
    maxStacks: 1,
    requires: { primaryId: "split_on_hit", catalystId: "ricochet_shot", catalystMin: 1 },
    tags: ["projectile", "ricochet"],
    desc: "【超武进化】分裂飞弹伤害提升至 75% 且天生附带 2 次弹射，瞬间弹满全屏。",
  },

  evo_plasma_cannon: {
    id: "evo_plasma_cannon",
    name: "★ 聚变重型加农",
    shortCode: "EV4",
    category: "evolution",
    rarity: "evolution",
    maxStacks: 1,
    requires: { primaryId: "heavy_caliber", catalystId: "explosive_tip", catalystMin: 1 },
    tags: ["damage", "aoe"],
    desc: "【超武进化】子弹化为巨型贯穿等离子球（穿透 +2、尺寸 ×1.6），沿途连续爆破！",
    apply: function (mod) {
      mod.bulletSizeMult *= 1.6;
      mod.bulletSpeedMult *= 0.8;
      mod.piercingAdd += 2;
      mod.damageMult *= 1.25;
    },
    hooks: {
      onBulletSpawn: function (ctx) {
        if (ctx.bullet && !ctx.bullet.splitDepth) {
          ctx.bullet._plasmaPulse = true;
          ctx.bullet._plasmaTick = 0;
        }
      },
      onTick: function (ctx) {
        for (let i = 0; i < $.bullets.length; i++) {
          const b = $.bullets[i];
          if (!b._plasmaPulse) {
            continue;
          }
          b._plasmaTick += ctx.dt;
          if (b._plasmaTick >= 12) {
            b._plasmaTick = 0;
            $.affixEngine.triggerAoE(
              b.x,
              b.y,
              46,
              Math.max(0.5, b.damage * 0.45),
              "explosive_tip",
              28
            );
          }
        }
      },
    },
  },

  evo_rail_singularity: {
    id: "evo_rail_singularity",
    name: "★ 超导穿云破甲",
    shortCode: "EV5",
    category: "evolution",
    rarity: "evolution",
    maxStacks: 1,
    requires: { primaryId: "pierce_core", catalystId: "focus_lens", catalystMin: 2 },
    tags: ["pierce", "precision"],
    desc: "【超武进化】弹速 ×1.5；每穿透 1 名敌人，该发子弹的后续伤害反而递增 +25%！",
    apply: function (mod) {
      mod.bulletSpeedMult *= 1.5;
    },
  },

  evo_blood_overdrive: {
    id: "evo_blood_overdrive",
    name: "★ 血色狂热过载",
    shortCode: "EV6",
    category: "evolution",
    rarity: "evolution",
    maxStacks: 1,
    requires: { primaryId: "overclock", catalystId: "vampiric_core", catalystMin: 1 },
    tags: ["fire_rate", "berserk"],
    desc: "【超武进化】击杀叠层狂热（上限 30 层，最高 +45% 射速/+30% 移速），溢出吸血转护盾！",
    hooks: {
      onEnemyKill: function (ctx) {
        const hero = ctx.hero;
        if (!hero) {
          return;
        }
        hero._bloodFrenzyStacks = Math.min(30, (hero._bloodFrenzyStacks || 0) + 1);
        hero._bloodFrenzyTimer = 180;
      },
      onTick: function (ctx) {
        const hero = ctx.hero;
        if (!hero) {
          return;
        }
        if (hero._bloodFrenzyTimer > 0) {
          hero._bloodFrenzyTimer -= ctx.dt;
          if (hero._bloodFrenzyTimer <= 0) {
            hero._bloodFrenzyStacks = Math.max(0, (hero._bloodFrenzyStacks || 0) - 1);
            hero._bloodFrenzyTimer = hero._bloodFrenzyStacks > 0 ? 60 : 0;
          }
        }
      },
    },
    dynamicBuff: {
      apply: function (mod, hero) {
        const st = hero._bloodFrenzyStacks || 0;
        if (st > 0) {
          mod.fireRateMult *= 1 + st * 0.015;
          mod.vmaxMult *= 1 + st * 0.01;
        }
      },
    },
  },

  evo_emp_nova: {
    id: "evo_emp_nova",
    name: "★ 全频共鸣电磁场",
    shortCode: "EV7",
    category: "evolution",
    rarity: "evolution",
    maxStacks: 1,
    requires: { primaryId: "pickup_shockwave", catalystId: "magnet_field", catalystMin: 2 },
    tags: ["powerup", "control"],
    desc: "【超武进化】吸附任意经验微粒时有 18% 概率引爆小型 EMP 减速脉冲环！",
    hooks: {
      onXpCollect: function (ctx) {
        if (!ctx.hero || Math.random() > 0.18) {
          return;
        }
        $.affixEngine.triggerAoE(
          ctx.hero.x,
          ctx.hero.y,
          135,
          Math.max(1.2, ctx.hero.weapon.bullet.damage * 2),
          "emp_shockwave",
          205,
          null,
          12
        );
      },
    },
  },
};
