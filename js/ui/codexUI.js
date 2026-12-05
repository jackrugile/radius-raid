/*==============================================================================
Codex (Enemy Bestiary, Boss Dossiers, Affix Recipes & 5x5 Matrix) Overlay UI
==============================================================================*/
$.ui = $.ui || {};

$.ui.codex = {
  _returnState: "menu",
  _tab: "enemies", // "enemies" | "bosses" | "affixes" | "matrix"
  _selectedEnemy: 0,
  _selectedBoss: "alpha_sentinel",

  open: function (returnState) {
    if (returnState) {
      this._returnState = returnState;
    }
    this.renderDOM();
  },

  close: function () {},

  goBack: function () {
    if ($.audio) $.audio.play("click");
    $.setState(this._returnState || "menu");
  },

  switchTab: function (tab) {
    this._tab = tab;
    if ($.audio) $.audio.play("hover").rate(1.15);
    this.renderDOM();
  },

  selectEnemy: function (typeIdx) {
    this._selectedEnemy = typeIdx;
    if ($.audio) $.audio.play("hover").rate(1.1);
    this.renderDOM();
  },

  selectBoss: function (bossId) {
    this._selectedBoss = bossId;
    if ($.audio) $.audio.play("hover").rate(1.1);
    this.renderDOM();
  },

  claimReward: function (rewardId) {
    const gain = $.claimCodexReward(rewardId);
    if (gain > 0) {
      if ($.audio) $.audio.play("levelup").rate(1.25);
      this.renderDOM();
    } else if ($.audio) {
      $.audio.play("takingDamage").rate(1.5);
    }
    return gain;
  },

  claimAll: function () {
    const gain = $.claimAllCodexRewards();
    if (gain > 0) {
      if ($.audio) $.audio.play("levelup").rate(1.3);
      this.renderDOM();
    }
    return gain;
  },

  getCompletionStats: function () {
    const exts = $.definitions.enemyExt || [];
    const bosses = $.definitions.bosses ? Object.keys($.definitions.bosses) : [];
    const affixOrder = $.definitions.affixOrder || [];
    const affixPicks = ($.storage && $.storage.codex && $.storage.codex.affixPicks) || {};
    const bossKills = ($.storage && $.storage.codex && $.storage.codex.bossKills) || {};

    let done = 0;
    const total = exts.length + bosses.length + affixOrder.length;

    for (let i = 0; i < exts.length; i++) {
      if ($.getEnemyCodexKills(i) > 0) done++;
    }
    for (let i = 0; i < bosses.length; i++) {
      if ((bossKills[bosses[i]] || 0) > 0) done++;
    }
    for (let i = 0; i < affixOrder.length; i++) {
      if ((affixPicks[affixOrder[i]] || 0) > 0) done++;
    }

    return {
      done: done,
      total: Math.max(1, total),
      pct: done / Math.max(1, total),
    };
  },

  renderDOM: function () {
    const stardust = $.storage ? $.storage.stardust || 0 : 0;
    const claimable = $.getClaimableCodexRewards ? $.getClaimableCodexRewards() : [];
    const comp = this.getCompletionStats();

    let claimAllTotal = 0;
    for (let i = 0; i < claimable.length; i++) {
      const id = claimable[i];
      if (id.indexOf("enemy_") === 0) {
        const ext = $.definitions.enemyExt[parseInt(id.slice(6), 10)];
        claimAllTotal += ext ? ext.rewardStardust || 0 : 0;
      } else if (id.indexOf("boss_") === 0) {
        const b = $.definitions.bossCodex && $.definitions.bossCodex[id.slice(5)];
        claimAllTotal += b ? b.rewardStardust || 0 : 0;
      }
    }

    let bodyHtml = "";
    if (this._tab === "enemies") {
      bodyHtml = this.renderEnemiesTab();
    } else if (this._tab === "bosses") {
      bodyHtml = this.renderBossesTab();
    } else if (this._tab === "affixes") {
      bodyHtml = this.renderAffixesTab();
    } else {
      bodyHtml = this.renderMatrixTab();
    }

    const html = `
      <div class="rr-backdrop"></div>
      <div class="rr-panel cdx-container">
        <div class="cdx-header">
          <button class="rr-btn" id="cdx-btn-back">&lt; 返回</button>
          <div class="cdx-title">星穹图鉴 · GALACTIC CODEX</div>
          <div class="cdx-header-right">
            ${
              claimAllTotal > 0
                ? `<button class="rr-btn cdx-claim-all" id="cdx-btn-claimall">一键领奖 +${claimAllTotal} ★</button>`
                : ""
            }
            <div class="arm-stardust">★ 星尘: <span>${stardust}</span></div>
          </div>
        </div>

        <div class="cdx-subbar">
          <div class="cdx-tabs">
            <button class="rr-btn cdx-tab-btn ${this._tab === "enemies" ? "active" : ""}" data-cdx-tab="enemies">敌舰档案 (13)</button>
            <button class="rr-btn cdx-tab-btn ${this._tab === "bosses" ? "active" : ""}" data-cdx-tab="bosses">星域首领 (5)</button>
            <button class="rr-btn cdx-tab-btn ${this._tab === "affixes" ? "active" : ""}" data-cdx-tab="affixes">词条与超武 (29)</button>
            <button class="rr-btn cdx-tab-btn ${this._tab === "matrix" ? "active" : ""}" data-cdx-tab="matrix">战绩矩阵 (5×5)</button>
          </div>
          <div class="cdx-donut-wrap">
            <canvas id="cdx-donut-canvas" width="44" height="44"></canvas>
            <div class="cdx-comp-txt">收集 ${comp.done}/${comp.total}</div>
          </div>
        </div>

        <div class="cdx-body">${bodyHtml}</div>
      </div>
    `;

    $.ui.overlay.show(html);
    this.bindEvents();
    this.renderCanvases(comp);
  },

  renderEnemiesTab: function () {
    const exts = $.definitions.enemyExt || [];
    const selIdx = Math.max(0, Math.min(exts.length - 1, this._selectedEnemy));
    const sel = exts[selIdx];
    const selKills = $.getEnemyCodexKills(selIdx);
    const selUnlock = sel.unlockKills || 20;
    const selRewardId = "enemy_" + selIdx;
    const selClaimed = $.isCodexRewardClaimed(selRewardId);
    const selCanClaim = $.canClaimCodexReward(selRewardId);

    let listHtml = "";
    for (let i = 0; i < exts.length; i++) {
      const e = exts[i];
      const k = $.getEnemyCodexKills(i);
      const rid = "enemy_" + i;
      const canClaim = $.canClaimCodexReward(rid);
      const unlocked = k >= (e.unlockKills || 20);
      listHtml += `
        <button class="cdx-item ${i === selIdx ? "active" : ""} ${
        k === 0 ? "unseen" : ""
      }" data-enemy-type="${i}">
          <canvas class="cdx-mini" id="cdx-e-mini-${i}" width="28" height="28"></canvas>
          <div class="cdx-item-meta">
            <div class="cdx-item-name">${e.id} ${k > 0 ? e.name : "??? 未遭遇"}</div>
            <div class="cdx-item-sub">击杀 ${k} / ${e.unlockKills} ${
        canClaim ? '<span class="cdx-badge-claim">可领赏</span>' : unlocked ? '<span class="cdx-badge-done">已解密</span>' : ""
      }</div>
          </div>
        </button>
      `;
    }

    const elites = $.definitions.eliteAffixes || {};
    const eliteKeys = Object.keys(elites);
    let eliteHtml = "";
    for (let i = 0; i < eliteKeys.length; i++) {
      const afx = elites[eliteKeys[i]];
      eliteHtml += `<span class="cdx-elite-chip" style="border-color: hsla(${afx.hue}, 100%, 60%, 0.6)">精英词缀 · ${afx.name} (${afx.enName})</span>`;
    }

    const pct = Math.min(100, Math.round((selKills / Math.max(1, selUnlock)) * 100));
    const seen = selKills > 0;
    const decoded = selKills >= selUnlock;

    return `
      <div class="cdx-split">
        <div class="cdx-list">${listHtml}</div>
        <div class="cdx-detail">
          <div class="cdx-detail-top">
            <canvas class="cdx-preview" id="cdx-enemy-preview" width="84" height="84"></canvas>
            <div class="cdx-detail-head">
              <div class="cdx-detail-title">${sel.id} · ${seen ? sel.name : "未知目标"} <span class="ms-en">${seen ? sel.enName : "UNKNOWN"}</span></div>
              <div class="cdx-prog-bar"><div style="width: ${pct}%"></div></div>
              <div class="cdx-prog-meta">
                <span>研究进度：${selKills} / ${selUnlock} 击杀</span>
                ${
                  selClaimed
                    ? `<span class="cdx-claimed-txt">已领取 +${sel.rewardStardust} ★</span>`
                    : `<button class="rr-btn cdx-claim-btn" data-claim-id="${selRewardId}" ${
                        selCanClaim ? "" : "disabled"
                      }>领取研究奖金 +${sel.rewardStardust} ★</button>`
                }
              </div>
            </div>
          </div>

          <div class="cdx-stat-grid">
            <div><span>基础生命</span><b>${seen ? sel.hp : "?"}</b></div>
            <div><span>移动速度</span><b>${seen ? sel.speed : "?"}</b></div>
            <div><span>碰撞伤害</span><b>${seen ? sel.contactDamage : "?"}</b></div>
            <div><span>经验掉落</span><b>${seen ? sel.xpDesc : "?"}</b></div>
            <div><span>基础积分</span><b>${seen ? sel.value : "?"}</b></div>
            <div><span>特殊属性</span><b>${seen ? (sel.ghost ? "相位穿墙" : "受阻滑行") : "?"}</b></div>
          </div>

          <div class="cdx-dossier-box">
            <div class="cdx-dossier-label">行为特征</div>
            <div class="cdx-dossier-text">${seen ? sel.behavior : "击杀至少 1 只该敌舰后解锁行为档案。"}</div>
            <div class="cdx-dossier-label">战术克制建议</div>
            <div class="cdx-dossier-text">${decoded ? sel.counterTip : `累计击杀 ${selUnlock} 只后解锁深度克制建议与星尘奖金。`}</div>
          </div>

          <div class="cdx-elite-row">${eliteHtml}</div>
        </div>
      </div>
    `;
  },

  renderBossesTab: function () {
    const order = ["alpha_sentinel", "crag_titan", "event_horizon", "cyber_weaver", "helios_prime"];
    const defs = $.definitions.bosses || {};
    const dossiers = $.definitions.bossCodex || {};
    const bossKills = ($.storage && $.storage.codex && $.storage.codex.bossKills) || {};
    const selId = defs[this._selectedBoss] ? this._selectedBoss : order[0];
    const bDef = defs[selId];
    const dossier = dossiers[selId] || {};
    const kills = bossKills[selId] || 0;
    const rewardId = "boss_" + selId;
    const claimed = $.isCodexRewardClaimed(rewardId);
    const canClaim = $.canClaimCodexReward(rewardId);

    let listHtml = "";
    for (let i = 0; i < order.length; i++) {
      const id = order[i];
      const b = defs[id];
      if (!b) continue;
      const k = bossKills[id] || 0;
      const canC = $.canClaimCodexReward("boss_" + id);
      listHtml += `
        <button class="cdx-item ${id === selId ? "active" : ""} ${
        k === 0 ? "unseen" : ""
      }" data-boss-id="${id}">
          <canvas class="cdx-mini" id="cdx-b-mini-${id}" width="28" height="28"></canvas>
          <div class="cdx-item-meta">
            <div class="cdx-item-name">${k > 0 ? b.name : "??? 首领档案"}</div>
            <div class="cdx-item-sub">击破 ${k} 次 ${
        canC ? '<span class="cdx-badge-claim">可领赏</span>' : k > 0 ? '<span class="cdx-badge-done">已讨伐</span>' : ""
      }</div>
          </div>
        </button>
      `;
    }

    return `
      <div class="cdx-split">
        <div class="cdx-list">${listHtml}</div>
        <div class="cdx-detail">
          <div class="cdx-detail-top">
            <canvas class="cdx-preview" id="cdx-boss-preview" width="84" height="84"></canvas>
            <div class="cdx-detail-head">
              <div class="cdx-detail-title">${bDef.name} <span class="ms-en">${bDef.enName}</span></div>
              <div class="cdx-boss-sub">${bDef.desc}</div>
              <div class="cdx-prog-meta">
                <span>累计讨伐：${kills} 次</span>
                ${
                  claimed
                    ? `<span class="cdx-claimed-txt">已领取首杀赏金 +${dossier.rewardStardust || 50} ★</span>`
                    : `<button class="rr-btn cdx-claim-btn" data-claim-id="${rewardId}" ${
                        canClaim ? "" : "disabled"
                      }>领取首杀赏金 +${dossier.rewardStardust || 50} ★</button>`
                }
              </div>
            </div>
          </div>

          <div class="cdx-stat-grid">
            <div><span>基础生命</span><b>${bDef.life}</b></div>
            <div><span>碰撞半径</span><b>${bDef.radius} px</b></div>
            <div><span>移动速度</span><b>${bDef.speed}</b></div>
            <div><span>碰撞伤害</span><b>${bDef.contactDamage}</b></div>
            <div><span>讨伐积分</span><b>${bDef.value}</b></div>
            <div><span>驻守星域</span><b>${($.definitions.maps && $.definitions.maps[dossier.mapId] ? $.definitions.maps[dossier.mapId].name : "-")}</b></div>
          </div>

          <div class="cdx-dossier-box">
            <div class="cdx-dossier-label">Phase 1 · 常规阶段情报</div>
            <div class="cdx-dossier-text">${dossier.p1Tip || "-"}</div>
            <div class="cdx-dossier-label">Phase 2 · 狂暴阶段（&lt;50% HP）反制策略</div>
            <div class="cdx-dossier-text">${kills > 0 ? dossier.p2Tip || "-" : "至少击败该 Boss 1 次以完整记录狂暴阶段弱点。"}</div>
          </div>
        </div>
      </div>
    `;
  },

  renderAffixesTab: function () {
    const order = $.definitions.affixOrder || [];
    const affixes = $.definitions.affixes || {};
    const picks = ($.storage && $.storage.codex && $.storage.codex.affixPicks) || {};

    let evoHtml = "";
    let normalHtml = "";

    for (let i = 0; i < order.length; i++) {
      const def = affixes[order[i]];
      if (!def) continue;
      const count = picks[def.id] || 0;
      if (def.category === "evolution" && def.requires) {
        const prim = affixes[def.requires.primaryId];
        const cat = affixes[def.requires.catalystId];
        evoHtml += `
          <div class="cdx-evo-card ${count > 0 ? "found" : ""}">
            <div class="cdx-evo-title">★ ${def.name} <span class="cdx-pick-cnt">合成 ${count} 次</span></div>
            <div class="cdx-evo-recipe">${prim ? prim.name : "?"}(Lv${prim ? prim.maxStacks : "?"}) + ${cat ? cat.name : "?"}</div>
            <div class="cdx-evo-desc">${def.desc}</div>
          </div>
        `;
      } else {
        normalHtml += `
          <div class="cdx-affix-card">
            <div class="cdx-affix-head">
              <span class="cdx-rarity r-${def.rarity}">${def.rarity.toUpperCase()}</span>
              <b>${def.name}</b>
              <span class="cdx-pick-cnt">选用 ${count} 次</span>
            </div>
            <div class="cdx-affix-desc">${def.desc}</div>
          </div>
        `;
      }
    }

    return `
      <div class="cdx-affix-wrap">
        <div class="cdx-section-label">7 大超武进化合成公式（主词条满级 + 催化词条解锁）</div>
        <div class="cdx-evo-grid">${evoHtml}</div>
        <div class="cdx-section-label">全部构筑词条档案</div>
        <div class="cdx-affix-grid">${normalHtml}</div>
      </div>
    `;
  },

  renderMatrixTab: function () {
    const heroes = $.definitions.heroOrder || [];
    const heroDefs = $.definitions.heroes || {};
    const maps = $.definitions.mapOrder || [];
    const mapDefs = $.definitions.maps || {};
    const records = ($.storage && $.storage.records) || {};

    let headCols = `<th>战机 \\ 星域</th>`;
    for (let m = 0; m < maps.length; m++) {
      const md = mapDefs[maps[m]];
      headCols += `<th>${md ? md.name : maps[m]}</th>`;
    }

    let rowsHtml = "";
    for (let h = 0; h < heroes.length; h++) {
      const hid = heroes[h];
      const hd = heroDefs[hid];
      let cells = `<td class="cdx-mtx-hero">${hd ? hd.name : hid}</td>`;
      for (let m = 0; m < maps.length; m++) {
        const rec = records[maps[m]] || {};
        const clearedByHero = !!(rec.heroes && rec.heroes[hid]);
        cells += `<td class="${clearedByHero ? "cdx-mtx-win" : "cdx-mtx-none"}">${
          clearedByHero ? "★ 通关" : "—"
        }</td>`;
      }
      rowsHtml += `<tr>${cells}</tr>`;
    }

    let bestRow = `<td class="cdx-mtx-hero">星域最高纪录</td>`;
    for (let m = 0; m < maps.length; m++) {
      const rec = records[maps[m]] || {};
      bestRow += `<td class="cdx-mtx-best">${rec.bestWave ? "W" + rec.bestWave : "-"}<br>${
        rec.bestScore ? $.util.commas(rec.bestScore) : "-"
      }</td>`;
    }

    return `
      <div class="cdx-matrix-wrap">
        <table class="cdx-matrix-table">
          <thead><tr>${headCols}</tr></thead>
          <tbody>
            ${rowsHtml}
            <tr class="cdx-mtx-summary">${bestRow}</tr>
          </tbody>
        </table>

        <div class="cdx-history-box">
          <div class="cdx-section-label">最近出击得分对比（Run History）</div>
          <canvas id="cdx-history-canvas" width="710" height="150"></canvas>
        </div>
      </div>
    `;
  },

  bindEvents: function () {
    const root = $.ui.overlay.getElement();
    if (!root) return;

    const backBtn = root.querySelector("#cdx-btn-back");
    if (backBtn) backBtn.addEventListener("click", () => this.goBack());

    const claimAllBtn = root.querySelector("#cdx-btn-claimall");
    if (claimAllBtn) claimAllBtn.addEventListener("click", () => this.claimAll());

    const tabs = root.querySelectorAll("[data-cdx-tab]");
    for (let i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener("click", () => {
        this.switchTab(tabs[i].getAttribute("data-cdx-tab"));
      });
    }

    const eItems = root.querySelectorAll("[data-enemy-type]");
    for (let i = 0; i < eItems.length; i++) {
      eItems[i].addEventListener("click", () => {
        this.selectEnemy(parseInt(eItems[i].getAttribute("data-enemy-type"), 10));
      });
    }

    const bItems = root.querySelectorAll("[data-boss-id]");
    for (let i = 0; i < bItems.length; i++) {
      bItems[i].addEventListener("click", () => {
        this.selectBoss(bItems[i].getAttribute("data-boss-id"));
      });
    }

    const claimBtns = root.querySelectorAll("[data-claim-id]");
    for (let i = 0; i < claimBtns.length; i++) {
      claimBtns[i].addEventListener("click", () => {
        this.claimReward(claimBtns[i].getAttribute("data-claim-id"));
      });
    }
  },

  renderCanvases: function (comp) {
    const donut = document.getElementById("cdx-donut-canvas");
    if (donut && $.charts && $.charts.drawDonut) {
      $.charts.drawDonut(donut, { pct: comp.pct, color: "#38d9ff" });
    }

    if (this._tab === "enemies") {
      const exts = $.definitions.enemyExt || [];
      for (let i = 0; i < exts.length; i++) {
        const mc = document.getElementById("cdx-e-mini-" + i);
        if (mc) {
          this.drawEnemyIcon(mc, i, $.getEnemyCodexKills(i) > 0);
        }
      }
      const prev = document.getElementById("cdx-enemy-preview");
      if (prev) {
        this.drawEnemyIcon(prev, this._selectedEnemy, $.getEnemyCodexKills(this._selectedEnemy) > 0, true);
      }
    } else if (this._tab === "bosses") {
      const order = ["alpha_sentinel", "crag_titan", "event_horizon", "cyber_weaver", "helios_prime"];
      const defs = $.definitions.bosses || {};
      const bossKills = ($.storage && $.storage.codex && $.storage.codex.bossKills) || {};
      for (let i = 0; i < order.length; i++) {
        const mc = document.getElementById("cdx-b-mini-" + order[i]);
        if (mc && defs[order[i]]) {
          this.drawBossIcon(mc, defs[order[i]], (bossKills[order[i]] || 0) > 0);
        }
      }
      const prev = document.getElementById("cdx-boss-preview");
      if (prev && defs[this._selectedBoss]) {
        this.drawBossIcon(prev, defs[this._selectedBoss], true, true);
      }
    } else if (this._tab === "matrix") {
      const histCanvas = document.getElementById("cdx-history-canvas");
      const history = ($.storage && $.storage.runHistory) || [];
      if (histCanvas && $.charts) {
        if (history.length === 0) {
          const ctx = histCanvas.getContext("2d");
          ctx.clearRect(0, 0, histCanvas.width, histCanvas.height);
          ctx.fillStyle = "rgba(255,255,255,0.45)";
          ctx.font = "12px 'Courier New', monospace";
          ctx.textAlign = "center";
          ctx.fillText("尚无完局记录，完成一次出击后将在此显示历史柱状图", histCanvas.width / 2, histCanvas.height / 2);
        } else {
          const items = history.slice(0, 6).map((h, idx) => ({
            label: `#${idx + 1} W${h.wave} ${h.victory ? "★" : ""}`,
            value: h.score || 0,
            color: h.victory ? "#5cffb0" : "#38d9ff",
          }));
          $.charts.drawBarChart(histCanvas, { items: items });
        }
      }
    }
  },

  drawEnemyIcon: function (canvas, typeIdx, seen, large) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const ext = ($.definitions.enemyExt || [])[typeIdx] || { hue: 180, radius: 15 };
    const cx = w / 2;
    const cy = h / 2;
    const r = large ? Math.min(28, Math.max(12, ext.radius * 0.48)) : Math.min(10, Math.max(5, ext.radius * 0.2));
    const hue = seen ? ext.hue : 210;
    const sat = seen ? 100 : 15;
    const lit = seen ? 60 : 35;

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${hue}, ${sat}%, ${lit}%, 0.18)`;
    ctx.fill();
    ctx.lineWidth = large ? 2 : 1.5;
    ctx.strokeStyle = `hsla(${hue}, ${sat}%, ${lit}%, ${seen ? 0.95 : 0.45})`;
    ctx.stroke();

    if (ext.ghost && seen) {
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  },

  drawBossIcon: function (canvas, def, seen, large) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const r = large ? 26 : 9;
    const sides =
      def.id === "crag_titan" ? 8 : def.id === "cyber_weaver" ? 4 : def.id === "helios_prime" ? 12 : 6;
    ctx.beginPath();
    for (let s = 0; s < sides; s++) {
      const a = (s * Math.PI * 2) / sides;
      const rr = def.id === "helios_prime" && s % 2 === 1 ? r * 0.65 : r;
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = `hsla(${def.hue}, 100%, 45%, ${seen ? 0.28 : 0.12})`;
    ctx.fill();
    ctx.lineWidth = large ? 2 : 1.5;
    ctx.strokeStyle = `hsla(${def.hue}, 100%, 65%, ${seen ? 0.95 : 0.4})`;
    ctx.stroke();
  },
};
