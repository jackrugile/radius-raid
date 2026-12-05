/*==============================================================================
Roguelike Affix Draft Engine & World Affix Effects
==============================================================================*/
$.affixEngine = {
  MAX_BULLETS: 450,
  RARITY_WEIGHTS: {
    common: 55,
    rare: 30,
    epic: 14,
    legendary: 6,
    cursed: 5,
    evolution: 40,
  },

  rerollsLeft: 2,
  banishesLeft: 1,
  banishedIds: [],
  currentOptions: [],
  visualEffects: [],
  _bladeAngle: 0,
  _bladeWaveTick: 0,
  _bladeHitCooldowns: {},
  _prismNetTick: 0,

  /**
   * Resets affix state, rerolls, banishes, and transient world effects for a new run.
   */
  reset: function () {
    $.activeAffixes = [];
    this.banishedIds = [];
    this.currentOptions = [];
    this.visualEffects = [];
    this._bladeAngle = 0;
    this._bladeWaveTick = 0;
    this._bladeHitCooldowns = {};
    this._prismNetTick = 0;

    const meta = ($.storage && $.storage.metaUpgrades) || {};
    this.rerollsLeft = 2 + (meta.rerollBonus || 0);
    this.banishesLeft = 1 + (meta.banishBonus || 0);
  },

  /**
   * Returns stack count for a given affix ID in the current run.
   */
  getStacks: function (id) {
    if (!Array.isArray($.activeAffixes)) {
      return 0;
    }
    for (let i = 0; i < $.activeAffixes.length; i++) {
      if ($.activeAffixes[i].id === id) {
        return $.activeAffixes[i].stacks || 0;
      }
    }
    return 0;
  },

  /**
   * Returns true if the player has at least 1 stack of the given affix ID.
   */
  hasAffix: function (id) {
    return this.getStacks(id) > 0;
  },

  /**
   * Checks whether an evolution card's prerequisites are satisfied.
   */
  isEvolutionReady: function (def) {
    if (!def.requires) {
      return true;
    }
    const primDef = $.definitions.affixes[def.requires.primaryId];
    if (!primDef) {
      return false;
    }
    const primStacks = this.getStacks(def.requires.primaryId);
    const catStacks = this.getStacks(def.requires.catalystId);
    return (
      primStacks >= primDef.maxStacks &&
      catStacks >= (def.requires.catalystMin || 1)
    );
  },

  /**
   * Checks if an affix is eligible to appear in the draft pool.
   */
  isEligible: function (def, heroId) {
    if (!def) {
      return false;
    }
    if (this.banishedIds.indexOf(def.id) !== -1) {
      return false;
    }
    if (this.getStacks(def.id) >= (def.maxStacks || 1)) {
      return false;
    }
    if (
      Array.isArray(def.heroWhitelist) &&
      def.heroWhitelist.indexOf(heroId) === -1
    ) {
      return false;
    }
    if (def.category === "evolution" && !this.isEvolutionReady(def)) {
      return false;
    }
    return true;
  },

  /**
   * Computes weighted probability score for an affix candidate.
   */
  computeWeight: function (def, heroDef, playerLevel) {
    let base = this.RARITY_WEIGHTS[def.rarity] || 15;

    // Scale rare/epic/legendary slightly up with player level
    if (def.rarity === "common") {
      base = Math.max(25, base - playerLevel * 2);
    } else if (def.rarity === "epic" || def.rarity === "legendary") {
      base += Math.min(14, playerLevel * 1.1);
    }

    // Hero affinity multiplier (1.6x)
    let heroMult = 1;
    if (heroDef && Array.isArray(heroDef.affixTags) && Array.isArray(def.tags)) {
      for (let i = 0; i < def.tags.length; i++) {
        if (heroDef.affixTags.indexOf(def.tags[i]) !== -1) {
          heroMult = 1.6;
          break;
        }
      }
    }

    // Synergy multiplier with already-owned affixes (1.4x)
    let synergyMult = 1;
    if (Array.isArray(def.tags) && Array.isArray($.activeAffixes)) {
      const ownedTags = {};
      for (let i = 0; i < $.activeAffixes.length; i++) {
        const ownedDef = $.activeAffixes[i].def;
        if (ownedDef && Array.isArray(ownedDef.tags)) {
          for (let t = 0; t < ownedDef.tags.length; t++) {
            ownedTags[ownedDef.tags[t]] = true;
          }
        }
      }
      for (let i = 0; i < def.tags.length; i++) {
        if (ownedTags[def.tags[i]]) {
          synergyMult = 1.4;
          break;
        }
      }
    }

    // Priority boost when evolution is unlocked
    const evoBoost = def.category === "evolution" ? 4.0 : 1.0;

    return base * heroMult * synergyMult * evoBoost;
  },

  /**
   * Rolls `count` distinct affix options weighted by rarity, hero tags, and build synergy.
   */
  rollOptions: function (count, excludeIds) {
    const heroDef = $.hero && $.hero.baseDef;
    const heroId = heroDef ? heroDef.id : "vanguard";
    const lv = $.xp ? $.xp.level : 1;
    const order = $.definitions.affixOrder || Object.keys($.definitions.affixes);
    const exclude = Array.isArray(excludeIds) ? excludeIds : [];

    let pool = [];
    for (let i = 0; i < order.length; i++) {
      const def = $.definitions.affixes[order[i]];
      if (this.isEligible(def, heroId) && exclude.indexOf(def.id) === -1) {
        pool.push({
          def: def,
          weight: this.computeWeight(def, heroDef, lv),
        });
      }
    }

    // Fallback if excluding current options leaves fewer than `count`
    if (pool.length < count && exclude.length > 0) {
      pool = [];
      for (let i = 0; i < order.length; i++) {
        const def = $.definitions.affixes[order[i]];
        if (this.isEligible(def, heroId)) {
          pool.push({
            def: def,
            weight: this.computeWeight(def, heroDef, lv),
          });
        }
      }
    }

    const picked = [];
    const targetCount = Math.min(count || 3, pool.length);
    for (let k = 0; k < targetCount; k++) {
      let totalWeight = 0;
      for (let i = 0; i < pool.length; i++) {
        totalWeight += pool[i].weight;
      }
      let roll = Math.random() * totalWeight;
      let chosenIdx = pool.length - 1;
      for (let i = 0; i < pool.length; i++) {
        roll -= pool[i].weight;
        if (roll <= 0) {
          chosenIdx = i;
          break;
        }
      }
      picked.push(pool[chosenIdx].def);
      pool.splice(chosenIdx, 1);
    }

    this.currentOptions = picked;
    return picked;
  },

  /**
   * Applies the selected affix to the active run and recomputes hero stats.
   */
  pickAffix: function (affixId) {
    const def = $.definitions.affixes[affixId];
    if (!def) {
      return false;
    }

    let entry = null;
    for (let i = 0; i < $.activeAffixes.length; i++) {
      if ($.activeAffixes[i].id === affixId) {
        entry = $.activeAffixes[i];
        break;
      }
    }

    if (entry) {
      entry.stacks = Math.min(def.maxStacks || 1, entry.stacks + 1);
    } else {
      entry = { id: affixId, stacks: 1, def: def };
      $.activeAffixes.push(entry);

      if ($.hookBus && def.hooks) {
        $.hookBus.register("affix_" + affixId, def.hooks);
      }
      if (Array.isArray($.dynamicBuffs) && def.dynamicBuff) {
        $.dynamicBuffs.push(def.dynamicBuff);
      }
    }

    if ($.statPipeline && $.hero) {
      $.statPipeline.recompute(
        $.hero,
        $.currentMap,
        $.activeAffixes,
        $.powerupTimers,
        $.dynamicBuffs
      );
    }

    if (typeof def.onAcquire === "function" && $.hero) {
      def.onAcquire($.hero, entry.stacks);
    }

    // Track in Codex & Telemetry
    if ($.storage && $.storage.codex) {
      const picks = $.storage.codex.affixPicks || {};
      picks[affixId] = (picks[affixId] || 0) + 1;
      $.storage.codex.affixPicks = picks;
      $.updateStorage();
    }
    if ($.telemetry && (def.rarity === "epic" || def.rarity === "legendary" || def.rarity === "evolution" || def.rarity === "cursed")) {
      $.telemetry.recordEvent(def.name, def.rarity === "evolution" ? "#ffd866" : "#c48aff");
    }

    return true;
  },

  /**
   * Rerolls all current draft options if rerolls remain.
   */
  reroll: function () {
    if (this.rerollsLeft <= 0) {
      return null;
    }
    this.rerollsLeft--;
    const currentIds = this.currentOptions.map((d) => d.id);
    return this.rollOptions(3, currentIds);
  },

  /**
   * Banishes an option for the remainder of the run and replaces its slot.
   */
  banishSlot: function (slotIndex) {
    if (this.banishesLeft <= 0 || !this.currentOptions[slotIndex]) {
      return false;
    }
    const removed = this.currentOptions[slotIndex];
    this.banishesLeft--;
    if (this.banishedIds.indexOf(removed.id) === -1) {
      this.banishedIds.push(removed.id);
    }
    const exclude = this.currentOptions.map((d) => d.id);
    const replacement = this.rollOptions(1, exclude);
    // rollOptions overwrote currentOptions, restore and replace single slot
    const prev = exclude.map((id) => $.definitions.affixes[id]);
    if (replacement && replacement.length > 0) {
      prev[slotIndex] = replacement[0];
    } else {
      prev.splice(slotIndex, 1);
    }
    this.currentOptions = prev;
    return true;
  },

  /**
   * Triggers an AoE blast damaging enemies safely in reverse order.
   */
  triggerAoE: function (x, y, radius, damage, sourceId, hue, skipEnemyIndex, pushForce) {
    let k = $.enemies.length;
    while (k--) {
      const e = $.enemies[k];
      if (skipEnemyIndex != null && e.index === skipEnemyIndex) {
        continue;
      }
      const d = $.util.distance(x, y, e.x, e.y);
      if (d <= radius + e.radius) {
        if (pushForce) {
          const ang = Math.atan2(e.y - y, e.x - x);
          e.x += Math.cos(ang) * pushForce;
          e.y += Math.sin(ang) * pushForce;
        }
        e.receiveDamage(k, damage, sourceId || "explosive_tip", {
          noAudio: true,
        });
      }
    }

    this.visualEffects.push({
      type: "ring",
      x: x,
      y: y,
      radius: radius,
      hue: hue != null ? hue : 24,
      tick: 0,
      tickMax: 16,
    });
  },

  /**
   * Adds a jagged cyan/gold lightning arc visual effect between two points.
   */
  addLightningArc: function (x1, y1, x2, y2, hue) {
    const pts = [{ x: x1, y: y1 }];
    const segments = 4;
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      pts.push({
        x: x1 + (x2 - x1) * t + $.util.rand(-14, 14),
        y: y1 + (y2 - y1) * t + $.util.rand(-14, 14),
      });
    }
    pts.push({ x: x2, y: y2 });

    this.visualEffects.push({
      type: "lightning",
      points: pts,
      hue: hue != null ? hue : 190,
      tick: 0,
      tickMax: 10,
    });
  },

  /**
   * Updates orbiting pulse blades, Prism laser web, and transient visual effects.
   */
  update: function () {
    // Update transient visual effects
    let vi = this.visualEffects.length;
    while (vi--) {
      const fx = this.visualEffects[vi];
      fx.tick += $.dt;
      if (fx.tick >= fx.tickMax) {
        this.visualEffects.splice(vi, 1);
      }
    }

    if (!$.hero || $.hero.life <= 0) {
      return;
    }

    // Cooldown map cleanup
    for (let key in this._bladeHitCooldowns) {
      this._bladeHitCooldowns[key] -= $.dt;
      if (this._bladeHitCooldowns[key] <= 0) {
        delete this._bladeHitCooldowns[key];
      }
    }

    // Orbit Blades & Evo Blade Vortex
    const bladeStacks = this.getStacks("orbit_blades");
    const evoBlades = this.hasAffix("evo_blade_vortex");
    if (bladeStacks > 0 || evoBlades) {
      const count = evoBlades ? 8 : bladeStacks * 2;
      const rotSpeed = evoBlades ? 0.11 : 0.06;
      const orbitR = evoBlades ? 82 : 66;
      const bladeReach = evoBlades ? 22 : 15;
      this._bladeAngle += rotSpeed * $.dt;

      const bladeDmg = Math.max(
        0.9,
        $.hero.weapon.bullet.damage * (evoBlades ? 2.2 : 1.5)
      );

      for (let b = 0; b < count; b++) {
        const a = this._bladeAngle + (b * $.tau) / count;
        const bx = $.hero.x + Math.cos(a) * orbitR;
        const by = $.hero.y + Math.sin(a) * orbitR;

        let ei = $.enemies.length;
        while (ei--) {
          const e = $.enemies[ei];
          if (this._bladeHitCooldowns[e.index]) {
            continue;
          }
          if ($.util.distance(bx, by, e.x, e.y) <= bladeReach + e.radius) {
            this._bladeHitCooldowns[e.index] = 16;
            e.receiveDamage(ei, bladeDmg, "orbit_blades");
          }
        }
      }

      if (evoBlades) {
        this._bladeWaveTick += $.dt;
        if (this._bladeWaveTick >= 120) {
          this._bladeWaveTick = 0;
          for (let w = 0; w < 8; w++) {
            if ($.bullets.length >= this.MAX_BULLETS) {
              break;
            }
            const dir = this._bladeAngle + (w * $.tau) / 8;
            $.bullets.push(
              new $.Bullet({
                x: $.hero.x,
                y: $.hero.y,
                speed: 11,
                direction: dir,
                damage: bladeDmg * 0.85,
                sourceId: "orbit_blades",
                size: 22,
                lineWidth: 3,
                strokeStyle: "hsl(48, 100%, 72%)",
                hue: 48,
                saturation: 100,
                lightness: 72,
                piercing: 3,
              })
            );
          }
        }
      }
    }

    // Prism Signature: Laser Web connecting Orbital Drones
    if (
      this.hasAffix("sig_prism") &&
      $.hero.orbitalDrones &&
      $.hero.orbitalDrones.length >= 2
    ) {
      this._prismNetTick += $.dt;
      if (this._prismNetTick >= 10) {
        this._prismNetTick = 0;
        const d1 = $.hero.orbitalDrones[0];
        const d2 = $.hero.orbitalDrones[1];
        const segLenSq = (d2.x - d1.x) * (d2.x - d1.x) + (d2.y - d1.y) * (d2.y - d1.y);
        if (segLenSq > 1) {
          const dmg = Math.max(0.7, $.hero.weapon.bullet.damage * 1.1);
          let ei = $.enemies.length;
          while (ei--) {
            const e = $.enemies[ei];
            let t =
              ((e.x - d1.x) * (d2.x - d1.x) + (e.y - d1.y) * (d2.y - d1.y)) /
              segLenSq;
            t = Math.max(0, Math.min(1, t));
            const px = d1.x + t * (d2.x - d1.x);
            const py = d1.y + t * (d2.y - d1.y);
            if ($.util.distance(e.x, e.y, px, py) <= e.radius + 8) {
              e.receiveDamage(ei, dmg, "active_skill", { noAudio: true });
            }
          }
        }
      }
    }
  },

  /**
   * Renders orbiting blades, Prism laser web, and lightning/ring effects in world space.
   */
  render: function () {
    const ctx = $.ctxmg;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (let i = 0; i < this.visualEffects.length; i++) {
      const fx = this.visualEffects[i];
      const alpha = Math.max(0, 1 - fx.tick / fx.tickMax);
      if (fx.type === "lightning") {
        ctx.strokeStyle = `hsla(${fx.hue}, 100%, 78%, ${alpha})`;
        ctx.lineWidth = 2.5 * alpha + 0.5;
        ctx.beginPath();
        for (let p = 0; p < fx.points.length; p++) {
          const pt = fx.points[p];
          if (p === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      } else if (fx.type === "ring") {
        const eased = $.ease.outQuad(fx.tick / fx.tickMax, 0, 1, 1);
        const r = Math.max(4, eased * fx.radius);
        $.util.strokeCircle(
          ctx,
          fx.x,
          fx.y,
          r,
          `hsla(${fx.hue}, 100%, 65%, ${alpha * 0.85})`,
          3 * alpha
        );
        $.util.fillCircle(
          ctx,
          fx.x,
          fx.y,
          r,
          `hsla(${fx.hue}, 100%, 55%, ${alpha * 0.14})`
        );
      }
    }

    if ($.hero && $.hero.life > 0) {
      const bladeStacks = this.getStacks("orbit_blades");
      const evoBlades = this.hasAffix("evo_blade_vortex");
      if (bladeStacks > 0 || evoBlades) {
        const count = evoBlades ? 8 : bladeStacks * 2;
        const orbitR = evoBlades ? 82 : 66;
        const len = evoBlades ? 16 : 11;
        const hue = evoBlades ? 48 : 188;

        for (let b = 0; b < count; b++) {
          const a = this._bladeAngle + (b * $.tau) / count;
          const bx = $.hero.x + Math.cos(a) * orbitR;
          const by = $.hero.y + Math.sin(a) * orbitR;
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(a + $.pi / 2);
          ctx.beginPath();
          ctx.moveTo(len, 0);
          ctx.lineTo(-len * 0.5, -4);
          ctx.lineTo(-len * 0.2, 0);
          ctx.lineTo(-len * 0.5, 4);
          ctx.closePath();
          ctx.fillStyle = `hsla(${hue}, 100%, 72%, 0.85)`;
          ctx.fill();
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        }
      }

      if (
        this.hasAffix("sig_prism") &&
        $.hero.orbitalDrones &&
        $.hero.orbitalDrones.length >= 2
      ) {
        const d1 = $.hero.orbitalDrones[0];
        const d2 = $.hero.orbitalDrones[1];
        ctx.strokeStyle = "hsla(155, 100%, 75%, 0.75)";
        ctx.lineWidth = 4 + Math.sin($.tick * 0.5) * 1.5;
        ctx.beginPath();
        ctx.moveTo(d1.x, d1.y);
        ctx.lineTo(d2.x, d2.y);
        ctx.stroke();
      }
    }

    ctx.restore();
  },
};
