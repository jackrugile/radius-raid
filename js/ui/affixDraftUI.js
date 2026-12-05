/*==============================================================================
Affix Draft (3-Pick Roguelike Upgrade) Overlay UI
==============================================================================*/
$.ui = $.ui || {};

$.ui.affixDraft = {
  _showBuild: false,

  RARITY_META: {
    common: { label: "COMMON · 普通", color: "#b8cde0" },
    rare: { label: "RARE · 稀有", color: "#38b6ff" },
    epic: { label: "EPIC · 史诗", color: "#c06bff" },
    legendary: { label: "LEGENDARY · 传说", color: "#ffb838" },
    cursed: { label: "CURSED · 禁忌", color: "#ff4c65" },
    evolution: { label: "★ EVOLUTION · 超武进化", color: "#ffe46b" },
  },

  CATEGORY_LABELS: {
    weapon: "武器演化",
    survival: "核心生存",
    synergy: "联动增幅",
    cursed: "双刃契约",
    signature: "英雄专属",
    evolution: "终极进化",
  },

  open: function () {
    this._showBuild = false;
    $.affixEngine.rollOptions(3);
    if ($.audio) {
      $.audio.play("levelup");
    }
    this.renderDOM();
  },

  chooseSlot: function (slotIndex) {
    if (this._showBuild) {
      return;
    }
    const opts = $.affixEngine.currentOptions || [];
    const chosen = opts[slotIndex];
    if (!chosen) {
      return;
    }

    $.affixEngine.pickAffix(chosen.id);
    if ($.audio) {
      $.audio.play("powerup").rate(1.2);
    }

    if ($.pendingDrafts > 0) {
      $.pendingDrafts--;
      $.affixEngine.rollOptions(3);
      this.renderDOM();
    } else {
      $.setState("play");
    }
  },

  handleReroll: function () {
    if ($.affixEngine.rerollsLeft <= 0) {
      return;
    }
    $.affixEngine.reroll();
    if ($.audio) {
      $.audio.play("click").rate(1.2);
    }
    this.renderDOM();
  },

  handleBanish: function (slotIndex) {
    if ($.affixEngine.banishSlot(slotIndex)) {
      if ($.audio) {
        $.audio.play("click").rate(0.8);
      }
      this.renderDOM();
    }
  },

  toggleBuildView: function () {
    this._showBuild = !this._showBuild;
    if ($.audio) {
      $.audio.play("click");
    }
    this.renderDOM();
  },

  renderDOM: function () {
    const lv = $.xp ? $.xp.level : 2;
    const opts = $.affixEngine.currentOptions || [];
    const rerolls = $.affixEngine.rerollsLeft;
    const banishes = $.affixEngine.banishesLeft;

    let bodyHtml = "";
    if (!this._showBuild) {
      let cardsHtml = "";
      for (let i = 0; i < opts.length; i++) {
        const def = opts[i];
        const rMeta = this.RARITY_META[def.rarity] || this.RARITY_META.common;
        const curStacks = $.affixEngine.getStacks(def.id);
        const stackText =
          curStacks > 0
            ? `层数: ${curStacks} -> ${curStacks + 1}/${def.maxStacks}`
            : `新获得 (上限 ${def.maxStacks})`;
        const catText = this.CATEGORY_LABELS[def.category] || "强化";
        const isEvo = def.category === "evolution";

        cardsHtml += `
          <div class="ad-card ${isEvo ? "ad-evo" : ""}" style="--rarity-color: ${rMeta.color}" data-slot="${i}">
            <div class="ad-card-top">
              <span class="ad-rarity" style="color: ${rMeta.color}">${rMeta.label}</span>
              <span class="ad-cat">${catText}</span>
            </div>
            <div class="ad-card-name">${def.name}</div>
            <div class="ad-stack">${stackText}</div>
            <div class="ad-desc">${def.desc}</div>
            ${def.synergyHint ? `<div class="ad-synergy">协同: ${def.synergyHint}</div>` : ""}
            <div class="ad-card-actions">
              <button class="rr-btn ad-pick-btn" data-pick="${i}">[按 ${i + 1}] 选择</button>
              ${
                banishes > 0
                  ? `<button class="rr-btn ad-banish-btn" data-banish="${i}" title="屏蔽此词条本局不再出现">屏蔽</button>`
                  : ""
              }
            </div>
          </div>
        `;
      }

      if (opts.length === 0) {
        cardsHtml = `
          <div class="ad-empty">
            <p>所有词条已全部拉满！点击下方继续战斗。</p>
            <button class="rr-btn" id="ad-btn-continue">继续战斗</button>
          </div>
        `;
      }
      bodyHtml = `<div class="ad-cards-grid">${cardsHtml}</div>`;
    } else {
      const owned = $.activeAffixes || [];
      let ownedHtml = "";
      for (let i = 0; i < owned.length; i++) {
        const item = owned[i];
        const rMeta =
          this.RARITY_META[item.def.rarity] || this.RARITY_META.common;
        ownedHtml += `
          <div class="ad-build-item" style="border-left-color: ${rMeta.color}">
            <b>${item.def.name}</b> <span>Lv.${item.stacks}/${item.def.maxStacks}</span>
            <div class="ad-build-desc">${item.def.desc}</div>
          </div>
        `;
      }
      if (!ownedHtml) {
        ownedHtml = `<div class="ad-build-empty">尚未选择任何词条</div>`;
      }
      const h = $.hero;
      const firePerSec = h ? (60 / h.weapon.fireRateTickMax).toFixed(1) : "-";
      bodyHtml = `
        <div class="ad-build-view">
          <div class="ad-build-stats">
            <span>生命: <b>${Math.round(h.life)}/${h.lifeMax}</b></span>
            <span>护盾: <b>${Math.round(h.shield)}/${h.shieldMax}</b></span>
            <span>攻击: <b>${h.weapon.bullet.damage.toFixed(2)}</b></span>
            <span>射速: <b>${firePerSec}/s</b></span>
            <span>弹道: <b>${h.weapon.count}</b></span>
            <span>穿透: <b>${h.weapon.bullet.piercing}</b></span>
            <span>弹射: <b>${h.weapon.bullet.bounces}</b></span>
            <span>移速: <b>${h.vmax.toFixed(1)}</b></span>
          </div>
          <div class="ad-build-grid">${ownedHtml}</div>
        </div>
      `;
    }

    const html = `
      <div class="rr-backdrop"></div>
      <div class="rr-panel ad-container">
        <div class="ad-header">
          <div>
            <div class="ad-title">LEVEL UP! 战术进化选择</div>
            <div class="ad-sub">战机等级提升至 <b>LV ${lv}</b>${$.pendingDrafts > 0 ? ` (还有 ${$.pendingDrafts} 次待选)` : ""}</div>
          </div>
          <div class="ad-header-meta">剩余屏蔽: <b>${banishes}</b></div>
        </div>

        ${bodyHtml}

        <div class="ad-footer">
          <button class="rr-btn ad-tool-btn" id="ad-btn-reroll" ${rerolls <= 0 || this._showBuild ? "disabled" : ""}>
            [R] 刷新词条 (剩 ${rerolls} 次)
          </button>
          <button class="rr-btn ad-tool-btn" id="ad-btn-build">
            [TAB] ${this._showBuild ? "返回三选一" : `查看当前构筑 (${($.activeAffixes || []).length})`}
          </button>
        </div>
      </div>
    `;

    $.ui.overlay.show(html);
    this.bindEvents();
  },

  bindEvents: function () {
    const root = $.ui.overlay.getElement();
    if (!root) {
      return;
    }

    const pickBtns = root.querySelectorAll("[data-pick]");
    for (let i = 0; i < pickBtns.length; i++) {
      pickBtns[i].addEventListener("click", () => {
        this.chooseSlot(Number(pickBtns[i].getAttribute("data-pick")));
      });
    }

    const banishBtns = root.querySelectorAll("[data-banish]");
    for (let i = 0; i < banishBtns.length; i++) {
      banishBtns[i].addEventListener("click", (e) => {
        e.stopPropagation();
        this.handleBanish(Number(banishBtns[i].getAttribute("data-banish")));
      });
    }

    const rerollBtn = root.querySelector("#ad-btn-reroll");
    if (rerollBtn) {
      rerollBtn.addEventListener("click", () => this.handleReroll());
    }

    const buildBtn = root.querySelector("#ad-btn-build");
    if (buildBtn) {
      buildBtn.addEventListener("click", () => this.toggleBuildView());
    }

    const contBtn = root.querySelector("#ad-btn-continue");
    if (contBtn) {
      contBtn.addEventListener("click", () => $.setState("play"));
    }
  },
};
