/*==============================================================================
Init
==============================================================================*/
$.Enemy = function (opt) {
  // set always and optional
  for (let k in opt) {
    this[k] = opt[k];
  }

  // set optional and defaults
  this.lightness = $.util.isset(this.lightness) ? this.lightness : 50;
  this.saturation = $.util.isset(this.saturation) ? this.saturation : 100;
  this.contactDamage = $.util.isset(this.contactDamage)
    ? this.contactDamage
    : 10;
  this.setup = this.setup || function () {};
  this.death = this.death || function () {};

  // set same for all objects
  this.index = $.indexGlobal++;
  this.inView = this.hitFlag = this.vx = this.vy = 0;
  this.burnTick = 0;
  this.burnDps = 0;
  this.stasisSlowTick = 0;
  this.lifeMax = opt.life;
  this.fillStyle =
    "hsla(" +
    this.hue +
    ", " +
    this.saturation +
    "%, " +
    this.lightness +
    "%, 0.1)";
  this.strokeStyle =
    "hsla(" +
    this.hue +
    ", " +
    this.saturation +
    "%, " +
    this.lightness +
    "%, 1)";
  /*==============================================================================
  Run Setup
  ==============================================================================*/
  this.setup();

  /*==============================================================================
  Adjust Level Offset Difficulties
  ==============================================================================*/
  if ($.levelDiffOffset > 0) {
    this.life += $.levelDiffOffset * 0.25;
    this.lifeMax = this.life;
    this.speed += Math.min($.hero.vmax, $.levelDiffOffset * 0.25);
    this.value += $.levelDiffOffset * 5;
  }
};

/*==============================================================================
Update
==============================================================================*/
$.Enemy.prototype.update = function (i) {
  /*==============================================================================
  Apply Behavior
  ==============================================================================*/
  this.behavior();

  /*==============================================================================
  Apply Forces & Status Effects
  ==============================================================================*/
  let moveMult = 1;
  if (this.stasisSlowTick > 0) {
    this.stasisSlowTick = Math.max(0, this.stasisSlowTick - $.dt);
    moveMult *= 0.5;
  }

  this.x += this.vx * $.dt * moveMult;
  this.y += this.vy * $.dt * moveMult;

  if (this.burnTick > 0 && this.burnDps > 0) {
    this.burnTick = Math.max(0, this.burnTick - $.dt);
    this.receiveDamage(i, (this.burnDps / 60) * $.dt, "burn_dot", {
      noAudio: true,
      noHitFlash: true,
    });
    if (this.life <= 0) {
      return;
    }
  }

  /*==============================================================================
  Lock Bounds
  ==============================================================================*/
  if (
    this.lockBounds &&
    !$.util.arcInRect(this.x, this.y, this.radius + 10, 0, 0, $.ww, $.wh)
  ) {
    $.enemies.splice(i, 1);
  }

  /*==============================================================================
  Update View
  ==============================================================================*/
  this.inView = 0;
  if (
    $.util.arcInRect(
      this.x,
      this.y,
      this.radius,
      -$.screen.x,
      -$.screen.y,
      $.cw,
      $.ch
    )
  ) {
    this.inView = 1;
  }
};

/*==============================================================================
Receive Damage
==============================================================================*/
$.Enemy.prototype.receiveDamage = function (i, val, sourceId, hitMeta) {
  if (this.life <= 0) {
    return;
  }
  const noAudio = hitMeta && hitMeta.noAudio;
  const noHitFlash = hitMeta && hitMeta.noHitFlash;
  if (this.inView && !noAudio) {
    $.audio.play("hit").rate($.util.rand(0.7, 1.3));
  }
  const prevLife = Math.max(0, this.life);
  const actualDmg = Math.min(prevLife, Math.max(0, val));
  if ($.telemetry && actualDmg > 0) {
    $.telemetry.recordDamage(sourceId || "primary_weapon", actualDmg);
  }
  this.life -= val;
  if (!noHitFlash) {
    this.hitFlag = 10;
  }
  if (this.life <= 0) {
    if (this.inView) {
      $.explosions.push(
        new $.Explosion({
          x: this.x,
          y: this.y,
          radius: this.radius,
          hue: this.hue,
          saturation: this.saturation,
        })
      );
      $.particleEmitters.push(
        new $.ParticleEmitter({
          x: this.x,
          y: this.y,
          count: 10,
          spawnRange: this.radius,
          friction: 0.85,
          minSpeed: 5,
          maxSpeed: 20,
          minDirection: 0,
          maxDirection: $.tau,
          hue: this.hue,
          saturation: this.saturation,
        })
      );
      $.textPops.push(
        new $.TextPop({
          x: this.x,
          y: this.y,
          value: this.value,
          hue: this.hue,
          saturation: this.saturation,
          lightness: 60,
        })
      );
      $.rumble.level = 2;
    }
    this.death();
    if ($.xpOrbSystem) {
      $.xpOrbSystem.dropForEnemy(this);
    }
    $.spawnPowerup(this.x, this.y);
    $.score += this.value;
    $.level.kills++;
    $.kills++;
    if ($._runEnemyKills) {
      const tk = String(this.type != null ? this.type : 0);
      $._runEnemyKills[tk] = ($._runEnemyKills[tk] || 0) + 1;
    }
    if ($.hookBus) {
      $.hookBus.emit("onEnemyKill", {
        enemy: this,
        hero: $.hero,
        sourceId: sourceId || "primary_weapon",
        hitMeta: hitMeta || null,
      });
    }
    $.enemies.splice(i, 1);
  }
};

/*==============================================================================
Render Health
==============================================================================*/
$.Enemy.prototype.renderHealth = function (i) {
  if (this.inView && this.life > 0 && this.life < this.lifeMax) {
    $.ctxmg.fillStyle = "hsla(0, 0%, 0%, 0.75)";
    $.ctxmg.fillRect(
      this.x - this.radius,
      this.y - this.radius - 6,
      this.radius * 2,
      3
    );
    $.ctxmg.fillStyle =
      "hsla(" + (this.life / this.lifeMax) * 120 + ", 100%, 50%, 0.75)";
    $.ctxmg.fillRect(
      this.x - this.radius,
      this.y - this.radius - 6,
      this.radius * 2 * (this.life / this.lifeMax),
      3
    );
  }
};

/*==============================================================================
Render
==============================================================================*/
$.Enemy.prototype.render = function (i) {
  if (this.inView) {
    let mod = $.enemyOffsetMod / 6;
    $.util.fillCircle($.ctxmg, this.x, this.y, this.radius, this.fillStyle);
    $.util.strokeCircle(
      $.ctxmg,
      this.x,
      this.y,
      this.radius / 4 + (Math.cos(mod) * this.radius) / 4,
      this.strokeStyle,
      1.5
    );
    $.util.strokeCircle(
      $.ctxmg,
      this.x,
      this.y,
      this.radius - 0.5,
      this.strokeStyle,
      1
    );

    $.ctxmg.strokeStyle = this.strokeStyle;
    $.ctxmg.lineWidth = 4;
    $.ctxmg.beginPath();
    $.ctxmg.arc(
      this.x,
      this.y,
      this.radius - 0.5,
      mod + $.pi,
      mod + $.pi + $.pi / 2
    );
    $.ctxmg.stroke();
    $.ctxmg.beginPath();
    $.ctxmg.arc(this.x, this.y, this.radius - 0.5, mod, mod + $.pi / 2);
    $.ctxmg.stroke();

    if ($.slow || this.stasisSlowTick > 0) {
      $.util.fillCircle(
        $.ctxmg,
        this.x,
        this.y,
        this.radius,
        "hsla(170, 100%, 50%, 0.25)"
      );
    }
    if (this.burnTick > 0) {
      $.util.strokeCircle(
        $.ctxmg,
        this.x,
        this.y,
        this.radius + 2,
        "hsla(16, 100%, 60%, 0.7)",
        1.5
      );
    }
    if (this.hitFlag > 0) {
      this.hitFlag -= $.dt;
      $.util.fillCircle(
        $.ctxmg,
        this.x,
        this.y,
        this.radius,
        "hsla(" +
          this.hue +
          ", " +
          this.saturation +
          "%, 75%, " +
          this.hitFlag / 10 +
          ")"
      );
      $.util.strokeCircle(
        $.ctxmg,
        this.x,
        this.y,
        this.radius,
        "hsla(" +
          this.hue +
          ", " +
          this.saturation +
          "%, " +
          $.util.rand(60, 90) +
          "%, " +
          this.hitFlag / 10 +
          ")",
        $.util.rand(1, 10)
      );
    }
    this.renderHealth();
  }
};
