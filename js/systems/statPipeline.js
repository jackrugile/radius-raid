/*==============================================================================
Layered Stat Pipeline
==============================================================================*/
$.statPipeline = {
  /**
   * Creates an empty modifier accumulator for a recomputation pass.
   */
  createModBucket: function () {
    return {
      lifeMaxAdd: 0,
      lifeMaxMult: 1,
      shieldMaxAdd: 0,
      shieldMaxDisabled: false,
      shieldRegenMult: 1,
      armorAdd: 0,
      vmaxAdd: 0,
      vmaxMult: 1,
      accelMult: 1,
      magnetRadiusAdd: 0,
      magnetRadiusMult: 1,

      fireRateMult: 1,
      damageAdd: 0,
      damageMult: 1,
      critChanceAdd: 0,
      critMultAdd: 0,
      bulletCountAdd: 0,
      spreadAdd: 0,
      spreadMult: 1,
      bulletSpeedMult: 1,
      bulletSizeMult: 1,
      piercingAdd: 0,
      bounceAdd: 0,
      homingAdd: 0,
      knockbackAdd: 0,

      skillCooldownMult: 1,
      skillChargesAdd: 0,
      powerupDurationMult: 1,
    };
  },

  /**
   * Recomputes all runtime hero, weapon, skill, and powerup stats from layered sources.
   */
  recompute: function (hero, mapDef, activeAffixes, powerupTimers, dynamicBuffs) {
    if (!hero || !hero.baseDef) {
      return;
    }

    const b = hero.baseDef;
    const mod = this.createModBucket();

    // 0. Armory permanent meta upgrades
    const meta = ($.storage && $.storage.metaUpgrades) || {};
    if (meta.startShieldBonus > 0) {
      mod.shieldMaxAdd += meta.startShieldBonus * 10;
    }
    if (meta.magnetBonus > 0) {
      mod.magnetRadiusMult *= 1 + meta.magnetBonus * 0.15;
    }

    // 1. Map mutators
    if (mapDef && typeof mapDef.heroModifiers === "function") {
      mapDef.heroModifiers(mod);
    }

    // 2. Permanent run affixes
    if (Array.isArray(activeAffixes)) {
      for (let i = 0; i < activeAffixes.length; i++) {
        const item = activeAffixes[i];
        if (item && item.def && typeof item.def.apply === "function") {
          item.def.apply(mod, item.stacks || 1, hero);
        }
      }
    }

    // 3. Temporary arena powerups (multiplicative/additive, never hardcoding base stats)
    if (Array.isArray(powerupTimers)) {
      if (powerupTimers[2] > 0) {
        // FAST SHOT: matches original 5->2 fire rate (2.5x) & 10->14 speed (1.4x)
        mod.fireRateMult *= 2.5;
        mod.bulletSpeedMult *= 1.4;
      }
      if (powerupTimers[3] > 0) {
        // TRIPLE SHOT
        mod.bulletCountAdd += 2;
      }
      if (powerupTimers[4] > 0) {
        // PIERCE SHOT
        mod.piercingAdd += 999;
      }
    }

    // 4. Conditional/dynamic runtime buffs
    if (Array.isArray(dynamicBuffs)) {
      for (let i = 0; i < dynamicBuffs.length; i++) {
        const buff = dynamicBuffs[i];
        if (buff && typeof buff.apply === "function") {
          buff.apply(mod, hero);
        }
      }
    }

    // 5. Commit clamped stats to hero
    const hadLifeMax = typeof hero.lifeMax === "number" && hero.lifeMax > 0;
    const oldLifeMax = hadLifeMax ? hero.lifeMax : b.stats.lifeMax;
    const nextLifeMax = Math.max(
      10,
      Math.round((b.stats.lifeMax + mod.lifeMaxAdd) * mod.lifeMaxMult)
    );
    hero.lifeMax = nextLifeMax;
    if (hadLifeMax && nextLifeMax > oldLifeMax) {
      hero.life += nextLifeMax - oldLifeMax;
    }
    hero.life = Math.min(hero.life, hero.lifeMax);

    hero.shieldMax = mod.shieldMaxDisabled
      ? 0
      : Math.max(0, Math.round(b.stats.shieldMax + mod.shieldMaxAdd));
    if (typeof hero.shield === "number") {
      hero.shield = Math.min(hero.shield, hero.shieldMax);
    }
    hero.shieldRegenRate = b.stats.shieldRegenRate * mod.shieldRegenMult;
    hero.armor = Math.min(0.75, Math.max(-0.5, b.stats.armor + mod.armorAdd));
    hero.vmax = Math.max(
      2,
      Math.min(14, (b.stats.vmax + mod.vmaxAdd) * mod.vmaxMult)
    );
    hero.accel = b.stats.accel * mod.accelMult;
    hero.magnetRadius =
      (b.stats.magnetRadius + mod.magnetRadiusAdd) * mod.magnetRadiusMult;

    const w = hero.weapon;
    w.fireRateTickMax = Math.max(
      1.2,
      b.weapon.fireRateTickMax / mod.fireRateMult
    );
    w.count = Math.max(1, Math.min(15, b.weapon.count + mod.bulletCountAdd));
    w.spread = Math.max(
      0.02,
      Math.min(Math.PI, (b.weapon.spread + mod.spreadAdd) * mod.spreadMult)
    );
    w.critChance = Math.min(
      0.95,
      Math.max(0, (b.weapon.critChance || 0) + mod.critChanceAdd)
    );
    w.critMult = Math.max(1, (b.weapon.critMult || 1.75) + mod.critMultAdd);

    w.bullet.damage = Math.max(
      0.2,
      (b.weapon.bullet.damage + mod.damageAdd) * mod.damageMult
    );
    w.bullet.speed = Math.max(
      4,
      Math.min(35, b.weapon.bullet.speed * mod.bulletSpeedMult)
    );
    w.bullet.size = Math.max(
      6,
      Math.min(45, b.weapon.bullet.size * mod.bulletSizeMult)
    );
    w.bullet.piercing = Math.max(
      0,
      (b.weapon.bullet.piercing || 0) + mod.piercingAdd
    );
    w.bullet.bounces = Math.max(
      0,
      (b.weapon.bullet.bounces || 0) + mod.bounceAdd
    );
    w.bullet.homing = Math.min(
      0.25,
      Math.max(0, (b.weapon.bullet.homing || 0) + mod.homingAdd)
    );
    w.bullet.knockback = Math.max(
      0,
      (b.weapon.bullet.knockback || 0) + mod.knockbackAdd
    );

    if (b.skill) {
      hero.skillMaxCooldown = Math.max(
        30,
        b.skill.cooldown * mod.skillCooldownMult
      );
      hero.skillMaxCharges = Math.max(
        1,
        (b.skill.charges || 1) + mod.skillChargesAdd
      );
    }

    $.effectivePowerupDuration = $.powerupDuration * mod.powerupDurationMult;
  },
};
