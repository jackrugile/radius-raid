/*==============================================================================
Star Sector (Map) Selection Overlay UI
==============================================================================*/
$.ui = $.ui || {};

$.ui.mapSelect = {
  _selectedId: "sector_01",

  /**
   * Opens the sector selection screen in #ui-overlay.
   */
  open: function () {
    const order = $.definitions.mapOrder || ["sector_01"];
    const saved = $.storage && $.storage.lastSelectedMap;
    this._selectedId =
      saved && $.definitions.maps && $.definitions.maps[saved]
        ? saved
        : order[0];
    this.renderDOM();
  },

  close: function () {},

  selectMap: function (mapId) {
    if (!$.definitions.maps || !$.definitions.maps[mapId]) {
      return;
    }
    this._selectedId = mapId;
    if ($.audio) {
      $.audio.play("hover").rate(1.1);
    }
    this.renderDOM();
  },

  deploy: function () {
    if (!$.isMapUnlocked(this._selectedId)) {
      if ($.audio) {
        $.audio.play("takingDamage").rate(1.6);
      }
      return;
    }
    if ($.audio) {
      $.audio.play("click");
    }
    $.startRun(this._selectedId);
  },

  buy: function (mapId) {
    if ($.buyMap(mapId)) {
      if ($.audio) {
        $.audio.play("levelup");
      }
      this.renderDOM();
    } else if ($.audio) {
      $.audio.play("takingDamage").rate(1.6);
    }
  },

  renderDOM: function () {
    const maps = $.definitions.maps || {};
    const order = $.definitions.mapOrder || [];
    const active = maps[this._selectedId];
    const stardust = $.storage ? $.storage.stardust || 0 : 0;
    const unlocked = $.isMapUnlocked(this._selectedId);
    const cleared = $.isMapCleared(this._selectedId);
    const bossDef = $.definitions.bosses ? $.definitions.bosses[active.bossId] : null;
    const rec = ($.storage && $.storage.records && $.storage.records[active.id]) || {};

    let listHtml = "";
    for (let i = 0; i < order.length; i++) {
      const id = order[i];
      const m = maps[id];
      const isSel = id === this._selectedId;
      const isUnlocked = $.isMapUnlocked(id);
      const isCleared = $.isMapCleared(id);
      const accent = m.theme ? m.theme.accent : "#38d9ff";
      listHtml += `
        <button class="ms-card ${isSel ? "active" : ""} ${
        isUnlocked ? "" : "locked"
      }" data-map-id="${id}" style="--map-accent: ${accent}">
          <canvas class="ms-thumb" id="ms-thumb-${id}" width="56" height="42"></canvas>
          <div class="ms-card-meta">
            <div class="ms-card-title">[${i + 1}] ${m.name} <span class="ms-en">${
        m.enName
      }</span></div>
            <div class="ms-card-sub">${m.worldSize.w}×${m.worldSize.h} · ${
        isCleared ? "已通关" : isUnlocked ? "已解锁" : "未解锁"
      }</div>
          </div>
        </button>
      `;
    }

    const cost = (active.unlock && active.unlock.cost) || 0;
    const prevId = active.unlock && active.unlock.clearPrev;
    const prevName = prevId && maps[prevId] ? maps[prevId].name : "";

    let actionHtml = "";
    let lockBannerHtml = "";
    if (unlocked) {
      actionHtml = `<button class="rr-btn ms-deploy-btn" id="ms-btn-deploy">出击 · DEPLOY &gt;</button>`;
    } else {
      lockBannerHtml = `<div class="ms-lock-note">解锁条件：通关「${prevName}」或支付 ${cost} ★ 星尘</div>`;
      actionHtml = `<button class="rr-btn ms-buy-btn" id="ms-btn-buy" ${
        stardust >= cost ? "" : "disabled"
      }>支付 ${cost} ★ 解锁</button>`;
    }

    const html = `
      <div class="rr-backdrop"></div>
      <div class="rr-panel ms-container" style="--map-accent: ${
        active.theme ? active.theme.accent : "#38d9ff"
      }">
        <div class="ms-header">
          <button class="rr-btn" id="ms-btn-back">&lt; 返回机库</button>
          <div class="ms-title">选择星域 · SECTOR SELECT</div>
          <div class="ms-stardust">★ 星尘: <span>${stardust}</span></div>
        </div>

        <div class="ms-body">
          <div class="ms-list">${listHtml}</div>

          <div class="ms-detail">
            <div class="ms-preview-box">
              <div class="ms-box-label">SECTOR MAP · 地形预览</div>
              <canvas id="ms-preview-canvas" width="330" height="150"></canvas>
            </div>

            <div class="ms-headline">
              <span class="ms-name" style="color: ${
                active.theme ? active.theme.accent : "#38d9ff"
              }">${active.name}</span>
              <span class="ms-en">${active.enName}</span>
            </div>
            <div class="ms-desc">${active.desc}</div>

            <div class="ms-info-grid">
              <div><span>战场尺寸</span><b>${active.worldSize.w} × ${
      active.worldSize.h
    }</b></div>
              <div><span>守关首领</span><b>${
                bossDef ? bossDef.name : "-"
              }</b></div>
              <div><span>首领机制</span><b class="ms-boss-desc">${
                bossDef ? bossDef.desc : "-"
              }</b></div>
              <div><span>首通奖励</span><b>+${
                active.firstClearBonus
              } ★ 星尘</b></div>
              <div><span>最佳波次</span><b>${rec.bestWave ? "W" + rec.bestWave : "-"}</b></div>
              <div><span>最高得分</span><b>${
                rec.bestScore ? $.util.commas(rec.bestScore) : "-"
              }</b></div>
            </div>

            <div class="ms-rule">星域规则：${active.ruleText}</div>
            ${lockBannerHtml}

            <div class="ms-footer">
              <div class="ms-hint">快捷键: [1-5] 切换 · [ENTER] 出击 · [ESC] 返回</div>
              <div class="ms-actions">${actionHtml}</div>
            </div>
          </div>
        </div>
      </div>
    `;

    $.ui.overlay.show(html);
    this.bindEvents();
    this.renderCanvases();
  },

  bindEvents: function () {
    const root = $.ui.overlay.getElement();
    if (!root) {
      return;
    }

    const cards = root.querySelectorAll(".ms-card");
    for (let i = 0; i < cards.length; i++) {
      cards[i].addEventListener("click", () => {
        this.selectMap(cards[i].getAttribute("data-map-id"));
      });
    }

    const backBtn = root.querySelector("#ms-btn-back");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        if ($.audio) $.audio.play("click");
        $.setState("hero_select");
      });
    }

    const deployBtn = root.querySelector("#ms-btn-deploy");
    if (deployBtn) {
      deployBtn.addEventListener("click", () => this.deploy());
    }

    const buyBtn = root.querySelector("#ms-btn-buy");
    if (buyBtn) {
      buyBtn.addEventListener("click", () => this.buy(this._selectedId));
    }
  },

  renderCanvases: function () {
    const maps = $.definitions.maps || {};
    const order = $.definitions.mapOrder || [];

    for (let i = 0; i < order.length; i++) {
      const m = maps[order[i]];
      const thumb = document.getElementById("ms-thumb-" + m.id);
      if (thumb) {
        this.drawMapPreview(thumb, m, true);
      }
    }

    const active = maps[this._selectedId];
    const preview = document.getElementById("ms-preview-canvas");
    if (preview && active) {
      this.drawMapPreview(preview, active, false);
    }
  },

  /**
   * Draws a scaled schematic of a map's terrain and hazards.
   */
  drawMapPreview: function (canvas, def, compact) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const pad = compact ? 3 : 10;
    const scale = Math.min(
      (w - pad * 2) / def.worldSize.w,
      (h - pad * 2) / def.worldSize.h
    );
    const ox = (w - def.worldSize.w * scale) / 2;
    const oy = (h - def.worldSize.h * scale) / 2;
    const accent = def.theme ? def.theme.accent : "#38d9ff";

    // Arena frame
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(
      ox + 0.5,
      oy + 0.5,
      def.worldSize.w * scale,
      def.worldSize.h * scale
    );
    ctx.fillStyle = "rgba(255,255,255,0.03)";
    ctx.fillRect(ox, oy, def.worldSize.w * scale, def.worldSize.h * scale);

    // Obstacles
    const obs = def.obstacles || [];
    for (let i = 0; i < obs.length; i++) {
      const ob = obs[i];
      const hue = ob.kind === "wall" ? 140 : ob.kind === "pillar" ? 20 : 34;
      ctx.fillStyle = `hsla(${hue}, 80%, 55%, 0.8)`;
      if (ob.shape === "circle") {
        ctx.beginPath();
        ctx.arc(
          ox + ob.x * scale,
          oy + ob.y * scale,
          Math.max(1.5, ob.r * scale),
          0,
          $.tau
        );
        ctx.fill();
      } else {
        ctx.fillRect(
          ox + ob.x * scale,
          oy + ob.y * scale,
          Math.max(1, ob.w * scale),
          Math.max(1, ob.h * scale)
        );
      }
    }

    // Ore field hint
    if (def.oreSpawn && !compact) {
      ctx.fillStyle = "hsla(172, 100%, 65%, 0.9)";
      for (let i = 0; i < def.oreSpawn.count; i++) {
        const a = (i * $.tau) / def.oreSpawn.count;
        ctx.beginPath();
        ctx.arc(
          ox + (def.worldSize.w / 2 + Math.cos(a) * def.worldSize.w * 0.33) * scale,
          oy + (def.worldSize.h / 2 + Math.sin(a) * def.worldSize.h * 0.33) * scale,
          2,
          0,
          $.tau
        );
        ctx.fill();
      }
    }

    // Hazards
    const hazards = def.hazards || [];
    for (let i = 0; i < hazards.length; i++) {
      const hz = hazards[i];
      if (hz.type === "blackhole") {
        ctx.strokeStyle = "hsla(280, 100%, 70%, 0.9)";
        ctx.beginPath();
        ctx.arc(
          ox + hz.x * scale,
          oy + hz.y * scale,
          Math.max(2, hz.coreRadius * scale * 1.5),
          0,
          $.tau
        );
        ctx.stroke();
        ctx.strokeStyle = "hsla(280, 100%, 70%, 0.25)";
        ctx.beginPath();
        ctx.arc(
          ox + hz.x * scale,
          oy + hz.y * scale,
          hz.pullRadius * scale,
          0,
          $.tau
        );
        ctx.stroke();
      } else if (hz.type === "boost_ring") {
        ctx.strokeStyle = "hsla(185, 100%, 65%, 0.9)";
        ctx.beginPath();
        ctx.arc(
          ox + hz.x * scale,
          oy + hz.y * scale,
          Math.max(2, hz.r * scale),
          0,
          $.tau
        );
        ctx.stroke();
      } else if (hz.type === "portal") {
        ctx.fillStyle = "hsla(140, 100%, 65%, 0.9)";
        ctx.beginPath();
        ctx.arc(
          ox + hz.x * scale,
          oy + hz.y * scale,
          Math.max(2, hz.r * scale),
          0,
          $.tau
        );
        ctx.fill();
      } else if (hz.type === "laser_gate") {
        ctx.strokeStyle = "hsla(0, 100%, 60%, 0.9)";
        ctx.lineWidth = compact ? 1 : 2;
        ctx.beginPath();
        ctx.moveTo(ox + hz.x1 * scale, oy + hz.y1 * scale);
        ctx.lineTo(ox + hz.x2 * scale, oy + hz.y2 * scale);
        ctx.stroke();
      }
    }

    // Hero spawn marker
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(
      ox + def.heroSpawn.x * scale,
      oy + def.heroSpawn.y * scale,
      compact ? 2 : 3.5,
      0,
      $.tau
    );
    ctx.fill();
  },
};
