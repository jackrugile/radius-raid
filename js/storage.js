// local storage helpers - source: http://stackoverflow.com/questions/2010892/storing-objects-in-html5-localstorage/3146971#3146971
Storage.prototype.setObject = function (key, value) {
  try {
    this.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn("Failed to write localStorage:", err);
  }
};

Storage.prototype.getObject = function (key) {
  try {
    let value = this.getItem(key);
    return value && JSON.parse(value);
  } catch (err) {
    console.warn("Failed to parse localStorage:", err);
    return null;
  }
};

Storage.prototype.removeObject = function (key) {
  try {
    this.removeItem(key);
  } catch (err) {
    console.warn("Failed to remove localStorage:", err);
  }
};

$.getDefaultStorage = function () {
  return {
    schemaVersion: 2,
    mute: 0,
    score: 0,
    level: 0,
    rounds: 0,
    kills: 0,
    bullets: 0,
    powerups: 0,
    time: 0,

    stardust: 0,
    unlockedHeroes: ["vanguard"],
    unlockedMaps: ["sector_01"],
    lastSelectedHero: "vanguard",
    lastSelectedMap: "sector_01",
    metaUpgrades: {
      rerollBonus: 0,
      banishBonus: 0,
      startShieldBonus: 0,
      magnetBonus: 0,
      stardustBonus: 0,
    },
    runHistory: [],
    records: {},
    codex: {
      enemyKills: {},
      bossKills: {},
      affixPicks: {},
      claimedRewards: [],
    },
    settings: {
      autoFireDefault: false,
      showChartsOnSummary: true,
      showOffscreenIndicators: true,
      screenShake: true,
    },
  };
};

$.migrateStorage = function (raw) {
  const defaults = $.getDefaultStorage();
  if (!raw || typeof raw !== "object") {
    return defaults;
  }

  const merged = Object.assign({}, defaults, raw);
  merged.metaUpgrades = Object.assign(
    {},
    defaults.metaUpgrades,
    raw.metaUpgrades || {}
  );
  merged.codex = Object.assign({}, defaults.codex, raw.codex || {});
  merged.settings = Object.assign({}, defaults.settings, raw.settings || {});
  merged.unlockedHeroes = Array.isArray(raw.unlockedHeroes)
    ? raw.unlockedHeroes
    : defaults.unlockedHeroes.slice();
  merged.unlockedMaps = Array.isArray(raw.unlockedMaps)
    ? raw.unlockedMaps
    : defaults.unlockedMaps.slice();
  merged.runHistory = Array.isArray(raw.runHistory) ? raw.runHistory : [];
  merged.records =
    raw.records && typeof raw.records === "object" ? raw.records : {};
  merged.schemaVersion = 2;
  return merged;
};

$.setupStorage = function () {
  const raw = localStorage.getObject("radiusraid");
  const needsMigration = !raw || raw.schemaVersion !== 2;
  $.storage = $.migrateStorage(raw);
  if (needsMigration) {
    $.updateStorage();
  }
};

$.updateStorage = function () {
  localStorage.setObject("radiusraid", $.storage);
};

$.clearStorage = function () {
  localStorage.removeObject("radiusraid");
  $.setupStorage();
};

/*==============================================================================
Map Unlock Helpers (Dual Track: Clear Previous Sector OR Pay Stardust)
==============================================================================*/
$.isMapCleared = function (mapId) {
  return !!(
    $.storage &&
    $.storage.records &&
    $.storage.records[mapId] &&
    $.storage.records[mapId].cleared
  );
};

$.isMapUnlocked = function (mapId) {
  const def = $.definitions.maps && $.definitions.maps[mapId];
  if (!def || !$.storage) {
    return false;
  }
  if (!Array.isArray($.storage.unlockedMaps)) {
    $.storage.unlockedMaps = ["sector_01"];
  }
  if ($.storage.unlockedMaps.indexOf(mapId) !== -1) {
    return true;
  }
  const prev = def.unlock && def.unlock.clearPrev;
  return !!(prev && $.isMapCleared(prev));
};

$.unlockMap = function (mapId) {
  if (!$.storage) {
    return;
  }
  if (!Array.isArray($.storage.unlockedMaps)) {
    $.storage.unlockedMaps = ["sector_01"];
  }
  if ($.storage.unlockedMaps.indexOf(mapId) === -1) {
    $.storage.unlockedMaps.push(mapId);
    $.updateStorage();
  }
};

$.buyMap = function (mapId) {
  const def = $.definitions.maps && $.definitions.maps[mapId];
  if (!def || !$.storage || $.isMapUnlocked(mapId)) {
    return false;
  }
  const cost = (def.unlock && def.unlock.cost) || 0;
  if (($.storage.stardust || 0) < cost) {
    return false;
  }
  $.storage.stardust -= cost;
  $.unlockMap(mapId);
  $.updateStorage();
  return true;
};
