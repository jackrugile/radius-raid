/*==============================================================================
Init
==============================================================================*/
$.Bullet = function (opt) {
  for (let k in opt) {
    this[k] = opt[k];
  }
  this.enemiesHit = Array.isArray(opt.enemiesHit) ? opt.enemiesHit.slice() : [];
  this._pierceLeft = this.piercing || 0;
  this.inView = 0;
  this.ex = this.x + Math.cos(this.direction) * this.size;
  this.ey = this.y + Math.sin(this.direction) * this.size;
  if (!$.particleEmitters || $.particleEmitters.length <= 50) {
    $.particleEmitters.push(
      new $.ParticleEmitter({
        x: this.ex,
        y: this.ey,
        count: 2,
        spawnRange: 1,
        friction: 0.75,
        minSpeed: 2,
        maxSpeed: 10,
        minDirection: this.direction - 0.7,
        maxDirection: this.direction + 0.7,
        hue: this.hue,
        saturation: this.saturation,
      })
    );
  }
};

$.Bullet.prototype._bounceToNearest = function (lastHitEnemy) {
  let target = null;
  let minDistSq = 360 * 360;
  for (let k = 0; k < $.enemies.length; k++) {
    const e = $.enemies[k];
    if (this.enemiesHit.indexOf(e.index) !== -1) {
      continue;
    }
    const dx = e.x - this.x;
    const dy = e.y - this.y;
    const dSq = dx * dx + dy * dy;
    if (dSq < minDistSq) {
      minDistSq = dSq;
      target = e;
    }
  }
  if (target) {
    this.direction = Math.atan2(target.y - this.y, target.x - this.x);
  } else {
    this.direction += 0.9;
  }
  if (lastHitEnemy) {
    this.x = lastHitEnemy.x;
    this.y = lastHitEnemy.y;
  }
};

/*==============================================================================
Update
==============================================================================*/
$.Bullet.prototype.update = function (i) {
  /*==============================================================================
  Homing Steering
  ==============================================================================*/
  if (this.homing > 0 && $.enemies.length > 0) {
    let bestEnemy = null;
    let bestDistSq = 320 * 320;
    for (let k = 0; k < $.enemies.length; k++) {
      const e = $.enemies[k];
      if (this.enemiesHit.indexOf(e.index) !== -1) {
        continue;
      }
      const dx = e.x - this.x;
      const dy = e.y - this.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestEnemy = e;
      }
    }
    if (bestEnemy) {
      const targetAngle = Math.atan2(
        bestEnemy.y - this.y,
        bestEnemy.x - this.x
      );
      let diff = targetAngle - this.direction;
      while (diff > $.pi) diff -= $.tau;
      while (diff < -$.pi) diff += $.tau;
      const maxTurn = this.homing * $.dt;
      if (Math.abs(diff) <= maxTurn) {
        this.direction = targetAngle;
      } else {
        this.direction += (diff > 0 ? 1 : -1) * maxTurn;
      }
    }
  }

  /*==============================================================================
  Apply Forces
  ==============================================================================*/
  this.vx = Math.cos(this.direction) * this.speed * $.dt;
  this.vy = Math.sin(this.direction) * this.speed * $.dt;
  this.x += this.vx;
  this.y += this.vy;
  this.ex = this.x + Math.cos(this.direction) * this.size;
  this.ey = this.y + Math.sin(this.direction) * this.size;
  this.ex = Math.min(this.ex, $.ww - $.edgeSize);
  this.ex = Math.max(this.ex, $.edgeSize);
  this.ey = Math.min(this.ey, $.wh - $.edgeSize);
  this.ey = Math.max(this.ey, $.edgeSize);

  /*==============================================================================
  Terrain Interaction (Destroy or Ricochet on Obstacles)
  ==============================================================================*/
  if ($.mapEngine && $.mapEngine.obstacles.length > 0) {
    const hit = $.collision.firstObstacleAt(this.x, this.y, this.size / 2 + 1);
    if (hit) {
      const ob = hit.obstacle;
      if (ob.destructible) {
        $.mapEngine.damageObstacle(ob, this.damage);
      }
      if (ob.blockBullet === "ricochet" && this.bounces > 0) {
        this.bounces--;
        this.direction = $.collision.reflect(this.direction, hit.nx, hit.ny);
        this.x += hit.nx * (hit.depth + 2);
        this.y += hit.ny * (hit.depth + 2);
        this.enemiesHit = [];
        if ($.hookBus) {
          $.hookBus.emit("onBulletWallHit", {
            bullet: this,
            hitX: this.x,
            hitY: this.y,
            nx: hit.nx,
            ny: hit.ny,
          });
        }
        if (this.inView) {
          $.audio.play("hit").rate($.util.rand(2, 3.5));
        }
      } else {
        if (this.inView) {
          $.explosions.push(
            new $.Explosion({
              x: this.x,
              y: this.y,
              radius: 1 + $.util.rand(1, 4),
              hue: this.hue,
              saturation: this.saturation,
              noAudio: true,
              tickMax: 10,
            })
          );
        }
        $.bullets.splice(i, 1);
        return;
      }
    }
  }

  /*==============================================================================
  Check Collisions
  ==============================================================================*/
  const pendingSplashes = [];
  let destroyed = false;
  let ei = $.enemies.length;
  while (ei--) {
    let enemy = $.enemies[ei];

    let collisionBuffer = this.size / 2;

    let collision =
      $.util.distance(this.x, this.y, enemy.x, enemy.y) <=
      enemy.radius + collisionBuffer;

    if (!collision) {
      collision =
        $.util.distance(this.ex, this.ey, enemy.x, enemy.y) <=
        enemy.radius + collisionBuffer;
    }

    if (collision && this.enemiesHit.indexOf(enemy.index) === -1) {
      this.enemiesHit.push(enemy.index);

      let dmg = this.damage;
      if (this.closeRangeBonus && $.hero) {
        const heroDist = $.util.distance($.hero.x, $.hero.y, enemy.x, enemy.y);
        if (heroDist <= 140 + enemy.radius) {
          dmg *= this.closeRangeBonus;
        }
      }

      const hitCtx = $.hookBus
        ? $.hookBus.emit("onBulletHit", {
            bullet: this,
            enemy: enemy,
            damage: dmg,
            isCrit: !!this.isCrit,
          })
        : { damage: dmg };
      const finalDamage = hitCtx ? hitCtx.damage : dmg;

      // Apply knockback & burn before potentially killing enemy
      if (this.knockback > 0) {
        const massScale = Math.min(1, 20 / Math.max(12, enemy.radius));
        enemy.x += Math.cos(this.direction) * this.knockback * massScale * 2.2;
        enemy.y += Math.sin(this.direction) * this.knockback * massScale * 2.2;
      }
      if (this.burnDps > 0) {
        enemy.burnDps = Math.max(enemy.burnDps || 0, this.burnDps);
        enemy.burnTick = Math.max(enemy.burnTick || 0, this.burnTickMax || 120);
      }
      if (this.splashRadius > 0) {
        pendingSplashes.push({
          x: enemy.x,
          y: enemy.y,
          radius: this.splashRadius,
          dmg: finalDamage * 0.4,
          skipIndex: enemy.index,
        });
      }

      enemy.receiveDamage(
        ei,
        finalDamage,
        this.sourceId || "primary_weapon",
        { isCrit: !!this.isCrit, bullet: this }
      );

      if (this.inView) {
        let dx = this.x - enemy.x;
        let dy = this.y - enemy.y;
        let angle = Math.atan2(dy, dx);
        let explosionRadius = 1 + $.util.rand(1, 5);
        let explosionX =
          enemy.x + Math.cos(angle) * (enemy.radius + explosionRadius);
        let explosionY =
          enemy.y + Math.sin(angle) * (enemy.radius + explosionRadius);

        $.explosions.push(
          new $.Explosion({
            x: explosionX,
            y: explosionY,
            vx: enemy.vx,
            vy: enemy.vy,
            radius: explosionRadius,
            hue: this.hue,
            saturation: this.saturation,
            noAudio: true,
            tickMax: 20,
          })
        );
      }

      if (this._pierceLeft > 0) {
        this._pierceLeft--;
      } else if (this.bounces > 0) {
        this.bounces--;
        this._bounceToNearest(enemy);
      } else {
        destroyed = true;
        break;
      }
    }
  }

  // Resolve deferred splash hits safely outside primary loop
  for (let s = 0; s < pendingSplashes.length; s++) {
    const sp = pendingSplashes[s];
    let si = $.enemies.length;
    while (si--) {
      const other = $.enemies[si];
      if (other.index === sp.skipIndex) {
        continue;
      }
      if (
        $.util.distance(sp.x, sp.y, other.x, other.y) <=
        sp.radius + other.radius
      ) {
        other.receiveDamage(si, sp.dmg, this.sourceId || "primary_weapon", {
          noAudio: true,
        });
      }
    }
    if (this.inView) {
      $.explosions.push(
        new $.Explosion({
          x: sp.x,
          y: sp.y,
          radius: sp.radius * 0.6,
          hue: this.hue,
          saturation: this.saturation,
          noAudio: true,
          tickMax: 12,
        })
      );
    }
  }

  if (destroyed) {
    $.bullets.splice(i, 1);
    return;
  }

  /*==============================================================================
  Lock Bounds
  ==============================================================================*/
  if (
    !$.util.pointInRect(
      this.x,
      this.y,
      $.edgeSize,
      $.edgeSize,
      $.ww - $.edgeSize * 2,
      $.wh - $.edgeSize * 2
    )
  ) {
    if (this.bounces > 0) {
      this.bounces--;
      let nx = 0;
      let ny = 0;
      if (this.x <= $.edgeSize) {
        this.x = $.edgeSize + 2;
        this.direction = Math.atan2(this.vy, -this.vx);
        nx = 1;
      } else if (this.x >= $.ww - $.edgeSize) {
        this.x = $.ww - $.edgeSize - 2;
        this.direction = Math.atan2(this.vy, -this.vx);
        nx = -1;
      }
      if (this.y <= $.edgeSize) {
        this.y = $.edgeSize + 2;
        this.direction = Math.atan2(-Math.sin(this.direction), Math.cos(this.direction));
        ny = 1;
      } else if (this.y >= $.wh - $.edgeSize) {
        this.y = $.wh - $.edgeSize - 2;
        this.direction = Math.atan2(-Math.sin(this.direction), Math.cos(this.direction));
        ny = -1;
      }
      this.enemiesHit = [];
      if ($.hookBus) {
        $.hookBus.emit("onBulletWallHit", {
          bullet: this,
          hitX: this.x,
          hitY: this.y,
          nx: nx,
          ny: ny,
        });
      }
      if (this.inView) {
        $.audio.play("hit").rate($.util.rand(2, 3.5));
      }
    } else {
      if (this.inView) {
        let dir;
        let dirRange = 0;
        if (this.x <= $.edgeSize || this.x >= $.ww - $.edgeSize) {
          dir = Math.atan2(this.vy, -this.vx);
          dirRange = Math.abs(this.direction - dir);
        }
        if (this.y <= $.edgeSize) {
          dir = Math.atan2(-this.vy, this.vx);
          dirRange = $.pi - Math.abs(this.direction - dir + $.pi);
        }
        if (this.y >= $.wh - $.edgeSize) {
          dir = Math.atan2(-this.vy, this.vx);
          dirRange = $.pi - Math.abs(this.direction - dir - $.pi);
        }

        dirRange *= 0.2;

        $.particleEmitters.push(
          new $.ParticleEmitter({
            x: this.x,
            y: this.y,
            count: 3,
            spawnRange: 0,
            friction: 0.75,
            minSpeed: 2 + this.speed * 0.5,
            maxSpeed: 10 + this.speed * 0.5,
            minDirection: dir - dirRange,
            maxDirection: dir + dirRange,
            hue: this.hue,
            saturation: this.saturation,
          })
        );

        $.audio.play("hit").rate($.util.rand(2, 4));

        let explosionRadius = 1 + $.util.rand(1, 5);
        let explosionX = this.x;
        explosionX = Math.min(
          explosionX,
          $.ww - $.edgeSize - explosionRadius - 1
        );
        explosionX = Math.max(explosionX, $.edgeSize + explosionRadius + 1);
        let explosionY = this.y;
        explosionY = Math.min(
          explosionY,
          $.wh - $.edgeSize - explosionRadius - 1
        );
        explosionY = Math.max(explosionY, $.edgeSize + explosionRadius + 1);

        $.explosions.push(
          new $.Explosion({
            x: explosionX,
            y: explosionY,
            radius: explosionRadius,
            hue: this.hue,
            saturation: this.saturation,
            noAudio: true,
            tickMax: 10,
          })
        );
      }
      $.bullets.splice(i, 1);
      return;
    }
  }

  /*==============================================================================
  Update View
  ==============================================================================*/
  if (
    $.util.pointInRect(this.ex, this.ey, -$.screen.x, -$.screen.y, $.cw, $.ch)
  ) {
    this.inView = 1;
  } else {
    this.inView = 0;
  }
};

/*==============================================================================
Render
==============================================================================*/
$.Bullet.prototype.render = function (i) {
  if (this.inView) {
    $.ctxmg.save();
    $.ctxmg.globalCompositeOperation = "lighter";
    $.ctxmg.beginPath();
    $.ctxmg.moveTo(this.x, this.y);
    $.ctxmg.lineTo(this.ex, this.ey);
    $.ctxmg.lineWidth = this.lineWidth * 2.4;
    $.ctxmg.strokeStyle = `hsla(${this.hue}, ${this.saturation}%, ${this.lightness}%, 0.35)`;
    $.ctxmg.stroke();
    $.ctxmg.restore();

    $.ctxmg.beginPath();
    $.ctxmg.moveTo(this.x, this.y);
    $.ctxmg.lineTo(this.ex, this.ey);
    $.ctxmg.lineWidth = this.lineWidth;
    $.ctxmg.strokeStyle = this.isCrit ? "#fff" : this.strokeStyle;
    $.ctxmg.stroke();
  }
};
