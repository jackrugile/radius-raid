/*==============================================================================
Interstellar Black Market (Wave 5 / Every 5 Endless Waves)
==============================================================================*/
$.definitions.blackMarketOrder = [
  "blood_pact",
  "overcharge_core",
  "gambler_dice",
  "greed_magnet",
  "glass_prism",
  "emergency_kit",
];

$.definitions.blackMarket = {
  /*============================================================================
  Permanent stat sacrifice -> firepower
  ============================================================================*/
  blood_pact: {
    id: "blood_pact",
    name: "血肉契约",
    enName: "BLOOD PACT",
    costText: "永久 -25% 最大生命值",
    gainText: "永久 +1 主武器弹道 与 +15% 伤害",
    tags: "远程风筝 / 护盾流",
    canBuy: function () {
      return true;
    },
    apply: function () {
      $.dynamicBuffs.push({
        apply: function (mod) {
          mod.lifeMaxMult *= 0.75;
          mod.bulletCountAdd += 1;
          mod.damageMult *= 1.15;
        },
      });
      if ($.statPipeline && $.hero) {
        $.statPipeline.recompute(
          $.hero,
          $.currentMap,
          $.activeAffixes,
          $.powerupTimers,
          $.dynamicBuffs
        );
      }
    },
  },

  /*============================================================================
  Mobility sacrifice -> fire rate & cooldown
  ============================================================================*/
  overcharge_core: {
    id: "overcharge_core",
    name: "超载电容",
    enName: "OVERCHARGE CORE",
    costText: "永久 -15% 移动速度",
    gainText: "永久 +35% 射速，主动技能冷却 -20%",
    tags: "不动如山 / 裂星重装",
    canBuy: function () {
      return true;
    },
    apply: function () {
      $.dynamicBuffs.push({
        apply: function (mod) {
          mod.vmaxMult *= 0.85;
          mod.fireRateMult *= 1.35;
          mod.skillCooldownMult *= 0.8;
        },
      });
      if ($.statPipeline && $.hero) {
        $.statPipeline.recompute(
          $.hero,
          $.currentMap,
          $.activeAffixes,
          $.powerupTimers,
          $.dynamicBuffs
        );
      }
    },
  },

  /*============================================================================
  Score cost -> random high rarity affix + rerolls
  ============================================================================*/
  gambler_dice: {
    id: "gambler_dice",
    name: "量子骰子",
    enName: "QUANTUM DICE",
    costText: "消耗 1,500 本局积分",
    gainText: "立即随机获得 1 张 Epic 或 Legendary 词条 + 2 次刷新",
    tags: "泛用发育",
    scoreCost: 1500,
    canBuy: function () {
      return $.score >= 1500;
    },
    apply: function () {
      $.score -= 1500;
      const order = $.definitions.affixOrder || [];
      const heroId = $.hero && $.hero.baseDef ? $.hero.baseDef.id : "vanguard";
      const candidates = [];
      for (let i = 0; i < order.length; i++) {
        const def = $.definitions.affixes[order[i]];
        if (
          def &&
          (def.rarity === "epic" || def.rarity === "legendary") &&
          $.affixEngine.isEligible(def, heroId)
        ) {
          candidates.push(def);
        }
      }
      if (candidates.length > 0) {
        const chosen = candidates[Math.floor($.util.rand(0, candidates.length))];
        $.affixEngine.pickAffix(chosen.id);
        if ($.telemetry) {
          $.telemetry.recordEvent("DICE " + chosen.shortCode, "#c06bff");
        }
      }
      $.affixEngine.rerollsLeft += 2;
    },
  },

  /*============================================================================
  Enemy speed up -> XP & stardust gain
  ============================================================================*/
  greed_magnet: {
    id: "greed_magnet",
    name: "贪婪核心",
    enName: "GREED MAGNET",
    costText: "敌人移动速度全局 +15%",
    gainText: "经验微粒价值 +30%，每波结算额外 +3 星尘",
    tags: "熟练玩家冲榜刷星尘",
    canBuy: function () {
      return true;
    },
    apply: function () {
      $.runMods.enemySpeedBonus *= 1.15;
      $.runMods.xpMult *= 1.3;
      $.runMods.waveStardustBonus += 3;
      if ($.xpOrbSystem) {
        $.xpOrbSystem.valueMult = $.runMods.xpMult;
      }
    },
  },

  /*============================================================================
  Shield wipe -> crit conversion
  ============================================================================*/
  glass_prism: {
    id: "glass_prism",
    name: "棱镜碎心",
    enName: "GLASS PRISM",
    costText: "护盾上限清零",
    gainText: "每 10 点最大护盾转化为 +8% 暴击率与 +15% 暴击伤害",
    tags: "熔核狂战 / 磁轨狙击",
    canBuy: function () {
      return $.hero && $.hero.shieldMax > 0;
    },
    apply: function () {
      const lostShield = $.hero ? $.hero.shieldMax : 0;
      const steps = Math.floor(lostShield / 10);
      $.dynamicBuffs.push({
        apply: function (mod) {
          mod.shieldMaxDisabled = true;
          mod.critChanceAdd += steps * 0.08;
          mod.critMultAdd += steps * 0.15;
        },
      });
      if ($.statPipeline && $.hero) {
        $.statPipeline.recompute(
          $.hero,
          $.currentMap,
          $.activeAffixes,
          $.powerupTimers,
          $.dynamicBuffs
        );
      }
      $.hero.shield = 0;
    },
  },

  /*============================================================================
  Score cost -> full heal & board clear
  ============================================================================*/
  emergency_kit: {
    id: "emergency_kit",
    name: "纳米急救舱",
    enName: "NANO MEDKIT",
    costText: "消耗 800 本局积分",
    gainText: "立刻回复 100% 生命与护盾，并清除场地待命小怪",
    tags: "残血救命保底",
    scoreCost: 800,
    canBuy: function () {
      return $.score >= 800;
    },
    apply: function () {
      $.score -= 800;
      if ($.hero) {
        $.hero.life = $.hero.lifeMax;
        $.hero.shield = $.hero.shieldMax;
      }
      let i = $.enemies.length;
      while (i--) {
        const e = $.enemies[i];
        if (e && !e.isBoss) {
          $.explosions.push(
            new $.Explosion({
              x: e.x,
              y: e.y,
              radius: e.radius,
              hue: e.hue,
              saturation: e.saturation,
              noAudio: true,
            })
          );
          $.enemies.splice(i, 1);
        }
      }
    },
  },
};
