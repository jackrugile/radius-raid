/*==============================================================================
Map Engine (World Size, Terrain Obstacles, Environmental Hazards & Rendering)
==============================================================================*/
$.mapEngine = {
  def: null,
  mapId: null,
  obstacles: [],
  blackHole: null,
  boostRings: [],
  portals: [],
  laserGates: [],
  flareConfig: null,
  flares: [],
  tick: 0,
  heroBoostTick: 0,
  heroBoostMult: 1,
  portalCooldown: 0,
  flareTimer: 0,
  pullBoostTick: 0,

  /**
   * Loads a map definition, resizes the world, and rebuilds runtime terrain.
   */
  load: function (mapId) {
    const maps = $.definitions.maps || {};
    const def = maps[mapId] || maps.sector_01;
    this.mapId = def.id;
    this.def = def;
    $.currentMap = def;

    const edge = $.edgeSize || 50;
    const minW = ($.cw || 800) + edge * 2 + 60;
    const minH = ($.ch || 600) + edge * 2 + 60;
    $.ww = Math.max(def.worldSize.w, minW);
    $.wh = Math.max(def.worldSize.h, minH);

    this.buildRuntime();
    this.applyTheme();
    this.updateMinimap();
    return def;
  },

  /**
   * Rebuilds all runtime terrain/hazard instances for a fresh run.
   */
  buildRuntime: function () {
    const def = this.def;
    this.obstacles = [];
    this.blackHole = null;
    this.boostRings = [];
    this.portals = [];
    this.laserGates = [];
    this.flares = [];
    this.flareConfig = null;
    this.tick = 0;
    this.heroBoostTick = 0;
    this.heroBoostMult = 1;
    this.portalCooldown = 0;
    this.flareTimer = 0;
    this.pullBoostTick = 0;

    if (!def) {
      return;
    }

    const obs = def.obstacles || [];
    for (let i = 0; i < obs.length; i++) {
      const s = obs[i];
      this.obstacles.push({
        kind: s.kind || "rock",
        shape: s.shape,
        x: s.x,
        y: s.y,
        r: s.r,
        w: s.w,
        h: s.h,
        blockBullet: s.blockBullet || "destroy",
        destructible: false,
        alive: true,
        life: Infinity,
        lifeMax: Infinity,
        hue: s.kind === "wall" ? 140 : s.kind === "pillar" ? 20 : 34,
      });
    }

    const hazards = def.hazards || [];
    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      if (h.type === "blackhole") {
        this.blackHole = Object.assign({}, h);
      } else if (h.type === "boost_ring") {
        this.boostRings.push(Object.assign({ flash: 0 }, h));
      } else if (h.type === "portal") {
        this.portals.push(Object.assign({ flash: 0 }, h));
      } else if (h.type === "laser_gate") {
        this.laserGates.push(Object.assign({}, h));
      } else if (h.type === "solar_flares") {
        this.flareConfig = Object.assign({}, h);
      }
    }

    if (def.oreSpawn) {
      this.generateOres(def.oreSpawn);
    }
  },

  /**
   * Randomly places destructible ore crystals with spawn-clearance rules.
   */
  generateOres: function (cfg) {
    const def = this.def;
    const edge = $.edgeSize || 50;
    const spawn = def.heroSpawn || { x: $.ww / 2, y: $.wh / 2 };
    const placed = [];
    let guard = 0;

    while (placed.length < cfg.count && guard < 600) {
      guard++;
      const x = $.util.rand(edge + 80, $.ww - edge - 80);
      const y = $.util.rand(edge + 80, $.wh - edge - 80);

      if ($.util.distance(x, y, spawn.x, spawn.y) < cfg.minHeroDist) {
        continue;
      }

      let blocked = false;
      for (let i = 0; i < this.obstacles.length; i++) {
        const ob = this.obstacles[i];
        if (ob.shape === "circle") {
          if (
            $.util.distance(x, y, ob.x, ob.y) <
            cfg.minRockDist + ob.r + cfg.r
          ) {
            blocked = true;
            break;
          }
        } else if (
          $.util.arcIntersectingRect(x, y, cfg.minRockDist + cfg.r, ob.x, ob.y, ob.w, ob.h)
        ) {
          blocked = true;
          break;
        }
      }
      if (blocked) {
        continue;
      }

      for (let i = 0; i < placed.length; i++) {
        if ($.util.distance(x, y, placed[i].x, placed[i].y) < cfg.r * 2 + 60) {
          blocked = true;
          break;
        }
      }
      if (blocked) {
        continue;
      }

      const ore = {
        kind: "ore",
        shape: "circle",
        x: x,
        y: y,
        r: cfg.r,
        blockBullet: "destroy",
        destructible: true,
        alive: true,
        life: cfg.life,
        lifeMax: cfg.life,
        respawnTick: cfg.respawnTick,
        respawnTimer: 0,
        xpValue: cfg.xpValue,
        hue: 172,
      };
      placed.push(ore);
      this.obstacles.push(ore);
    }
  },

  /**
   * Applies the map theme to the parallax background layers.
   */
  applyTheme: function () {
    $.mapTheme = this.def ? this.def.theme : null;
    if ($.ctxbg1 && typeof $.renderBackground1 === "function") {
      $.refreshStaticBackgrounds();
      $.renderBackground1();
      $.renderBackground2();
      $.renderBackground3();
      $.renderBackground4();
    }
  },

  /**
   * Recomputes minimap scale/height for the current world size.
   */
  updateMinimap: function () {
    if (!$.minimap) {
      return;
    }
    $.minimap.scale = $.minimap.width / $.ww;
    $.minimap.height = Math.max(30, Math.round($.wh * $.minimap.scale));
    $.minimap.y = $.ch - $.minimap.height - 20;
  },

  /**
   * Returns true when a circle does not overlap any solid obstacle.
   */
  isPointFree: function (x, y, r) {
    return $.collision.firstObstacleAt(x, y, r) === null;
  },

  /**
   * Picks a random obstacle-free point, optionally near the hero.
   */
  randomFreePoint: function (r, minHeroDist, maxHeroDist) {
    const edge = $.edgeSize || 50;
    const hero = $.hero || { x: $.ww / 2, y: $.wh / 2 };
    for (let guard = 0; guard < 80; guard++) {
      let x;
      let y;
      if (typeof maxHeroDist === "number") {
        const ang = $.util.rand(0, $.tau);
        const dist = $.util.rand(minHeroDist || 0, maxHeroDist);
        x = hero.x + Math.cos(ang) * dist;
        y = hero.y + Math.sin(ang) * dist;
      } else {
        x = $.util.rand(edge + r + 20, $.ww - edge - r - 20);
        y = $.util.rand(edge + r + 20, $.wh - edge - r - 20);
      }
      if (x < edge + r || x > $.ww - edge - r || y < edge + r || y > $.wh - edge - r) {
        continue;
      }
      if (this.isPointFree(x, y, r)) {
        return { x: x, y: y };
      }
    }
    return { x: $.ww / 2, y: $.wh / 2 };
  },

  /**
   * Damage multiplier for XP orbs dropped at this position (M3 bonus zone).
   */
  getXpMult: function (x, y) {
    const bh = this.blackHole;
    if (bh && $.util.distance(x, y, bh.x, bh.y) <= bh.bonusZoneRadius) {
      return 1.35;
    }
    return 1;
  },

  /**
   * Score multiplier at this position (M3 bonus zone) combined with map rules.
   */
  getScoreMult: function (x, y) {
    const rules = (this.def && this.def.rules) || {};
    let mult = rules.scoreMult || 1;
    const bh = this.blackHole;
    if (bh && $.util.distance(x, y, bh.x, bh.y) <= bh.bonusZoneRadius) {
      mult *= 1.35;
    }
    return mult;
  },

  /**
   * Applies damage to a destructible obstacle. Returns true when destroyed.
   */
  damageObstacle: function (ob, dmg) {
    if (!ob || !ob.destructible || ob.alive === false) {
      return false;
    }
    ob.life -= dmg;
    if (ob.life <= 0) {
      this.destroyObstacle(ob);
      return true;
    }
    return false;
  },

  /**
   * Destroys an obstacle, spawning XP/powerup rewards and effects.
   */
  destroyObstacle: function (ob) {
    ob.alive = false;
    ob.respawnTimer = ob.respawnTick || 0;

    if ($.explosions) {
      $.explosions.push(
        new $.Explosion({
          x: ob.x,
          y: ob.y,
          radius: ob.r || 30,
          hue: ob.hue || 172,
          saturation: 90,
          noAudio: true,
        })
      );
    }
    if ($.audio) {
      $.audio.play("explosion").rate($.util.rand(1.1, 1.5));
    }

    if (ob.xpValue && $.xpOrbs) {
      const count = 3;
      for (let i = 0; i < count; i++) {
        const ang = $.util.rand(0, $.tau);
        const spd = $.util.rand(1.5, 4);
        $.xpOrbs.push(
          new $.XpOrb({
            x: ob.x,
            y: ob.y,
            value: ob.xpValue / count,
            tier: "cyan",
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
          })
        );
      }
    }
    if ($.spawnPowerup && Math.random() < 0.5) {
      $.spawnPowerup(ob.x, ob.y, 1);
    }

    if (ob.temp) {
      const idx = this.obstacles.indexOf(ob);
      if (idx !== -1) {
        this.obstacles.splice(idx, 1);
      }
    }
  },

  /**
   * Adds a temporary obstacle at runtime (used by boss attacks).
   */
  addTempObstacle: function (spec) {
    const ob = Object.assign(
      {
        kind: "meteor",
        shape: "circle",
        blockBullet: "destroy",
        destructible: true,
        alive: true,
        temp: true,
        hue: 20,
        ttl: 600,
      },
      spec
    );
    ob.lifeMax = ob.life;
    this.obstacles.push(ob);
    return ob;
  },

  /*============================================================================
  Update
  ============================================================================*/
  update: function () {
    this.tick += $.dt;
    if (this.portalCooldown > 0) {
      this.portalCooldown = Math.max(0, this.portalCooldown - $.dt);
    }
    if (this.heroBoostTick > 0) {
      this.heroBoostTick = Math.max(0, this.heroBoostTick - $.dt);
    }
    if (this.pullBoostTick > 0) {
      this.pullBoostTick = Math.max(0, this.pullBoostTick - $.dt);
    }

    this.updateBlackHole();
    this.updateBoostRings();
    this.updatePortals();
    this.updateLaserGates();
    this.updateFlares();
    this.updateObstacles();
  },

  updateBlackHole: function () {
    const bh = this.blackHole;
    if (!bh || !$.hero) {
      return;
    }
    const hero = $.hero;
    const boost = this.pullBoostTick > 0 ? 2.4 : 1;

    if (hero.life > 0) {
      const dx = bh.x - hero.x;
      const dy = bh.y - hero.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < bh.pullRadius && d > 0.001) {
        const f = bh.pullStrength * (1 - d / bh.pullRadius) * 8 * boost * $.dt;
        hero.x += (dx / d) * f;
        hero.y += (dy / d) * f;
      }
      if (d < bh.coreRadius + hero.radius) {
        hero.takeDamage((bh.coreDps / 60) * $.dt, bh);
        hero.shieldRegenTimer = 0;
      }
    }

    // Pull and shred regular enemies
    let i = $.enemies.length;
    while (i--) {
      const e = $.enemies[i];
      if (!e || e.isBoss) {
        continue;
      }
      const dx = bh.x - e.x;
      const dy = bh.y - e.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < bh.pullRadius && d > 0.001) {
        const f =
          bh.pullStrength * (1 - d / bh.pullRadius) * 5 * boost * $.dt;
        e.x += (dx / d) * f;
        e.y += (dy / d) * f;
      }
      if (d < bh.coreRadius + e.radius * 0.5) {
        e.receiveDamage(i, (30 / 60) * $.dt, "environment", {
          noAudio: true,
          noHitFlash: true,
        });
      }
    }
  },

  updateBoostRings: function () {
    const hero = $.hero;
    if (!hero || hero.life <= 0) {
      return;
    }
    for (let i = 0; i < this.boostRings.length; i++) {
      const ring = this.boostRings[i];
      if (ring.flash > 0) {
        ring.flash = Math.max(0, ring.flash - $.dt);
      }
      if ($.util.distance(hero.x, hero.y, ring.x, ring.y) <= ring.r) {
        if (this.heroBoostTick <= 0 && $.audio) {
          $.audio.play("powerup").rate(1.6);
        }
        this.heroBoostTick = ring.duration;
        this.heroBoostMult = ring.boostMult;
        ring.flash = 20;
      }
    }
  },

  updatePortals: function () {
    if (this.portals.length === 0 || this.portalCooldown > 0) {
      return;
    }
    const hero = $.hero;
    for (let i = 0; i < this.portals.length; i++) {
      const p = this.portals[i];
      if (p.flash > 0) {
        p.flash = Math.max(0, p.flash - $.dt);
      }
      if (!hero || hero.life <= 0) {
        continue;
      }
      if ($.util.distance(hero.x, hero.y, p.x, p.y) > p.r) {
        continue;
      }
      let partner = null;
      for (let k = 0; k < this.portals.length; k++) {
        if (this.portals[k].id === p.partner) {
          partner = this.portals[k];
          break;
        }
      }
      if (!partner) {
        continue;
      }
      hero.x = partner.x;
      hero.y = partner.y;
      hero.vx = 0;
      hero.vy = 0;
      this.portalCooldown = p.cooldown;
      p.flash = 24;
      partner.flash = 24;
      if ($.audio) {
        $.audio.play("levelup").rate(1.8);
      }
      if ($.particleEmitters) {
        for (let s = 0; s < 2; s++) {
          const pt = s === 0 ? p : partner;
          $.particleEmitters.push(
            new $.ParticleEmitter({
              x: pt.x,
              y: pt.y,
              count: 14,
              spawnRange: 4,
              friction: 0.85,
              minSpeed: 2,
              maxSpeed: 12,
              minDirection: 0,
              maxDirection: $.tau,
              hue: 140,
              saturation: 100,
            })
          );
        }
      }
      break;
    }
  },

  updateLaserGates: function () {
    const hero = $.hero;
    for (let i = 0; i < this.laserGates.length; i++) {
      const g = this.laserGates[i];
      const phase = this.tick % g.period;
      g.state = phase < g.warn ? "warn" : phase < g.warn + g.active ? "active" : "idle";
      if (g.state !== "active" || !hero || hero.life <= 0) {
        continue;
      }
      const dist = $.collision.pointToSegment(
        hero.x,
        hero.y,
        g.x1,
        g.y1,
        g.x2,
        g.y2
      );
      if (dist <= hero.radius + 8 && hero.invulnTick <= 0) {
        hero.takeDamage(g.damage, g);
        hero.invulnTick = hero.invulnDuration;
        hero.shieldRegenTimer = 0;
        hero.takingDamage = 1;
      }
    }
  },

  updateFlares: function () {
    const cfg = this.flareConfig;
    if (!cfg) {
      return;
    }
    this.flareTimer += $.dt;
    if (this.flareTimer >= cfg.everyTick) {
      this.flareTimer = 0;
      for (let i = 0; i < cfg.count; i++) {
        const pt =
          i === 0
            ? this.randomFreePoint(cfg.r, 0, 260)
            : this.randomFreePoint(cfg.r);
        this.flares.push({ x: pt.x, y: pt.y, r: cfg.r, tick: 0 });
      }
      if ($.audio) {
        $.audio.play("hover").rate(0.6);
      }
    }

    const hero = $.hero;
    let i = this.flares.length;
    while (i--) {
      const f = this.flares[i];
      f.tick += $.dt;
      const active = f.tick >= cfg.warnTick;
      if (f.tick >= cfg.warnTick + cfg.activeTick) {
        this.flares.splice(i, 1);
        continue;
      }
      if (!active) {
        continue;
      }
      if (hero && hero.life > 0) {
        if ($.util.distance(hero.x, hero.y, f.x, f.y) <= f.r + hero.radius) {
          hero.takeDamage((cfg.heroDps / 60) * $.dt, f);
          hero.shieldRegenTimer = 0;
        }
      }
      let ei = $.enemies.length;
      while (ei--) {
        const e = $.enemies[ei];
        if (!e) {
          continue;
        }
        if ($.util.distance(e.x, e.y, f.x, f.y) <= f.r + e.radius) {
          e.receiveDamage(ei, (cfg.enemyDps / 60) * $.dt, "environment", {
            noAudio: true,
            noHitFlash: true,
          });
        }
      }
    }
  },

  updateObstacles: function () {
    const hero = $.hero;
    let i = this.obstacles.length;
    while (i--) {
      const ob = this.obstacles[i];
      if (ob.temp) {
        ob.ttl -= $.dt;
        if (ob.ttl <= 0) {
          this.obstacles.splice(i, 1);
        }
        continue;
      }
      if (ob.alive === false && ob.respawnTick) {
        ob.respawnTimer -= $.dt;
        if (ob.respawnTimer <= 0) {
          const heroNear =
            hero &&
            $.util.distance(hero.x, hero.y, ob.x, ob.y) < ob.r + 60;
          if (!heroNear) {
            ob.alive = true;
            ob.life = ob.lifeMax;
            if ($.particleEmitters) {
              $.particleEmitters.push(
                new $.ParticleEmitter({
                  x: ob.x,
                  y: ob.y,
                  count: 10,
                  spawnRange: ob.r,
                  friction: 0.85,
                  minSpeed: 1,
                  maxSpeed: 6,
                  minDirection: 0,
                  maxDirection: $.tau,
                  hue: ob.hue,
                  saturation: 90,
                })
              );
            }
          }
        }
      }
    }
  },

  /*============================================================================
  Render (World Space)
  ============================================================================*/
  renderFloor: function (ctx) {
    const bh = this.blackHole;
    if (bh) {
      $.util.strokeCircle(
        ctx,
        bh.x,
        bh.y,
        bh.bonusZoneRadius,
        "hsla(280, 90%, 70%, 0.22)",
        1.5
      );
      $.util.fillCircle(
        ctx,
        bh.x,
        bh.y,
        bh.pullRadius,
        "hsla(280, 80%, 40%, 0.05)"
      );
    }

    // Boost rings
    for (let i = 0; i < this.boostRings.length; i++) {
      const ring = this.boostRings[i];
      const alpha = 0.45 + Math.sin(this.tick * 0.12 + i) * 0.2 + ring.flash * 0.02;
      $.util.strokeCircle(
        ctx,
        ring.x,
        ring.y,
        ring.r,
        `hsla(185, 100%, 65%, ${alpha})`,
        2.5
      );
      $.util.strokeCircle(
        ctx,
        ring.x,
        ring.y,
        ring.r * 0.62,
        `hsla(185, 100%, 75%, ${alpha * 0.7})`,
        1.5
      );
      for (let c = 0; c < 3; c++) {
        const a = this.tick * 0.06 + (c * $.tau) / 3;
        const cx = ring.x + Math.cos(a) * ring.r * 0.82;
        const cy = ring.y + Math.sin(a) * ring.r * 0.82;
        $.util.fillCircle(ctx, cx, cy, 3, `hsla(185, 100%, 80%, ${alpha})`);
      }
    }

    // Portals
    for (let i = 0; i < this.portals.length; i++) {
      const p = this.portals[i];
      const hue = i % 2 === 0 ? 140 : 300;
      const alpha = 0.5 + Math.sin(this.tick * 0.1 + i * 2) * 0.2 + p.flash * 0.015;
      $.util.fillCircle(ctx, p.x, p.y, p.r, `hsla(${hue}, 100%, 50%, 0.12)`);
      $.util.strokeCircle(
        ctx,
        p.x,
        p.y,
        p.r,
        `hsla(${hue}, 100%, 65%, ${alpha})`,
        2
      );
      for (let s = 0; s < 4; s++) {
        const a = this.tick * 0.08 + (s * $.tau) / 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.6, a, a + 0.9);
        ctx.lineWidth = 2;
        ctx.strokeStyle = `hsla(${hue}, 100%, 80%, ${alpha})`;
        ctx.stroke();
      }
    }

    // Laser gate warning lines
    for (let i = 0; i < this.laserGates.length; i++) {
      const g = this.laserGates[i];
      if (g.state !== "warn") {
        continue;
      }
      const blink = 0.25 + Math.abs(Math.sin(this.tick * 0.25)) * 0.5;
      ctx.beginPath();
      ctx.moveTo(g.x1, g.y1);
      ctx.lineTo(g.x2, g.y2);
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = `hsla(0, 100%, 60%, ${blink})`;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Solar flare warning circles
    const cfg = this.flareConfig;
    if (cfg) {
      for (let i = 0; i < this.flares.length; i++) {
        const f = this.flares[i];
        if (f.tick >= cfg.warnTick) {
          continue;
        }
        const ratio = f.tick / cfg.warnTick;
        $.util.strokeCircle(
          ctx,
          f.x,
          f.y,
          f.r,
          `hsla(20, 100%, 60%, ${0.3 + ratio * 0.5})`,
          2
        );
        $.util.fillCircle(
          ctx,
          f.x,
          f.y,
          f.r * ratio,
          "hsla(20, 100%, 55%, 0.1)"
        );
      }
    }
  },

  render: function (ctx) {
    // Obstacles
    for (let i = 0; i < this.obstacles.length; i++) {
      const ob = this.obstacles[i];
      if (ob.alive === false) {
        continue;
      }
      if (ob.kind === "ore") {
        this.renderOre(ctx, ob);
      } else if (ob.shape === "circle") {
        this.renderRoundObstacle(ctx, ob);
      } else {
        this.renderWall(ctx, ob);
      }
    }

    // Black hole core
    const bh = this.blackHole;
    if (bh) {
      const pulse = 1 + Math.sin(this.tick * 0.08) * 0.06;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      $.util.fillCircle(
        ctx,
        bh.x,
        bh.y,
        bh.coreRadius * 2.4 * pulse,
        "hsla(280, 100%, 60%, 0.12)"
      );
      for (let s = 0; s < 3; s++) {
        const a = this.tick * (0.05 + s * 0.02) + s;
        ctx.beginPath();
        ctx.arc(bh.x, bh.y, bh.coreRadius * (1.5 + s * 0.7), a, a + 2.2);
        ctx.lineWidth = 2;
        ctx.strokeStyle = `hsla(${270 + s * 12}, 100%, ${70 - s * 8}%, 0.75)`;
        ctx.stroke();
      }
      ctx.restore();
      $.util.fillCircle(ctx, bh.x, bh.y, bh.coreRadius, "hsla(280, 60%, 4%, 0.95)");
      $.util.strokeCircle(
        ctx,
        bh.x,
        bh.y,
        bh.coreRadius,
        "hsla(285, 100%, 80%, 0.9)",
        2
      );
    }

    // Active laser gates
    for (let i = 0; i < this.laserGates.length; i++) {
      const g = this.laserGates[i];
      if (g.state !== "active") {
        continue;
      }
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.beginPath();
      ctx.moveTo(g.x1, g.y1);
      ctx.lineTo(g.x2, g.y2);
      ctx.lineWidth = 16 + Math.sin(this.tick * 0.6) * 3;
      ctx.strokeStyle = "hsla(0, 100%, 55%, 0.3)";
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.moveTo(g.x1, g.y1);
      ctx.lineTo(g.x2, g.y2);
      ctx.lineWidth = 5;
      ctx.strokeStyle = "hsla(0, 100%, 70%, 0.95)";
      ctx.stroke();

      $.util.fillCircle(ctx, g.x1, g.y1, 6, "#fff");
      $.util.fillCircle(ctx, g.x2, g.y2, 6, "#fff");
    }

    // Active solar flares
    const cfg = this.flareConfig;
    if (cfg) {
      for (let i = 0; i < this.flares.length; i++) {
        const f = this.flares[i];
        if (f.tick < cfg.warnTick) {
          continue;
        }
        const flick = 0.75 + Math.sin(this.tick * 0.9 + i) * 0.2;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        $.util.fillCircle(
          ctx,
          f.x,
          f.y,
          f.r,
          `hsla(24, 100%, 55%, ${0.3 * flick})`
        );
        ctx.restore();
        $.util.strokeCircle(
          ctx,
          f.x,
          f.y,
          f.r,
          `hsla(30, 100%, 70%, ${flick})`,
          3
        );
      }
    }
  },

  renderRoundObstacle: function (ctx, ob) {
    const hue = ob.hue || 34;
    const r = ob.r;
    $.util.fillCircle(ctx, ob.x, ob.y, r, `hsla(${hue}, 45%, 12%, 0.92)`);
    $.util.strokeCircle(
      ctx,
      ob.x,
      ob.y,
      r - 1,
      `hsla(${hue}, 90%, 60%, 0.85)`,
      2
    );
    // Facet lines for a rocky look
    ctx.beginPath();
    const sides = ob.kind === "pillar" ? 8 : 6;
    for (let s = 0; s < sides; s++) {
      const a = (s * $.tau) / sides + (ob.x % 7) * 0.1;
      ctx.moveTo(ob.x + Math.cos(a) * r * 0.35, ob.y + Math.sin(a) * r * 0.35);
      ctx.lineTo(ob.x + Math.cos(a) * r * 0.9, ob.y + Math.sin(a) * r * 0.9);
    }
    ctx.lineWidth = 1;
    ctx.strokeStyle = `hsla(${hue}, 80%, 55%, 0.35)`;
    ctx.stroke();
  },

  renderOre: function (ctx, ob) {
    const ratio = Math.max(0, ob.life / ob.lifeMax);
    const hue = ob.hue || 172;
    ctx.save();
    ctx.translate(ob.x, ob.y);
    ctx.rotate(this.tick * 0.01 + ob.x * 0.01);
    ctx.beginPath();
    const pts = 6;
    for (let s = 0; s < pts; s++) {
      const a = (s * $.tau) / pts;
      const rr = s % 2 === 0 ? ob.r : ob.r * 0.62;
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (s === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
    ctx.fillStyle = `hsla(${hue}, 90%, 40%, 0.55)`;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = `hsla(${hue}, 100%, 72%, 0.95)`;
    ctx.stroke();
    ctx.restore();

    if (ratio < 1) {
      ctx.fillStyle = "hsla(0, 0%, 0%, 0.75)";
      ctx.fillRect(ob.x - ob.r, ob.y - ob.r - 7, ob.r * 2, 3);
      ctx.fillStyle = `hsla(${hue}, 100%, 60%, 0.9)`;
      ctx.fillRect(ob.x - ob.r, ob.y - ob.r - 7, ob.r * 2 * ratio, 3);
    }
  },

  renderWall: function (ctx, ob) {
    const hue = ob.hue || 140;
    ctx.fillStyle = `hsla(${hue}, 70%, 14%, 0.9)`;
    ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
    ctx.strokeStyle = `hsla(${hue}, 100%, 62%, 0.9)`;
    ctx.lineWidth = 2;
    ctx.strokeRect(ob.x + 1, ob.y + 1, ob.w - 2, ob.h - 2);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = `hsla(${hue}, 100%, 60%, 0.08)`;
    ctx.fillRect(ob.x - 4, ob.y - 4, ob.w + 8, ob.h + 8);
    ctx.restore();
  },

  /*============================================================================
  Minimap
  ============================================================================*/
  renderMinimap: function (ctx) {
    const mm = $.minimap;
    const s = mm.scale;

    for (let i = 0; i < this.obstacles.length; i++) {
      const ob = this.obstacles[i];
      if (ob.alive === false) {
        continue;
      }
      const hue = ob.hue || 34;
      ctx.fillStyle = `hsla(${hue}, 80%, 55%, 0.8)`;
      if (ob.shape === "circle") {
        $.util.fillCircle(
          ctx,
          mm.x + ob.x * s,
          mm.y + ob.y * s,
          Math.max(1.5, ob.r * s),
          `hsla(${hue}, 80%, 55%, 0.8)`
        );
      } else {
        ctx.fillRect(
          mm.x + ob.x * s,
          mm.y + ob.y * s,
          Math.max(1, ob.w * s),
          Math.max(1, ob.h * s)
        );
      }
    }

    const bh = this.blackHole;
    if (bh) {
      $.util.fillCircle(
        ctx,
        mm.x + bh.x * s,
        mm.y + bh.y * s,
        Math.max(2, bh.coreRadius * s),
        "hsla(280, 100%, 70%, 0.9)"
      );
    }

    for (let i = 0; i < this.portals.length; i++) {
      const p = this.portals[i];
      $.util.fillCircle(
        ctx,
        mm.x + p.x * s,
        mm.y + p.y * s,
        2,
        "hsla(140, 100%, 70%, 0.9)"
      );
    }

    for (let i = 0; i < this.flares.length; i++) {
      const f = this.flares[i];
      $.util.fillCircle(
        ctx,
        mm.x + f.x * s,
        mm.y + f.y * s,
        Math.max(1.5, f.r * s),
        "hsla(20, 100%, 60%, 0.45)"
      );
    }
  },
};
