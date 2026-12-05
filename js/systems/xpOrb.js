/*==============================================================================
XP Orb Entity & Magnet Pickup System
==============================================================================*/
$.XpOrb = function (opt) {
  this.x = opt.x;
  this.y = opt.y;
  this.value = opt.value || 1;
  this.tier = opt.tier || "blue"; // "blue" | "cyan" | "gold"
  this.vx = opt.vx || 0;
  this.vy = opt.vy || 0;
  this.magnetized = false;
  this.popTick = 0;
  this.speed = 0;
  this.age = 0;

  if (this.tier === "gold") {
    this.radius = 8.5;
    this.hue = 46;
  } else if (this.tier === "cyan") {
    this.radius = 6;
    this.hue = 172;
  } else {
    this.radius = 4.2;
    this.hue = 212;
  }
};

$.XpOrb.prototype.update = function (i) {
  this.age += $.dt;

  if (!this.magnetized) {
    this.x += this.vx * $.dt;
    this.y += this.vy * $.dt;
    const damp = Math.exp(-0.14 * $.dt);
    this.vx *= damp;
    this.vy *= damp;

    // Keep within arena bounds
    const pad = $.edgeSize + this.radius + 4;
    this.x = Math.max(pad, Math.min($.ww - pad, this.x));
    this.y = Math.max(pad, Math.min($.wh - pad, this.y));

    if ($.hero && $.hero.life > 0) {
      const dist = $.util.distance(this.x, this.y, $.hero.x, $.hero.y);
      if (dist <= ($.hero.magnetRadius || 48)) {
        this.magnetized = true;
        this.popTick = 7;
        this.speed = 2.5;
        const away = Math.atan2(this.y - $.hero.y, this.x - $.hero.x);
        this.vx = Math.cos(away) * 3.5;
        this.vy = Math.sin(away) * 3.5;
      }
    }
  } else if ($.hero && $.hero.life > 0) {
    if (this.popTick > 0) {
      this.popTick -= $.dt;
      this.x += this.vx * $.dt;
      this.y += this.vy * $.dt;
    } else {
      const dir = Math.atan2($.hero.y - this.y, $.hero.x - this.x);
      this.speed = Math.min(18, this.speed + 0.95 * $.dt);
      this.x += Math.cos(dir) * this.speed * $.dt;
      this.y += Math.sin(dir) * this.speed * $.dt;
    }

    const dist = $.util.distance(this.x, this.y, $.hero.x, $.hero.y);
    if (dist <= $.hero.radius + this.radius + 8) {
      $.xpOrbSystem.collect(this);
      $.xpOrbs.splice(i, 1);
      return;
    }
  }
};

$.XpOrb.prototype.render = function () {
  if (
    !$.util.arcInRect(
      this.x,
      this.y,
      this.radius + 4,
      -$.screen.x,
      -$.screen.y,
      $.cw,
      $.ch
    )
  ) {
    return;
  }

  const ctx = $.ctxmg;
  const pulse = 1 + Math.sin($.tick * 0.16 + this.x * 0.05) * 0.14;
  const r = this.radius * pulse;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  $.util.fillCircle(
    ctx,
    this.x,
    this.y,
    r * 1.9,
    `hsla(${this.hue}, 100%, 60%, 0.18)`
  );
  ctx.restore();

  // Diamond crystal shape
  ctx.save();
  ctx.translate(this.x, this.y);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.78, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.78, 0);
  ctx.closePath();
  ctx.fillStyle = `hsl(${this.hue}, 100%, 72%)`;
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = this.tier === "gold" ? 1.5 : 0.8;
  ctx.stroke();
  ctx.restore();
};

$.xpOrbSystem = {
  MAX_ORBS: 120,
  _combo: 0,
  _comboTimer: 0,

  /**
   * Computes XP required to advance from current level `lv` to `lv + 1`.
   */
  xpToNext: function (lv) {
    return Math.floor(12 + lv * 10 + Math.pow(lv, 1.45) * 3);
  },

  /**
   * Resets XP progression and active orbs for a new run.
   */
  reset: function () {
    $.xpOrbs = [];
    $.xp = {
      level: 1,
      current: 0,
      toNext: this.xpToNext(1),
    };
    $.pendingDrafts = 0;
    this._combo = 0;
    this._comboTimer = 0;
  },

  /**
   * Updates combo chime timer and all active XP orbs.
   */
  update: function () {
    if (this._comboTimer > 0) {
      this._comboTimer -= $.dt;
      if (this._comboTimer <= 0) {
        this._combo = 0;
      }
    }

    let i = $.xpOrbs.length;
    while (i--) {
      $.xpOrbs[i].update(i);
    }

    if ($.xpOrbs.length > this.MAX_ORBS) {
      this.mergeOldOrbs();
    }
  },

  /**
   * Renders all XP orbs in world space.
   */
  render: function () {
    for (let i = 0; i < $.xpOrbs.length; i++) {
      $.xpOrbs[i].render();
    }
  },

  /**
   * Merges the oldest unmagnetized orbs into a single Gold Mega-Orb when over MAX_ORBS.
   */
  mergeOldOrbs: function () {
    let sum = 0;
    let cx = 0;
    let cy = 0;
    let merged = 0;

    for (let i = 0; i < $.xpOrbs.length && merged < 20; ) {
      const orb = $.xpOrbs[i];
      if (!orb.magnetized && orb.tier !== "gold") {
        sum += orb.value;
        cx += orb.x;
        cy += orb.y;
        merged++;
        $.xpOrbs.splice(i, 1);
      } else {
        i++;
      }
    }

    if (merged > 0) {
      $.xpOrbs.push(
        new $.XpOrb({
          x: cx / merged,
          y: cy / merged,
          value: sum,
          tier: "gold",
        })
      );
    }
  },

  /**
   * Determines XP orb drops based on enemy type and splitter/elite status.
   */
  getDropSpecs: function (enemy) {
    if (enemy.isElite) {
      return [{ tier: "gold", value: 25 }];
    }
    const type = enemy.type;
    if (type === 3 || type === 10) {
      if (enemy.canSpawn === 0) {
        return [{ tier: "blue", value: 1 }];
      }
      return [{ tier: "cyan", value: 5 }];
    }
    if (type === 6 || type === 11) {
      return [
        { tier: "cyan", value: 5 },
        { tier: "cyan", value: 5 },
      ];
    }
    if (type === 8) {
      return [{ tier: "cyan", value: 5 }];
    }
    if (type === 5 || type === 9 || type === 12) {
      return [
        { tier: "blue", value: 1 },
        { tier: "blue", value: 1 },
        { tier: "blue", value: 1 },
      ];
    }
    if (type === 2 || type === 4 || type === 7) {
      return [
        { tier: "blue", value: 1 },
        { tier: "blue", value: 1 },
      ];
    }
    return [{ tier: "blue", value: 1 }];
  },

  /**
   * Spawns XP orbs at an enemy's death position.
   */
  dropForEnemy: function (enemy) {
    if (!enemy) {
      return;
    }
    const specs = this.getDropSpecs(enemy);
    const mapMult =
      $.mapEngine && !enemy.isBoss
        ? $.mapEngine.getXpMult(enemy.x, enemy.y)
        : 1;
    for (let i = 0; i < specs.length; i++) {
      const angle = $.util.rand(0, $.tau);
      const spd = $.util.rand(1.2, 3.6);
      $.xpOrbs.push(
        new $.XpOrb({
          x: enemy.x,
          y: enemy.y,
          value: specs[i].value * mapMult,
          tier: specs[i].tier,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
        })
      );
    }
  },

  /**
   * Processes XP orb collection, combo audio chime, hooks, and level-ups.
   */
  collect: function (orb) {
    if (!$.xp) {
      return;
    }

    this._combo = Math.min(18, this._combo + 1);
    this._comboTimer = 35;
    if ($.audio) {
      $.audio.play("hit").rate(Math.min(3.5, 1.8 + this._combo * 0.09));
    }

    if ($.hookBus) {
      $.hookBus.emit("onXpCollect", { orb: orb, hero: $.hero });
    }

    $.xp.current += orb.value * (this.valueMult || 1);
    while ($.xp.current >= $.xp.toNext) {
      $.xp.current -= $.xp.toNext;
      $.xp.level++;
      $.xp.toNext = this.xpToNext($.xp.level);
      $.pendingDrafts++;
      if ($.telemetry) {
        $.telemetry.recordEvent(
          `LV ${$.xp.level}`,
          "hsl(195, 100%, 70%)"
        );
      }
    }
  },
};
