/*==============================================================================
Run Telemetry & Damage Attribution (For Post-Run Charts)
==============================================================================*/
$.telemetry = {
  SOURCE_META: {
    primary_weapon: { label: "主武器", color: "#38d9ff" },
    active_skill: { label: "主动技能", color: "#a86bff" },
    chain_lightning: { label: "电弧连锁", color: "#00f0ff" },
    explosive_tip: { label: "爆裂弹头", color: "#ff7b38" },
    orbit_blades: { label: "脉冲飞刃", color: "#ffd858" },
    split_bullet: { label: "棱镜分裂", color: "#5cffb0" },
    emp_shockwave: { label: "电磁脉冲", color: "#76a8ff" },
    burn_dot: { label: "灼烧伤害", color: "#ff4848" },
    environment: { label: "环境伤害", color: "#ff9d5c" },
  },

  reset: function () {
    this.damageBySource = {};
    this.totalDamage = 0;
    this.samples = [{ timeSec: 0, dps: 0, enemyCount: 0, level: 1 }];
    this.events = [];
    this._sampleTimer = 0;
    this._windowDamage = 0;
    this._elapsedSec = 0;
  },

  /**
   * Records actual damage dealt to an enemy under its source category.
   */
  recordDamage: function (sourceId, amount) {
    if (!amount || amount <= 0) {
      return;
    }
    const key = sourceId || "primary_weapon";
    this.damageBySource[key] = (this.damageBySource[key] || 0) + amount;
    this.totalDamage += amount;
    this._windowDamage += amount;
  },

  /**
   * Records a notable milestone event (level up, evolution, rare affix) on the timeline.
   */
  recordEvent: function (label, color) {
    this.events.push({
      timeSec: Math.round(this._elapsedSec),
      label: label,
      color: color || "#ffd866",
    });
  },

  /**
   * Samples DPS and enemy pressure every 10 seconds (600 ticks).
   */
  update: function () {
    const dtSec = $.dt / 60;
    this._elapsedSec += dtSec;
    this._sampleTimer += $.dt;

    if (this._sampleTimer >= 600) {
      const windowSec = this._sampleTimer / 60;
      const dps = this._windowDamage / Math.max(1, windowSec);
      this.samples.push({
        timeSec: Math.round(this._elapsedSec),
        dps: Math.round(dps * 10) / 10,
        enemyCount: $.enemies ? $.enemies.length : 0,
        level: $.xp ? $.xp.level : 1,
      });
      this._sampleTimer = 0;
      this._windowDamage = 0;
    }
  },

  /**
   * Flushes a final sample at run end if time elapsed since last sample.
   */
  finalize: function () {
    if (this._sampleTimer >= 60) {
      const windowSec = this._sampleTimer / 60;
      this.samples.push({
        timeSec: Math.round(this._elapsedSec),
        dps: Math.round((this._windowDamage / Math.max(1, windowSec)) * 10) / 10,
        enemyCount: $.enemies ? $.enemies.length : 0,
        level: $.xp ? $.xp.level : 1,
      });
      this._sampleTimer = 0;
      this._windowDamage = 0;
    }
  },

  /**
   * Returns sorted damage source rows ready for $.charts.drawBarChart.
   */
  getDamageBreakdownRows: function () {
    const rows = [];
    const total = Math.max(0.001, this.totalDamage);
    for (let key in this.damageBySource) {
      const val = this.damageBySource[key];
      if (val <= 0) {
        continue;
      }
      const meta = this.SOURCE_META[key] || {
        label: key,
        color: "#9db4c8",
      };
      const pct = ((val / total) * 100).toFixed(1);
      rows.push({
        id: key,
        label: meta.label,
        color: meta.color,
        value: val,
        displayValue: `${Math.round(val)} (${pct}%)`,
      });
    }
    rows.sort((a, b) => b.value - a.value);
    return rows;
  },
};
