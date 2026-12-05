/*==============================================================================
Init
==============================================================================*/
$.init = function () {
  $.setupStorage();
  $.wrap = document.getElementById("wrap");
  $.cbg1 = document.getElementById("cbg1");
  $.cbg2 = document.getElementById("cbg2");
  $.cbg3 = document.getElementById("cbg3");
  $.cbg4 = document.getElementById("cbg4");
  $.cmg = document.getElementById("cmg");
  $.ctxbg1 = $.cbg1.getContext("2d");
  $.ctxbg2 = $.cbg2.getContext("2d");
  $.ctxbg3 = $.cbg3.getContext("2d");
  $.ctxbg4 = $.cbg4.getContext("2d");
  $.ctxmg = $.cmg.getContext("2d");
  const winAspect =
    window.innerWidth / Math.max(1, window.innerHeight);
  $.cw =
    winAspect > 1.38
      ? Math.min(1066, Math.max(800, Math.round(600 * winAspect)))
      : 800;
  $.ch = 600;
  $.cmg.width = $.cw;
  $.cmg.height = $.ch;
  $.cratio = $.cw / $.ch;
  // $.wrap.style.width = $.cw + "px";
  // $.wrap.style.height = $.ch + "px";
  $.ww = Math.floor($.cw * 2);
  $.wh = Math.floor($.ch * 2);
  $.gameScale = 1;
  $.shouldScale = 0;
  $.cbg1.width = Math.floor($.cw * 1.1);
  $.cbg1.height = Math.floor($.ch * 1.1);
  $.cbg2.width = Math.floor($.cw * 1.15);
  $.cbg2.height = Math.floor($.ch * 1.15);
  $.cbg3.width = Math.floor($.cw * 1.2);
  $.cbg3.height = Math.floor($.ch * 1.2);
  $.cbg4.width = Math.floor($.cw * 1.25);
  $.cbg4.height = Math.floor($.ch * 1.25);

  $.screen = {
    x: ($.ww - $.cw) / -2,
    y: ($.wh - $.ch) / -2,
  };

  $.mute = $.storage["mute"] || false;
  Howler.mute($.mute);

  $.keys = {
    state: {
      up: 0,
      down: 0,
      left: 0,
      right: 0,
      m: 0,
      p: 0,
      f: 0,
      q: 0,
      space: 0,
      enter: 0,
      esc: 0,
      r: 0,
      b: 0,
      tab: 0,
      k1: 0,
      k2: 0,
      k3: 0,
      k4: 0,
      k5: 0,
      k6: 0,
      c: 0,
    },
    pressed: {
      up: 0,
      down: 0,
      left: 0,
      right: 0,
      m: 0,
      p: 0,
      f: 0,
      q: 0,
      space: 0,
      enter: 0,
      esc: 0,
      r: 0,
      b: 0,
      tab: 0,
      k1: 0,
      k2: 0,
      k3: 0,
      k4: 0,
      k5: 0,
      k6: 0,
      c: 0,
    },
    _latched: {},
  };
  $.okeys = {};
  $.mouse = {
    x: $.ww / 2,
    y: $.wh / 2,
    sx: 0,
    sy: 0,
    ax: window.innerWidth / 2,
    ay: 0,
    down: 0,
    prevDown: 0,
    justPressed: 0,
    justReleased: 0,
    _pendingClick: 0,
    rightDown: 0,
    prevRightDown: 0,
    rightJustPressed: 0,
    _pendingRightClick: 0,
  };
  $.buttons = [];

  $.minimap = {
    x: 20,
    y: $.ch - Math.floor($.ch * 0.1) - 20,
    width: Math.floor($.cw * 0.1),
    height: Math.floor($.ch * 0.1),
    scale: Math.floor($.cw * 0.1) / $.ww,
    color: "hsla(0, 0%, 0%, 0.85)",
    strokeColor: "#3a3a3a",
  };
  $.cOffset = {
    left: 0,
    top: 0,
  };

  $.levelCount = $.definitions.levels.length;
  $.states = {};
  $.state = "";
  $.enemies = [];
  $.bullets = [];
  $.explosions = [];
  $.powerups = [];
  $.particleEmitters = [];
  $.textPops = [];
  $.levelPops = [];
  $.powerupTimers = [];

  $.powerupDuration = 300;
  $.effectivePowerupDuration = $.powerupDuration;
  $.slowEnemyDivider = 3;
  $.healthBarParticleEmitterTickMax = 1;
  $.healthBarParticleEmitterTick = $.healthBarParticleEmitterTickMax;

  $.currentMap = null;
  $.activeAffixes = [];
  $.dynamicBuffs = [];
  $.xpOrbs = [];
  $.xp = { level: 1, current: 0, toNext: 25 };
  $.pendingDrafts = 0;
  $._runEnemyKills = {};
  $.selectedHeroId =
    ($.storage && $.storage.lastSelectedHero) || "vanguard";
  $.autoFire = !!(
    $.storage &&
    $.storage.settings &&
    $.storage.settings.autoFireDefault
  );

  $.edgeSize = 50;

  $.selectedMapId =
    ($.storage && $.storage.lastSelectedMap) || "sector_01";
  $.runMods = {
    enemySpeedBonus: 1,
    xpMult: 1,
    waveStardustBonus: 0,
    bonusStardust: 0,
    relics: [],
  };
  if ($.mapEngine) {
    $.mapEngine.load($.selectedMapId);
  }

  if ($.ui && $.ui.overlay) {
    $.ui.overlay.init();
  }
  $.resizecb();
  $.bindEvents();
  $.setupStates();
  if (!$.mapEngine) {
    $.renderBackground1();
    $.renderBackground2();
    $.renderBackground3();
    $.renderBackground4();
  }
  $.setState("menu");
  $.loop();
};

/*==============================================================================
Reset
==============================================================================*/
$.reset = function () {
  $.indexGlobal = 0;
  $.dt = 1;
  $.lt = 0;
  $.pt = null;
  $.elapsed = 0;
  $.tick = 0;

  $.gameoverTick = 0;
  $.gameoverTickMax = 200;
  $.gameoverExplosion = 0;

  $.instructionTick = 0;
  $.instructionTickMax = 400;

  $.levelDiffOffset = 0;
  $.enemyOffsetMod = 0;
  $.slow = 0;

  $.screen = {
    x: ($.ww - $.cw) / -2,
    y: ($.wh - $.ch) / -2,
  };
  $.rumble = {
    x: 0,
    y: 0,
    level: 0,
    decay: 0.4,
  };

  $.mouse.down = 0;
  $.mouse.rightDown = 0;
  $.mouse.justPressed = 0;

  $.activeAffixes = [];
  $.dynamicBuffs = [];
  $._runEnemyKills = {};
  $.runFinalized = false;
  $._settledRun = null;
  $._ftue = {
    movedDist: 0,
    lastX: null,
    lastY: null,
    skillUsed: false,
  };
  if ($.hookBus) {
    $.hookBus.clear();
  }
  if ($.touchInput) {
    $.touchInput.reset();
  }
  if ($.xpOrbSystem) {
    $.xpOrbSystem.reset();
  }
  if ($.affixEngine) {
    $.affixEngine.reset();
  }
  if ($.telemetry) {
    $.telemetry.reset();
  }

  $.level = {
    current: 0,
    kills: 0,
    killsToLevel: $.definitions.levels[0].killsToLevel,
    distribution: $.definitions.levels[0].distribution.map((d) =>
      Object.assign({}, d, { lastSpawn: Date.now() })
    ),
    distributionCount: $.definitions.levels[0].distribution.length,
  };

  $.enemies.length = 0;
  $.bullets.length = 0;
  $.explosions.length = 0;
  $.powerups.length = 0;
  $.particleEmitters.length = 0;
  $.textPops.length = 0;
  $.levelPops.length = 0;
  $.powerupTimers.length = 0;

  for (let i = 0; i < $.definitions.powerups.length; i++) {
    $.powerupTimers.push(0);
  }

  $.kills = 0;
  $.bulletsFired = 0;
  $.powerupsCollected = 0;
  $.score = 0;

  const heroDef =
    ($.definitions.heroes && $.definitions.heroes[$.selectedHeroId]) ||
    $.Hero.DEFAULT_DEF;
  $.hero = new $.Hero(heroDef);

  $.runMods = {
    enemySpeedBonus: 1,
    xpMult: 1,
    waveStardustBonus: 0,
    bonusStardust: 0,
    relics: [],
  };
  if ($.xpOrbSystem) {
    $.xpOrbSystem.valueMult = 1;
  }
  if ($.bossSystem) {
    $.bossSystem.reset();
  }
  if ($.mapEngine) {
    $.mapEngine.buildRuntime();
  }
  if ($.waveSystem) {
    $.waveSystem.reset();
  }
};

/*==============================================================================
Start Run (Map Selection -> Fresh Run)
==============================================================================*/
$.startRun = function (mapId) {
  $.selectedMapId = mapId || $.selectedMapId || "sector_01";
  if ($.storage) {
    $.storage.lastSelectedMap = $.selectedMapId;
    $.updateStorage();
  }
  if ($.mapEngine) {
    $.mapEngine.load($.selectedMapId);
  }
  $.reset();
  if ($.audio) {
    $.audio.play("levelup");
  }
  $.setState("play");
};

/*==============================================================================
Render Backgrounds
==============================================================================*/
$.renderBackground1 = function () {
  $.ctxbg1.clearRect(0, 0, $.cbg1.width, $.cbg1.height);
  const th = $.mapTheme || {
    coreHue: 0,
    coreSaturation: 0,
    coreLightness: 100,
    coreAlpha: 0.1,
    starHue: 0,
    starSaturation: 0,
  };
  let gradient = $.ctxbg1.createRadialGradient(
    $.cbg1.width / 2,
    $.cbg1.height / 2,
    0,
    $.cbg1.width / 2,
    $.cbg1.height / 2,
    $.cbg1.height
  );
  gradient.addColorStop(
    0,
    `hsla(${th.coreHue}, ${th.coreSaturation}%, ${th.coreLightness}%, ${th.coreAlpha})`
  );
  gradient.addColorStop(
    0.65,
    `hsla(${th.coreHue}, ${th.coreSaturation}%, ${th.coreLightness}%, 0)`
  );
  $.ctxbg1.fillStyle = gradient;
  $.ctxbg1.fillRect(0, 0, $.cbg1.width, $.cbg1.height);

  let i = 2000;
  while (i--) {
    $.util.fillCircle(
      $.ctxbg1,
      $.util.rand(0, $.cbg1.width),
      $.util.rand(0, $.cbg1.height),
      $.util.rand(0.2, 0.5),
      `hsla(${th.starHue}, ${th.starSaturation}%, 100%, ${$.util.rand(
        0.05,
        0.2
      )})`
    );
  }

  let j = 800;
  while (j--) {
    $.util.fillCircle(
      $.ctxbg1,
      $.util.rand(0, $.cbg1.width),
      $.util.rand(0, $.cbg1.height),
      $.util.rand(0.1, 0.8),
      `hsla(${th.starHue}, ${th.starSaturation}%, 100%, ${$.util.rand(
        0.05,
        0.5
      )})`
    );
  }
};

$.renderBackground2 = function () {
  $.ctxbg2.clearRect(0, 0, $.cbg2.width, $.cbg2.height);
  const th = $.mapTheme || { starHue: 0, starSaturation: 0 };
  let i = 80;
  while (i--) {
    $.util.fillCircle(
      $.ctxbg2,
      $.util.rand(0, $.cbg2.width),
      $.util.rand(0, $.cbg2.height),
      $.util.rand(1, 2),
      `hsla(${th.starHue}, ${th.starSaturation}%, 100%, ${$.util.rand(
        0.05,
        0.15
      )})`
    );
  }
};

$.renderBackground3 = function () {
  $.ctxbg3.clearRect(0, 0, $.cbg3.width, $.cbg3.height);
  const th = $.mapTheme || { starHue: 0, starSaturation: 0 };
  let i = 40;
  while (i--) {
    $.util.fillCircle(
      $.ctxbg3,
      $.util.rand(0, $.cbg3.width),
      $.util.rand(0, $.cbg3.height),
      $.util.rand(1, 2.5),
      `hsla(${th.starHue}, ${th.starSaturation}%, 100%, ${$.util.rand(
        0.05,
        0.1
      )})`
    );
  }
};

$.renderBackground4 = function () {
  $.ctxbg4.clearRect(0, 0, $.cbg4.width, $.cbg4.height);
  const th = $.mapTheme || { gridHue: 0, gridAlpha: 0.05 };
  let size = $.edgeSize;
  $.ctxbg4.fillStyle = `hsla(${th.gridHue}, 60%, 50%, ${th.gridAlpha})`;
  let i = Math.round($.cbg4.height / size);
  while (i--) {
    $.ctxbg4.fillRect(0, i * size + 25, $.cbg4.width, 1);
  }
  i = Math.round($.cbg4.width / size);
  while (i--) {
    $.ctxbg4.fillRect(i * size, 0, 1, $.cbg4.height);
  }
};

$.refreshStaticBackgrounds = function () {
  [$.ctxbg1, $.ctxbg2, $.ctxbg3, $.ctxbg4].forEach((ctx) => {
    ctx.fillStyle = "transparent";
    ctx.fillRect(0, 0, 1, 1);
  });
};

/*==============================================================================
User Interface / UI / GUI / Minimap
==============================================================================*/

$.renderInterface = function () {
  /*==============================================================================
  Powerup Timers
  ==============================================================================*/
  for (let i = 0; i < $.definitions.powerups.length; i++) {
    let powerup = $.definitions.powerups[i];
    let powerupOn = $.powerupTimers[i] > 0;
    $.ctxmg.beginPath();
    let powerupText = $.text({
      ctx: $.ctxmg,
      x: $.minimap.x + $.minimap.width + 90,
      y: $.minimap.y + 4 + i * 12,
      text: powerup.title,
      hspacing: 1,
      vspacing: 1,
      halign: "right",
      valign: "top",
      scale: 1,
      snap: 1,
      render: 1,
    });
    if (powerupOn) {
      $.ctxmg.fillStyle = "hsla(0, 0%, 100%, 1)";
    } else {
      $.ctxmg.fillStyle = "hsla(0, 0%, 100%, 0.25)";
    }
    $.ctxmg.fill();
    if (powerupOn) {
      let powerupBarBack = {
        x: powerupText.ex + 5,
        y: powerupText.sy,
        width: 110,
        height: 5,
      };
      $.ctxmg.fillStyle = "hsla(0, 0%, 100%, 0.25)";
      $.ctxmg.fillRect(
        powerupBarBack.x,
        powerupBarBack.y,
        powerupBarBack.width,
        powerupBarBack.height
      );
      let powerupBar = {
        x: powerupText.ex + 5,
        y: powerupText.sy,
        width: 110,
        height: 5,
      };
      $.ctxmg.fillStyle =
        "hsl(" +
        powerup.hue +
        ", " +
        powerup.saturation +
        "%, " +
        powerup.lightness +
        "%)";
      const denom = $.effectivePowerupDuration || $.powerupDuration;
      $.ctxmg.fillRect(
        powerupBar.x,
        powerupBar.y,
        Math.min(1, $.powerupTimers[i] / denom) * powerupBar.width,
        powerupBar.height
      );
    }
  }

  /*==============================================================================
    Instructions
    ==============================================================================*/
  if ($.instructionTick < $.instructionTickMax) {
    $.instructionTick += $.dt;
    $.ctxmg.beginPath();
    $.text({
      ctx: $.ctxmg,
      x: $.cw / 2 - 10,
      y: $.ch - 20,
      text: "MOVE\nAIM/FIRE\nSKILL\nAUTO-FIRE\nPAUSE\nMUTE",
      hspacing: 1,
      vspacing: 17,
      halign: "right",
      valign: "bottom",
      scale: 2,
      snap: 1,
      render: 1,
    });
    let alpha = 0.5;
    if ($.instructionTick < $.instructionTickMax * 0.25) {
      alpha = ($.instructionTick / ($.instructionTickMax * 0.25)) * 0.5;
    } else if (
      $.instructionTick >
      $.instructionTickMax - $.instructionTickMax * 0.25
    ) {
      alpha =
        (($.instructionTickMax - $.instructionTick) /
          ($.instructionTickMax * 0.25)) *
        0.5;
    }
    alpha = Math.min(1, Math.max(0, alpha));

    $.ctxmg.fillStyle = "hsla(0, 0%, 100%, " + alpha + ")";
    $.ctxmg.fill();

    $.ctxmg.beginPath();
    $.text({
      ctx: $.ctxmg,
      x: $.cw / 2 + 10,
      y: $.ch - 20,
      text: "WASD/ARROWS\nMOUSE\nRMB/SPACE\nQ\nP/ESC\nM",
      hspacing: 1,
      vspacing: 17,
      halign: "left",
      valign: "bottom",
      scale: 2,
      snap: 1,
      render: 1,
    });
    alpha = 1;
    if ($.instructionTick < $.instructionTickMax * 0.25) {
      alpha = ($.instructionTick / ($.instructionTickMax * 0.25)) * 1;
    } else if (
      $.instructionTick >
      $.instructionTickMax - $.instructionTickMax * 0.25
    ) {
      alpha =
        (($.instructionTickMax - $.instructionTick) /
          ($.instructionTickMax * 0.25)) *
        1;
    }
    alpha = Math.min(1, Math.max(0, alpha));

    $.ctxmg.fillStyle = "hsla(0, 0%, 100%, " + alpha + ")";
    $.ctxmg.fill();
  }

  /*==============================================================================
    Slow Enemies Screen Cover
    ==============================================================================*/
  if ($.powerupTimers[1] > 0) {
    $.ctxmg.fillStyle = "hsla(170, 100%, 20%, 0.1)";
    $.ctxmg.fillRect(0, 0, $.cw, $.ch);
  }

  /*==============================================================================
  Health
  ==============================================================================*/
  $.ctxmg.beginPath();
  let healthText = $.text({
    ctx: $.ctxmg,
    x: 20,
    y: 20,
    text: "HEALTH",
    hspacing: 1,
    vspacing: 1,
    halign: "top",
    valign: "left",
    scale: 2,
    snap: 1,
    render: 1,
  });
  $.ctxmg.fillStyle = "hsla(0, 0%, 100%, 0.5)";
  $.ctxmg.fill();
  let healthBar = {
    x: healthText.ex + 10,
    y: healthText.sy,
    width: 110,
    height: 10,
  };
  let lifeRatio =
    $.hero.lifeMax > 0
      ? Math.max(0, Math.min(1, $.hero.life / $.hero.lifeMax))
      : 0;
  $.ctxmg.fillStyle = "hsla(0, 0%, 20%, 1)";
  $.ctxmg.fillRect(healthBar.x, healthBar.y, healthBar.width, healthBar.height);
  $.ctxmg.fillStyle = "hsla(0, 0%, 100%, 0.25)";
  $.ctxmg.fillRect(
    healthBar.x,
    healthBar.y,
    healthBar.width,
    healthBar.height / 2
  );
  $.ctxmg.fillStyle = "hsla(" + lifeRatio * 120 + ", 100%, 40%, 1)";
  $.ctxmg.fillRect(
    healthBar.x,
    healthBar.y,
    lifeRatio * healthBar.width,
    healthBar.height
  );
  $.ctxmg.fillStyle = "hsla(" + lifeRatio * 120 + ", 100%, 75%, 1)";
  $.ctxmg.fillRect(
    healthBar.x,
    healthBar.y,
    lifeRatio * healthBar.width,
    healthBar.height / 2
  );

  if ($.hero.shieldMax > 0) {
    let shieldRatio = Math.max(
      0,
      Math.min(1, $.hero.shield / $.hero.shieldMax)
    );
    $.ctxmg.fillStyle = "hsla(195, 40%, 18%, 0.9)";
    $.ctxmg.fillRect(healthBar.x, healthBar.y + healthBar.height + 3, healthBar.width, 4);
    $.ctxmg.fillStyle = "hsla(195, 100%, 60%, 1)";
    $.ctxmg.fillRect(
      healthBar.x,
      healthBar.y + healthBar.height + 3,
      shieldRatio * healthBar.width,
      4
    );
  }

  if ($.healthBarParticleEmitterTick < $.healthBarParticleEmitterTickMax) {
    $.healthBarParticleEmitterTick += $.dt;
  }

  if (
    $.hero.takingDamage &&
    $.hero.life > 0 &&
    $.healthBarParticleEmitterTick >= $.healthBarParticleEmitterTickMax
  ) {
    $.healthBarParticleEmitterTick = 0;
    $.particleEmitters.push(
      new $.ParticleEmitter({
        x: healthBar.x + lifeRatio * healthBar.width,
        y: healthBar.y,
        count: 1,
        spawnRange: 0,
        friction: 0.85,
        minSpeed: 2,
        maxSpeed: 20,
        minDirection: $.pi / 2 - 0.1,
        maxDirection: $.pi / 2 + 0.1,
        hue: lifeRatio * 120,
        saturation: 100,
        offsetScreen: true,
        offsetRumble: true,
      })
    );
  }

  /*==============================================================================
  Active Affix Badges (under Health/Shield)
  ==============================================================================*/
  if (Array.isArray($.activeAffixes) && $.activeAffixes.length > 0) {
    const maxShow = Math.min(8, $.activeAffixes.length);
    for (let ai = 0; ai < maxShow; ai++) {
      const entry = $.activeAffixes[ai];
      const def = entry.def;
      const bx = 20 + ai * 34;
      const by = 43;
      const isEvo = def.category === "evolution";
      $.ctxmg.fillStyle = isEvo
        ? "hsla(46, 80%, 20%, 0.85)"
        : "hsla(210, 40%, 14%, 0.82)";
      $.ctxmg.fillRect(bx, by, 30, 14);
      $.ctxmg.strokeStyle = isEvo
        ? "hsla(46, 100%, 65%, 0.9)"
        : "hsla(195, 90%, 65%, 0.45)";
      $.ctxmg.strokeRect(bx + 0.5, by + 0.5, 29, 13);
      $.ctxmg.beginPath();
      $.text({
        ctx: $.ctxmg,
        x: bx + 15,
        y: by + 7,
        text: `${def.shortCode || "AF"}${entry.stacks > 1 ? entry.stacks : ""}`,
        hspacing: 1,
        vspacing: 0,
        halign: "center",
        valign: "center",
        scale: 1,
        snap: 1,
        render: 1,
      });
      $.ctxmg.fillStyle = isEvo ? "#ffd866" : "#d8f4ff";
      $.ctxmg.fill();
    }
  }

  /*==============================================================================
  Player XP Level & Wave Progress
  ==============================================================================*/
  const xpLv = $.xp ? $.xp.level : 1;
  const xpRatio =
    $.xp && $.xp.toNext > 0
      ? Math.max(0, Math.min(1, $.xp.current / $.xp.toNext))
      : 0;

  $.ctxmg.beginPath();
  let xpText = $.text({
    ctx: $.ctxmg,
    x: healthBar.x + healthBar.width + 20,
    y: 20,
    text: `LV ${$.util.pad(xpLv, 2)}`,
    hspacing: 1,
    vspacing: 1,
    halign: "top",
    valign: "left",
    scale: 2,
    snap: 1,
    render: 1,
  });
  $.ctxmg.fillStyle = "hsla(46, 100%, 70%, 0.85)";
  $.ctxmg.fill();
  let xpBar = {
    x: xpText.ex + 8,
    y: xpText.sy,
    width: 82,
    height: healthBar.height,
  };
  $.ctxmg.fillStyle = "hsla(0, 0%, 20%, 1)";
  $.ctxmg.fillRect(xpBar.x, xpBar.y, xpBar.width, xpBar.height);
  $.ctxmg.fillStyle = "hsla(46, 100%, 50%, 0.85)";
  $.ctxmg.fillRect(xpBar.x, xpBar.y, xpRatio * xpBar.width, xpBar.height);
  $.ctxmg.fillStyle = "hsla(46, 100%, 80%, 1)";
  $.ctxmg.fillRect(xpBar.x, xpBar.y, xpRatio * xpBar.width, xpBar.height / 2);

  const waveRatio = $.waveSystem ? $.waveSystem.getProgress() : 0;
  const isBossWave = $.waveSystem ? $.waveSystem.bossWave : false;

  $.ctxmg.beginPath();
  let progressText = $.text({
    ctx: $.ctxmg,
    x: xpBar.x + xpBar.width + 18,
    y: 20,
    text: isBossWave
      ? "BOSS"
      : `W${$.util.pad($.waveSystem ? $.waveSystem.wave : 1, 2)}`,
    hspacing: 1,
    vspacing: 1,
    halign: "top",
    valign: "left",
    scale: 2,
    snap: 1,
    render: 1,
  });
  $.ctxmg.fillStyle = isBossWave
    ? "hsla(0, 100%, 65%, 0.95)"
    : "hsla(0, 0%, 100%, 0.5)";
  $.ctxmg.fill();
  let progressBar = {
    x: progressText.ex + 8,
    y: progressText.sy,
    width: 68,
    height: healthBar.height,
  };
  $.ctxmg.fillStyle = "hsla(0, 0%, 20%, 1)";
  $.ctxmg.fillRect(
    progressBar.x,
    progressBar.y,
    progressBar.width,
    progressBar.height
  );
  $.ctxmg.fillStyle = "hsla(0, 0%, 100%, 0.25)";
  $.ctxmg.fillRect(
    progressBar.x,
    progressBar.y,
    progressBar.width,
    progressBar.height / 2
  );
  $.ctxmg.fillStyle = isBossWave
    ? "hsla(0, 100%, 55%, 1)"
    : "hsla(0, 0%, 50%, 1)";
  $.ctxmg.fillRect(
    progressBar.x,
    progressBar.y,
    waveRatio * progressBar.width,
    progressBar.height
  );
  $.ctxmg.fillStyle = "hsla(0, 0%, 100%, 1)";
  $.ctxmg.fillRect(
    progressBar.x,
    progressBar.y,
    waveRatio * progressBar.width,
    progressBar.height / 2
  );

  /*==============================================================================
  Wave Banner
  ==============================================================================*/
  const banner = $.waveSystem ? $.waveSystem.banner : null;
  if (banner) {
    const fade =
      banner.tick < 20
        ? banner.tick / 20
        : banner.tick > banner.tickMax - 30
        ? Math.max(0, (banner.tickMax - banner.tick) / 30)
        : 1;
    const scale = banner.text === "WARNING" ? 8 : 6;
    $.ctxmg.beginPath();
    $.text({
      ctx: $.ctxmg,
      x: $.cw / 2,
      y: $.ch / 2 - 60,
      text: banner.text,
      hspacing: 3,
      vspacing: 1,
      halign: "center",
      valign: "bottom",
      scale: scale,
      snap: 1,
      render: 1,
    });
    $.ctxmg.fillStyle = banner.color;
    $.ctxmg.globalAlpha = fade;
    $.ctxmg.fill();
    $.ctxmg.globalAlpha = 1;
  }

  /*==============================================================================
  Boss Health Bar
  ==============================================================================*/
  const boss = $.bossSystem ? $.bossSystem.boss : null;
  if (boss && boss.life > 0) {
    const bw = Math.min(420, $.cw - 260);
    const bx = $.cw / 2 - bw / 2;
    const by = $.ch - 44;
    $.ctxmg.beginPath();
    $.text({
      ctx: $.ctxmg,
      x: $.cw / 2,
      y: by - 6,
      text: boss.def.enName,
      hspacing: 1,
      vspacing: 0,
      halign: "center",
      valign: "bottom",
      scale: 2,
      snap: 1,
      render: 1,
    });
    $.ctxmg.fillStyle = boss.phase === 2 ? "#ff5c6c" : "#ffffff";
    $.ctxmg.fill();

    $.ctxmg.fillStyle = "hsla(0, 0%, 0%, 0.8)";
    $.ctxmg.fillRect(bx, by, bw, 10);
    const ratio = Math.max(0, Math.min(1, boss.life / boss.lifeMax));
    $.ctxmg.fillStyle = `hsla(${ratio * 20}, 100%, 55%, 1)`;
    $.ctxmg.fillRect(bx, by, bw * ratio, 10);
    $.ctxmg.fillStyle = "hsla(0, 0%, 100%, 0.35)";
    $.ctxmg.fillRect(bx, by, bw * ratio, 4);
    $.ctxmg.strokeStyle = "hsla(0, 0%, 100%, 0.4)";
    $.ctxmg.lineWidth = 1;
    $.ctxmg.strokeRect(bx - 0.5, by - 0.5, bw + 1, 11);
  }

  /*==============================================================================
  Score
  ==============================================================================*/
  $.ctxmg.beginPath();
  let scoreLabel = $.text({
    ctx: $.ctxmg,
    x: progressBar.x + progressBar.width + 30,
    y: 20,
    text: "SCORE",
    hspacing: 1,
    vspacing: 1,
    halign: "top",
    valign: "left",
    scale: 2,
    snap: 1,
    render: 1,
  });
  $.ctxmg.fillStyle = "hsla(0, 0%, 100%, 0.5)";
  $.ctxmg.fill();

  $.ctxmg.beginPath();
  let scoreText = $.text({
    ctx: $.ctxmg,
    x: scoreLabel.ex + 10,
    y: 20,
    text: $.util.pad($.score, 6),
    hspacing: 1,
    vspacing: 1,
    halign: "top",
    valign: "left",
    scale: 2,
    snap: 1,
    render: 1,
  });
  $.ctxmg.fillStyle = "hsla(0, 0%, 100%, 1)";
  $.ctxmg.fill();

  $.ctxmg.beginPath();
  let bestLabel = $.text({
    ctx: $.ctxmg,
    x: scoreText.ex + 30,
    y: 20,
    text: "BEST",
    hspacing: 1,
    vspacing: 1,
    halign: "top",
    valign: "left",
    scale: 2,
    snap: 1,
    render: 1,
  });
  $.ctxmg.fillStyle = "hsla(0, 0%, 100%, 0.5)";
  $.ctxmg.fill();

  $.ctxmg.beginPath();
  let bestText = $.text({
    ctx: $.ctxmg,
    x: bestLabel.ex + 10,
    y: 20,
    text: $.util.pad(Math.max($.storage["score"], $.score), 6),
    hspacing: 1,
    vspacing: 1,
    halign: "top",
    valign: "left",
    scale: 2,
    snap: 1,
    render: 1,
  });
  $.ctxmg.fillStyle = "hsla(0, 0%, 100%, 1)";
  $.ctxmg.fill();

  if (typeof $.renderOffscreenIndicators === "function") {
    $.renderOffscreenIndicators();
  }
  if (typeof $.renderFtueHints === "function") {
    $.renderFtueHints();
  }
};

/*==============================================================================
Offscreen High-Danger Warning Arrows
==============================================================================*/
$.renderOffscreenIndicators = function () {
  if (
    $.storage &&
    $.storage.settings &&
    $.storage.settings.showOffscreenIndicators === false
  ) {
    return;
  }
  if (!$.enemies || $.enemies.length === 0) {
    return;
  }

  const camCx = -$.screen.x + $.cw / 2;
  const camCy = -$.screen.y + $.ch / 2;
  const threats = [];

  for (let i = 0; i < $.enemies.length; i++) {
    const e = $.enemies[i];
    if (!e || e.life <= 0 || e.inView) {
      continue;
    }
    let prio = 0;
    let color = "#ff9d5c";
    let size = 6;
    if (e.isBoss) {
      prio = 3;
      color = "#ff4b5c";
      size = 10;
    } else if (e.isElite) {
      prio = 2;
      color = "#ffd866";
      size = 8;
    } else if (e.type === 12 || e.type === 6 || e.type === 10) {
      prio = 1;
      color = "#ff9d5c";
      size = 6.5;
    }
    if (prio > 0) {
      const dist = $.util.distance(camCx, camCy, e.x, e.y);
      threats.push({ e, prio, color, size, dist });
    }
  }

  if (threats.length === 0) {
    return;
  }
  threats.sort((a, b) => b.prio - a.prio || a.dist - b.dist);
  const count = Math.min(6, threats.length);

  const minX = 24;
  const maxX = $.cw - 24;
  const minY = 56;
  const maxY = $.ch - 26;
  const halfW = (maxX - minX) / 2;
  const halfH = (maxY - minY) / 2;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const pulse = 0.72 + Math.sin($.tick * 0.25) * 0.25;

  for (let i = 0; i < count; i++) {
    const item = threats[i];
    const dx = item.e.x - camCx;
    const dy = item.e.y - camCy;
    const ang = Math.atan2(dy, dx);
    const sx = Math.abs(dx) > 0.001 ? halfW / Math.abs(dx) : Infinity;
    const sy = Math.abs(dy) > 0.001 ? halfH / Math.abs(dy) : Infinity;
    const t = Math.min(sx, sy);
    let ix = cx + dx * t;
    let iy = cy + dy * t;

    // Avoid overlapping bottom-left minimap box
    if (
      $.minimap &&
      ix < $.minimap.x + $.minimap.width + 20 &&
      iy > $.minimap.y - 16
    ) {
      iy = $.minimap.y - 18;
    }

    const sz = item.size;
    $.ctxmg.save();
    $.ctxmg.translate(ix, iy);
    $.ctxmg.rotate(ang);
    $.ctxmg.globalAlpha = pulse;
    $.ctxmg.fillStyle = item.color;
    $.ctxmg.beginPath();
    $.ctxmg.moveTo(sz, 0);
    $.ctxmg.lineTo(-sz * 0.85, -sz * 0.72);
    $.ctxmg.lineTo(-sz * 0.45, 0);
    $.ctxmg.lineTo(-sz * 0.85, sz * 0.72);
    $.ctxmg.closePath();
    $.ctxmg.fill();
    $.ctxmg.lineWidth = 1.5;
    $.ctxmg.strokeStyle = "#ffffff";
    $.ctxmg.stroke();
    $.ctxmg.restore();
  }
};

/*==============================================================================
FTUE First-60s Non-Blocking Micro Hints (rounds === 0 only)
==============================================================================*/
$.renderFtueHints = function () {
  if (
    !$.storage ||
    ($.storage.rounds || 0) > 0 ||
    !$.waveSystem ||
    $.waveSystem.wave > 1 ||
    !$.hero ||
    $.hero.life <= 0
  ) {
    return;
  }
  const f = $._ftue;
  if (!f) {
    return;
  }
  if (f.lastX === null) {
    f.lastX = $.hero.x;
    f.lastY = $.hero.y;
  } else {
    f.movedDist += $.util.distance(f.lastX, f.lastY, $.hero.x, $.hero.y);
    f.lastX = $.hero.x;
    f.lastY = $.hero.y;
  }

  let msg = "";
  if (f.movedDist < 90) {
    msg = "WASD / DIRECTION KEYS TO MOVE";
  } else if ($.bulletsFired < 8 && !$.autoFire) {
    msg = "LMB TO FIRE  -  PRESS [Q] AUTO FIRE";
  } else if (
    $.xp &&
    $.xp.level === 1 &&
    $.xp.current === 0 &&
    $.xpOrbs &&
    $.xpOrbs.length > 0
  ) {
    msg = "COLLECT BLUE XP ORBS TO LEVEL UP";
  } else if (
    $.hero.skillCharges > 0 &&
    !f.skillUsed &&
    $.enemies &&
    $.enemies.length >= 3
  ) {
    msg = "PRESS [SPACE] OR RMB FOR SKILL";
  }

  if (!msg) {
    return;
  }

  const w = Math.min(360, $.cw - 160);
  const x = $.cw / 2 - w / 2;
  const y = $.ch - 74;
  $.ctxmg.fillStyle = "hsla(200, 40%, 8%, 0.78)";
  $.ctxmg.fillRect(x, y, w, 20);
  $.ctxmg.strokeStyle = "hsla(195, 100%, 65%, 0.55)";
  $.ctxmg.lineWidth = 1;
  $.ctxmg.strokeRect(x + 0.5, y + 0.5, w - 1, 19);

  $.ctxmg.beginPath();
  $.text({
    ctx: $.ctxmg,
    x: $.cw / 2,
    y: y + 10,
    text: msg,
    hspacing: 1,
    vspacing: 0,
    halign: "center",
    valign: "center",
    scale: 1,
    snap: 1,
    render: 1,
  });
  $.ctxmg.fillStyle = "#bfefff";
  $.ctxmg.fill();
};

$.renderSkillHud = function () {
  if (!$.hero || !$.hero.baseDef || !$.hero.baseDef.skill) {
    return;
  }

  const skill = $.hero.baseDef.skill;
  const theme = $.hero.colorTheme || { hue: 195, saturation: 100, lightness: 62 };
  const boxW = 152;
  const boxH = 44;
  const bx = $.cw - boxW - 20;
  const by = $.ch - boxH - 20;

  // Auto-fire status pill above skill widget
  $.ctxmg.fillStyle = $.autoFire
    ? "hsla(155, 80%, 20%, 0.78)"
    : "hsla(0, 0%, 8%, 0.75)";
  $.ctxmg.fillRect(bx, by - 22, boxW, 16);
  $.ctxmg.strokeStyle = $.autoFire
    ? "hsla(155, 100%, 60%, 0.8)"
    : "hsla(0, 0%, 100%, 0.2)";
  $.ctxmg.strokeRect(bx + 0.5, by - 21.5, boxW - 1, 15);
  $.ctxmg.beginPath();
  $.text({
    ctx: $.ctxmg,
    x: bx + boxW / 2,
    y: by - 14,
    text: "[Q] AUTO:" + ($.autoFire ? "ON" : "OFF"),
    hspacing: 1,
    vspacing: 0,
    halign: "center",
    valign: "center",
    scale: 1,
    snap: 1,
    render: 1,
  });
  $.ctxmg.fillStyle = $.autoFire ? "hsl(155, 100%, 75%)" : "hsla(0, 0%, 100%, 0.65)";
  $.ctxmg.fill();

  // Skill box background
  $.ctxmg.fillStyle = "hsla(0, 0%, 0%, 0.82)";
  $.ctxmg.fillRect(bx, by, boxW, boxH);

  const ready = $.hero.skillCharges > 0;
  const cdRatio =
    $.hero.skillCharges >= $.hero.skillMaxCharges
      ? 1
      : Math.max(0, Math.min(1, $.hero.skillCooldown / $.hero.skillMaxCooldown));

  // Cooldown fill bar at bottom of skill box
  $.ctxmg.fillStyle = "hsla(0, 0%, 100%, 0.14)";
  $.ctxmg.fillRect(bx + 6, by + boxH - 9, boxW - 12, 4);
  $.ctxmg.fillStyle = ready
    ? `hsl(${theme.hue}, ${theme.saturation}%, ${theme.lightness}%)`
    : "hsla(0, 0%, 70%, 0.55)";
  $.ctxmg.fillRect(bx + 6, by + boxH - 9, (boxW - 12) * cdRatio, 4);

  $.ctxmg.strokeStyle = ready
    ? `hsla(${theme.hue}, ${theme.saturation}%, ${theme.lightness}%, 0.85)`
    : "hsla(0, 0%, 100%, 0.25)";
  $.ctxmg.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);

  $.ctxmg.beginPath();
  $.text({
    ctx: $.ctxmg,
    x: bx + 8,
    y: by + 8,
    text: skill.enName || "SKILL",
    hspacing: 1,
    vspacing: 0,
    halign: "left",
    valign: "top",
    scale: 1,
    snap: 1,
    render: 1,
  });
  $.ctxmg.fillStyle = ready ? "#fff" : "hsla(0, 0%, 100%, 0.55)";
  $.ctxmg.fill();

  $.ctxmg.beginPath();
  $.text({
    ctx: $.ctxmg,
    x: bx + 8,
    y: by + 20,
    text: ready
      ? `READY [SPACE] ${$.hero.skillCharges}/${$.hero.skillMaxCharges}`
      : `CD ${((($.hero.skillMaxCooldown - $.hero.skillCooldown) / 60)).toFixed(1)}S`,
    hspacing: 1,
    vspacing: 0,
    halign: "left",
    valign: "top",
    scale: 1,
    snap: 1,
    render: 1,
  });
  $.ctxmg.fillStyle = ready
    ? `hsl(${theme.hue}, ${theme.saturation}%, 78%)`
    : "hsla(0, 0%, 100%, 0.45)";
  $.ctxmg.fill();
};

$.renderMinimap = function () {
  $.ctxmg.fillStyle = $.minimap.color;
  $.ctxmg.fillRect($.minimap.x, $.minimap.y, $.minimap.width, $.minimap.height);

  if ($.mapEngine) {
    $.mapEngine.renderMinimap($.ctxmg);
  }

  $.ctxmg.fillStyle = "hsla(0, 0%, 100%, 0.1)";
  $.ctxmg.fillRect(
    $.minimap.x + -$.screen.x * $.minimap.scale,
    $.minimap.y + -$.screen.y * $.minimap.scale,
    $.cw * $.minimap.scale,
    $.ch * $.minimap.scale
  );

  $.ctxmg.beginPath();
  for (let i = 0; i < $.enemies.length; i++) {
    let enemy = $.enemies[i];
    let x = $.minimap.x + enemy.x * $.minimap.scale;
    let y = $.minimap.y + enemy.y * $.minimap.scale;
    if (
      $.util.pointInRect(
        x,
        y,
        $.minimap.x,
        $.minimap.y,
        $.minimap.width,
        $.minimap.height
      )
    ) {
      $.ctxmg.rect(x, y, 2, 2);
    }
  }
  $.ctxmg.fillStyle = "hsl(0, 100%, 60%)";
  $.ctxmg.fill();

  // Boss marker
  const mmBoss = $.bossSystem ? $.bossSystem.boss : null;
  if (mmBoss) {
    $.util.fillCircle(
      $.ctxmg,
      $.minimap.x + mmBoss.x * $.minimap.scale,
      $.minimap.y + mmBoss.y * $.minimap.scale,
      3.5,
      "hsl(0, 100%, 70%)"
    );
  }

  $.ctxmg.beginPath();
  for (let i = 0; i < $.bullets.length; i++) {
    let bullet = $.bullets[i];
    let x = $.minimap.x + bullet.x * $.minimap.scale;
    let y = $.minimap.y + bullet.y * $.minimap.scale;
    $.ctxmg.rect(x, y, 1, 1);
  }
  $.ctxmg.fillStyle = "#fff";
  $.ctxmg.fill();

  $.ctxmg.fillStyle = $.hero.fillStyle;
  $.ctxmg.fillRect(
    $.minimap.x + $.hero.x * $.minimap.scale,
    $.minimap.y + $.hero.y * $.minimap.scale,
    2,
    2
  );

  $.ctxmg.strokeStyle = $.minimap.strokeColor;
  $.ctxmg.strokeRect(
    $.minimap.x - 0.5,
    $.minimap.y - 0.5,
    $.minimap.width + 1,
    $.minimap.height + 1
  );
};

/*==============================================================================
Enemy Spawning
==============================================================================*/
$.getSpawnCoordinates = function (radius) {
  let quadrant = Math.floor($.util.rand(0, 4));
  let x;
  let y;
  let start;

  if (quadrant === 0) {
    x = $.util.rand(0, $.ww);
    y = -radius;
    start = "top";
  } else if (quadrant === 1) {
    x = $.ww + radius;
    y = $.util.rand(0, $.wh);
    start = "right";
  } else if (quadrant === 2) {
    x = $.util.rand(0, $.ww);
    y = $.wh + radius;
    start = "bottom";
  } else {
    x = -radius;
    y = $.util.rand(0, $.wh);
    start = "left";
  }

  return { x: x, y: y, start: start };
};

$.spawnEnemy = function (type, opts) {
  let params = Object.assign({}, $.definitions.enemies[type]);

  // Balance extension table (contact damage / score value / names)
  const ext = ($.definitions.enemyExt || [])[type];
  if (ext) {
    params.contactDamage = ext.contactDamage;
    params.value = ext.value;
    params.name = ext.name;
    params.enName = ext.enName;
    if (ext.ghost) {
      params.ghost = true;
    }
  }

  let coordinates = $.getSpawnCoordinates(params.radius);
  params.x = coordinates.x;
  params.y = coordinates.y;
  params.start = coordinates.start;
  params.type = type;

  // Wave scaling (HP / speed)
  if ($.waveSystem) {
    const def = $.waveSystem.getDef($.waveSystem.wave);
    const speedBonus = ($.runMods && $.runMods.enemySpeedBonus) || 1;
    params.life = (params.life || 1) * (def.hpMult || 1);
    params.speed = (params.speed || 1) * (def.speedMult || 1) * speedBonus;
  }

  // Elite mutation
  if (opts && opts.elite && $.definitions.eliteAffixes) {
    const base = $.definitions.eliteBase;
    const afx = $.definitions.eliteAffixes[opts.elite];
    if (afx) {
      params.isElite = true;
      params.eliteAffix = opts.elite;
      params.eliteHue = afx.hue;
      params.life *= base.lifeMult;
      params.radius *= base.radiusMult;
      params.contactDamage = Math.round(
        (params.contactDamage || 10) * base.contactDamageMult
      );
      params.value = Math.round(params.value * base.valueMult);
      if (afx.speedMult) {
        params.speed *= afx.speedMult;
      }
      if (afx.shieldRatio) {
        params.shieldMax = params.life * afx.shieldRatio;
      }
      if (afx.deathSpawns) {
        params.eliteDeathSpawns = afx.deathSpawns;
      }
    }
  }

  return new $.Enemy(params);
};

/*==============================================================================
Events
==============================================================================*/
$.mousemovecb = function (e) {
  e.preventDefault();
  $.mouse.ax = e.pageX;
  $.mouse.ay = e.pageY;
  $.mousescreen();
};

$.mousescreen = function () {
  $.mouse.sx = $.mouse.ax - $.cOffset.left;
  $.mouse.sy = $.mouse.ay - $.cOffset.top;
  $.mouse.x = $.mouse.sx / $.gameScale - $.screen.x;
  $.mouse.y = $.mouse.sy / $.gameScale - $.screen.y;
};

$.mousedowncb = function (e) {
  if ($.audioEngine) {
    $.audioEngine.ensureContext();
  }
  if ($.ui && $.ui.overlay && $.ui.overlay.isOpen()) {
    return;
  }
  if (e && e.button === 2) {
    $.mouse.rightDown = 1;
    $.mouse._pendingRightClick = 1;
  } else {
    $.mouse.down = 1;
    $.mouse._pendingClick = 1;
  }
};

$.mouseupcb = function (e) {
  if (e && e.button === 2) {
    $.mouse.rightDown = 0;
  } else {
    $.mouse.down = 0;
  }
};

$.keydowncb = function (e) {
  if ($.audioEngine) {
    $.audioEngine.ensureContext();
  }
  const code = e.keyCode ? e.keyCode : e.which;
  const pressKey = function (name) {
    if (!$.keys.state[name]) {
      $.keys._latched[name] = 1;
    }
    $.keys.state[name] = 1;
  };
  if (code === 67) {
    pressKey("c");
  }
  if (code === 9 && $.state === "affix_draft") {
    e.preventDefault();
  }
  if (code === 38 || code === 87) {
    pressKey("up");
  }
  if (code === 39 || code === 68) {
    pressKey("right");
  }
  if (code === 40 || code === 83) {
    pressKey("down");
  }
  if (code === 37 || code === 65) {
    pressKey("left");
  }
  if (code === 77) {
    pressKey("m");
  }
  if (code === 80) {
    pressKey("p");
  }
  if (code === 70) {
    pressKey("f");
  }
  if (code === 27) {
    pressKey("esc");
  }
  if (code === 32) {
    pressKey("space");
  }
  if (code === 81) {
    pressKey("q");
  }
  if (code === 13) {
    pressKey("enter");
  }
  if (code === 82) {
    pressKey("r");
  }
  if (code === 66) {
    pressKey("b");
  }
  if (code === 9) {
    pressKey("tab");
  }
  if (code >= 49 && code <= 54) {
    pressKey("k" + (code - 48));
  }
};

$.keyupcb = function (e) {
  const code = e.keyCode ? e.keyCode : e.which;
  if (code === 38 || code === 87) {
    $.keys.state.up = 0;
  }
  if (code === 39 || code === 68) {
    $.keys.state.right = 0;
  }
  if (code === 40 || code === 83) {
    $.keys.state.down = 0;
  }
  if (code === 37 || code === 65) {
    $.keys.state.left = 0;
  }
  if (code === 77) {
    $.keys.state.m = 0;
  }
  if (code === 80) {
    $.keys.state.p = 0;
  }
  if (code === 70) {
    $.keys.state.f = 0;
  }
  if (code === 27) {
    $.keys.state.esc = 0;
  }
  if (code === 32) {
    $.keys.state.space = 0;
  }
  if (code === 81) {
    $.keys.state.q = 0;
  }
  if (code === 13) {
    $.keys.state.enter = 0;
  }
  if (code === 82) {
    $.keys.state.r = 0;
  }
  if (code === 66) {
    $.keys.state.b = 0;
  }
  if (code === 9) {
    $.keys.state.tab = 0;
  }
  if (code === 67) {
    $.keys.state.c = 0;
  }
  if (code >= 49 && code <= 54) {
    $.keys.state["k" + (code - 48)] = 0;
  }
};

$.resizecb = function (e) {
  let winWidth = window.innerWidth;
  let winHeight = window.innerHeight;
  let winRatio = winWidth / winHeight;
  if (winRatio > $.cratio) {
    $.gameScale = winHeight / $.ch;
  } else {
    $.gameScale = winWidth / $.cw;
  }
  const mustFit = winWidth < $.cw || winHeight < $.ch;
  $.gameScale = $.shouldScale || mustFit ? $.gameScale : 1;
  $.wrap.style.transform = `scale(${$.gameScale})`;

  window.setTimeout(() => {
    let rect = $.cmg.getBoundingClientRect();
    $.cOffset = {
      left: rect.left,
      top: rect.top,
    };
  }, 0);
};

$.blurcb = function () {
  if ($.state == "play") {
    for (let k in $.keys.state) {
      $.keys.state[k] = 0;
    }
    $.mouse.down = 0;
    $.mouse.rightDown = 0;
    if ($.touchInput) {
      $.touchInput.reset();
    }
    $.setState("pause");
  }
};

$.focuscb = function () {};

$.visibilitychangecb = function () {
  if (document.visibilityState === "visible") {
    $.refreshStaticBackgrounds();
  }
};

$.contextmenucb = function (e) {
  e.preventDefault();
};

$.bindEvents = function () {
  window.addEventListener("mousemove", $.mousemovecb);
  window.addEventListener("mousedown", $.mousedowncb);
  window.addEventListener("mouseup", $.mouseupcb);
  window.addEventListener("keydown", $.keydowncb);
  window.addEventListener("keyup", $.keyupcb);
  window.addEventListener("resize", $.resizecb);
  window.addEventListener("blur", $.blurcb);
  window.addEventListener("focus", $.focuscb);
  document.addEventListener("visibilitychange", $.visibilitychangecb);
  window.addEventListener("contextmenu", $.contextmenucb);
  if ($.touchInput) {
    $.touchInput.bind($.cmg);
  }
};

/*==============================================================================
Miscellaneous
==============================================================================*/
$.clearScreen = function () {
  $.ctxmg.clearRect(0, 0, $.cw, $.ch);
};

$.updateDelta = function () {
  let now = Date.now();
  $.dt = (now - $.lt) / (1000 / 60);
  $.dt = $.dt < 0 ? 0.001 : $.dt;
  $.dt = $.dt > 10 ? 10 : $.dt;
  $.lt = now;
  $.elapsed += $.dt;
};

$.updateScreen = function () {
  let xModify = 0.5;
  let yModify = 0.5;

  if ($.hero.x < $.cw / 2) {
    xModify = $.hero.x / $.cw;
  } else if ($.hero.x > $.ww - $.cw / 2) {
    xModify = 1 - ($.ww - $.hero.x) / $.cw;
  }

  if ($.hero.y < $.ch / 2) {
    yModify = $.hero.y / $.ch;
  } else if ($.hero.y > $.wh - $.ch / 2) {
    yModify = 1 - ($.wh - $.hero.y) / $.ch;
  }

  $.screen.x +=
    ($.cw * xModify - $.hero.x - $.screen.x) * (1 - Math.exp(-0.05 * $.dt));
  $.screen.y +=
    ($.ch * yModify - $.hero.y - $.screen.y) * (1 - Math.exp(-0.05 * $.dt));

  // update rumble levels, keep X and Y changes consistent, apply rumble
  $.rumble.x = 0;
  $.rumble.y = 0;

  if ($.rumble.level > 0) {
    $.rumble.level -= $.rumble.decay * $.dt;
    $.rumble.level = Math.max(0, $.rumble.level);
    const shakeOn =
      !$.storage ||
      !$.storage.settings ||
      $.storage.settings.screenShake !== false;
    if (shakeOn) {
      $.rumble.x = $.util.rand(-$.rumble.level, $.rumble.level);
      $.rumble.y = $.util.rand(-$.rumble.level, $.rumble.level);
    }
  }

  // animate background canvases
  const halfW = Math.max(1, ($.ww - $.cw) / 2);
  const halfH = Math.max(1, ($.wh - $.ch) / 2);
  let bgs = [$.cbg1, $.cbg2, $.cbg3, $.cbg4];
  for (let i = 0; i < bgs.length; i++) {
    let bg = bgs[i];
    bg.style.transform = `translate3d(${
      -((bg.width - $.cw) / 2) - // half the difference from bg to viewport
      ((bg.width - $.cw) / 2) * // half the diff again, modified by a percentage below
        ((-$.screen.x - halfW) / halfW) - // viewport offset applied to bg
      $.rumble.x
    }px, ${
      -((bg.height - $.ch) / 2) -
      ((bg.height - $.ch) / 2) * ((-$.screen.y - halfH) / halfH) -
      $.rumble.y
    }px, 0)`;
  }

  $.mousescreen();
};

$.pauseClock = function () {
  if (!$.pt) {
    $.pt = Date.now();
  }
};

$.resumeClock = function () {
  $.lt = Date.now();
  if ($.pt) {
    const pauseDelta = Date.now() - $.pt;
    for (let i = 0; i < $.level.distribution.length; i++) {
      $.level.distribution[i].lastSpawn += pauseDelta;
    }
    $.pt = null;
  }
};

$.updateLevel = function () {
  // Wave progression is now time-based and handled by $.waveSystem
};

$.updatePowerupTimers = function () {
  // HEALTH
  if ($.powerupTimers[0] > 0) {
    if ($.hero.life < $.hero.lifeMax) {
      $.hero.life = Math.min(
        $.hero.lifeMax,
        $.hero.life + $.hero.lifeMax * 0.001 * $.dt
      );
    }
    $.powerupTimers[0] = Math.max($.powerupTimers[0] - $.dt, 0);
  }

  // SLOW ENEMIES
  if ($.powerupTimers[1] > 0) {
    $.slow = 1;
    $.powerupTimers[1] = Math.max($.powerupTimers[1] - $.dt, 0);
  } else {
    $.slow = 0;
  }

  // FAST SHOT, TRIPLE SHOT, PIERCE SHOT (stats recomputed cleanly via statPipeline)
  for (let i = 2; i <= 4; i++) {
    if ($.powerupTimers[i] > 0) {
      $.powerupTimers[i] = Math.max($.powerupTimers[i] - $.dt, 0);
    }
  }

  if ($.statPipeline) {
    $.statPipeline.recompute(
      $.hero,
      $.currentMap,
      $.activeAffixes,
      $.powerupTimers,
      $.dynamicBuffs
    );
  }
};

$.spawnPowerup = function (x, y, chanceOverride) {
  let maxPowerups = 10;
  let chance = 0.1;
  if ($.affixEngine) {
    chance += $.affixEngine.getStacks("magnet_field") * 0.03;
  }
  if (typeof chanceOverride === "number") {
    chance = chanceOverride;
  }
  let totalPowerupsActive = $.powerupTimers.reduce((acc, curr) => {
    return acc + (curr > 0 ? 1 : 0);
  }, 0);
  chance -= totalPowerupsActive * 0.02;

  if ($.powerups.length < maxPowerups && Math.random() < chance) {
    let min = $.hero.life < $.hero.lifeMax * 0.9 ? 0 : 1;
    let type = Math.floor($.util.rand(min, $.definitions.powerups.length));
    let params = Object.assign({}, $.definitions.powerups[type]);
    params.type = type;
    params.x = x;
    params.y = y;
    $.powerups.push(new $.Powerup(params));
  }
};

$.updateAndRenderButtons = function () {
  const startState = $.state;
  let i = $.buttons.length;
  while (i--) {
    if ($.buttons[i]) {
      $.buttons[i].render(i);
    }
  }
  i = $.buttons.length;
  while (i--) {
    if ($.state !== startState || !$.buttons[i]) {
      break;
    }
    $.buttons[i].update(i);
  }
};

/*==============================================================================
Finalize Run (Rewards, Records, Unlocks, Run History)
==============================================================================*/
$.finalizeRun = function (isVictory) {
  if ($.telemetry) {
    $.telemetry.finalize();
  }

  const mapId = ($.currentMap && $.currentMap.id) || "sector_01";
  const mapRules = ($.currentMap && $.currentMap.rules) || {};
  const wave = $.waveSystem ? $.waveSystem.wave : $.level.current + 1;
  const bonusMult =
    1 +
    (($.storage.metaUpgrades && $.storage.metaUpgrades.stardustBonus) || 0) *
      0.1;

  let baseStardust = Math.floor($.score / 120) + wave * 5;
  baseStardust += ($.runMods && $.runMods.bonusStardust) || 0;
  const runEarned = Math.round(
    baseStardust * bonusMult * (mapRules.stardustMult || 1)
  );

  const prev = $._settledRun;
  let earned = prev ? Math.max(0, runEarned - prev.runEarned) : runEarned;

  if (isVictory) {
    if (!$.isMapCleared(mapId)) {
      earned += ($.currentMap && $.currentMap.firstClearBonus) || 0;
    }
    const order = $.definitions.mapOrder || [];
    const nextId = order[order.indexOf(mapId) + 1];
    if (nextId) {
      $.unlockMap(nextId);
    }
  }

  $.storage.stardust = ($.storage.stardust || 0) + earned;

  if (!$.storage.records) {
    $.storage.records = {};
  }
  const rec = $.storage.records[mapId] || {};
  rec.cleared = rec.cleared || !!isVictory;
  if (isVictory) {
    if (!rec.heroes || typeof rec.heroes !== "object") {
      rec.heroes = {};
    }
    rec.heroes[$.selectedHeroId || "vanguard"] = true;
  }
  rec.bestWave = Math.max(rec.bestWave || 0, wave);
  rec.bestScore = Math.max(rec.bestScore || 0, $.score);
  $.storage.records[mapId] = rec;

  const deltaKills = prev ? Math.max(0, $.kills - prev.kills) : $.kills;
  const deltaBullets = prev
    ? Math.max(0, $.bulletsFired - prev.bullets)
    : $.bulletsFired;
  const deltaPowerups = prev
    ? Math.max(0, $.powerupsCollected - prev.powerups)
    : $.powerupsCollected;
  const curElapsed = Math.floor($.elapsed);
  const deltaElapsed = prev
    ? Math.max(0, curElapsed - prev.elapsed)
    : curElapsed;

  $.storage["score"] = Math.max($.storage["score"], $.score);
  $.storage["level"] = Math.max($.storage["level"], wave - 1);
  if (!prev) {
    $.storage["rounds"] += 1;
  }
  $.storage["kills"] += deltaKills;
  $.storage["bullets"] += deltaBullets;
  $.storage["powerups"] += deltaPowerups;
  $.storage["time"] += deltaElapsed;

  if ($.storage.codex && $._runEnemyKills) {
    const ek = $.storage.codex.enemyKills || {};
    const prevEk = prev && prev.enemyKills ? prev.enemyKills : {};
    for (let k in $._runEnemyKills) {
      const d = Math.max(0, ($._runEnemyKills[k] || 0) - (prevEk[k] || 0));
      if (d > 0) {
        ek[k] = (ek[k] || 0) + d;
      }
    }
    $.storage.codex.enemyKills = ek;
  }

  if (!Array.isArray($.storage.runHistory)) {
    $.storage.runHistory = [];
  }
  const entry = {
    date: Date.now(),
    heroId: $.selectedHeroId || "vanguard",
    mapId: mapId,
    score: $.score,
    wave: wave,
    xpLevel: $.xp ? $.xp.level : 1,
    kills: $.kills,
    durationSec: Math.round(($.elapsed * (1000 / 60)) / 1000),
    victory: !!(isVictory || (prev && prev.wasVictory)),
  };
  if (prev && $.storage.runHistory.length > 0) {
    $.storage.runHistory[0] = entry;
  } else {
    $.storage.runHistory.unshift(entry);
    if ($.storage.runHistory.length > 10) {
      $.storage.runHistory.length = 10;
    }
  }

  const ekSnap = {};
  if ($._runEnemyKills) {
    for (let k in $._runEnemyKills) {
      ekSnap[k] = $._runEnemyKills[k];
    }
  }
  $._settledRun = {
    runEarned: runEarned,
    kills: $.kills,
    bullets: $.bulletsFired,
    powerups: $.powerupsCollected,
    elapsed: curElapsed,
    enemyKills: ekSnap,
    wasVictory: entry.victory,
  };

  $.updateStorage();
  return earned;
};

/*==============================================================================
States
==============================================================================*/
$.setState = function (state) {
  // handle clean up between states
  $.buttons.length = 0;
  $.mouse.justPressed = 0;
  $.mouse._pendingClick = 0;
  $.mouse._pendingRightClick = 0;
  $.mouse.down = 0;
  $.mouse.rightDown = 0;
  if ($.ui && $.ui.heroSelect && state !== "hero_select") {
    $.ui.heroSelect.close();
  }
  if ($.ui && $.ui.mapSelect && state !== "map_select") {
    $.ui.mapSelect.close();
  }
  if ($.ui && $.ui.market && state !== "black_market") {
    $.ui.market.close();
  }
  if ($.ui && $.ui.armory && state !== "armory") {
    $.ui.armory.close();
  }
  if ($.ui && $.ui.codex && state !== "codex") {
    $.ui.codex.close();
  }
  if (
    $.ui &&
    $.ui.overlay &&
    state !== "hero_select" &&
    state !== "map_select" &&
    state !== "affix_draft" &&
    state !== "black_market" &&
    state !== "victory" &&
    state !== "gameover" &&
    state !== "codex" &&
    state !== "armory"
  ) {
    $.ui.overlay.hide();
  }

  if (state == "menu") {
    $.mouse.down = 0;
    $.mouse.ax = 0;
    $.mouse.ay = 0;

    $.reset();

    let playButton = new $.Button({
      x: $.cw / 2 + 1,
      y: $.ch - 196,
      lockedWidth: 299,
      lockedHeight: 46,
      scale: 3,
      title: "PLAY",
      action: function () {
        $.setState("hero_select");
      },
    });
    $.buttons.push(playButton);

    let armoryButton = new $.Button({
      x: $.cw / 2 - 76,
      y: playButton.ey + 27,
      lockedWidth: 146,
      lockedHeight: 44,
      scale: 2,
      title: "ARMORY",
      action: function () {
        if ($.ui && $.ui.armory) $.ui.armory._returnState = "menu";
        $.setState("armory");
      },
    });
    $.buttons.push(armoryButton);

    let codexButton = new $.Button({
      x: $.cw / 2 + 78,
      y: playButton.ey + 27,
      lockedWidth: 146,
      lockedHeight: 44,
      scale: 2,
      title: "CODEX",
      action: function () {
        if ($.ui && $.ui.codex) $.ui.codex._returnState = "menu";
        $.setState("codex");
      },
    });
    $.buttons.push(codexButton);

    let statsButton = new $.Button({
      x: $.cw / 2 + 1,
      y: armoryButton.ey + 28,
      lockedWidth: 299,
      lockedHeight: 40,
      scale: 2,
      title: "STATS",
      action: function () {
        $.setState("stats");
      },
    });
    $.buttons.push(statsButton);

    let creditsButton = new $.Button({
      x: $.cw / 2 + 1,
      y: statsButton.ey + 24,
      lockedWidth: 299,
      lockedHeight: 40,
      scale: 2,
      title: "CREDITS",
      action: function () {
        $.setState("credits");
      },
    });
    $.buttons.push(creditsButton);
  }

  if (state == "armory") {
    $.mouse.down = 0;
    if ($.ui && $.ui.armory) {
      $.ui.armory.open();
    }
  }

  if (state == "codex") {
    $.mouse.down = 0;
    if ($.ui && $.ui.codex) {
      $.ui.codex.open();
    }
  }

  if (state == "hero_select") {
    $.mouse.down = 0;
    if ($.ui && $.ui.heroSelect) {
      $.ui.heroSelect.open();
    }
  }

  if (state == "map_select") {
    $.mouse.down = 0;
    if ($.ui && $.ui.mapSelect) {
      $.ui.mapSelect.open();
    }
  }

  if (state == "black_market") {
    $.pauseClock();
    for (let k in $.keys.state) {
      $.keys.state[k] = 0;
    }
    if ($.touchInput) {
      $.touchInput.reset();
    }
    $.screenshot = $.ctxmg.getImageData(0, 0, $.cw, $.ch);
    if ($.ui && $.ui.market) {
      $.ui.market.open();
    }
  }

  if (state == "stats") {
    $.mouse.down = 0;

    let clearButton = new $.Button({
      x: $.cw / 2 + 1,
      y: 426,
      lockedWidth: 299,
      lockedHeight: 49,
      scale: 3,
      title: "CLEAR DATA",
      action: function () {
        $.mouse.down = 0;
        if (
          window.confirm(
            "Are you sure you want to clear all locally stored game data? This cannot be undone."
          )
        ) {
          $.clearStorage();
          $.mouse.down = 0;
        }
      },
    });
    $.buttons.push(clearButton);

    let menuButton = new $.Button({
      x: $.cw / 2 + 1,
      y: clearButton.ey + 25,
      lockedWidth: 299,
      lockedHeight: 49,
      scale: 3,
      title: "MENU",
      action: function () {
        $.setState("menu");
      },
    });
    $.buttons.push(menuButton);
  }

  if (state == "credits") {
    $.mouse.down = 0;

    let js13kButton = new $.Button({
      x: $.cw / 2 + 1,
      y: 476,
      lockedWidth: 299,
      lockedHeight: 49,
      scale: 3,
      title: "JS13KGAMES",
      action: function () {
        window.open("http://js13kgames.com", "_blank").focus();
        $.mouse.down = 0;
      },
    });
    $.buttons.push(js13kButton);

    let menuButton = new $.Button({
      x: $.cw / 2 + 1,
      y: js13kButton.ey + 25,
      lockedWidth: 299,
      lockedHeight: 49,
      scale: 3,
      title: "MENU",
      action: function () {
        $.setState("menu");
      },
    });
    $.buttons.push(menuButton);
  }

  if (state == "pause") {
    $.pauseClock();
    $.mouse.down = 0;
    if ($.touchInput) {
      $.touchInput.reset();
    }
    $.screenshot = $.ctxmg.getImageData(0, 0, $.cw, $.ch);
    let resumeButton = new $.Button({
      x: $.cw / 2 + 1,
      y: $.ch / 2 + 26,
      lockedWidth: 299,
      lockedHeight: 49,
      scale: 3,
      title: "RESUME",
      action: function () {
        $.setState("play");
      },
    });
    $.buttons.push(resumeButton);

    let menuButton = new $.Button({
      x: $.cw / 2 + 1,
      y: resumeButton.ey + 25,
      lockedWidth: 299,
      lockedHeight: 49,
      scale: 3,
      title: "MENU",
      action: function () {
        $.mouse.down = 0;
        if (
          window.confirm(
            "Are you sure you want to end this game and return to the menu?"
          )
        ) {
          $.mousescreen();
          $.setState("menu");
        }
      },
    });
    $.buttons.push(menuButton);
  }

  if (state == "affix_draft") {
    $.pauseClock();
    for (let k in $.keys.state) {
      $.keys.state[k] = 0;
    }
    if ($.touchInput) {
      $.touchInput.reset();
    }
    $.screenshot = $.ctxmg.getImageData(0, 0, $.cw, $.ch);
    if ($.ui && $.ui.affixDraft) {
      $.ui.affixDraft.open();
    }
  }

  if (state == "play") {
    $.resumeClock();
  }

  if (state == "gameover") {
    $.mouse.down = 0;
    $.screenshot = $.ctxmg.getImageData(0, 0, $.cw, $.ch);
    $.runFinalized = false;
    const earnedStardust = $.finalizeRun(false);
    if ($.ui && $.ui.summary) {
      $.ui.summary.open({
        victory: false,
        earnedStardust: earnedStardust,
      });
    }
  }

  if (state == "victory") {
    $.mouse.down = 0;
    $.screenshot = $.ctxmg.getImageData(0, 0, $.cw, $.ch);
    const earnedStardust = $.finalizeRun(true);
    if ($.ui && $.ui.summary) {
      $.ui.summary.open({
        victory: true,
        earnedStardust: earnedStardust,
        canEndless: true,
      });
    }
  }

  // set state
  $.state = state;
};

$.setupStates = function () {
  $.states["menu"] = function () {
    $.clearScreen();
    $.updateScreen();

    let stripeRed = "hsla(0, 100%, 60%, 1)";
    let stripeGreen = "hsla(120, 100%, 60%, 1)";
    let stripeBlue = "hsla(210, 100%, 60%, 1)";
    let stripeWidth = 21;
    let set1h = 125;
    let set1y = 0;
    let set2h = 100;
    let set2y = 275;
    let set3h = 25;
    let set3y = $.ch - set3h;

    $.ctxmg.fillStyle = stripeRed;
    $.ctxmg.fillRect($.cw / 2 - 35, 0, stripeWidth, set1h);

    $.ctxmg.fillStyle = stripeGreen;
    $.ctxmg.fillRect($.cw / 2 - 10, 0, stripeWidth, set1h);

    $.ctxmg.fillStyle = stripeBlue;
    $.ctxmg.fillRect($.cw / 2 + 15, 0, stripeWidth, set1h);

    $.ctxmg.fillStyle = stripeRed;
    $.ctxmg.fillRect($.cw / 2 - 35, set2y, stripeWidth, set2h);

    $.ctxmg.fillStyle = stripeGreen;
    $.ctxmg.fillRect($.cw / 2 - 10, set2y, stripeWidth, set2h);

    $.ctxmg.fillStyle = stripeBlue;
    $.ctxmg.fillRect($.cw / 2 + 15, set2y, stripeWidth, set2h);

    $.ctxmg.fillStyle = stripeRed;
    $.ctxmg.fillRect($.cw / 2 - 35, set3y, stripeWidth, set3h);

    $.ctxmg.fillStyle = stripeGreen;
    $.ctxmg.fillRect($.cw / 2 - 10, set3y, stripeWidth, set3h);

    $.ctxmg.fillStyle = stripeBlue;
    $.ctxmg.fillRect($.cw / 2 + 15, set3y, stripeWidth, set3h);

    $.updateAndRenderButtons();

    $.ctxmg.beginPath();
    let title1 = $.text({
      ctx: $.ctxmg,
      x: $.cw / 2,
      y: $.ch / 2 - 48,
      text: "RADIUS\nRAID",
      hspacing: 4,
      vspacing: 4,
      halign: "center",
      valign: "bottom",
      scale: 10,
      snap: 1,
      render: 1,
    });
    $.ctxmg.fillStyle = "#fff";
    $.ctxmg.fill();

    if ($.keys.pressed.enter) {
      $.setState("hero_select");
    } else if ($.keys.pressed.c) {
      if ($.ui && $.ui.codex) $.ui.codex._returnState = "menu";
      $.setState("codex");
    }
  };

  $.states["armory"] = function () {
    $.clearScreen();
    $.updateScreen();
    if ($.ui && $.ui.armory) {
      const order = $.definitions.metaUpgradeOrder || [];
      for (let idx = 0; idx < order.length; idx++) {
        if ($.keys.pressed["k" + (idx + 1)]) {
          $.ui.armory.buyUpgrade(order[idx]);
          break;
        }
      }
      if ($.keys.pressed.r) {
        $.ui.armory.refundAll();
      } else if ($.keys.pressed.esc) {
        $.ui.armory.goBack();
      }
    }
  };

  $.states["codex"] = function () {
    $.clearScreen();
    $.updateScreen();
    if ($.ui && $.ui.codex) {
      const tabs = ["enemies", "bosses", "affixes", "matrix"];
      for (let idx = 0; idx < tabs.length; idx++) {
        if ($.keys.pressed["k" + (idx + 1)]) {
          $.ui.codex.switchTab(tabs[idx]);
          break;
        }
      }
      if ($.keys.pressed.esc) {
        $.ui.codex.goBack();
      }
    }
  };

  $.states["hero_select"] = function () {
    $.clearScreen();
    $.updateScreen();

    const order = $.definitions.heroOrder || [];
    for (let idx = 0; idx < order.length; idx++) {
      if ($.keys.pressed["k" + (idx + 1)] && $.ui && $.ui.heroSelect) {
        $.ui.heroSelect.selectHero(order[idx]);
      }
    }
    if ($.keys.pressed.up && $.ui && $.ui.heroSelect && order.length > 0) {
      const curIdx = order.indexOf($.ui.heroSelect._selectedId);
      const nextIdx = (curIdx - 1 + order.length) % order.length;
      $.ui.heroSelect.selectHero(order[nextIdx]);
    } else if ($.keys.pressed.down && $.ui && $.ui.heroSelect && order.length > 0) {
      const curIdx = order.indexOf($.ui.heroSelect._selectedId);
      const nextIdx = (curIdx + 1) % order.length;
      $.ui.heroSelect.selectHero(order[nextIdx]);
    }
    if ($.keys.pressed.enter && $.ui && $.ui.heroSelect) {
      $.ui.heroSelect.deploy();
    }
    if ($.keys.pressed.esc) {
      $.setState("menu");
    }
  };

  $.states["map_select"] = function () {
    $.clearScreen();
    $.updateScreen();

    const order = $.definitions.mapOrder || [];
    for (let idx = 0; idx < order.length; idx++) {
      if ($.keys.pressed["k" + (idx + 1)] && $.ui && $.ui.mapSelect) {
        $.ui.mapSelect.selectMap(order[idx]);
      }
    }
    if ($.keys.pressed.up && $.ui && $.ui.mapSelect && order.length > 0) {
      const curIdx = order.indexOf($.ui.mapSelect._selectedId);
      const nextIdx = (curIdx - 1 + order.length) % order.length;
      $.ui.mapSelect.selectMap(order[nextIdx]);
    } else if (
      $.keys.pressed.down &&
      $.ui &&
      $.ui.mapSelect &&
      order.length > 0
    ) {
      const curIdx = order.indexOf($.ui.mapSelect._selectedId);
      const nextIdx = (curIdx + 1) % order.length;
      $.ui.mapSelect.selectMap(order[nextIdx]);
    }
    if ($.keys.pressed.enter && $.ui && $.ui.mapSelect) {
      $.ui.mapSelect.deploy();
    }
    if ($.keys.pressed.esc) {
      $.setState("hero_select");
    }
  };

  $.states["black_market"] = function () {
    $.clearScreen();
    if ($.screenshot) {
      $.ctxmg.putImageData($.screenshot, 0, 0);
    }
    if ($.ui && $.ui.market) {
      const order = $.definitions.blackMarketOrder || [];
      for (let idx = 0; idx < order.length; idx++) {
        if ($.keys.pressed["k" + (idx + 1)]) {
          $.ui.market.buy(order[idx]);
          break;
        }
      }
      if ($.keys.pressed.enter || $.keys.pressed.esc) {
        $.ui.market.leave();
      }
    }
  };

  $.states["victory"] = function () {
    $.clearScreen();
    if ($.screenshot) {
      $.ctxmg.putImageData($.screenshot, 0, 0);
    }
    if ($.ui && $.ui.summary) {
      if ($.keys.pressed.enter) $.ui.summary.playAgain();
      else if ($.keys.pressed.esc) $.ui.summary.toMenu();
    }
  };

  $.states["stats"] = function () {
    $.clearScreen();

    $.ctxmg.beginPath();
    let statsTitle = $.text({
      ctx: $.ctxmg,
      x: $.cw / 2,
      y: 150,
      text: "STATS",
      hspacing: 4,
      vspacing: 1,
      halign: "center",
      valign: "bottom",
      scale: 10,
      snap: 1,
      render: 1,
    });
    $.ctxmg.fillStyle = "#fff";
    $.ctxmg.fill();

    $.ctxmg.beginPath();
    let statKeys = $.text({
      ctx: $.ctxmg,
      x: $.cw / 2 - 10,
      y: statsTitle.ey + 39,
      text: "BEST SCORE\nBEST LEVEL\nROUNDS PLAYED\nENEMIES KILLED\nBULLETS FIRED\nPOWERUPS COLLECTED\nTIME ELAPSED",
      hspacing: 1,
      vspacing: 17,
      halign: "right",
      valign: "top",
      scale: 2,
      snap: 1,
      render: 1,
    });
    $.ctxmg.fillStyle = "hsla(0, 0%, 100%, 0.5)";
    $.ctxmg.fill();

    $.ctxmg.beginPath();
    let statsValues = $.text({
      ctx: $.ctxmg,
      x: $.cw / 2 + 10,
      y: statsTitle.ey + 39,
      text:
        $.util.commas($.storage["score"]) +
        "\n" +
        ($.storage["level"] + 1) +
        "\n" +
        $.util.commas($.storage["rounds"]) +
        "\n" +
        $.util.commas($.storage["kills"]) +
        "\n" +
        $.util.commas($.storage["bullets"]) +
        "\n" +
        $.util.commas($.storage["powerups"]) +
        "\n" +
        $.util.convertTime(($.storage["time"] * (1000 / 60)) / 1000),
      hspacing: 1,
      vspacing: 17,
      halign: "left",
      valign: "top",
      scale: 2,
      snap: 1,
      render: 1,
    });
    $.ctxmg.fillStyle = "#fff";
    $.ctxmg.fill();

    $.updateAndRenderButtons();

    if ($.keys.pressed.esc) {
      $.setState("menu");
    }
  };

  $.states["credits"] = function () {
    $.clearScreen();

    $.ctxmg.beginPath();
    let creditsTitle = $.text({
      ctx: $.ctxmg,
      x: $.cw / 2,
      y: 100,
      text: "CREDITS",
      hspacing: 4,
      vspacing: 1,
      halign: "center",
      valign: "bottom",
      scale: 10,
      snap: 1,
      render: 1,
    });
    $.ctxmg.fillStyle = "#fff";
    $.ctxmg.fill();

    $.ctxmg.beginPath();
    let creditKeys = $.text({
      ctx: $.ctxmg,
      x: $.cw / 2 - 10,
      y: creditsTitle.ey + 49,
      text: "CREATED BY\nINSPIRATION AND SUPPORT\n\nAUDIO PROCESSING\nGAME INSPIRATION AND IDEAS\n\nHTML5 CANVAS REFERENCE\n\nGAME MATH REFERENCE",
      hspacing: 1,
      vspacing: 17,
      halign: "right",
      valign: "top",
      scale: 2,
      snap: 1,
      render: 1,
    });
    $.ctxmg.fillStyle = "hsla(0, 0%, 100%, 0.5)";
    $.ctxmg.fill();

    $.ctxmg.beginPath();
    let creditValues = $.text({
      ctx: $.ctxmg,
      x: $.cw / 2 + 10,
      y: creditsTitle.ey + 49,
      text: "@JACKRUGILE\n@REZONER, @LOKTAR00, @END3R,\n@AUSTINHALLOCK, @CHANDLERPRALL\nJSFXR BY @MARKUSNEUBRAND\nASTEROIDS, CELL WARFARE,\nSPACE PIPS, AND MANY MORE\nNIHILOGIC HTML5\nCANVAS CHEAT SHEET\nBILLY LAMBERTA FOUNDATION\nHTML5 ANIMATION WITH JAVASCRIPT",
      hspacing: 1,
      vspacing: 17,
      halign: "left",
      valign: "top",
      scale: 2,
      snap: 1,
      render: 1,
    });
    $.ctxmg.fillStyle = "#fff";
    $.ctxmg.fill();

    $.updateAndRenderButtons();

    if ($.keys.pressed.esc) {
      $.setState("menu");
    }
  };

  $.states["play"] = function () {
    if ($.touchInput) {
      $.touchInput.pollGamepad();
    }
    if ($.keys.pressed.q) {
      $.autoFire = !$.autoFire;
      if ($.storage && $.storage.settings) {
        $.storage.settings.autoFireDefault = $.autoFire;
        $.updateStorage();
      }
    }

    $.updateDelta();
    $.updateScreen();
    $.updatePowerupTimers();
    if ($.bossSystem) {
      $.bossSystem.preUpdate();
    }
    if ($.mapEngine) {
      $.mapEngine.update();
    }
    if ($.waveSystem) {
      $.waveSystem.update();
      if ($.state !== "play") {
        return;
      }
    }
    $.enemyOffsetMod += $.slow ? $.dt / 3 : $.dt;

    // update entities
    let i = $.enemies.length;
    while (i--) {
      $.enemies[i].update(i);
    }
    i = $.explosions.length;
    while (i--) {
      $.explosions[i].update(i);
    }
    i = $.powerups.length;
    while (i--) {
      $.powerups[i].update(i);
    }
    i = $.particleEmitters.length;
    while (i--) {
      $.particleEmitters[i].update(i);
    }
    i = $.textPops.length;
    while (i--) {
      $.textPops[i].update(i);
    }
    i = $.levelPops.length;
    while (i--) {
      $.levelPops[i].update(i);
    }
    i = $.bullets.length;
    while (i--) {
      $.bullets[i].update(i);
    }
    if ($.xpOrbSystem) {
      $.xpOrbSystem.update();
    }
    if ($.affixEngine) {
      $.affixEngine.update();
    }
    if ($.telemetry) {
      $.telemetry.update();
    }
    if ($.bossSystem) {
      $.bossSystem.update();
      if ($.state !== "play") {
        return;
      }
    }
    $.hero.update();

    if ($.pendingDrafts > 0 && $.hero.life > 0) {
      $.pendingDrafts--;
      $.setState("affix_draft");
      return;
    }

    // render entities
    $.clearScreen();
    $.ctxmg.save();
    $.ctxmg.translate($.screen.x - $.rumble.x, $.screen.y - $.rumble.y);
    if ($.mapEngine) {
      $.mapEngine.renderFloor($.ctxmg);
    }
    i = $.enemies.length;
    while (i--) {
      $.enemies[i].render(i);
    }
    if ($.mapEngine) {
      $.mapEngine.render($.ctxmg);
    }

    $.ctxmg.strokeStyle = `hsla(0, 0%, 0%, 0.75)`;
    $.ctxmg.lineWidth = $.edgeSize * 2;
    $.ctxmg.strokeRect(0, 0, $.ww, $.wh);

    $.ctxmg.strokeStyle = `hsla(0, 0%, 100%, ${
      0.5 + Math.sin($.tick * 0.1) * 0.25
    })`;
    $.ctxmg.lineWidth = 1;
    $.ctxmg.strokeRect(
      $.edgeSize + 0.5,
      $.edgeSize + 0.5,
      $.ww - $.edgeSize * 2 - 1,
      $.wh - $.edgeSize * 2 - 1
    );

    i = $.explosions.length;
    while (i--) {
      $.explosions[i].render(i);
    }
    i = $.powerups.length;
    while (i--) {
      $.powerups[i].render(i);
    }
    if ($.xpOrbSystem) {
      $.xpOrbSystem.render();
    }
    i = $.particleEmitters.length;
    while (i--) {
      $.particleEmitters[i].render(i);
    }
    i = $.textPops.length;
    while (i--) {
      $.textPops[i].render(i);
    }
    i = $.bullets.length;
    while (i--) {
      $.bullets[i].render(i);
    }
    if ($.bossSystem) {
      $.bossSystem.render($.ctxmg);
    }
    if ($.affixEngine) {
      $.affixEngine.render();
    }
    if ($.skillSystem) {
      $.skillSystem.render($.hero);
    }
    $.hero.render();

    $.ctxmg.restore();
    i = $.levelPops.length;
    while (i--) {
      $.levelPops[i].render(i);
    }
    $.renderInterface();
    $.renderMinimap();
    $.renderSkillHud();
    if ($.touchInput) {
      $.touchInput.render($.ctxmg);
    }

    // handle gameover
    if ($.hero.life <= 0) {
      let alpha = ($.gameoverTick / $.gameoverTickMax) * 0.8;
      alpha = Math.min(1, Math.max(0, alpha));
      $.ctxmg.fillStyle = "hsla(0, 100%, 0%, " + alpha + ")";
      $.ctxmg.fillRect(0, 0, $.cw, $.ch);
      if ($.gameoverTick < $.gameoverTickMax) {
        $.gameoverTick += $.dt;
      } else {
        $.setState("gameover");
      }

      if (!$.gameoverExplosion) {
        $.audio.play("death");
        $.rumble.level = 25;
        $.explosions.push(
          new $.Explosion({
            x: $.hero.x,
            y: $.hero.y,
            radius: 100,
            hue: 0,
            saturation: 0,
            tickMax: 120,
          })
        );
        $.particleEmitters.push(
          new $.ParticleEmitter({
            x: $.hero.x,
            y: $.hero.y,
            count: 45,
            spawnRange: 10,
            friction: 0.95,
            minSpeed: 2,
            maxSpeed: 20,
            minDirection: 0,
            maxDirection: $.tau,
            hue: 0,
            saturation: 0,
          })
        );
        for (let i = 0; i < $.powerupTimers.length; i++) {
          $.powerupTimers[i] = 0;
        }
        $.gameoverExplosion = 1;
      }
    }

    // update tick
    $.tick += $.dt;

    // listen for pause
    if ($.keys.pressed.p || $.keys.pressed.esc) {
      $.setState("pause");
    }
  };

  $.states["pause"] = function () {
    $.clearScreen();
    $.ctxmg.putImageData($.screenshot, 0, 0);

    $.ctxmg.fillStyle = "hsla(0, 0%, 0%, 0.4)";
    $.ctxmg.fillRect(0, 0, $.cw, $.ch);

    $.ctxmg.beginPath();
    let pauseText = $.text({
      ctx: $.ctxmg,
      x: $.cw / 2,
      y: $.ch / 2 - 50,
      text: "PAUSED",
      hspacing: 4,
      vspacing: 1,
      halign: "center",
      valign: "bottom",
      scale: 10,
      snap: 1,
      render: 1,
    });
    $.ctxmg.fillStyle = "#fff";
    $.ctxmg.fill();

    $.updateAndRenderButtons();

    if ($.keys.pressed.p) {
      $.setState("play");
    }
  };

  $.states["affix_draft"] = function () {
    $.clearScreen();
    if ($.screenshot) {
      $.ctxmg.putImageData($.screenshot, 0, 0);
    }
    if ($.ui && $.ui.affixDraft) {
      if ($.keys.pressed.k1) $.ui.affixDraft.chooseSlot(0);
      else if ($.keys.pressed.k2) $.ui.affixDraft.chooseSlot(1);
      else if ($.keys.pressed.k3) $.ui.affixDraft.chooseSlot(2);
      else if ($.keys.pressed.r) $.ui.affixDraft.handleReroll();
      else if ($.keys.pressed.tab) $.ui.affixDraft.toggleBuildView();
    }
  };

  $.states["gameover"] = function () {
    $.clearScreen();
    if ($.screenshot) {
      $.ctxmg.putImageData($.screenshot, 0, 0);
    }
    if ($.ui && $.ui.summary) {
      if ($.keys.pressed.enter) $.ui.summary.playAgain();
      else if ($.keys.pressed.esc) $.ui.summary.toMenu();
    }
  };
};

/*==============================================================================
Loop
==============================================================================*/
$.loop = function () {
  window.requestAnimationFrame($.loop);

  // setup the pressed state for all keys
  for (let k in $.keys.state) {
    if (($.keys.state[k] && !$.okeys[k]) || ($.keys._latched && $.keys._latched[k])) {
      $.keys.pressed[k] = 1;
      if ($.keys._latched) {
        $.keys._latched[k] = 0;
      }
    } else {
      $.keys.pressed[k] = 0;
    }
  }

  $.mouse.justPressed = $.mouse._pendingClick ? 1 : 0;
  $.mouse._pendingClick = 0;
  $.mouse.justReleased = !$.mouse.down && $.mouse.prevDown ? 1 : 0;
  $.mouse.rightJustPressed = $.mouse._pendingRightClick ? 1 : 0;
  $.mouse._pendingRightClick = 0;

  // run the current state
  $.states[$.state]();

  // listen for scale
  if ($.keys.pressed.f) {
    $.shouldScale = !$.shouldScale;
    $.resizecb();
  }

  // always listen for mute toggle & BGM toggle
  if ($.keys.pressed.m) {
    $.mute = !$.mute;
    if (typeof Howler !== "undefined" && Howler && Howler.mute) {
      Howler.mute($.mute);
    }
    if ($.audio && $.audio.syncMute) {
      $.audio.syncMute();
    }
    $.storage["mute"] = $.mute;
    $.updateStorage();
  }
  if ($.keys.pressed.b && $.state !== "affix_draft" && $.audioEngine) {
    $.audioEngine.toggleBgm();
    if ($.state === "armory" && $.ui && $.ui.armory) {
      $.ui.armory.renderDOM();
    }
  }

  // move current keys into old keys
  $.okeys = {};
  for (let k in $.keys.state) {
    $.okeys[k] = $.keys.state[k];
  }
  $.mouse.prevDown = $.mouse.down;
  $.mouse.prevRightDown = $.mouse.rightDown;
};

/*==============================================================================
Start Game on Load
==============================================================================*/
window.addEventListener("load", function () {
  document.documentElement.className += " loaded";
  $.init();
});
