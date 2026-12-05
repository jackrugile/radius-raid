/*==============================================================================
Hero Selection Overlay UI
==============================================================================*/
$.ui = $.ui || {};

$.ui.heroSelect = {
  _rafId: null,
  _previewTick: 0,
  _previewBullets: [],
  _selectedId: "vanguard",

  /**
   * Opens the Hero Selection screen in #ui-overlay and starts live preview.
   */
  open: function () {
    const order = $.definitions.heroOrder || ["vanguard"];
    const savedId = $.storage && $.storage.lastSelectedHero;
    this._selectedId =
      savedId && $.definitions.heroes[savedId] ? savedId : order[0];
    this._previewBullets = [];
    this._previewTick = 0;

    this.renderDOM();
    this.startPreviewLoop();
  },

  /**
   * Stops the live hero preview animation loop cleanly.
   */
  close: function () {
    if (this._rafId !== null) {
      window.cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this._previewBullets = [];
  },

  selectHero: function (heroId) {
    if (!$.definitions.heroes || !$.definitions.heroes[heroId]) {
      return;
    }
    this._selectedId = heroId;
    this._previewBullets = [];
    if ($.audio) {
      $.audio.play("hover").rate(1.1);
    }
    this.renderDOM();
  },

  deploy: function () {
    if (!$.isHeroUnlocked(this._selectedId)) {
      if ($.audio) {
        $.audio.play("takingDamage").rate(1.6);
      }
      return;
    }
    if ($.storage) {
      $.storage.lastSelectedHero = this._selectedId;
      $.updateStorage();
    }
    $.selectedHeroId = this._selectedId;
    this.close();
    if ($.audio) {
      $.audio.play("click");
    }
    $.setState("map_select");
  },

  buy: function (heroId) {
    if ($.buyHero(heroId)) {
      if ($.audio) {
        $.audio.play("levelup");
      }
      this.renderDOM();
    } else if ($.audio) {
      $.audio.play("takingDamage").rate(1.6);
    }
  },

  renderDOM: function () {
    const heroes = $.definitions.heroes;
    const order = $.definitions.heroOrder;
    const activeHero = heroes[this._selectedId];
    const theme = activeHero.colorTheme;
    const themeColor = `hsl(${theme.hue}, ${theme.saturation}%, ${theme.lightness}%)`;
    const stardust = $.storage ? $.storage.stardust || 0 : 0;
    const autoFireOn = !!$.autoFire;
    const touchMode =
      $.touchInput && $.touchInput.mode === "dual" ? "双摇杆" : "自动索敌";

    let listHtml = "";
    for (let i = 0; i < order.length; i++) {
      const id = order[i];
      const h = heroes[id];
      const isSelected = id === this._selectedId;
      const isUnlocked = $.isHeroUnlocked ? $.isHeroUnlocked(id) : true;
      const hColor = `hsl(${h.colorTheme.hue}, ${h.colorTheme.saturation}%, ${h.colorTheme.lightness}%)`;
      listHtml += `
        <button class="hs-card ${isSelected ? "active" : ""} ${
        isUnlocked ? "" : "locked"
      }" data-hero-id="${id}" style="--hero-accent: ${hColor}">
          <canvas class="hs-mini-icon" id="hs-icon-${id}" width="32" height="32"></canvas>
          <div class="hs-card-meta">
            <div class="hs-card-title">[${i + 1}] ${h.name} <span class="hs-en">${h.enName}</span></div>
            <div class="hs-card-role">${h.role}</div>
            <div class="hs-card-unlock">${isUnlocked ? "已解锁 · READY" : h.unlockHint}</div>
          </div>
        </button>
      `;
    }

    const activeUnlocked = $.isHeroUnlocked ? $.isHeroUnlocked(this._selectedId) : true;
    const lockBannerHtml = activeUnlocked
      ? ""
      : `<div class="hs-lock-hint">解锁条件：${activeHero.unlockHint}</div>`;
    const footerActions = activeUnlocked
      ? `<button class="rr-btn hs-deploy-btn" id="hs-btn-deploy">开始出击 · DEPLOY &gt;</button>`
      : `<button class="rr-btn ms-buy-btn" id="hs-btn-buy" ${
          stardust >= (activeHero.unlockCost || 0) ? "" : "disabled"
        }>支付 ${activeHero.unlockCost} ★ 解锁</button>`;

    const firePerSec = (60 / activeHero.weapon.fireRateTickMax).toFixed(1);
    const critPct = Math.round((activeHero.weapon.critChance || 0) * 100);

    const html = `
      <div class="rr-backdrop"></div>
      <div class="rr-panel hs-container" style="--hero-accent: ${themeColor}">
        <div class="hs-header">
          <button class="rr-btn hs-back-btn" id="hs-btn-back">&lt; 菜单</button>
          <div class="hs-title">矢量机库 · HANGAR</div>
          <div class="hs-header-right">
            <button class="rr-btn hs-toggle-btn" id="hs-btn-armory">工坊</button>
            <button class="rr-btn hs-toggle-btn" id="hs-btn-codex">图鉴</button>
            <button class="rr-btn hs-toggle-btn" id="hs-btn-autofire">[Q] 射击:${autoFireOn ? "开" : "关"}</button>
            <button class="rr-btn hs-toggle-btn" id="hs-btn-touch">${touchMode}</button>
            <div class="hs-stardust">★ <span>${stardust}</span></div>
          </div>
        </div>

        <div class="hs-body">
          <div class="hs-list">${listHtml}</div>

          <div class="hs-detail">
            <div class="hs-visual-row">
              <div class="hs-preview-box">
                <div class="hs-box-label">LIVE PREVIEW · 实机演示</div>
                <canvas id="hs-preview-canvas" width="230" height="126"></canvas>
              </div>
              <div class="hs-radar-box">
                <div class="hs-box-label">CAPABILITY RADAR · 六维能力</div>
                <canvas id="hs-radar-canvas" width="210" height="130"></canvas>
              </div>
            </div>

            <div class="hs-hero-headline">
              <span class="hs-hero-name" style="color: ${themeColor}">${activeHero.name}</span>
              <span class="hs-hero-en">${activeHero.enName} · ${activeHero.role}</span>
            </div>
            <div class="hs-desc">${activeHero.desc}</div>

            <div class="hs-stats-strip">
              <div class="hs-stat"><span>生命</span><b>${activeHero.stats.lifeMax}</b></div>
              <div class="hs-stat"><span>护盾</span><b>${activeHero.stats.shieldMax}</b></div>
              <div class="hs-stat"><span>移速</span><b>${activeHero.stats.vmax}</b></div>
              <div class="hs-stat"><span>射速</span><b>${firePerSec}/s</b></div>
              <div class="hs-stat"><span>暴击</span><b>${critPct}%</b></div>
            </div>

            <div class="hs-abilities">
              <div class="hs-ability-card">
                <div class="hs-ab-head">主武器 · ${activeHero.weapon.name}</div>
                <div class="hs-ab-body">${activeHero.weapon.desc}</div>
              </div>
              <div class="hs-ability-card">
                <div class="hs-ab-head">主动技能 [右键 / SPACE] · ${activeHero.skill.name} (${(activeHero.skill.cooldown / 60).toFixed(0)}s)</div>
                <div class="hs-ab-body">${activeHero.skill.desc}</div>
              </div>
              <div class="hs-ability-card">
                <div class="hs-ab-head">被动天赋 · ${activeHero.passive.name}</div>
                <div class="hs-ab-body">${activeHero.passive.desc}</div>
              </div>
            </div>
            ${lockBannerHtml}

            <div class="hs-footer">
              <div class="hs-hint">快捷键: [1-5] 切换 · [ENTER] 出击 · [ESC] 返回</div>
              <div class="hs-footer-actions">${footerActions}</div>
            </div>
          </div>
        </div>
      </div>
    `;

    $.ui.overlay.show(html);
    this.bindEvents();
    this.renderStaticCanvases();
  },

  bindEvents: function () {
    const root = $.ui.overlay.getElement();
    if (!root) {
      return;
    }

    const cards = root.querySelectorAll(".hs-card");
    for (let i = 0; i < cards.length; i++) {
      cards[i].addEventListener("click", () => {
        this.selectHero(cards[i].getAttribute("data-hero-id"));
      });
    }

    const backBtn = root.querySelector("#hs-btn-back");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        if ($.audio) $.audio.play("click");
        this.close();
        $.setState("menu");
      });
    }

    const deployBtn = root.querySelector("#hs-btn-deploy");
    if (deployBtn) {
      deployBtn.addEventListener("click", () => {
        if ($.audio) $.audio.play("click");
        this.deploy();
      });
    }

    const buyBtn = root.querySelector("#hs-btn-buy");
    if (buyBtn) {
      buyBtn.addEventListener("click", () => this.buy(this._selectedId));
    }

    const armoryBtn = root.querySelector("#hs-btn-armory");
    if (armoryBtn) {
      armoryBtn.addEventListener("click", () => {
        if ($.audio) $.audio.play("click");
        this.close();
        if ($.ui.armory) $.ui.armory._returnState = "hero_select";
        $.setState("armory");
      });
    }

    const codexBtn = root.querySelector("#hs-btn-codex");
    if (codexBtn) {
      codexBtn.addEventListener("click", () => {
        if ($.audio) $.audio.play("click");
        this.close();
        if ($.ui.codex) $.ui.codex._returnState = "hero_select";
        $.setState("codex");
      });
    }

    const autoFireBtn = root.querySelector("#hs-btn-autofire");
    if (autoFireBtn) {
      autoFireBtn.addEventListener("click", () => {
        $.autoFire = !$.autoFire;
        if ($.storage && $.storage.settings) {
          $.storage.settings.autoFireDefault = $.autoFire;
          $.updateStorage();
        }
        if ($.audio) $.audio.play("click");
        this.renderDOM();
      });
    }

    const touchBtn = root.querySelector("#hs-btn-touch");
    if (touchBtn && $.touchInput) {
      touchBtn.addEventListener("click", () => {
        $.touchInput.mode = $.touchInput.mode === "auto" ? "dual" : "auto";
        if ($.audio) $.audio.play("click");
        this.renderDOM();
      });
    }
  },

  renderStaticCanvases: function () {
    const heroes = $.definitions.heroes;
    const order = $.definitions.heroOrder;

    // Mini hero icons in left column
    for (let i = 0; i < order.length; i++) {
      const h = heroes[order[i]];
      const iconCanvas = document.getElementById("hs-icon-" + h.id);
      if (iconCanvas) {
        const ictx = iconCanvas.getContext("2d");
        ictx.clearRect(0, 0, 32, 32);
        $.Hero.renderShape(ictx, {
          visualType: h.visualType,
          x: 16,
          y: 16,
          radius: 6.5,
          direction: -Math.PI / 4,
          fillStyle: `hsl(${h.colorTheme.hue}, ${h.colorTheme.saturation}%, ${h.colorTheme.lightness}%)`,
          colorTheme: h.colorTheme,
          tick: 15,
        });
      }
    }

    // 6-Axis Radar Chart
    const activeHero = heroes[this._selectedId];
    const radarCanvas = document.getElementById("hs-radar-canvas");
    if (radarCanvas && $.charts) {
      $.charts.drawRadar(radarCanvas, {
        axes: ["生存", "火力", "射速", "机动", "范围", "控场"],
        values: activeHero.radar,
        maxVal: 100,
        colorTheme: activeHero.colorTheme,
      });
    }
  },

  startPreviewLoop: function () {
    this.close();
    const self = this;

    const frame = function () {
      if ($.state !== "hero_select") {
        self._rafId = null;
        return;
      }

      const canvas = document.getElementById("hs-preview-canvas");
      if (canvas) {
        const ctx = canvas.getContext("2d");
        const w = canvas.width;
        const h = canvas.height;
        const heroDef = $.definitions.heroes[self._selectedId];
        const theme = heroDef.colorTheme;
        self._previewTick++;

        ctx.clearRect(0, 0, w, h);

        // Subtle grid
        ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
        ctx.lineWidth = 1;
        for (let gx = 20; gx < w; gx += 25) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, h);
          ctx.stroke();
        }
        for (let gy = 20; gy < h; gy += 25) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(w, gy);
          ctx.stroke();
        }

        const hx = 56;
        const hy = h / 2;
        const aimDir = Math.sin(self._previewTick * 0.04) * 0.22;

        // Simulate weapon fire in preview
        const interval = Math.max(4, Math.round(heroDef.weapon.fireRateTickMax));
        if (self._previewTick % interval === 0) {
          const count = heroDef.weapon.count;
          const spread = heroDef.weapon.spread;
          for (let i = 0; i < count; i++) {
            let dir = aimDir;
            let sy = hy;
            if (heroDef.weapon.mode === "dual_stream" && count > 1) {
              const offset = i - (count - 1) / 2;
              sy += offset * 9;
            } else if (count > 1) {
              dir += -spread / 2 + (spread / (count - 1)) * i;
            }
            self._previewBullets.push({
              x: hx + 14,
              y: sy,
              dir: dir,
              speed: Math.min(12, heroDef.weapon.bullet.speed * 0.6),
              size: Math.min(18, heroDef.weapon.bullet.size),
            });
          }
        }

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let bi = self._previewBullets.length - 1; bi >= 0; bi--) {
          const b = self._previewBullets[bi];
          b.x += Math.cos(b.dir) * b.speed;
          b.y += Math.sin(b.dir) * b.speed;
          ctx.strokeStyle = `hsl(${theme.hue}, ${theme.saturation}%, 72%)`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(b.x - Math.cos(b.dir) * b.size, b.y - Math.sin(b.dir) * b.size);
          ctx.stroke();
          if (b.x > w + 20 || b.y < -20 || b.y > h + 20) {
            self._previewBullets.splice(bi, 1);
          }
        }
        ctx.restore();

        $.Hero.renderShape(ctx, {
          visualType: heroDef.visualType,
          x: hx,
          y: hy,
          radius: heroDef.stats.radius,
          direction: aimDir,
          fillStyle: `hsl(${theme.hue}, ${theme.saturation}%, ${theme.lightness}%)`,
          colorTheme: theme,
          tick: self._previewTick,
          steadyAim: heroDef.visualType === "rail_needle",
        });
      }

      self._rafId = window.requestAnimationFrame(frame);
    };

    self._rafId = window.requestAnimationFrame(frame);
  },
};
