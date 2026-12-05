/*==============================================================================
Stardust Armory & Settings Overlay UI (Meta Talents + Combat Preferences)
==============================================================================*/
$.ui = $.ui || {};

$.ui.armory = {
  _returnState: "menu",
  _statusMsg: "",

  open: function (returnState) {
    if (returnState) {
      this._returnState = returnState;
    }
    this._statusMsg = "";
    this.renderDOM();
  },

  close: function () {
    this._statusMsg = "";
  },

  goBack: function () {
    if ($.audio) $.audio.play("click");
    $.setState(this._returnState || "menu");
  },

  buyUpgrade: function (id) {
    if ($.buyMetaUpgrade(id)) {
      const def = $.definitions.metaUpgrades[id];
      const lv = $.storage.metaUpgrades[id] || 0;
      this._statusMsg = `已强化「${def ? def.name : id}」至 Lv ${lv}`;
      if ($.audio) $.audio.play("levelup").rate(1.2);
      this.renderDOM();
      return true;
    }
    this._statusMsg = "星尘不足或已达最高等级";
    if ($.audio) $.audio.play("takingDamage").rate(1.6);
    this.renderDOM();
    return false;
  },

  refundAll: function () {
    const refunded = $.refundMetaUpgrades();
    if (refunded > 0) {
      this._statusMsg = `已全额返还 ${refunded} ★ 星尘`;
      if ($.audio) $.audio.play("powerup").rate(1.2);
      this.renderDOM();
      return refunded;
    }
    if ($.audio) $.audio.play("takingDamage").rate(1.4);
    return 0;
  },

  toggleSetting: function (key) {
    if (!$.storage || !$.storage.settings) {
      return;
    }
    if (key === "bgmMuted" && $.audioEngine) {
      $.audioEngine.toggleBgm();
    } else {
      $.storage.settings[key] = !$.storage.settings[key];
      if (key === "autoFireDefault") {
        $.autoFire = !!$.storage.settings.autoFireDefault;
      }
      $.updateStorage();
    }
    if ($.audio) $.audio.play("click");
    this.renderDOM();
  },

  renderDOM: function () {
    const order = $.definitions.metaUpgradeOrder || [];
    const defs = $.definitions.metaUpgrades || {};
    const meta = ($.storage && $.storage.metaUpgrades) || {};
    const settings = ($.storage && $.storage.settings) || {};
    const stardust = $.storage ? $.storage.stardust || 0 : 0;
    const invested = $.getTotalMetaInvested ? $.getTotalMetaInvested() : 0;

    let cardsHtml = "";
    for (let i = 0; i < order.length; i++) {
      const id = order[i];
      const def = defs[id];
      if (!def) continue;
      const lv = meta[id] || 0;
      const maxed = lv >= def.maxLevel;
      const nextCost = maxed ? 0 : def.costs[lv];
      const canBuy = !maxed && stardust >= nextCost;

      let pips = "";
      for (let p = 0; p < def.maxLevel; p++) {
        pips += `<span class="arm-pip ${p < lv ? "filled" : ""}"></span>`;
      }

      cardsHtml += `
        <div class="arm-card ${maxed ? "maxed" : ""}">
          <div class="arm-card-info">
            <div class="arm-card-title">
              <span class="arm-key">[${i + 1}]</span>
              <b>${def.name}</b>
              <span class="arm-en">${def.enName}</span>
            </div>
            <div class="arm-card-desc">${def.unitDesc}</div>
            <div class="arm-card-cur">当前效果: <span>${def.formatValue(lv)}</span></div>
          </div>
          <div class="arm-card-right">
            <div class="arm-pips">${pips}<span class="arm-lv-txt">${lv}/${def.maxLevel}</span></div>
            <button class="rr-btn arm-buy-btn" data-upgrade-id="${id}" ${
        canBuy ? "" : "disabled"
      }>${maxed ? "已满级" : "强化 " + nextCost + " ★"}</button>
          </div>
        </div>
      `;
    }

    const heroOrder = $.definitions.heroOrder || [];
    let unlockedHeroes = 0;
    for (let i = 0; i < heroOrder.length; i++) {
      if ($.isHeroUnlocked(heroOrder[i])) unlockedHeroes++;
    }
    const mapOrder = $.definitions.mapOrder || [];
    let unlockedMaps = 0;
    for (let i = 0; i < mapOrder.length; i++) {
      if ($.isMapUnlocked(mapOrder[i])) unlockedMaps++;
    }

    const html = `
      <div class="rr-backdrop"></div>
      <div class="rr-panel arm-container">
        <div class="arm-header">
          <button class="rr-btn" id="arm-btn-back">&lt; 返回</button>
          <div class="arm-title">星尘工坊 · STARDUST ARMORY</div>
          <div class="arm-header-right">
            <button class="rr-btn arm-refund-btn" id="arm-btn-refund" ${
              invested > 0 ? "" : "disabled"
            }>[R] 全额洗点 (+${invested} ★)</button>
            <div class="arm-stardust">★ 星尘: <span>${stardust}</span></div>
          </div>
        </div>

        <div class="arm-body">
          <div class="arm-talents">${cardsHtml}</div>

          <div class="arm-side">
            <div class="arm-box">
              <div class="arm-box-title">FLEET PROGRESS · 舰队解锁</div>
              <div class="arm-prog-row"><span>矢量战机</span><b>${unlockedHeroes} / ${heroOrder.length}</b></div>
              <div class="arm-prog-row"><span>星域关卡</span><b>${unlockedMaps} / ${mapOrder.length}</b></div>
              <div class="arm-prog-row"><span>总投入星尘</span><b>${invested} ★</b></div>
              <div class="arm-quick-nav">
                <button class="rr-btn" id="arm-btn-hangar">前往机库解锁战机</button>
                <button class="rr-btn" id="arm-btn-codex">前往图鉴领星尘赏金</button>
              </div>
            </div>

            <div class="arm-box">
              <div class="arm-box-title">SYSTEM SETTINGS · 战斗偏好</div>
              <button class="rr-btn arm-set-btn" data-setting="autoFireDefault">
                <span>开局自动射击 [Q]</span><b>${settings.autoFireDefault ? "开启" : "关闭"}</b>
              </button>
              <button class="rr-btn arm-set-btn" data-setting="showOffscreenIndicators">
                <span>边缘高危预警箭头</span><b>${settings.showOffscreenIndicators !== false ? "开启" : "关闭"}</b>
              </button>
              <button class="rr-btn arm-set-btn" data-setting="screenShake">
                <span>屏幕震动反馈</span><b>${settings.screenShake !== false ? "开启" : "关闭"}</b>
              </button>
              <button class="rr-btn arm-set-btn" data-setting="bgmMuted">
                <span>合成器 BGM [B]</span><b>${settings.bgmMuted ? "静音" : "开启"}</b>
              </button>
            </div>

            ${
              this._statusMsg
                ? `<div class="arm-status-msg">${this._statusMsg}</div>`
                : ""
            }
          </div>
        </div>

        <div class="arm-footer">
          <div class="arm-hint">快捷键: [1-5] 强化对应天赋 · [R] 无损洗点 · [ESC] 返回</div>
          <button class="rr-btn sum-btn-primary" id="arm-btn-play">前往出击 · DEPLOY &gt;</button>
        </div>
      </div>
    `;

    $.ui.overlay.show(html);
    this.bindEvents();
  },

  bindEvents: function () {
    const root = $.ui.overlay.getElement();
    if (!root) return;

    const backBtn = root.querySelector("#arm-btn-back");
    if (backBtn) backBtn.addEventListener("click", () => this.goBack());

    const refundBtn = root.querySelector("#arm-btn-refund");
    if (refundBtn) refundBtn.addEventListener("click", () => this.refundAll());

    const buyBtns = root.querySelectorAll("[data-upgrade-id]");
    for (let i = 0; i < buyBtns.length; i++) {
      buyBtns[i].addEventListener("click", () => {
        this.buyUpgrade(buyBtns[i].getAttribute("data-upgrade-id"));
      });
    }

    const setBtns = root.querySelectorAll("[data-setting]");
    for (let i = 0; i < setBtns.length; i++) {
      setBtns[i].addEventListener("click", () => {
        this.toggleSetting(setBtns[i].getAttribute("data-setting"));
      });
    }

    const hangarBtn = root.querySelector("#arm-btn-hangar");
    if (hangarBtn) {
      hangarBtn.addEventListener("click", () => {
        if ($.audio) $.audio.play("click");
        $.setState("hero_select");
      });
    }

    const codexBtn = root.querySelector("#arm-btn-codex");
    if (codexBtn) {
      codexBtn.addEventListener("click", () => {
        if ($.audio) $.audio.play("click");
        if ($.ui.codex) $.ui.codex._returnState = "armory";
        $.setState("codex");
      });
    }

    const playBtn = root.querySelector("#arm-btn-play");
    if (playBtn) {
      playBtn.addEventListener("click", () => {
        if ($.audio) $.audio.play("click");
        $.setState("hero_select");
      });
    }
  },
};
