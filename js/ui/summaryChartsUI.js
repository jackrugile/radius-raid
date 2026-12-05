/*==============================================================================
Post-Run Summary & Telemetry Charts Overlay UI
==============================================================================*/
$.ui = $.ui || {};

$.ui.summary = {
  _activeTab: "damage", // "damage" | "timeline"
  _lastResult: { victory: false, earnedStardust: 0 },

  open: function (result) {
    this._activeTab = "damage";
    this._lastResult = result || { victory: false, earnedStardust: 0 };
    this.renderDOM();
  },

  playAgain: function () {
    if ($.audio) $.audio.play("click");
    $.startRun($.selectedMapId);
  },

  /**
   * Continues the cleared run into endless mode (wave 11+).
   */
  continueEndless: function () {
    if ($.audio) $.audio.play("click");
    $.runFinalized = true;
    if ($.waveSystem) {
      $.waveSystem.startEndless();
    }
    $.setState("play");
  },

  changeHero: function () {
    if ($.audio) $.audio.play("click");
    $.setState("hero_select");
  },

  toMenu: function () {
    if ($.audio) $.audio.play("click");
    $.setState("menu");
  },

  switchTab: function (tab) {
    this._activeTab = tab;
    if ($.audio) $.audio.play("click");
    this.renderDOM();
  },

  renderDOM: function () {
    const res = this._lastResult;
    const isWin = !!res.victory;
    const heroDef = $.hero && $.hero.baseDef;
    const heroName = heroDef ? heroDef.name : "先锋号";
    const mapName = $.currentMap ? $.currentMap.name : "深空前哨";
    const relicCount =
      $.runMods && Array.isArray($.runMods.relics) ? $.runMods.relics.length : 0;
    const xpLv = $.xp ? $.xp.level : 1;
    const wave = $.waveSystem
      ? $.waveSystem.wave
      : $.level
      ? $.level.current + 1
      : 1;
    const timeStr = $.util.convertTime(($.elapsed * (1000 / 60)) / 1000);
    const totalStardust = $.storage ? $.storage.stardust || 0 : 0;

    let affixHtml = "";
    const list = $.activeAffixes || [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const isEvo = item.def.category === "evolution";
      affixHtml += `<span class="sum-chip ${isEvo ? "sum-chip-evo" : ""}">${item.def.name}${item.stacks > 1 ? " x" + item.stacks : ""}</span>`;
    }
    if (!affixHtml) {
      affixHtml = `<span class="sum-chip-empty">未获取词条强化</span>`;
    }

    const samples = ($.telemetry && $.telemetry.samples) || [];
    let peakDps = 0;
    for (let i = 0; i < samples.length; i++) {
      if (samples[i].dps > peakDps) peakDps = samples[i].dps;
    }

    const html = `
      <div class="rr-backdrop"></div>
      <div class="rr-panel sum-container">
        <div class="sum-header">
          <div class="sum-title ${isWin ? "win" : "lose"}">${isWin ? "VICTORY · 星域凯旋" : "GAME OVER · 战机损毁"}</div>
          <div class="sum-stardust">本局获得: <b>+${res.earnedStardust} ★ 星尘</b> (累计 ${totalStardust})</div>
        </div>

        <div class="sum-body">
          <div class="sum-left">
            <div class="sum-tabs">
              <button class="rr-btn sum-tab-btn ${this._activeTab === "damage" ? "active" : ""}" data-sum-tab="damage">伤害构成占比</button>
              <button class="rr-btn sum-tab-btn ${this._activeTab === "timeline" ? "active" : ""}" data-sum-tab="timeline">DPS 与敌潮趋势</button>
            </div>
            <div class="sum-chart-box">
              <canvas id="sum-chart-canvas" width="370" height="230"></canvas>
              <div class="sum-chart-note" id="sum-chart-note"></div>
            </div>
          </div>

          <div class="sum-right">
            <div class="sum-stat-grid">
              <div><span>出击战机</span><b>${heroName}</b></div>
              <div><span>出击星域</span><b>${mapName}</b></div>
              <div><span>最终得分</span><b>${$.util.commas($.score)}</b></div>
              <div><span>战机等级</span><b>LV ${xpLv}</b></div>
              <div><span>到达波次</span><b>WAVE ${wave}</b></div>
              <div><span>黑市奇物</span><b>${relicCount} 件</b></div>
              <div><span>击毁敌机</span><b>${$.util.commas($.kills)}</b></div>
              <div><span>存活时长</span><b>${timeStr}</b></div>
              <div><span>总伤害量</span><b>${$.util.commas(Math.round(($.telemetry && $.telemetry.totalDamage) || 0))}</b></div>
              <div><span>峰值秒伤</span><b>${peakDps.toFixed(1)}/s</b></div>
            </div>

            <div class="sum-build-box">
              <div class="sum-build-label">本局构筑词条 (${list.length})</div>
              <div class="sum-build-chips">${affixHtml}</div>
            </div>
          </div>
        </div>

        <div class="sum-footer">
          ${
            res.canEndless
              ? `<button class="rr-btn sum-btn-primary" id="sum-btn-endless">进入无尽模式</button>`
              : ""
          }
          <button class="rr-btn ${
            res.canEndless ? "" : "sum-btn-primary"
          }" id="sum-btn-again">再来一局 [ENTER]</button>
          <button class="rr-btn" id="sum-btn-hero">更换战机</button>
          <button class="rr-btn" id="sum-btn-armory">星尘工坊</button>
          <button class="rr-btn" id="sum-btn-menu">返回菜单 [ESC]</button>
        </div>
      </div>
    `;

    $.ui.overlay.show(html);
    this.bindEvents();
    this.renderCharts();
  },

  bindEvents: function () {
    const root = $.ui.overlay.getElement();
    if (!root) {
      return;
    }

    const tabs = root.querySelectorAll("[data-sum-tab]");
    for (let i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener("click", () => {
        this.switchTab(tabs[i].getAttribute("data-sum-tab"));
      });
    }

    const againBtn = root.querySelector("#sum-btn-again");
    if (againBtn) againBtn.addEventListener("click", () => this.playAgain());
    const endlessBtn = root.querySelector("#sum-btn-endless");
    if (endlessBtn)
      endlessBtn.addEventListener("click", () => this.continueEndless());
    const heroBtn = root.querySelector("#sum-btn-hero");
    if (heroBtn) heroBtn.addEventListener("click", () => this.changeHero());
    const armoryBtn = root.querySelector("#sum-btn-armory");
    if (armoryBtn) {
      armoryBtn.addEventListener("click", () => {
        if ($.audio) $.audio.play("click");
        if ($.ui.armory) $.ui.armory._returnState = "menu";
        $.setState("armory");
      });
    }
    const menuBtn = root.querySelector("#sum-btn-menu");
    if (menuBtn) menuBtn.addEventListener("click", () => this.toMenu());
  },

  renderCharts: function () {
    const canvas = document.getElementById("sum-chart-canvas");
    const note = document.getElementById("sum-chart-note");
    if (!canvas || !$.charts) {
      return;
    }

    if (this._activeTab === "damage") {
      const rows = $.telemetry ? $.telemetry.getDamageBreakdownRows() : [];
      if (rows.length === 0) {
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (note) note.textContent = "本局暂无有效伤害输出记录";
        return;
      }
      $.charts.drawBarChart(canvas, { items: rows.slice(0, 7) });
      if (note) {
        note.textContent = `总计输出 ${Math.round($.telemetry.totalDamage)} 伤害 · 来源 ${rows.length} 项`;
      }
    } else {
      const samples = ($.telemetry && $.telemetry.samples) || [];
      if (samples.length < 2) {
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (note) note.textContent = "需存活超过 10 秒后生成时间趋势折线图";
        return;
      }
      $.charts.drawLineChart(canvas, {
        series: [
          {
            label: "DPS",
            color: "#38d9ff",
            data: samples.map((s) => s.dps),
          },
          {
            label: "EnemyCount",
            color: "#ff5c7c",
            data: samples.map((s) => s.enemyCount),
          },
        ],
      });
      if (note) {
        note.textContent = "蓝线: 每10秒窗口DPS  |  红线: 同屏敌机数量压力";
      }
    }
  },
};
