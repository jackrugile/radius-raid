/*==============================================================================
Boss System (5 Sector Bosses, Hostile Projectiles, Beams & Hazard Circles)
==============================================================================*/

/*==============================================================================
Hostile Projectile
==============================================================================*/
$.EnemyBullet = function (opt) {
  this.x = opt.x;
  this.y = opt.y;
  this.direction = opt.direction;
  this.speed = opt.speed;
  this.radius = opt.radius || 6;
  this.damage = opt.damage || 12;
  this.bounces = opt.bounces || 0;
  this.hue = opt.hue != null ? opt.hue : 0;
  this.saturation = opt.saturation != null ? opt.saturation : 100;
  this.lightness = opt.lightness != null ? opt.lightness : 60;
  this.life = opt.life || 600;
  this.index = $.indexGlobal++;
  this.inView = 0;
};

$.EnemyBullet.prototype.update = function (i) {
  this.life -= $.dt;
  if (this.life <= 0) {
    $.bossSystem.bullets.splice(i, 1);
    return;
  }

  const step = this.speed * $.dt;
  this.x += Math.cos(this.direction) * step;
  this.y += Math.sin(this.direction) * step;

  // Terrain interaction
  const hit = $.collision.firstObstacleAt(this.x, this.y, this.radius);
  if (hit) {
    if (hit.obstacle.blockBullet === "ricochet" && this.bounces > 0) {
      this.bounces--;
      this.direction = $.collision.reflect(this.direction, hit.nx, hit.ny);
      this.x += hit.nx * (hit.depth + 1);
      this.y += hit.ny * (hit.depth + 1);
    } else {
      if (hit.obstacle.destructible && $.mapEngine) {
        $.mapEngine.damageObstacle(hit.obstacle, this.damage);
      }
      this.spawnImpact();
      $.bossSystem.bullets.splice(i, 1);
      return;
    }
  }

  // Arena bounds
  const e = $.edgeSize;
  if (
    this.x < e ||
    this.x > $.ww - e ||
    this.y < e ||
    this.y > $.wh - e
  ) {
    if (this.bounces > 0) {
      this.bounces--;
      if (this.x < e || this.x > $.ww - e) {
        this.direction = Math.atan2(
          Math.sin(this.direction),
          -Math.cos(this.direction)
        );
        this.x = Math.max(e + 1, Math.min($.ww - e - 1, this.x));
      } else {
        this.direction = Math.atan2(
          -Math.sin(this.direction),
          Math.cos(this.direction)
        );
        this.y = Math.max(e + 1, Math.min($.wh - e - 1, this.y));
      }
    } else {
      this.spawnImpact();
      $.bossSystem.bullets.splice(i, 1);
      return;
    }
  }

  // Hero collision
  const hero = $.hero;
  if (hero && hero.life > 0) {
    if (
      $.util.distance(this.x, this.y, hero.x, hero.y) <=
      this.radius + hero.radius
    ) {
      if (hero.invulnTick <= 0) {
        hero.takeDamage(this.damage, this);
        hero.invulnTick = hero.invulnDuration;
        hero.shieldRegenTimer = 0;
        hero.takingDamage = 1;
        if ($.audio) {
          $.audio.play("takingDamage").rate($.util.rand(0.9, 1.2));
        }
      }
      this.spawnImpact();
      $.bossSystem.bullets.splice(i, 1);
      return;
    }
  }

  this.inView = $.util.pointInRect(
    this.x,
    this.y,
    -$.screen.x,
    -$.screen.y,
    $.cw,
    $.ch
  )
    ? 1
    : 0;
};

$.EnemyBullet.prototype.spawnImpact = function () {
  if (!this.inView || !$.explosions) {
    return;
  }
  $.explosions.push(
    new $.Explosion({
      x: this.x,
      y: this.y,
      radius: this.radius + 3,
      hue: this.hue,
      saturation: this.saturation,
      noAudio: true,
      tickMax: 10,
    })
  );
};

$.EnemyBullet.prototype.render = function () {
  if (!this.inView) {
    return;
  }
  const ctx = $.ctxmg;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  $.util.fillCircle(
    ctx,
    this.x,
    this.y,
    this.radius * 2.1,
    `hsla(${this.hue}, ${this.saturation}%, ${this.lightness}%, 0.22)`
  );
  ctx.restore();
  $.util.fillCircle(
    ctx,
    this.x,
    this.y,
    this.radius,
    `hsl(${this.hue}, ${this.saturation}%, ${this.lightness}%)`
  );
  $.util.fillCircle(ctx, this.x, this.y, this.radius * 0.45, "#fff");
};

/*==============================================================================
Boss Entity
==============================================================================*/
$.Boss = function (def, opt) {
  this.isBoss = true;
  this.def = def;
  this.type = 100;
  this.index = $.indexGlobal++;
  this.x = opt.x;
  this.y = opt.y;
  this.radius = def.radius;
  this.life = def.life * (opt.hpMult || 1);
  this.lifeMax = this.life;
  this.speed = def.speed * (opt.speedMult || 1);
  this.contactDamage = def.contactDamage;
  this.value = def.value;
  this.hue = def.hue;
  this.saturation = def.saturation;
  this.lightness = def.lightness;
  this.fillStyle = `hsla(${this.hue}, ${this.saturation}%, ${this.lightness}%, 0.12)`;
  this.strokeStyle = `hsla(${this.hue}, ${this.saturation}%, ${this.lightness}%, 1)`;
  this.inView = 0;
  this.hitFlag = 0;
  this.burnTick = 0;
  this.burnDps = 0;
  this.stasisSlowTick = 0;
  this.vx = 0;
  this.vy = 0;
  this.phase = 1;
  this.state = "idle";
  this.stateTick = 0;
  this.timerA = 0;
  this.timerB = 0;
  this.timerC = 0;
  this.angle = 0;
  this.beamAngle = 0;
  this.stunTick = 0;
  this.pendingVolley = null;
  this.chargeDir = 0;
  this.chargeDist = 0;
  this.chargesLeft = 0;
  this.teleportIdx = 0;
  this.decoys = [];
  this.knockbackImmune = true;

  const behavior = $.bossBehaviors[def.id];
  if (behavior && typeof behavior.init === "function") {
    behavior.init(this);
  }
};

$.Boss.prototype.update = function (i) {
  if (this.life <= 0) {
    return;
  }

  // Status effects
  let moveMult = 1;
  if (this.stasisSlowTick > 0) {
    this.stasisSlowTick = Math.max(0, this.stasisSlowTick - $.dt);
    moveMult *= 0.75;
  }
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

  if (this.stunTick > 0) {
    this.stunTick = Math.max(0, this.stunTick - $.dt);
    this.vx = 0;
    this.vy = 0;
  } else {
    const behavior = $.bossBehaviors[this.def.id];
    if (behavior && typeof behavior.update === "function") {
      behavior.update(this);
    }
  }

  this.x += this.vx * $.dt * moveMult;
  this.y += this.vy * $.dt * moveMult;

  // Terrain collision (bosses are solid but never destroyed by terrain)
  const hit = $.collision.resolveEntity(this, this.radius * 0.85);
  if (hit) {
    const behavior = $.bossBehaviors[this.def.id];
    if (behavior && typeof behavior.onObstacleHit === "function") {
      behavior.onObstacleHit(this, hit);
    }
  }

  // Keep inside the arena
  const pad = $.edgeSize + this.radius;
  this.x = Math.max(pad, Math.min($.ww - pad, this.x));
  this.y = Math.max(pad, Math.min($.wh - pad, this.y));

  // Phase transition at 50% HP
  if (this.phase === 1 && this.life <= this.lifeMax * 0.5) {
    this.phase = 2;
    const behavior = $.bossBehaviors[this.def.id];
    if (behavior && typeof behavior.onPhase2 === "function") {
      behavior.onPhase2(this);
    }
    if ($.audio) {
      $.audio.play("explosion").rate(0.7);
    }
    if ($.rumble) {
      $.rumble.level = 14;
    }
    if ($.telemetry) {
      $.telemetry.recordEvent("BOSS ENRAGED", "#ff5c6c");
    }
  }

  this.inView = $.util.arcInRect(
    this.x,
    this.y,
    this.radius,
    -$.screen.x,
    -$.screen.y,
    $.cw,
    $.ch
  )
    ? 1
    : 0;
};

$.Boss.prototype.receiveDamage = function (i, val, sourceId, hitMeta) {
  if (this.life <= 0) {
    return;
  }
  const noAudio = hitMeta && hitMeta.noAudio;
  const noHitFlash = hitMeta && hitMeta.noHitFlash;
  if (this.inView && !noAudio) {
    $.audio.play("hit").rate($.util.rand(0.6, 1.1));
  }

  let dmg = Math.max(0, val);
  if (this.stunTick > 0) {
    dmg *= 1.5;
  }
  const actualDmg = Math.min(Math.max(0, this.life), dmg);
  if ($.telemetry && actualDmg > 0) {
    $.telemetry.recordDamage(sourceId || "primary_weapon", actualDmg);
  }

  this.life -= dmg;
  if (!noHitFlash) {
    this.hitFlag = 8;
  }

  if (this.life <= 0) {
    this.die(i, sourceId);
  }
};

$.Boss.prototype.die = function (i, sourceId) {
  if ($.explosions) {
    for (let k = 0; k < 5; k++) {
      $.explosions.push(
        new $.Explosion({
          x: this.x + $.util.rand(-this.radius, this.radius) * 0.6,
          y: this.y + $.util.rand(-this.radius, this.radius) * 0.6,
          radius: this.radius * $.util.rand(0.8, 1.6),
          hue: this.hue,
          saturation: this.saturation,
          tickMax: 60,
        })
      );
    }
  }
  if ($.particleEmitters) {
    $.particleEmitters.push(
      new $.ParticleEmitter({
        x: this.x,
        y: this.y,
        count: 60,
        spawnRange: this.radius,
        friction: 0.9,
        minSpeed: 3,
        maxSpeed: 22,
        minDirection: 0,
        maxDirection: $.tau,
        hue: this.hue,
        saturation: this.saturation,
      })
    );
  }
  if ($.audio) {
    $.audio.play("explosion").rate(0.6);
  }
  if ($.rumble) {
    $.rumble.level = 22;
  }

  $.score += Math.round(
    this.value * ($.mapEngine ? $.mapEngine.getScoreMult(this.x, this.y) : 1)
  );
  $.kills++;
  if ($.hookBus) {
    $.hookBus.emit("onEnemyKill", {
      enemy: this,
      hero: $.hero,
      sourceId: sourceId || "primary_weapon",
      hitMeta: null,
    });
  }
  if ($.storage && $.storage.codex) {
    const bk = $.storage.codex.bossKills || {};
    bk[this.def.id] = (bk[this.def.id] || 0) + 1;
    $.storage.codex.bossKills = bk;
  }

  if ($.bossSystem) {
    $.bossSystem.onBossDeath(this);
  }
  $.enemies.splice(i, 1);
};

$.Boss.prototype.render = function () {
  if (!this.inView) {
    return;
  }
  const ctx = $.ctxmg;
  const r = this.radius;
  const enraged = this.phase === 2;
  const hue = enraged ? (this.hue + Math.sin($.tick * 0.3) * 20 + 360) % 360 : this.hue;
  const stroke = `hsla(${hue}, ${this.saturation}%, ${this.lightness}%, 1)`;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  $.util.fillCircle(
    ctx,
    this.x,
    this.y,
    r * 1.9,
    `hsla(${hue}, ${this.saturation}%, ${this.lightness}%, 0.12)`
  );
  ctx.restore();

  const visual = this.def.visual;

  if (visual === "tri_shield") {
    for (let layer = 0; layer < 3; layer++) {
      const rr = r * (1 - layer * 0.25);
      const rot =
        this.angle * (layer % 2 === 0 ? 1 : -1.4) + (layer * $.tau) / 3;
      ctx.beginPath();
      for (let s = 0; s < 3; s++) {
        const a = rot + (s * $.tau) / 3;
        const px = this.x + Math.cos(a) * rr;
        const py = this.y + Math.sin(a) * rr;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.lineWidth = 3 - layer * 0.6;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
    $.util.fillCircle(ctx, this.x, this.y, r * 0.28, "#fff");
  } else if (visual === "octa_rock") {
    for (let layer = 0; layer < 3; layer++) {
      const rr = r * (1 - layer * 0.28);
      const rot = this.angle * 0.5 * (layer % 2 === 0 ? 1 : -1);
      ctx.beginPath();
      for (let s = 0; s < 8; s++) {
        const a = rot + (s * $.tau) / 8;
        const px = this.x + Math.cos(a) * rr;
        const py = this.y + Math.sin(a) * rr;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = `hsla(${hue}, 40%, 14%, 0.85)`;
      ctx.fill();
      ctx.lineWidth = 3 - layer * 0.7;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  } else if (visual === "vortex") {
    for (let s = 0; s < 4; s++) {
      const a = this.angle * (s % 2 === 0 ? 1 : -1.3) + (s * $.tau) / 4;
      ctx.beginPath();
      ctx.arc(this.x, this.y, r * (0.6 + s * 0.14), a, a + 1.9);
      ctx.lineWidth = 3;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
    $.util.fillCircle(ctx, this.x, this.y, r * 0.55, "hsla(280, 60%, 4%, 0.95)");
    $.util.strokeCircle(ctx, this.x, this.y, r * 0.55, stroke, 2);
  } else if (visual === "double_diamond") {
    for (let layer = 0; layer < 2; layer++) {
      const rr = r * (layer === 0 ? 1 : 0.6);
      const rot = this.angle * (layer === 0 ? 1 : -1.6);
      ctx.beginPath();
      for (let s = 0; s < 4; s++) {
        const a = rot + (s * $.tau) / 4;
        const px = this.x + Math.cos(a) * rr;
        const py = this.y + Math.sin(a) * rr;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = `hsla(${hue}, 80%, 20%, 0.6)`;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
    $.util.fillCircle(ctx, this.x, this.y, r * 0.2, "#fff");
  } else {
    // sun_star
    const spikes = 12;
    ctx.beginPath();
    for (let s = 0; s < spikes * 2; s++) {
      const a = this.angle + (s * $.tau) / (spikes * 2);
      const rr = s % 2 === 0 ? r : r * 0.62;
      const px = this.x + Math.cos(a) * rr;
      const py = this.y + Math.sin(a) * rr;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = `hsla(${hue}, 90%, 35%, 0.55)`;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = stroke;
    ctx.stroke();
    $.util.fillCircle(ctx, this.x, this.y, r * 0.4, "#fff");
  }

  // Stun indicator
  if (this.stunTick > 0) {
    $.util.strokeCircle(
      ctx,
      this.x,
      this.y,
      r + 10,
      "hsla(60, 100%, 70%, 0.9)",
      2
    );
  }

  // Charge warning line (Crag Titan)
  if (this.state === "warn") {
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(
      this.x + Math.cos(this.chargeDir) * 900,
      this.y + Math.sin(this.chargeDir) * 900
    );
    ctx.lineWidth = 6;
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = "hsla(0, 100%, 60%, 0.8)";
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Hit flash
  if (this.hitFlag > 0) {
    this.hitFlag -= $.dt;
    $.util.fillCircle(
      ctx,
      this.x,
      this.y,
      r,
      `hsla(${hue}, ${this.saturation}%, 80%, ${Math.max(0, this.hitFlag / 8) * 0.5})`
    );
  }

  // Local health bar
  if (this.life > 0 && this.life < this.lifeMax) {
    const w = r * 2;
    ctx.fillStyle = "hsla(0, 0%, 0%, 0.75)";
    ctx.fillRect(this.x - r, this.y - r - 12, w, 4);
    ctx.fillStyle = `hsla(${(this.life / this.lifeMax) * 120}, 100%, 55%, 0.9)`;
    ctx.fillRect(
      this.x - r,
      this.y - r - 12,
      w * Math.max(0, this.life / this.lifeMax),
      4
    );
  }
};

/*==============================================================================
Boss Behaviors (P1 / P2 State Machines)
==============================================================================*/
$.bossBehaviors = {
  /*============================================================================
  M1 - Alpha Sentinel: fan volleys, hound summons, P2 cross volleys + dash
  ============================================================================*/
  alpha_sentinel: {
    init: function (boss) {
      boss.timerA = 120;
      boss.timerB = 300;
    },
    update: function (boss) {
      const hero = $.hero;
      const dx = hero.x - boss.x;
      const dy = hero.y - boss.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const sp = boss.speed * (boss.phase === 2 ? 1.25 : 1);

      if (boss.state === "dash") {
        boss.stateTick -= $.dt;
        boss.vx = Math.cos(boss.chargeDir) * 7;
        boss.vy = Math.sin(boss.chargeDir) * 7;
        if (boss.stateTick <= 0) {
          boss.state = "idle";
        }
      } else if (d > 130) {
        boss.vx = (dx / d) * sp;
        boss.vy = (dy / d) * sp;
      } else {
        boss.vx = 0;
        boss.vy = 0;
      }

      boss.angle += 0.02 * $.dt;

      // Fan volley every 4s (3s when enraged)
      boss.timerA += $.dt;
      if (boss.timerA >= (boss.phase === 2 ? 180 : 240)) {
        boss.timerA = 0;
        const base = Math.atan2(dy, dx);
        const n = boss.phase === 2 ? 11 : 7;
        const spread = boss.phase === 2 ? 1.5 : 1.0;
        for (let k = 0; k < n; k++) {
          const dir = base - spread / 2 + (spread * k) / (n - 1);
          $.bossSystem.fireBullet(boss.x, boss.y, dir, 4.5, {
            damage: 12,
            hue: 0,
          });
        }
        if (boss.phase === 2) {
          boss.pendingVolley = { tick: 30, base: base, n: n, spread: spread };
        }
      }

      if (boss.pendingVolley) {
        boss.pendingVolley.tick -= $.dt;
        if (boss.pendingVolley.tick <= 0) {
          const v = boss.pendingVolley;
          boss.pendingVolley = null;
          for (let k = 0; k < v.n; k++) {
            const dir =
              v.base + v.spread / 2 - (v.spread * k) / (v.n - 1);
            $.bossSystem.fireBullet(boss.x, boss.y, dir, 4.5, {
              damage: 12,
              hue: 20,
            });
          }
        }
      }

      // Summon 3 hounds every 9s
      boss.timerB += $.dt;
      if (boss.timerB >= 540) {
        boss.timerB = 0;
        for (let k = 0; k < 3; k++) {
          const e = $.spawnEnemy(2);
          const a = (k * $.tau) / 3;
          e.x = boss.x + Math.cos(a) * (boss.radius + 30);
          e.y = boss.y + Math.sin(a) * (boss.radius + 30);
          $.enemies.push(e);
        }
      }

      // Enraged dash
      if (boss.phase === 2) {
        boss.timerC += $.dt;
        if (boss.timerC >= 300) {
          boss.timerC = 0;
          boss.state = "dash";
          boss.stateTick = 26;
          boss.chargeDir = Math.atan2(dy, dx);
        }
      }
    },
  },

  /*============================================================================
  M2 - Crag Titan: meteor toss, telegraphed charge, rock-stun weak point
  ============================================================================*/
  crag_titan: {
    init: function (boss) {
      boss.timerA = 180;
      boss.timerB = 240;
    },
    update: function (boss) {
      const hero = $.hero;
      const dx = hero.x - boss.x;
      const dy = hero.y - boss.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;

      boss.angle += 0.01 * $.dt;

      if (boss.state === "idle") {
        boss.vx = (dx / d) * boss.speed;
        boss.vy = (dy / d) * boss.speed;

        // Toss 3 destructible meteors every 5s
        boss.timerA += $.dt;
        if (boss.timerA >= 300) {
          boss.timerA = 0;
          for (let k = 0; k < 3; k++) {
            const pt = $.mapEngine.randomFreePoint(28, 120, 360);
            $.mapEngine.addTempObstacle({
              x: pt.x,
              y: pt.y,
              r: 26,
              life: 6,
              kind: "meteor",
              hue: 20,
            });
          }
          if ($.audio) {
            $.audio.play("explosionAlt").rate(1.3);
          }
        }

        // Telegraphed charge every 7s
        boss.timerB += $.dt;
        if (boss.timerB >= 420) {
          boss.timerB = 0;
          boss.state = "warn";
          boss.stateTick = 72;
          boss.chargeDir = Math.atan2(dy, dx);
          boss.chargesLeft = boss.phase === 2 ? 2 : 1;
          if ($.audio) {
            $.audio.play("hover").rate(0.5);
          }
        }
      } else if (boss.state === "warn") {
        boss.vx = 0;
        boss.vy = 0;
        boss.stateTick -= $.dt;
        if (boss.stateTick <= 0) {
          boss.state = "charge";
          boss.chargeDist = 0;
        }
      } else if (boss.state === "charge") {
        boss.vx = Math.cos(boss.chargeDir) * 9.5;
        boss.vy = Math.sin(boss.chargeDir) * 9.5;
        boss.chargeDist += 9.5 * $.dt;
        if (boss.chargeDist > 950) {
          boss.state = "recover";
          boss.stateTick = 40;
        }
      } else if (boss.state === "recover") {
        boss.vx = 0;
        boss.vy = 0;
        boss.stateTick -= $.dt;
        if (boss.stateTick <= 0) {
          boss.chargesLeft--;
          if (boss.chargesLeft > 0) {
            boss.state = "warn";
            boss.stateTick = 60;
            boss.chargeDir = Math.atan2(dy, dx);
          } else {
            boss.state = "idle";
          }
        }
      }
    },
    onObstacleHit: function (boss, hit) {
      if (
        boss.state === "charge" &&
        hit.obstacle &&
        hit.obstacle.kind === "rock" &&
        !hit.obstacle.destructible
      ) {
        boss.stunTick = 150;
        boss.state = "idle";
        boss.chargesLeft = 0;
        boss.vx = 0;
        boss.vy = 0;
        if ($.rumble) {
          $.rumble.level = 18;
        }
        if ($.audio) {
          $.audio.play("explosion").rate(0.8);
        }
        if ($.telemetry) {
          $.telemetry.recordEvent("TITAN STUNNED", "#ffd866");
        }
      }
    },
  },

  /*============================================================================
  M3 - Event Horizon: gravity boost, spiral bullets, P2 repulse + twin beams
  ============================================================================*/
  event_horizon: {
    init: function (boss) {
      boss.timerA = 120;
      boss.timerB = 300;
      boss.state = "pull";
    },
    update: function (boss) {
      const hero = $.hero;
      const bh = $.mapEngine.blackHole;
      if (bh) {
        const dx = bh.x - boss.x;
        const dy = bh.y - boss.y;
        boss.vx = dx * 0.02;
        boss.vy = dy * 0.02;
      } else {
        boss.vx = 0;
        boss.vy = 0;
      }

      boss.angle += 0.03 * $.dt;
      boss.beamAngle += (boss.phase === 2 ? 0.016 : 0.01) * $.dt;

      // Cycle: strengthen gravity 3s -> release spiral bullets
      boss.timerA += $.dt;
      if (boss.timerA >= 360) {
        boss.timerA = 0;
        if ($.mapEngine) {
          $.mapEngine.pullBoostTick = 180;
        }
        const n = 16;
        const base = boss.angle;
        for (let k = 0; k < n; k++) {
          $.bossSystem.fireBullet(
            boss.x,
            boss.y,
            base + (k * $.tau) / n,
            3.2,
            { damage: 13, hue: 280, life: 480 }
          );
        }
        if (boss.phase === 2) {
          boss.timerC = 60;
        }
      }

      if (boss.phase === 2 && boss.timerC > 0) {
        boss.timerC -= $.dt;
        if (boss.timerC <= 0) {
          // Repulse pulse
          const dx = hero.x - boss.x;
          const dy = hero.y - boss.y;
          const d = Math.sqrt(dx * dx + dy * dy) || 1;
          if (d < 420) {
            hero.x += (dx / d) * 90;
            hero.y += (dy / d) * 90;
            hero.takeDamage(10, boss);
          }
          if ($.affixEngine) {
            $.affixEngine.triggerAoE(boss.x, boss.y, 220, 0, "environment", 280);
          }
          if ($.audio) {
            $.audio.play("explosionAlt").rate(0.8);
          }
        }
      }

      // Twin spiral beams while enraged
      if (boss.phase === 2) {
        for (let b = 0; b < 2; b++) {
          const a = boss.beamAngle + b * $.pi;
          const len = $.bossSystem.rayLength(boss.x, boss.y, a, 900);
          $.bossSystem.addBeam(
            boss.x,
            boss.y,
            boss.x + Math.cos(a) * len,
            boss.y + Math.sin(a) * len,
            14,
            26,
            285
          );
        }
      }

      // Summon orbiters every 10s
      boss.timerB += $.dt;
      if (boss.timerB >= 600) {
        boss.timerB = 0;
        for (let k = 0; k < 2; k++) {
          const e = $.spawnEnemy(9);
          const a = $.util.rand(0, $.tau);
          e.x = boss.x + Math.cos(a) * 320;
          e.y = boss.y + Math.sin(a) * 320;
          $.enemies.push(e);
        }
      }
    },
  },

  /*============================================================================
  M4 - Cyber Weaver: quadrant teleports, bouncing lasers, P2 hologram tether
  ============================================================================*/
  cyber_weaver: {
    init: function (boss) {
      boss.timerA = 180;
    },
    update: function (boss) {
      const hero = $.hero;
      const dx = hero.x - boss.x;
      const dy = hero.y - boss.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;

      boss.angle += 0.025 * $.dt;

      // Decoy upkeep + tether beam
      let di = boss.decoys.length;
      while (di--) {
        const dc = boss.decoys[di];
        dc.ttl -= $.dt;
        if (dc.ttl <= 0) {
          boss.decoys.splice(di, 1);
          continue;
        }
        $.bossSystem.addBeam(boss.x, boss.y, dc.x, dc.y, 10, 22, 0);
      }

      if (boss.state === "flicker") {
        boss.vx = 0;
        boss.vy = 0;
        boss.stateTick -= $.dt;
        if (boss.stateTick <= 0) {
          const oldX = boss.x;
          const oldY = boss.y;
          const pt = $.bossSystem.pickTeleportPoint(boss, hero);
          boss.x = pt.x;
          boss.y = pt.y;
          boss.state = "idle";

          if (boss.phase === 2) {
            boss.decoys.push({ x: oldX, y: oldY, ttl: 480 });
          }

          // Landing volley: 8 bouncing matrix lasers
          const base = Math.atan2(hero.y - boss.y, hero.x - boss.x);
          for (let k = 0; k < 8; k++) {
            $.bossSystem.fireBullet(
              boss.x,
              boss.y,
              base + (k * $.tau) / 8,
              5,
              { damage: 12, hue: 140, bounces: 3, life: 420 }
            );
          }
          if ($.audio) {
            $.audio.play("levelup").rate(1.5);
          }
          if ($.explosions) {
            $.explosions.push(
              new $.Explosion({
                x: boss.x,
                y: boss.y,
                radius: boss.radius,
                hue: 140,
                saturation: 100,
                noAudio: true,
              })
            );
          }
        }
      } else {
        // Drift toward the hero between teleports
        if (d > 200) {
          boss.vx = (dx / d) * boss.speed;
          boss.vy = (dy / d) * boss.speed;
        } else {
          boss.vx = 0;
          boss.vy = 0;
        }

        boss.timerA += $.dt;
        if (boss.timerA >= 360) {
          boss.timerA = 0;
          boss.state = "flicker";
          boss.stateTick = 60;
        }
      }
    },
  },

  /*============================================================================
  M5 - Helios Prime: corona rays, targeted flares, P2 full-map sweep + barrage
  ============================================================================*/
  helios_prime: {
    init: function (boss) {
      boss.timerA = 180;
      boss.timerB = 120;
    },
    update: function (boss) {
      const hero = $.hero;
      const dx = hero.x - boss.x;
      const dy = hero.y - boss.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;

      if (d > 150) {
        boss.vx = (dx / d) * boss.speed;
        boss.vy = (dy / d) * boss.speed;
      } else {
        boss.vx = 0;
        boss.vy = 0;
      }

      boss.angle += 0.012 * $.dt;
      boss.beamAngle += (boss.phase === 2 ? 0.02 : 0.012) * $.dt;

      // Corona rays (2 short in P1, 4 full-map in P2)
      const rays = boss.phase === 2 ? 4 : 2;
      const maxLen = boss.phase === 2 ? 1500 : 170;
      for (let b = 0; b < rays; b++) {
        const a = boss.beamAngle + (b * $.tau) / rays;
        const len = $.bossSystem.rayLength(boss.x, boss.y, a, maxLen);
        $.bossSystem.addBeam(
          boss.x,
          boss.y,
          boss.x + Math.cos(a) * len,
          boss.y + Math.sin(a) * len,
          12,
          24,
          22
        );
      }

      // Targeted solar flares at the hero every 6s
      boss.timerA += $.dt;
      if (boss.timerA >= 360) {
        boss.timerA = 0;
        for (let k = 0; k < 2; k++) {
          const a = $.util.rand(0, $.tau);
          const dist = k === 0 ? 0 : $.util.rand(90, 220);
          $.bossSystem.addHazardCircle(
            hero.x + Math.cos(a) * dist,
            hero.y + Math.sin(a) * dist,
            95,
            120,
            150,
            18,
            10
          );
        }
        if ($.audio) {
          $.audio.play("hover").rate(0.6);
        }
      }

      // Enraged fireball barrage
      if (boss.phase === 2) {
        boss.timerB += $.dt;
        if (boss.timerB >= 90) {
          boss.timerB = 0;
          const base = Math.atan2(dy, dx);
          for (let k = 0; k < 6; k++) {
            $.bossSystem.fireBullet(
              boss.x,
              boss.y,
              base - 0.5 + (k * 1.0) / 5,
              5.2,
              { damage: 12, hue: 18, life: 360 }
            );
          }
        }
      }
    },
  },
};

/*==============================================================================
Boss System Controller
==============================================================================*/
$.bossSystem = {
  boss: null,
  bullets: [],
  beams: [],
  hazards: [],
  pendingOutcome: 0,
  MAX_BULLETS: 220,

  reset: function () {
    this.boss = null;
    this.bullets = [];
    this.beams = [];
    this.hazards = [];
    this.pendingOutcome = 0;
  },

  /**
   * Spawns the sector boss for the current map.
   */
  spawn: function (bossId, hpMult, speedMult) {
    const def = $.definitions.bosses[bossId] || $.definitions.bosses.alpha_sentinel;
    const map = $.currentMap;
    let x = $.ww / 2;
    let y = $.wh / 2;

    if (def.spawn === "blackhole" && $.mapEngine && $.mapEngine.blackHole) {
      x = $.mapEngine.blackHole.x;
      y = $.mapEngine.blackHole.y;
    } else if (map && map.heroSpawn) {
      // Spawn at world center, pushed away from the hero if too close
      x = $.ww / 2;
      y = $.wh / 2;
      if ($.hero && $.util.distance(x, y, $.hero.x, $.hero.y) < 320) {
        const pt = $.mapEngine.randomFreePoint(def.radius + 20, 320, 620);
        x = pt.x;
        y = pt.y;
      }
    }

    const boss = new $.Boss(def, {
      x: x,
      y: y,
      hpMult: hpMult || 1,
      speedMult: speedMult || 1,
    });
    this.boss = boss;
    $.enemies.push(boss);
    if ($.telemetry) {
      $.telemetry.recordEvent(def.enName, "#ff5c6c");
    }
    return boss;
  },

  clearProjectiles: function () {
    this.bullets.length = 0;
    this.hazards.length = 0;
    this.beams.length = 0;
  },

  fireBullet: function (x, y, direction, speed, opts) {
    if (this.bullets.length >= this.MAX_BULLETS) {
      return;
    }
    this.bullets.push(
      new $.EnemyBullet(
        Object.assign(
          {
            x: x,
            y: y,
            direction: direction,
            speed: speed,
          },
          opts || {}
        )
      )
    );
  },

  addBeam: function (x1, y1, x2, y2, width, dps, hue) {
    this.beams.push({
      x1: x1,
      y1: y1,
      x2: x2,
      y2: y2,
      width: width,
      dps: dps,
      hue: hue != null ? hue : 0,
    });
  },

  addHazardCircle: function (x, y, r, warnTick, activeTick, heroDps, enemyDps) {
    this.hazards.push({
      x: x,
      y: y,
      r: r,
      tick: 0,
      warnTick: warnTick,
      activeTick: activeTick,
      heroDps: heroDps,
      enemyDps: enemyDps || 0,
    });
  },

  /**
   * Ray length until the first solid obstacle (used to let pillars block rays).
   */
  rayLength: function (x, y, angle, maxLen) {
    const step = 18;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let d = step; d <= maxLen; d += step) {
      const px = x + cos * d;
      const py = y + sin * d;
      if ($.collision.firstObstacleAt(px, py, 4)) {
        return d;
      }
      if (
        px < $.edgeSize ||
        px > $.ww - $.edgeSize ||
        py < $.edgeSize ||
        py > $.wh - $.edgeSize
      ) {
        return d;
      }
    }
    return maxLen;
  },

  /**
   * Picks a safe teleport destination away from the hero and terrain.
   */
  pickTeleportPoint: function (boss, hero) {
    const quadrants = [
      { x: $.ww * 0.25, y: $.wh * 0.25 },
      { x: $.ww * 0.75, y: $.wh * 0.25 },
      { x: $.ww * 0.75, y: $.wh * 0.75 },
      { x: $.ww * 0.25, y: $.wh * 0.75 },
    ];
    for (let tries = 0; tries < 4; tries++) {
      boss.teleportIdx = (boss.teleportIdx + 1) % quadrants.length;
      const q = quadrants[boss.teleportIdx];
      const free = $.mapEngine.isPointFree(q.x, q.y, boss.radius + 16);
      const far =
        !hero || $.util.distance(q.x, q.y, hero.x, hero.y) > 260;
      if (free && far) {
        return q;
      }
    }
    return $.mapEngine.randomFreePoint(boss.radius + 20, 280, 700);
  },

  onBossDeath: function (boss) {
    this.boss = null;
    this.clearProjectiles();

    // Gold XP rain
    if ($.xpOrbs) {
      for (let i = 0; i < 12; i++) {
        const a = $.util.rand(0, $.tau);
        const spd = $.util.rand(2, 6);
        $.xpOrbs.push(
          new $.XpOrb({
            x: boss.x,
            y: boss.y,
            value: 25,
            tier: "gold",
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
          })
        );
      }
    }

    this.pendingOutcome = 150;
  },

  /**
   * Clears per-frame beams (called before entity updates).
   */
  preUpdate: function () {
    this.beams.length = 0;
  },

  update: function () {
    // Hostile projectiles
    let i = this.bullets.length;
    while (i--) {
      this.bullets[i].update(i);
    }

    // Beam damage
    const hero = $.hero;
    if (hero && hero.life > 0) {
      for (let b = 0; b < this.beams.length; b++) {
        const bm = this.beams[b];
        const dist = $.collision.pointToSegment(
          hero.x,
          hero.y,
          bm.x1,
          bm.y1,
          bm.x2,
          bm.y2
        );
        if (dist <= bm.width / 2 + hero.radius) {
          hero.takeDamage((bm.dps / 60) * $.dt, bm);
          hero.shieldRegenTimer = 0;
        }
      }
    }

    // Hazard circles
    i = this.hazards.length;
    while (i--) {
      const hz = this.hazards[i];
      hz.tick += $.dt;
      if (hz.tick >= hz.warnTick + hz.activeTick) {
        this.hazards.splice(i, 1);
        continue;
      }
      if (hz.tick < hz.warnTick) {
        continue;
      }
      if (
        hero &&
        hero.life > 0 &&
        $.util.distance(hero.x, hero.y, hz.x, hz.y) <= hz.r + hero.radius
      ) {
        hero.takeDamage((hz.heroDps / 60) * $.dt, hz);
        hero.shieldRegenTimer = 0;
      }
      if (hz.enemyDps > 0) {
        let ei = $.enemies.length;
        while (ei--) {
          const e = $.enemies[ei];
          if (e && !e.isBoss && $.util.distance(e.x, e.y, hz.x, hz.y) <= hz.r + e.radius) {
            e.receiveDamage(ei, (hz.enemyDps / 60) * $.dt, "environment", {
              noAudio: true,
              noHitFlash: true,
            });
          }
        }
      }
    }

    // Post-boss outcome (victory or endless continuation)
    if (this.pendingOutcome > 0) {
      this.pendingOutcome -= $.dt;
      if (this.pendingOutcome <= 0 && $.hero && $.hero.life > 0) {
        if ($.waveSystem && $.waveSystem.wave === 10 && !$.waveSystem.endless) {
          $.setState("victory");
        } else if ($.waveSystem) {
          $.waveSystem.advance();
        }
      }
    }
  },

  render: function (ctx) {
    // Beams
    for (let b = 0; b < this.beams.length; b++) {
      const bm = this.beams[b];
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.beginPath();
      ctx.moveTo(bm.x1, bm.y1);
      ctx.lineTo(bm.x2, bm.y2);
      ctx.lineWidth = bm.width * 1.8;
      ctx.strokeStyle = `hsla(${bm.hue}, 100%, 55%, 0.28)`;
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.moveTo(bm.x1, bm.y1);
      ctx.lineTo(bm.x2, bm.y2);
      ctx.lineWidth = bm.width * 0.45;
      ctx.strokeStyle = `hsla(${bm.hue}, 100%, 78%, 0.95)`;
      ctx.stroke();
    }

    // Hazard circles
    for (let i = 0; i < this.hazards.length; i++) {
      const hz = this.hazards[i];
      if (hz.tick < hz.warnTick) {
        const ratio = hz.tick / hz.warnTick;
        $.util.strokeCircle(
          ctx,
          hz.x,
          hz.y,
          hz.r,
          `hsla(20, 100%, 60%, ${0.3 + ratio * 0.5})`,
          2
        );
        $.util.fillCircle(
          ctx,
          hz.x,
          hz.y,
          hz.r * ratio,
          "hsla(20, 100%, 55%, 0.1)"
        );
      } else {
        const flick = 0.75 + Math.sin($.tick * 0.9) * 0.2;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        $.util.fillCircle(
          ctx,
          hz.x,
          hz.y,
          hz.r,
          `hsla(24, 100%, 55%, ${0.32 * flick})`
        );
        ctx.restore();
        $.util.strokeCircle(
          ctx,
          hz.x,
          hz.y,
          hz.r,
          `hsla(30, 100%, 70%, ${flick})`,
          3
        );
      }
    }

    // Decoys (holograms)
    const boss = this.boss;
    if (boss) {
      for (let i = 0; i < boss.decoys.length; i++) {
        const dc = boss.decoys[i];
        $.util.strokeCircle(
          ctx,
          dc.x,
          dc.y,
          boss.radius,
          "hsla(140, 100%, 70%, 0.55)",
          2
        );
        $.util.fillCircle(
          ctx,
          dc.x,
          dc.y,
          boss.radius * 0.4,
          "hsla(140, 100%, 70%, 0.25)"
        );
      }
    }

    // Projectiles
    for (let i = 0; i < this.bullets.length; i++) {
      this.bullets[i].render();
    }
  },
};
