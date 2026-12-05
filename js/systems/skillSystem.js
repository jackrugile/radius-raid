/*==============================================================================
Active Skill & Sub-Entity System
==============================================================================*/
$.skillSystem = {
  /**
   * Initializes runtime skill state and sub-entities on a Hero instance.
   */
  initHero: function (hero) {
    hero.skillMaxCooldown =
      (hero.baseDef.skill && hero.baseDef.skill.cooldown) || 180;
    hero.skillMaxCharges =
      (hero.baseDef.skill && hero.baseDef.skill.charges) || 1;
    hero.skillCharges = hero.skillMaxCharges;
    hero.skillCooldown = 0;
    hero.skillEffects = [];
    hero.orbitalDrones = [];
    hero.overloadTick = 0;
    hero.overloadAuraTick = 0;
  },

  /**
   * Attempts to cast the hero's active skill if charges are available.
   */
  cast: function (hero) {
    if (!hero || hero.life <= 0 || !hero.baseDef || !hero.baseDef.skill) {
      return false;
    }
    if (hero.skillCharges <= 0) {
      return false;
    }

    const skillId = hero.baseDef.skill.id;
    const handler = this.handlers[skillId];
    if (!handler) {
      return false;
    }

    hero.skillCharges--;
    if ($._ftue) {
      $._ftue.skillUsed = true;
    }
    handler(hero);

    if ($.hookBus) {
      $.hookBus.emit("onHeroSkill", {
        hero: hero,
        skillId: skillId,
      });
    }
    return true;
  },

  /**
   * Updates skill cooldown, active effects, orbital drones, and overload aura.
   */
  update: function (hero) {
    if (!hero || hero.life <= 0) {
      return;
    }

    if (hero.skillCharges < hero.skillMaxCharges) {
      hero.skillCooldown += $.dt;
      if (hero.skillCooldown >= hero.skillMaxCooldown) {
        hero.skillCooldown -= hero.skillMaxCooldown;
        hero.skillCharges++;
        if (hero.skillCharges >= hero.skillMaxCharges) {
          hero.skillCooldown = 0;
        }
      }
    }

    // Update active skill world effects
    let ei = hero.skillEffects.length;
    while (ei--) {
      const fx = hero.skillEffects[ei];
      fx.tick += $.dt;
      if (fx.update) {
        fx.update(fx, hero);
      }
      if (fx.tick >= fx.tickMax) {
        hero.skillEffects.splice(ei, 1);
      }
    }

    // Update orbital drones (Prism skill)
    let di = hero.orbitalDrones.length;
    while (di--) {
      const drone = hero.orbitalDrones[di];
      drone.tick += $.dt;
      drone.angle += 0.07 * $.dt;
      drone.x = hero.x + Math.cos(drone.angle) * drone.orbitRadius;
      drone.y = hero.y + Math.sin(drone.angle) * drone.orbitRadius;
      drone.fireTick += $.dt;

      if (drone.fireTick >= 18) {
        drone.fireTick = 0;
        let nearest = null;
        let minDistSq = 360 * 360;
        for (let k = 0; k < $.enemies.length; k++) {
          const e = $.enemies[k];
          if (!e.inView) {
            continue;
          }
          const dx = e.x - drone.x;
          const dy = e.y - drone.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < minDistSq) {
            minDistSq = dSq;
            nearest = e;
          }
        }
        if (nearest) {
          const dir = Math.atan2(nearest.y - drone.y, nearest.x - drone.x);
          $.bullets.push(
            new $.Bullet({
              x: drone.x,
              y: drone.y,
              speed: 11,
              direction: dir,
              damage: Math.max(0.8, hero.weapon.bullet.damage * 1.15),
              sourceId: "active_skill",
              size: 10,
              lineWidth: 2,
              strokeStyle: "hsl(155, 100%, 72%)",
              hue: 155,
              saturation: 100,
              lightness: 72,
              piercing: 0,
              homing: 0.14,
            })
          );
        }
      }

      if (drone.tick >= drone.tickMax) {
        hero.orbitalDrones.splice(di, 1);
      }
    }

    // Update Core Overload burning aura (Inferno skill)
    if (hero.overloadTick > 0) {
      hero.overloadTick = Math.max(0, hero.overloadTick - $.dt);
      hero.overloadAuraTick += $.dt;
      if (hero.overloadAuraTick >= 10) {
        hero.overloadAuraTick = 0;
        const auraRadius = 110;
        const dmg = Math.max(0.4, hero.weapon.bullet.damage * 0.9);
        let k = $.enemies.length;
        while (k--) {
          const e = $.enemies[k];
          if (
            $.util.distance(hero.x, hero.y, e.x, e.y) <=
            auraRadius + e.radius
          ) {
            e.receiveDamage(k, dmg, "active_skill");
          }
        }
        $.particleEmitters.push(
          new $.ParticleEmitter({
            x: hero.x,
            y: hero.y,
            count: 3,
            spawnRange: 30,
            friction: 0.88,
            minSpeed: 2,
            maxSpeed: 6,
            minDirection: 0,
            maxDirection: $.tau,
            hue: 14,
            saturation: 100,
          })
        );
      }
    }
  },

  /**
   * Renders active skill world-space effects and orbital drones with additive glow.
   */
  render: function (hero) {
    if (!hero) {
      return;
    }

    const ctx = $.ctxmg;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (let i = 0; i < hero.skillEffects.length; i++) {
      const fx = hero.skillEffects[i];
      if (fx.render) {
        fx.render(fx, ctx);
      }
    }

    for (let i = 0; i < hero.orbitalDrones.length; i++) {
      const d = hero.orbitalDrones[i];
      const alpha = Math.min(1, (d.tickMax - d.tick) / 30);
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle * 2);
      ctx.strokeStyle = `hsla(155, 100%, 70%, ${alpha})`;
      ctx.fillStyle = `hsla(155, 100%, 55%, ${alpha * 0.45})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let p = 0; p < 3; p++) {
        const a = (p * $.tau) / 3;
        const px = Math.cos(a) * 8;
        const py = Math.sin(a) * 8;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (hero.overloadTick > 0) {
      const pulse = 104 + Math.sin($.tick * 0.35) * 8;
      $.util.strokeCircle(
        ctx,
        hero.x,
        hero.y,
        pulse,
        "hsla(14, 100%, 60%, 0.45)",
        2.5
      );
      $.util.fillCircle(
        ctx,
        hero.x,
        hero.y,
        pulse,
        "hsla(14, 100%, 50%, 0.08)"
      );
    }

    ctx.restore();
  },

  handlers: {
    overdrive_dash: function (hero) {
      const move = $.getMoveVector ? $.getMoveVector() : { x: 0, y: 0 };
      const dashDir =
        Math.abs(move.x) > 0.1 || Math.abs(move.y) > 0.1
          ? Math.atan2(move.y, move.x)
          : hero.direction;

      const startX = hero.x;
      const startY = hero.y;
      const dashDist = 175;
      hero.x = Math.max(
        $.edgeSize + hero.radius + 5,
        Math.min(
          $.ww - $.edgeSize - hero.radius - 5,
          startX + Math.cos(dashDir) * dashDist
        )
      );
      hero.y = Math.max(
        $.edgeSize + hero.radius + 5,
        Math.min(
          $.wh - $.edgeSize - hero.radius - 5,
          startY + Math.sin(dashDir) * dashDist
        )
      );
      if ($.mapEngine && $.collision && $.mapEngine.obstacles.length > 0) {
        $.collision.resolveEntity(hero, hero.radius);
      }
      hero.x = Math.max(
        $.edgeSize + hero.radius + 5,
        Math.min($.ww - $.edgeSize - hero.radius - 5, hero.x)
      );
      hero.y = Math.max(
        $.edgeSize + hero.radius + 5,
        Math.min($.wh - $.edgeSize - hero.radius - 5, hero.y)
      );
      const targetX = hero.x;
      const targetY = hero.y;
      hero.vx = Math.cos(dashDir) * hero.vmax * 1.3;
      hero.vy = Math.sin(dashDir) * hero.vmax * 1.3;
      hero.invulnTick = Math.max(hero.invulnTick, 20);
      $.rumble.level = Math.max($.rumble.level, 5);
      $.audio.play("shootAlt").rate(1.4);

      // Dash trail beam visual
      hero.skillEffects.push({
        x1: startX,
        y1: startY,
        x2: targetX,
        y2: targetY,
        tick: 0,
        tickMax: 18,
        render: function (fx, ctx) {
          const alpha = 1 - fx.tick / fx.tickMax;
          ctx.strokeStyle = `hsla(195, 100%, 75%, ${alpha * 0.85})`;
          ctx.lineWidth = 6 * alpha;
          ctx.beginPath();
          ctx.moveTo(fx.x1, fx.y1);
          ctx.lineTo(fx.x2, fx.y2);
          ctx.stroke();
        },
      });

      // Spawn 3 delayed electric mines along dash path
      for (let i = 0; i < 3; i++) {
        const t = (i + 0.5) / 3;
        const mx = startX + (targetX - startX) * t;
        const my = startY + (targetY - startY) * t;
        hero.skillEffects.push({
          x: mx,
          y: my,
          detonated: false,
          tick: 0,
          tickMax: 22 + i * 5,
          damage: 3.5 * hero.weapon.bullet.damage,
          update: function (fx) {
            if (!fx.detonated && fx.tick >= fx.tickMax - 2) {
              fx.detonated = true;
              const blastRadius = 70;
              let k = $.enemies.length;
              while (k--) {
                const e = $.enemies[k];
                if (
                  $.util.distance(fx.x, fx.y, e.x, e.y) <=
                  blastRadius + e.radius
                ) {
                  e.receiveDamage(k, fx.damage, "active_skill");
                }
              }
              $.explosions.push(
                new $.Explosion({
                  x: fx.x,
                  y: fx.y,
                  radius: blastRadius * 0.65,
                  hue: 195,
                  saturation: 100,
                })
              );
            }
          },
          render: function (fx, ctx) {
            const p = fx.tick / fx.tickMax;
            $.util.strokeCircle(
              ctx,
              fx.x,
              fx.y,
              10 + p * 18,
              `hsla(195, 100%, 75%, ${1 - p})`,
              2
            );
            $.util.fillCircle(
              ctx,
              fx.x,
              fx.y,
              6,
              `hsla(195, 100%, 85%, ${1 - p})`
            );
          },
        });
      }
    },

    shockwave_nova: function (hero) {
      const novaRadius = 210;
      const dmg = Math.max(4, hero.weapon.bullet.damage * 6);
      $.rumble.level = Math.max($.rumble.level, 10);
      $.audio.play("explosion").rate(0.8);

      let k = $.enemies.length;
      while (k--) {
        const e = $.enemies[k];
        const dx = e.x - hero.x;
        const dy = e.y - hero.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= novaRadius + e.radius) {
          if (!e.knockbackImmune && !e.isBoss) {
            const ang = Math.atan2(dy, dx);
            const push = Math.max(12, 48 * (1 - dist / (novaRadius + 80)));
            e.x += Math.cos(ang) * push;
            e.y += Math.sin(ang) * push;
          }
          e.receiveDamage(k, dmg, "active_skill");
        }
      }

      hero.skillEffects.push({
        x: hero.x,
        y: hero.y,
        tick: 0,
        tickMax: 24,
        render: function (fx, ctx) {
          const eased = $.ease.outQuad(fx.tick / fx.tickMax, 0, 1, 1);
          const alpha = 1 - fx.tick / fx.tickMax;
          const r = 18 + eased * novaRadius;
          $.util.strokeCircle(
            ctx,
            fx.x,
            fx.y,
            r,
            `hsla(35, 100%, 65%, ${alpha})`,
            5 * alpha
          );
          $.util.fillCircle(
            ctx,
            fx.x,
            fx.y,
            r,
            `hsla(35, 100%, 55%, ${alpha * 0.14})`
          );
        },
      });
    },

    rail_lance: function (hero) {
      const dir = hero.direction;
      const length = 1400;
      const halfWidth = 16;
      const x1 = hero.x + Math.cos(dir) * hero.radius;
      const y1 = hero.y + Math.sin(dir) * hero.radius;
      const x2 = x1 + Math.cos(dir) * length;
      const y2 = y1 + Math.sin(dir) * length;
      const dmg = Math.max(10, hero.weapon.bullet.damage * 5);

      $.rumble.level = Math.max($.rumble.level, 9);
      $.audio.play("explosionAlt").rate(1.6);

      // Recoil nudge
      hero.vx -= Math.cos(dir) * 2.5;
      hero.vy -= Math.sin(dir) * 2.5;

      // Hit all enemies intersecting beam segment
      let k = $.enemies.length;
      while (k--) {
        const e = $.enemies[k];
        const segLenSq = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
        let t =
          ((e.x - x1) * (x2 - x1) + (e.y - y1) * (y2 - y1)) / segLenSq;
        t = Math.max(0, Math.min(1, t));
        const px = x1 + t * (x2 - x1);
        const py = y1 + t * (y2 - y1);
        const dist = $.util.distance(e.x, e.y, px, py);
        if (dist <= e.radius + halfWidth) {
          e.receiveDamage(k, dmg, "active_skill", { isCrit: true });
        }
      }

      hero.skillEffects.push({
        x1: x1,
        y1: y1,
        x2: x2,
        y2: y2,
        tick: 0,
        tickMax: 24,
        render: function (fx, ctx) {
          const alpha = 1 - fx.tick / fx.tickMax;
          ctx.lineCap = "round";
          ctx.strokeStyle = `hsla(280, 100%, 70%, ${alpha * 0.45})`;
          ctx.lineWidth = halfWidth * 2 * alpha;
          ctx.beginPath();
          ctx.moveTo(fx.x1, fx.y1);
          ctx.lineTo(fx.x2, fx.y2);
          ctx.stroke();

          ctx.strokeStyle = `hsla(280, 100%, 92%, ${alpha})`;
          ctx.lineWidth = Math.max(2, 6 * alpha);
          ctx.beginPath();
          ctx.moveTo(fx.x1, fx.y1);
          ctx.lineTo(fx.x2, fx.y2);
          ctx.stroke();
          ctx.lineCap = "butt";
        },
      });
    },

    orbital_drones: function (hero) {
      $.audio.play("powerup").rate(1.3);
      for (let i = 0; i < 2; i++) {
        hero.orbitalDrones.push({
          angle: i * $.pi,
          orbitRadius: 52,
          x: hero.x,
          y: hero.y,
          tick: 0,
          tickMax: 300,
          fireTick: i * 9,
        });
      }

      const fieldRadius = 240;
      hero.skillEffects.push({
        x: hero.x,
        y: hero.y,
        radius: fieldRadius,
        tick: 0,
        tickMax: 300,
        update: function (fx, h) {
          fx.x = h.x;
          fx.y = h.y;
          for (let i = 0; i < $.enemies.length; i++) {
            const e = $.enemies[i];
            if (
              $.util.distance(fx.x, fx.y, e.x, e.y) <=
              fx.radius + e.radius
            ) {
              e.stasisSlowTick = Math.max(e.stasisSlowTick || 0, 10);
            }
          }
        },
        render: function (fx, ctx) {
          const fade = Math.min(1, (fx.tickMax - fx.tick) / 30);
          $.util.fillCircle(
            ctx,
            fx.x,
            fx.y,
            fx.radius,
            `hsla(155, 100%, 45%, ${0.06 * fade})`
          );
          $.util.strokeCircle(
            ctx,
            fx.x,
            fx.y,
            fx.radius,
            `hsla(155, 100%, 65%, ${0.35 * fade})`,
            1.5
          );
        },
      });
    },

    core_overload: function (hero) {
      const cost = Math.floor(hero.life * 0.15);
      if (hero.life > 1) {
        hero.life = Math.max(1, hero.life - cost);
      }
      hero.overloadTick = 240;
      hero.overloadAuraTick = 10;
      $.rumble.level = Math.max($.rumble.level, 8);
      $.audio.play("levelup").rate(1.3);
      $.textPops.push(
        new $.TextPop({
          x: hero.x,
          y: hero.y - 20,
          value: "OVERLOAD!",
          hue: 14,
          saturation: 100,
          lightness: 65,
        })
      );
    },
  },
};
