/*==============================================================================
Wave System (Time-Based Pacing, Elites, Black Market & Boss Triggers)
==============================================================================*/
$.waveSystem = {
  wave: 1,
  tick: 0,
  spawnTimer: 0,
  eliteIdx: 0,
  endless: false,
  bossWave: false,
  bossIntroTick: 0,
  bossSpawned: false,
  supportTimer: 0,
  marketPending: false,
  banner: null,
  wavesCleared: 0,

  /**
   * Resets wave progression for a new run and starts wave 1.
   */
  reset: function () {
    this.wave = 1;
    this.tick = 0;
    this.spawnTimer = 0;
    this.eliteIdx = 0;
    this.endless = false;
    this.bossWave = false;
    this.bossIntroTick = 0;
    this.bossSpawned = false;
    this.supportTimer = 0;
    this.marketPending = false;
    this.banner = null;
    this.wavesCleared = 0;
    if ($.level) {
      $.level.current = 0;
    }
    this.startWave(1);
  },

  /**
   * Returns the pacing definition for wave `w` (1-10 table or endless formula).
   */
  getDef: function (w) {
    const table = $.definitions.waves || [];
    if (w <= table.length) {
      return table[w - 1];
    }
    const n = w - 10;
    if (this.isBossWave(w)) {
      return {
        wave: w,
        boss: true,
        duration: 0,
        pool: [],
        hpMult: 2.55 + 0.35 * n + 0.045 * Math.pow(n, 1.8),
        speedMult: 1 + Math.min(0.65, w * 0.045),
        intervalMs: 0,
        softCap: 14,
        supportEverySec: 12,
        supportCount: [3, 4],
        supportPool: [
          [0, 50],
          [1, 50],
        ],
        elites: [],
      };
    }
    return {
      wave: w,
      duration: 50,
      pool: $.definitions.endlessPool || [],
      hpMult: 2.55 + 0.35 * n + 0.045 * Math.pow(n, 1.8),
      speedMult: 1 + Math.min(0.65, w * 0.045),
      intervalMs: Math.max(150, 320 - n * 15),
      softCap: Math.min(80, 56 + n * 3),
      elites: [14, 28, 42],
    };
  },

  isBossWave: function (w) {
    return w === 10 || (w > 10 && w % 5 === 0);
  },

  getRules: function () {
    return ($.currentMap && $.currentMap.rules) || {};
  },

  getSpawnRateMult: function () {
    return this.getRules().spawnRateMult || 1;
  },

  getIntervalTicks: function (w) {
    const def = this.getDef(w);
    if (!def.intervalMs) {
      return Infinity;
    }
    return (def.intervalMs / 1000) * 60 / this.getSpawnRateMult();
  },

  getSoftCap: function (w) {
    return this.getDef(w).softCap || 20;
  },

  /**
   * Weighted random enemy type from a [[type, weight], ...] pool.
   */
  pickType: function (pool) {
    if (!pool || pool.length === 0) {
      return 0;
    }
    const rules = this.getRules();
    let total = 0;
    const weights = [];
    for (let i = 0; i < pool.length; i++) {
      let w = pool[i][1];
      if (
        rules.fastWeightMult &&
        Array.isArray(rules.fastTypes) &&
        rules.fastTypes.indexOf(pool[i][0]) !== -1
      ) {
        w *= rules.fastWeightMult;
      }
      weights.push(w);
      total += w;
    }
    let roll = Math.random() * total;
    for (let i = 0; i < pool.length; i++) {
      roll -= weights[i];
      if (roll <= 0) {
        return pool[i][0];
      }
    }
    return pool[pool.length - 1][0];
  },

  showBanner: function (text, color, tickMax) {
    this.banner = {
      text: text,
      color: color || "hsla(0, 0%, 100%, 1)",
      tick: 0,
      tickMax: tickMax || 150,
    };
  },

  /**
   * Begins wave `w`: resets timers, shows banner, and prepares boss intro.
   */
  startWave: function (w) {
    this.wave = w;
    this.tick = 0;
    this.spawnTimer = 0;
    this.eliteIdx = 0;
    this.supportTimer = 0;
    this.bossSpawned = false;
    if ($.level) {
      $.level.current = w - 1;
    }

    const def = this.getDef(w);
    this.bossWave = !!def.boss;

    if (this.bossWave) {
      this.bossIntroTick = 120;
      this.clearMobs();
      this.showBanner("WARNING", "hsla(0, 100%, 60%, 1)", 120);
      if ($.audio) {
        $.audio.play("takingDamage").rate(0.5);
      }
    } else {
      this.showBanner("WAVE " + $.util.pad(w, 2), "hsla(195, 100%, 75%, 1)", 150);
      if ($.levelPops) {
        $.levelPops.push(new $.LevelPop({ level: w }));
      }
    }

    if ($.telemetry) {
      $.telemetry.recordEvent(
        this.bossWave ? "BOSS W" + w : "W" + w,
        this.bossWave ? "#ff5c6c" : "#38d9ff"
      );
    }
  },

  /**
   * Removes all regular enemies and hostile projectiles (boss intro / medkit).
   */
  clearMobs: function () {
    let i = $.enemies.length;
    while (i--) {
      const e = $.enemies[i];
      if (e && !e.isBoss) {
        if ($.explosions) {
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
        }
        $.enemies.splice(i, 1);
      }
    }
    if ($.bossSystem) {
      $.bossSystem.clearProjectiles();
    }
  },

  spawnFromPool: function (def) {
    const type = this.pickType(def.pool);
    $.enemies.push($.spawnEnemy(type));
  },

  spawnElite: function (def) {
    const keys = Object.keys($.definitions.eliteAffixes || {});
    const affixId = keys[Math.floor($.util.rand(0, keys.length))];
    const type = this.pickType(def.pool);
    const count = this.getRules().eliteMult || 1;
    for (let c = 0; c < count; c++) {
      $.enemies.push($.spawnEnemy(type, { elite: affixId }));
    }
  },

  spawnBoss: function () {
    const def = this.getDef(this.wave);
    const map = $.currentMap;
    const bossId = map && map.bossId ? map.bossId : "alpha_sentinel";
    const hpMult = this.wave > 10 ? 2 : 1;
    this.bossSpawned = true;
    if ($.bossSystem) {
      $.bossSystem.spawn(bossId, hpMult, def.speedMult);
    }
  },

  /*============================================================================
  Update
  ============================================================================*/
  update: function () {
    if (!$.hero || $.hero.life <= 0) {
      return;
    }

    if (this.banner) {
      this.banner.tick += $.dt;
      if (this.banner.tick >= this.banner.tickMax) {
        this.banner = null;
      }
    }

    // Open the black market only once pending level-up drafts are resolved
    if (this.marketPending) {
      if ($.pendingDrafts > 0) {
        return;
      }
      this.marketPending = false;
      $.setState("black_market");
      return;
    }

    this.tick += $.dt;
    const def = this.getDef(this.wave);

    if (this.bossWave) {
      if (!this.bossSpawned) {
        this.bossIntroTick -= $.dt;
        if (this.bossIntroTick <= 0) {
          this.spawnBoss();
        }
        return;
      }
      this.supportTimer += $.dt;
      if (this.supportTimer >= (def.supportEverySec || 12) * 60) {
        this.supportTimer = 0;
        const range = def.supportCount || [3, 4];
        const count = Math.floor($.util.rand(range[0], range[1] + 1));
        for (let i = 0; i < count; i++) {
          if ($.enemies.length < this.getSoftCap(this.wave)) {
            $.enemies.push($.spawnEnemy(this.pickType(def.supportPool)));
          }
        }
      }
      return;
    }

    // Elite spawns at scripted times
    const eliteTimes = def.elites || [];
    while (
      this.eliteIdx < eliteTimes.length &&
      this.tick >= eliteTimes[this.eliteIdx] * 60
    ) {
      this.spawnElite(def);
      this.eliteIdx++;
    }

    // Regular spawns
    this.spawnTimer += $.dt;
    const interval = this.getIntervalTicks(this.wave);
    if (this.spawnTimer >= interval) {
      this.spawnTimer = 0;
      if ($.enemies.length < this.getSoftCap(this.wave)) {
        this.spawnFromPool(def);
      }
    }

    if (this.tick >= def.duration * 60) {
      this.onWaveComplete();
    }
  },

  onWaveComplete: function () {
    this.wavesCleared++;
    if ($.runMods && $.runMods.waveStardustBonus) {
      $.runMods.bonusStardust += $.runMods.waveStardustBonus;
    }

    const nextWave = this.wave + 1;
    const needMarket =
      this.wave === 5 || (this.endless && this.isBossWave(nextWave));

    if (needMarket) {
      this.marketPending = true;
      return;
    }
    this.advance();
  },

  /**
   * Called by the Black Market UI when the player leaves the market.
   */
  closeMarket: function () {
    $.setState("play");
    this.advance();
  },

  advance: function () {
    this.startWave(this.wave + 1);
  },

  /**
   * Switches to endless mode after the wave 10 boss is defeated.
   */
  startEndless: function () {
    this.endless = true;
    this.bossWave = false;
    this.startWave(11);
  },

  /**
   * Progress ratio (0..1) of the current wave timer for the HUD.
   */
  getProgress: function () {
    if (this.bossWave) {
      const boss = $.bossSystem ? $.bossSystem.boss : null;
      if (!boss || boss.lifeMax <= 0) {
        return 0;
      }
      return Math.max(0, Math.min(1, boss.life / boss.lifeMax));
    }
    const def = this.getDef(this.wave);
    if (!def.duration) {
      return 0;
    }
    return Math.max(0, Math.min(1, this.tick / (def.duration * 60)));
  },

  getRemainingSec: function () {
    const def = this.getDef(this.wave);
    if (this.bossWave || !def.duration) {
      return 0;
    }
    return Math.max(0, def.duration - this.tick / 60);
  },
};
