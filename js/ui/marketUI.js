/*==============================================================================
Interstellar Black Market Overlay UI (Wave 5 / Every 5 Endless Waves)
==============================================================================*/
$.ui = $.ui || {};

$.ui.market = {
  open: function () {
    if (!$.runMods) {
      $.runMods = { relics: [] };
    }
    if (!Array.isArray($.runMods.relics)) {
      $.runMods.relics = [];
    }
    this.renderDOM();
  },

  close: function () {},

  /**
   * Purchases a relic if it is affordable and not already owned this run.
   */
  buy: function (relicId) {
    const def = $.definitions.blackMarket && $.definitions.blackMarket[relicId];
    if (!def) {
      return false;
    }
    if ($.runMods.relics.indexOf(relicId) !== -1) {
      return false;
    }
    if (!def.canBuy()) {
      if ($.audio) {
        $.audio.play("takingDamage").rate(1.6);
      }
      return false;
    }
    def.apply();
    $.runMods.relics.push(relicId);
    if ($.audio) {
      $.audio.play("levelup");
    }
    if ($.telemetry) {
      $.telemetry.recordEvent("RELIC " + def.enName, "#ff9d5c");
    }
    this.renderDOM();
    return true;
  },

  /**
   * Leaves the market and resumes the next wave.
   */
  leave: function () {
    if ($.audio) {
      $.audio.play("click");
    }
    if ($.waveSystem) {
      $.waveSystem.closeMarket();
    } else {
      $.setState("play");
    }
  },

  renderDOM: function () {
    const order = $.definitions.blackMarketOrder || [];
    const relics = $.definitions.blackMarket || {};
    const owned = $.runMods.relics || [];
    const hero = $.hero;
    const hpText = hero
      ? `${Math.round(hero.life)} / ${Math.round(hero.lifeMax)}`
      : "-";
    const shieldText = hero ? `${Math.round(hero.shield)}` : "-";

    let cardsHtml = "";
    for (let i = 0; i < order.length; i++) {
      const id = order[i];
      const r = relics[id];
      if (!r) {
        continue;
      }
      const isOwned = owned.indexOf(id) !== -1;
      const affordable = r.canBuy();
      cardsHtml += `
        <div class="bm-card ${isOwned ? "owned" : ""} ${
        !isOwned && !affordable ? "disabled" : ""
      }" data-relic-id="${id}">
          <div class="bm-card-head">
            <span class="bm-key">[${i + 1}]</span>
            <span class="bm-name">${r.name}</span>
            <span class="bm-en">${r.enName}</span>
          </div>
          <div class="bm-cost">代价：${r.costText}</div>
          <div class="bm-gain">收益：${r.gainText}</div>
          <div class="bm-tags">适用：${r.tags}</div>
          <button class="rr-btn bm-buy-btn" data-buy-id="${id}" ${
        isOwned || !affordable ? "disabled" : ""
      }>${isOwned ? "已交易" : affordable ? "交易" : "条件不足"}</button>
        </div>
      `;
    }

    const html = `
      <div class="rr-backdrop"></div>
      <div class="rr-panel bm-container">
        <div class="bm-header">
          <div class="bm-title">星际黑市 · BLACK MARKET</div>
          <div class="bm-sub">第 ${$.waveSystem ? $.waveSystem.wave : 5} 波结束 · 贪念与代价并存</div>
          <div class="bm-status">
            <span>生命 ${hpText}</span>
            <span>护盾 ${shieldText}</span>
            <span>积分 ${$.util.commas($.score)}</span>
          </div>
        </div>

        <div class="bm-grid">${cardsHtml}</div>

        <div class="bm-footer">
          <div class="bm-hint">快捷键: [1-6] 交易 · [ENTER/ESC] 离开黑市 · 每件奇物每局限购一次</div>
          <button class="rr-btn bm-leave-btn" id="bm-btn-leave">继续航行 &gt;</button>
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

    const buyBtns = root.querySelectorAll("[data-buy-id]");
    for (let i = 0; i < buyBtns.length; i++) {
      buyBtns[i].addEventListener("click", () => {
        this.buy(buyBtns[i].getAttribute("data-buy-id"));
      });
    }

    const leaveBtn = root.querySelector("#bm-btn-leave");
    if (leaveBtn) {
      leaveBtn.addEventListener("click", () => this.leave());
    }
  },
};
