/*==============================================================================
Init
==============================================================================*/
$.Hero = function (heroDef) {
  const def =
    heroDef ||
    ($.definitions.heroes && $.definitions.heroes.vanguard) ||
    $.Hero.DEFAULT_DEF;
  this.baseDef = def;

  const spawn =
    ($.currentMap && $.currentMap.heroSpawn) || { x: $.ww / 2, y: $.wh / 2 };
  this.x = spawn.x;
  this.y = spawn.y;
  this.vx = 0;
  this.vy = 0;
  this.vmax = def.stats.vmax;
  this.direction = 0;
  this.accel = def.stats.accel;
  this.radius = def.stats.radius;
  this.lifeMax = def.stats.lifeMax;
  this.life = this.lifeMax;
  this.shieldMax = def.stats.shieldMax;
  this.shield = this.shieldMax;
  this.shieldRegenDelay = def.stats.shieldRegenDelay;
  this.shieldRegenRate = def.stats.shieldRegenRate;
  this.shieldRegenTimer = 0;
  this.armor = def.stats.armor;
  this.magnetRadius = def.stats.magnetRadius;
  this.invulnDuration = def.stats.invulnDuration || 12;
  this.invulnTick = 0;

  this.particleEmitterTickMax = 1;
  this.particleEmitterTick = this.particleEmitterTickMax;
  this.particleEmitterSpeedTickMax = 1;
  this.particleEmitterSpeedTick = this.particleEmitterSpeedTickMax;
  this.takingDamage = 0;
  this.takingDamageAudioTickMax = 8;
  this.takingDamageAudioTick = this.takingDamageAudioTickMax;

  const theme = def.colorTheme || { hue: 0, saturation: 0, lightness: 100 };
  this.colorTheme = theme;
  this.fillStyle = `hsl(${theme.hue}, ${theme.saturation}%, ${Math.min(
    90,
    theme.lightness + 20
  )}%)`;

  this.weapon = {
    mode: def.weapon.mode || "projectile",
    fireRateTickMax: def.weapon.fireRateTickMax,
    fireRateTick: def.weapon.fireRateTickMax,
    spread: def.weapon.spread,
    count: def.weapon.count,
    critChance: def.weapon.critChance || 0,
    critMult: def.weapon.critMult || 1.75,
    closeRangeBonus: def.weapon.closeRangeBonus || 0,
    splashRadius: def.weapon.splashRadius || 0,
    burnDps: def.weapon.burnDps || 0,
    burnTickMax: def.weapon.burnTickMax || 0,
    bullet: {
      size: def.weapon.bullet.size,
      lineWidth: def.weapon.bullet.lineWidth,
      damage: def.weapon.bullet.damage,
      speed: def.weapon.bullet.speed,
      piercing: def.weapon.bullet.piercing || 0,
      bounces: def.weapon.bullet.bounces || 0,
      homing: def.weapon.bullet.homing || 0,
      knockback: def.weapon.bullet.knockback || 0,
      color: Object.assign({}, def.weapon.bullet.color),
    },
    fireFlag: 0,
  };

  if ($.skillSystem) {
    $.skillSystem.initHero(this);
  }

  // Register hero passive hooks & dynamic buffs
  if (def.passive) {
    if (typeof def.passive.setup === "function") {
      def.passive.setup(this);
    }
    if ($.hookBus && def.passive.hooks) {
      $.hookBus.register("hero_passive_" + def.id, def.passive.hooks);
    }
    if (Array.isArray($.dynamicBuffs) && def.passive.dynamicBuff) {
      $.dynamicBuffs.push(def.passive.dynamicBuff);
    }
    if (typeof def.passive.apply === "function") {
      if (Array.isArray($.dynamicBuffs)) {
        $.dynamicBuffs.push({ apply: def.passive.apply });
      }
    }
  }

  if ($.statPipeline) {
    $.statPipeline.recompute(
      this,
      $.currentMap,
      $.activeAffixes,
      $.powerupTimers,
      $.dynamicBuffs
    );
    this.life = this.lifeMax;
    this.shield = this.shieldMax;
  }
};

$.Hero.DEFAULT_DEF = {
  id: "vanguard",
  visualType: "tri_wing",
  colorTheme: { hue: 195, saturation: 100, lightness: 62 },
  stats: {
    lifeMax: 100,
    shieldMax: 30,
    shieldRegenDelay: 180,
    shieldRegenRate: 0.12,
    armor: 0,
    vmax: 6,
    accel: 0.75,
    radius: 10,
    magnetRadius: 48,
    invulnDuration: 12,
  },
  weapon: {
    mode: "projectile",
    fireRateTickMax: 5,
    spread: 0.28,
    count: 1,
    critChance: 0.08,
    critMult: 1.75,
    bullet: {
      size: 15,
      lineWidth: 2,
      damage: 1,
      speed: 10,
      piercing: 0,
      bounces: 0,
      homing: 0,
      knockback: 0,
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
    cooldown: 180,
    charges: 1,
  },
};

/*==============================================================================
Take Damage
==============================================================================*/
$.Hero.prototype.takeDamage = function (rawAmount, source) {
  if (this.life <= 0) {
    return 0;
  }

  const dmgCtx = $.hookBus
    ? $.hookBus.emit("onHeroTakeDamage", {
        hero: this,
        rawDamage: rawAmount,
        source: source || null,
        cancelled: false,
      })
    : { rawDamage: rawAmount, cancelled: false };

  if (dmgCtx.cancelled) {
    return 0;
  }

  let dmg = Math.max(0, dmgCtx.rawDamage * (1 - (this.armor || 0)));
  if (this.shield > 0) {
    const absorbed = Math.min(this.shield, dmg);
    this.shield -= absorbed;
    dmg -= absorbed;
  }
  if (dmg > 0) {
    this.life = Math.max(0, this.life - dmg);
  }
  return dmgCtx.rawDamage;
};

/*==============================================================================
Update
==============================================================================*/
$.Hero.prototype.update = function () {
  if (this.life <= 0) {
    return;
  }

  if (this.invulnTick > 0) {
    this.invulnTick = Math.max(0, this.invulnTick - $.dt);
  }

  const moveVec = $.getMoveVector
    ? $.getMoveVector()
    : {
        x: ($.keys.state.right ? 1 : 0) - ($.keys.state.left ? 1 : 0),
        y: ($.keys.state.down ? 1 : 0) - ($.keys.state.up ? 1 : 0),
      };

  const wantsFire =
    $.mouse.down ||
    $.autoFire ||
    ($.touchInput && ($.touchInput.rightFireDown || $.touchInput.gamepadFire));

  if ($.hookBus) {
    $.hookBus.emit("onTick", {
      dt: $.dt,
      hero: this,
      isMoving: Math.abs(moveVec.x) > 0.05 || Math.abs(moveVec.y) > 0.05,
      isFiring: !!wantsFire,
    });
  }

  if (this.shieldMax > 0 && this.shield < this.shieldMax) {
    if (this.shieldRegenTimer < this.shieldRegenDelay) {
      this.shieldRegenTimer += $.dt;
    } else {
      this.shield = Math.min(
        this.shieldMax,
        this.shield + this.shieldRegenRate * $.dt
      );
    }
  }

  /*==============================================================================
  Apply Forces
  ==============================================================================*/
  const boostMult =
    $.mapEngine && $.mapEngine.heroBoostTick > 0
      ? $.mapEngine.heroBoostMult
      : 1;
  const vmaxEff = this.vmax * boostMult;

  if (moveVec.x !== 0) {
    this.vx += moveVec.x * this.accel * $.dt;
    if (this.vx < -vmaxEff) {
      this.vx = -vmaxEff;
    } else if (this.vx > vmaxEff) {
      this.vx = vmaxEff;
    }
  }

  if (moveVec.y !== 0) {
    this.vy += moveVec.y * this.accel * $.dt;
    if (this.vy < -vmaxEff) {
      this.vy = -vmaxEff;
    } else if (this.vy > vmaxEff) {
      this.vy = vmaxEff;
    }
  }

  this.vx += (0 - this.vx) * (1 - Math.exp(-0.1 * $.dt));
  this.vy += (0 - this.vy) * (1 - Math.exp(-0.1 * $.dt));

  this.x += this.vx * $.dt;
  this.y += this.vy * $.dt;

  /*==============================================================================
  Terrain Collision (Slide Along Obstacles)
  ==============================================================================*/
  if ($.mapEngine && $.collision && $.mapEngine.obstacles.length > 0) {
    $.collision.resolveEntity(this, this.radius);
  }

  /*==============================================================================
  Lock Bounds
  ==============================================================================*/
  let buffer = 5;
  if (this.x >= $.ww - this.radius - $.edgeSize - buffer) {
    this.x = $.ww - this.radius - $.edgeSize - buffer;
    this.vx = 0;
  }
  if (this.x <= this.radius + $.edgeSize + buffer) {
    this.x = this.radius + $.edgeSize + buffer;
    this.vx = 0;
  }
  if (this.y >= $.wh - this.radius - $.edgeSize - buffer) {
    this.y = $.wh - this.radius - $.edgeSize - buffer;
    this.vy = 0;
  }
  if (this.y <= this.radius + $.edgeSize + buffer) {
    this.y = this.radius + $.edgeSize + buffer;
    this.vy = 0;
  }

  /*==============================================================================
  Update Direction & Skill Casting
  ==============================================================================*/
  if ($.touchInput && $.touchInput.hasAimOverride()) {
    this.direction = $.touchInput.getAimDirection(this);
  } else {
    let dx = $.mouse.x - this.x;
    let dy = $.mouse.y - this.y;
    this.direction = Math.atan2(dy, dx);
  }

  if (wantsFire) {
    this.vx += (0 - this.vx) * (1 - Math.exp(-0.15 * $.dt));
    this.vy += (0 - this.vy) * (1 - Math.exp(-0.15 * $.dt));
  }

  // Trigger active skill via Right-Click, Space, Touch button, or Gamepad
  const wantsSkill =
    $.mouse.rightJustPressed ||
    $.keys.pressed.space ||
    ($.touchInput && $.touchInput.consumeSkillCast());
  if (wantsSkill && $.skillSystem) {
    $.skillSystem.cast(this);
  }

  if ($.skillSystem) {
    $.skillSystem.update(this);
  }

  if (this.particleEmitterSpeedTick < this.particleEmitterSpeedTickMax) {
    this.particleEmitterSpeedTick += $.dt;
  }

  if (!wantsFire && (Math.abs(this.vx) > 1 || Math.abs(this.vy) > 1)) {
    let dir = Math.atan2(this.vy, this.vx) + $.pi;
    let max = Math.max(Math.abs(this.vx), Math.abs(this.vy));
    if (this.particleEmitterSpeedTick >= this.particleEmitterSpeedTickMax) {
      this.particleEmitterSpeedTick = 0;
      $.particleEmitters.push(
        new $.ParticleEmitter({
          x: this.x + Math.cos(dir) * this.radius * 2,
          y: this.y + Math.sin(dir) * this.radius * 2,
          count: 2,
          spawnRange: this.radius * 1.25,
          friction: 0.7,
          minSpeed: max * 1,
          maxSpeed: max * 2,
          minDirection: dir - 0.1,
          maxDirection: dir + 0.1,
          hue: this.colorTheme.hue,
          saturation: this.colorTheme.saturation,
        })
      );
    }
  }

  /*==============================================================================
  Fire Weapon
  ==============================================================================*/
  if (this.weapon.fireRateTick < this.weapon.fireRateTickMax) {
    this.weapon.fireRateTick += $.dt;
  } else {
    if (wantsFire) {
      if ($.powerupTimers[2] > 0) {
        $.audio.play("shoot").rate(1 + Math.sin($.tick * 0.4) * 0.3);
      } else {
        $.audio.play("shoot").rate(1 + Math.sin($.tick * 0.2) * 0.3);
      }

      if (
        $.powerupTimers[2] > 0 ||
        $.powerupTimers[3] > 0 ||
        $.powerupTimers[4] > 0
      ) {
        if ($.powerupTimers[2] > 0) {
          $.audio.play("shootAlt").rate(1 + Math.sin($.tick * 0.2) * 0.3);
        } else {
          $.audio.play("shootAlt").rate(1 + Math.sin($.tick * 0.1) * 0.3);
        }
      }

      this.weapon.fireRateTick = Math.max(
        0,
        this.weapon.fireRateTick - this.weapon.fireRateTickMax + $.dt
      );

      this.weapon.fireFlag = 6;

      let spreadStart = 0;
      let spreadStep = 0;
      if (this.weapon.count > 1) {
        spreadStart = -this.weapon.spread / 2;
        spreadStep = this.weapon.spread / (this.weapon.count - 1);
      }

      let gunX = this.x + Math.cos(this.direction) * this.radius;
      let gunY = this.y + Math.sin(this.direction) * this.radius;
      const perpX = -Math.sin(this.direction);
      const perpY = Math.cos(this.direction);

      for (let i = 0; i < this.weapon.count; i++) {
        $.bulletsFired++;
        let color = this.weapon.bullet.color;
        if (
          $.powerupTimers[2] > 0 ||
          $.powerupTimers[3] > 0 ||
          $.powerupTimers[4] > 0
        ) {
          let colors = [];
          for (let pi = 2; pi <= 4; pi++) {
            if ($.powerupTimers[pi] > 0) {
              const pdef = $.definitions.powerups[pi];
              colors.push({
                hue: pdef.hue,
                saturation: pdef.saturation,
                lightness: pdef.lightness,
                value: `hsl(${pdef.hue}, ${pdef.saturation}%, ${pdef.lightness}%)`,
              });
            }
          }
          color = colors[Math.floor($.util.rand(0, colors.length))];
        }

        const isCrit = Math.random() < (this.weapon.critChance || 0);
        const bulletDamage =
          this.weapon.bullet.damage *
          (isCrit ? this.weapon.critMult || 1.75 : 1);

        let spawnX = gunX;
        let spawnY = gunY;
        let shotDir = this.direction;

        if (this.weapon.mode === "dual_stream" && this.weapon.count > 1) {
          const offsetIndex = i - (this.weapon.count - 1) / 2;
          spawnX += perpX * offsetIndex * 11;
          spawnY += perpY * offsetIndex * 11;
          if (this.weapon.count > 2) {
            shotDir += offsetIndex * 0.08;
          }
        } else {
          shotDir += spreadStart + i * spreadStep;
        }

        const bullet = new $.Bullet({
          x: spawnX,
          y: spawnY,
          speed: this.weapon.bullet.speed,
          direction: shotDir,
          damage: bulletDamage,
          isCrit: isCrit,
          sourceId: "primary_weapon",
          size: this.weapon.bullet.size,
          lineWidth: this.weapon.bullet.lineWidth,
          strokeStyle: color.value,
          hue: color.hue,
          saturation: color.saturation,
          lightness: color.lightness,
          piercing: this.weapon.bullet.piercing,
          bounces: this.weapon.bullet.bounces,
          homing: this.weapon.bullet.homing,
          knockback: this.weapon.bullet.knockback,
          closeRangeBonus: this.weapon.closeRangeBonus,
          splashRadius: this.weapon.splashRadius,
          burnDps: this.weapon.burnDps,
          burnTickMax: this.weapon.burnTickMax,
        });
        if ($.hookBus) {
          $.hookBus.emit("onBulletSpawn", { bullet: bullet, hero: this });
        }
        $.bullets.push(bullet);
      }
      if ($.hookBus) {
        $.hookBus.emit("onFire", {
          hero: this,
          gunX: gunX,
          gunY: gunY,
          direction: this.direction,
        });
      }
    }
  }

  /*==============================================================================
  Check Collisions
  ==============================================================================*/
  this.takingDamage = 0;
  let collidedEnemy = null;
  let ei = $.enemies.length;
  while (ei--) {
    let enemy = $.enemies[ei];
    if (
      enemy.inView &&
      $.util.distance(this.x, this.y, enemy.x, enemy.y) <=
        this.radius + enemy.radius
    ) {
      collidedEnemy = enemy;
      break;
    }
  }

  if (this.particleEmitterTick < this.particleEmitterTickMax) {
    this.particleEmitterTick += $.dt;
  }

  if (this.takingDamageAudioTick < this.takingDamageAudioTickMax) {
    this.takingDamageAudioTick += $.dt;
  }

  if (collidedEnemy) {
    this.shieldRegenTimer = 0;
    if (this.invulnTick <= 0) {
      this.takeDamage(collidedEnemy.contactDamage || 10, collidedEnemy);
      this.invulnTick = this.invulnDuration;
    }
    this.takingDamage = 1;
  } else if (this.invulnTick > this.invulnDuration - 6) {
    this.takingDamage = 1;
  }

  if (this.takingDamage) {
    $.rumble.level = 4;

    if (this.particleEmitterTick >= this.particleEmitterTickMax) {
      this.particleEmitterTick = 0;

      $.particleEmitters.push(
        new $.ParticleEmitter({
          x: this.x,
          y: this.y,
          count: 2,
          spawnRange: 0,
          friction: 0.85,
          minSpeed: 2,
          maxSpeed: 15,
          minDirection: 0,
          maxDirection: $.tau,
          hue: 0,
          saturation: 0,
        })
      );
    }

    if (this.takingDamageAudioTick >= this.takingDamageAudioTickMax) {
      this.takingDamageAudioTick = 0;
      $.audio.play("takingDamage").rate($.util.rand(0.8, 1.2));
    }
  }
};

/*==============================================================================
Shared Geometric Renderer (Usable in Gameplay & Hero Select Preview)
==============================================================================*/
$.Hero.renderShape = function (ctx, opts) {
  const visualType = opts.visualType || "tri_wing";
  const x = opts.x;
  const y = opts.y;
  const radius = opts.radius || 10;
  const dir = opts.direction || 0;
  const fillStyle = opts.fillStyle || "#fff";
  const theme = opts.colorTheme || { hue: 195, saturation: 100, lightness: 62 };
  const tick = opts.tick || 0;
  const steadyAim = !!opts.steadyAim;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  $.util.fillCircle(
    ctx,
    x,
    y,
    radius * 1.9,
    `hsla(${theme.hue}, ${theme.saturation}%, ${theme.lightness}%, 0.14)`
  );
  ctx.restore();

  if (visualType === "hex_bastion") {
    // Heavy hexagonal hull + side armor plates
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(dir);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * $.tau) / 6;
      const px = Math.cos(a) * radius * 1.15;
      const py = Math.sin(a) * radius * 1.15;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = `hsla(${theme.hue}, ${theme.saturation}%, 30%, 0.75)`;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = fillStyle;
    ctx.stroke();

    // Twin cannon shoulder plates
    ctx.fillStyle = fillStyle;
    ctx.fillRect(0, -radius * 1.05, radius * 0.9, 4);
    ctx.fillRect(0, radius * 1.05 - 4, radius * 0.9, 4);
    ctx.restore();
    $.util.fillCircle(ctx, x, y, radius * 0.45, "#fff");
    return;
  }

  if (visualType === "rail_needle") {
    if (steadyAim) {
      ctx.save();
      ctx.strokeStyle = `hsla(${theme.hue}, 100%, 75%, 0.35)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(dir) * 260, y + Math.sin(dir) * 260);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(dir);
    // Needle diamond body
    ctx.beginPath();
    ctx.moveTo(radius * 2.0, 0);
    ctx.lineTo(-radius * 0.7, -radius * 0.85);
    ctx.lineTo(-radius * 1.1, 0);
    ctx.lineTo(-radius * 0.7, radius * 0.85);
    ctx.closePath();
    ctx.fillStyle = `hsla(${theme.hue}, ${theme.saturation}%, 35%, 0.85)`;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = fillStyle;
    ctx.stroke();
    // Twin rail conductors
    ctx.fillStyle = "#fff";
    ctx.fillRect(-radius * 0.2, -radius * 0.5, radius * 1.7, 2);
    ctx.fillRect(-radius * 0.2, radius * 0.5 - 2, radius * 1.7, 2);
    ctx.restore();
    return;
  }

  if (visualType === "prism_tri") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(dir);
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i * $.tau) / 3;
      const px = Math.cos(a) * radius * 1.35;
      const py = Math.sin(a) * radius * 1.35;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = `hsla(${theme.hue}, ${theme.saturation}%, 35%, 0.75)`;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = fillStyle;
    ctx.stroke();
    ctx.restore();

    // 3 orbiting prism satellites
    for (let i = 0; i < 3; i++) {
      const sa = tick * 0.08 + (i * $.tau) / 3;
      const sx = x + Math.cos(sa) * (radius + 6);
      const sy = y + Math.sin(sa) * (radius + 6);
      $.util.fillCircle(ctx, sx, sy, 2.6, "#fff");
    }
    $.util.fillCircle(ctx, x, y, 3.5, fillStyle);
    return;
  }

  if (visualType === "twin_inferno") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(dir);
    // Swept twin-blade wings
    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(radius * 1.5, -radius * 0.35);
    ctx.lineTo(-radius * 1.1, -radius * 1.15);
    ctx.lineTo(-radius * 0.5, -radius * 0.25);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(radius * 1.5, radius * 0.35);
    ctx.lineTo(-radius * 1.1, radius * 1.15);
    ctx.lineTo(-radius * 0.5, radius * 0.25);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
    $.util.fillCircle(
      ctx,
      x,
      y,
      radius * 0.55,
      `hsl(${theme.hue}, 100%, ${65 + Math.sin(tick * 0.3) * 15}%)`
    );
    return;
  }

  // Default tri_wing (Vanguard classic)
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(dir - $.pi / 4 + (i * $.tau) / 3);
    ctx.fillStyle = fillStyle;
    ctx.fillRect(0, 0, radius, radius);
    ctx.restore();
  }
  $.util.fillCircle(ctx, x, y, radius - 3, fillStyle);
};

/*==============================================================================
Render
==============================================================================*/
$.Hero.prototype.render = function () {
  if (this.life > 0) {
    let fillStyle = this.fillStyle;
    const isFiring =
      $.mouse.down ||
      $.autoFire ||
      ($.touchInput && ($.touchInput.rightFireDown || $.touchInput.gamepadFire));

    if (this.takingDamage) {
      fillStyle = "hsla(0, 0%, " + $.util.rand(0, 100) + "%, 1)";
      $.ctxmg.fillStyle = "hsla(0, 100%, 50%, " + $.util.rand(0.05, 0.2) + ")";
      $.ctxmg.fillRect(-$.screen.x, -$.screen.y, $.cw, $.ch);
    } else if (this.weapon.fireFlag > 0) {
      this.weapon.fireFlag -= $.dt;
      if (
        $.powerupTimers[2] > 0 ||
        $.powerupTimers[3] > 0 ||
        $.powerupTimers[4] > 0
      ) {
        fillStyle =
          "hsla(" + $.tick * 30 + ", 100%, " + $.util.rand(50, 80) + "%, 1)";
      } else {
        fillStyle = `hsla(${this.colorTheme.hue}, ${
          this.colorTheme.saturation
        }%, ${$.util.rand(55, 88)}%, 1)`;
      }
    }

    $.Hero.renderShape($.ctxmg, {
      visualType: this.baseDef.visualType,
      x: this.x,
      y: this.y,
      radius: this.radius,
      direction: this.direction,
      fillStyle: fillStyle,
      colorTheme: this.colorTheme,
      tick: $.tick,
      steadyAim: this._steadyAimActive,
    });

    if (this.shield > 0 && this.shieldMax > 0) {
      const shieldAlpha = 0.25 + 0.55 * (this.shield / this.shieldMax);
      $.util.strokeCircle(
        $.ctxmg,
        this.x,
        this.y,
        this.radius + 6,
        `hsla(195, 100%, 65%, ${shieldAlpha})`,
        1.5
      );
    }

    if (isFiring) {
      let sinMult = $.powerupTimers[2] > 0 ? 0.8 : 0.2;
      let spread = $.powerupTimers[3] > 0 ? $.pi / 6 : $.pi / 12;
      let radiusMult = $.powerupTimers[4] > 0 ? 3 : 2;
      let lineWidthMult = $.powerupTimers[4] > 0 ? 3 : 1;

      $.ctxmg.beginPath();
      $.ctxmg.arc(
        this.x,
        this.y,
        this.radius * 2 + Math.sin($.tick * sinMult) * radiusMult,
        this.direction - spread,
        this.direction + spread,
        false
      );
      $.ctxmg.lineWidth = 2 * lineWidthMult;
      $.ctxmg.strokeStyle =
        "hsla(" +
        $.util.rand(0, 359) +
        ", 100%, " +
        $.util.rand(20, 80) +
        "%, 1)";
      $.ctxmg.stroke();
    }
  }
};
