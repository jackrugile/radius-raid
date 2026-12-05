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
      bgmMuted: false,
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

/*==============================================================================
Hero Unlock Helpers (Dual Track: Achievement Condition OR Pay Stardust)
==============================================================================*/
$.getClearedMapCount = function () {
  if (!$.storage || !$.storage.records) {
    return 0;
  }
  let count = 0;
  const order = $.definitions.mapOrder || Object.keys($.storage.records);
  for (let i = 0; i < order.length; i++) {
    if ($.isMapCleared(order[i])) {
      count++;
    }
  }
  return count;
};

$.isHeroUnlocked = function (heroId) {
  const def = $.definitions.heroes && $.definitions.heroes[heroId];
  if (!def || !$.storage) {
    return false;
  }
  if ((def.unlockCost || 0) <= 0) {
    return true;
  }
  if (!Array.isArray($.storage.unlockedHeroes)) {
    $.storage.unlockedHeroes = ["vanguard"];
  }
  if ($.storage.unlockedHeroes.indexOf(heroId) !== -1) {
    return true;
  }
  if (heroId === "railgunner" && $.isMapCleared("sector_01")) {
    return true;
  }
  if (heroId === "inferno" && $.getClearedMapCount() >= 2) {
    return true;
  }
  return false;
};

$.unlockHero = function (heroId) {
  if (!$.storage) {
    return;
  }
  if (!Array.isArray($.storage.unlockedHeroes)) {
    $.storage.unlockedHeroes = ["vanguard"];
  }
  if ($.storage.unlockedHeroes.indexOf(heroId) === -1) {
    $.storage.unlockedHeroes.push(heroId);
    $.updateStorage();
  }
};

$.buyHero = function (heroId) {
  const def = $.definitions.heroes && $.definitions.heroes[heroId];
  if (!def || !$.storage || $.isHeroUnlocked(heroId)) {
    return false;
  }
  const cost = def.unlockCost || 0;
  if (($.storage.stardust || 0) < cost) {
    return false;
  }
  $.storage.stardust -= cost;
  $.unlockHero(heroId);
  $.updateStorage();
  return true;
};

/*==============================================================================
Armory Meta Upgrade Helpers (Buy, Cost, Refund)
==============================================================================*/
$.getMetaUpgradeCost = function (upgradeId) {
  const def = $.definitions.metaUpgrades && $.definitions.metaUpgrades[upgradeId];
  if (!def || !$.storage) {
    return Infinity;
  }
  const lv = ($.storage.metaUpgrades && $.storage.metaUpgrades[upgradeId]) || 0;
  if (lv >= def.maxLevel) {
    return Infinity;
  }
  return def.costs[lv];
};

$.buyMetaUpgrade = function (upgradeId) {
  const def = $.definitions.metaUpgrades && $.definitions.metaUpgrades[upgradeId];
  if (!def || !$.storage) {
    return false;
  }
  if (!$.storage.metaUpgrades) {
    $.storage.metaUpgrades = {};
  }
  const lv = $.storage.metaUpgrades[upgradeId] || 0;
  if (lv >= def.maxLevel) {
    return false;
  }
  const cost = def.costs[lv];
  if (($.storage.stardust || 0) < cost) {
    return false;
  }
  $.storage.stardust -= cost;
  $.storage.metaUpgrades[upgradeId] = lv + 1;
  $.updateStorage();
  return true;
};

$.getTotalMetaInvested = function () {
  if (!$.storage || !$.storage.metaUpgrades || !$.definitions.metaUpgrades) {
    return 0;
  }
  let total = 0;
  const order = $.definitions.metaUpgradeOrder || [];
  for (let i = 0; i < order.length; i++) {
    const id = order[i];
    const def = $.definitions.metaUpgrades[id];
    const lv = $.storage.metaUpgrades[id] || 0;
    if (!def) continue;
    for (let k = 0; k < Math.min(lv, def.costs.length); k++) {
      total += def.costs[k];
    }
  }
  return total;
};

$.refundMetaUpgrades = function () {
  if (!$.storage || !$.storage.metaUpgrades) {
    return 0;
  }
  const refund = $.getTotalMetaInvested();
  if (refund <= 0) {
    return 0;
  }
  const order = $.definitions.metaUpgradeOrder || [];
  for (let i = 0; i < order.length; i++) {
    $.storage.metaUpgrades[order[i]] = 0;
  }
  $.storage.stardust = ($.storage.stardust || 0) + refund;
  $.updateStorage();
  return refund;
};

/*==============================================================================
Codex Milestone Reward Helpers
==============================================================================*/
$.isCodexRewardClaimed = function (rewardId) {
  return !!(
    $.storage &&
    $.storage.codex &&
    Array.isArray($.storage.codex.claimedRewards) &&
    $.storage.codex.claimedRewards.indexOf(rewardId) !== -1
  );
};

$.getEnemyCodexKills = function (type) {
  const saved =
    ($.storage &&
      $.storage.codex &&
      $.storage.codex.enemyKills &&
      $.storage.codex.enemyKills[String(type)]) ||
    0;
  const live =
    ($._runEnemyKills && $._runEnemyKills[String(type)]) || 0;
  return saved + ($.runFinalized ? 0 : live);
};

$.canClaimCodexReward = function (rewardId) {
  if (!$.storage || !$.storage.codex || $.isCodexRewardClaimed(rewardId)) {
    return false;
  }
  if (rewardId.indexOf("enemy_") === 0) {
    const type = parseInt(rewardId.slice(6), 10);
    const ext = $.definitions.enemyExt && $.definitions.enemyExt[type];
    if (!ext) return false;
    return $.getEnemyCodexKills(type) >= (ext.unlockKills || 20);
  }
  if (rewardId.indexOf("boss_") === 0) {
    const bossId = rewardId.slice(5);
    const info = $.definitions.bossCodex && $.definitions.bossCodex[bossId];
    if (!info) return false;
    const kills =
      ($.storage.codex.bossKills && $.storage.codex.bossKills[bossId]) || 0;
    return kills >= (info.unlockKills || 1);
  }
  return false;
};

$.claimCodexReward = function (rewardId) {
  if (!$.canClaimCodexReward(rewardId)) {
    return 0;
  }
  let reward = 0;
  if (rewardId.indexOf("enemy_") === 0) {
    const type = parseInt(rewardId.slice(6), 10);
    const ext = $.definitions.enemyExt && $.definitions.enemyExt[type];
    reward = ext ? ext.rewardStardust || 0 : 0;
  } else if (rewardId.indexOf("boss_") === 0) {
    const bossId = rewardId.slice(5);
    const info = $.definitions.bossCodex && $.definitions.bossCodex[bossId];
    reward = info ? info.rewardStardust || 0 : 0;
  }
  if (!Array.isArray($.storage.codex.claimedRewards)) {
    $.storage.codex.claimedRewards = [];
  }
  $.storage.codex.claimedRewards.push(rewardId);
  $.storage.stardust = ($.storage.stardust || 0) + reward;
  $.updateStorage();
  return reward;
};

$.getClaimableCodexRewards = function () {
  const list = [];
  const exts = $.definitions.enemyExt || [];
  for (let i = 0; i < exts.length; i++) {
    const rid = "enemy_" + i;
    if ($.canClaimCodexReward(rid)) {
      list.push(rid);
    }
  }
  const bossOrder = $.definitions.bossCodex ? Object.keys($.definitions.bossCodex) : [];
  for (let i = 0; i < bossOrder.length; i++) {
    const rid = "boss_" + bossOrder[i];
    if ($.canClaimCodexReward(rid)) {
      list.push(rid);
    }
  }
  return list;
};

$.claimAllCodexRewards = function () {
  const list = $.getClaimableCodexRewards();
  let total = 0;
  for (let i = 0; i < list.length; i++) {
    total += $.claimCodexReward(list[i]);
  }
  return total;
};
