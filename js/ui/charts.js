/*==============================================================================
Lightweight Native Canvas Charts (Radar, Bar, Line, Donut)
==============================================================================*/
$.charts = {
  /**
   * Draws a 6-axis hexagonal radar chart for Hero stats preview.
   */
  drawRadar: function (canvas, opts) {
    if (!canvas || !canvas.getContext) {
      return;
    }
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const axes = opts.axes || ["生存", "火力", "射速", "机动", "范围", "控场"];
    const values = opts.values || [50, 50, 50, 50, 50, 50];
    const maxVal = opts.maxVal || 100;
    const theme = opts.colorTheme || { hue: 195, saturation: 100, lightness: 62 };
    const cx = w / 2;
    const cy = h / 2 + 2;
    const radius = Math.min(w, h) * 0.32;
    const n = axes.length;

    // 4 concentric rings
    ctx.strokeStyle = "rgba(180, 225, 255, 0.16)";
    ctx.lineWidth = 1;
    for (let ring = 1; ring <= 4; ring++) {
      const r = (radius * ring) / 4;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Radial spokes + labels
    ctx.font = "11px 'Courier New', 'Microsoft YaHei', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
      const ex = cx + Math.cos(ang) * radius;
      const ey = cy + Math.sin(ang) * radius;

      ctx.strokeStyle = "rgba(180, 225, 255, 0.2)";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      const lx = cx + Math.cos(ang) * (radius + 19);
      const ly = cy + Math.sin(ang) * (radius + 14);
      ctx.fillStyle = "rgba(210, 235, 255, 0.88)";
      ctx.fillText(axes[i], lx, ly);
    }

    // Value polygon
    ctx.beginPath();
    const pts = [];
    for (let i = 0; i < n; i++) {
      const ratio = Math.max(0.08, Math.min(1, values[i] / maxVal));
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
      const px = cx + Math.cos(ang) * radius * ratio;
      const py = cy + Math.sin(ang) * radius * ratio;
      pts.push({ x: px, y: py });
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = `hsla(${theme.hue}, ${theme.saturation}%, ${theme.lightness}%, 0.28)`;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = `hsla(${theme.hue}, ${theme.saturation}%, ${theme.lightness}%, 0.95)`;
    ctx.stroke();

    // Glowing vertices
    for (let i = 0; i < pts.length; i++) {
      ctx.beginPath();
      ctx.arc(pts[i].x, pts[i].y, 3, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
    }
  },

  /**
   * Draws a horizontal bar chart (used for Damage Breakdown & Run History).
   */
  drawBarChart: function (canvas, opts) {
    if (!canvas || !canvas.getContext) {
      return;
    }
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const items = opts.items || [];
    if (items.length === 0) {
      return;
    }
    const maxVal =
      opts.maxVal ||
      items.reduce((m, it) => Math.max(m, it.value), 1);

    const padL = 96;
    const padR = 54;
    const padT = 12;
    const rowH = Math.min(28, (h - padT * 2) / items.length);
    const barWMax = w - padL - padR;

    ctx.font = "11px 'Courier New', 'Microsoft YaHei', sans-serif";
    ctx.textBaseline = "middle";

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const y = padT + i * rowH + rowH / 2;
      const ratio = Math.max(0, Math.min(1, it.value / maxVal));

      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(220, 240, 255, 0.9)";
      ctx.fillText(it.label, padL - 8, y);

      ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
      ctx.fillRect(padL, y - 6, barWMax, 12);

      ctx.fillStyle = it.color || "#38d9ff";
      ctx.fillRect(padL, y - 6, barWMax * ratio, 12);

      ctx.textAlign = "left";
      ctx.fillStyle = "#fff";
      ctx.fillText(it.displayValue || String(Math.round(it.value)), padL + barWMax + 6, y);
    }
  },

  /**
   * Draws a multi-series line chart (used for Run DPS & Enemy Threat timeline).
   */
  drawLineChart: function (canvas, opts) {
    if (!canvas || !canvas.getContext) {
      return;
    }
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const series = opts.series || [];
    if (series.length === 0 || !series[0].data || series[0].data.length < 2) {
      return;
    }

    const padL = 36;
    const padR = 14;
    const padT = 14;
    const padB = 22;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    let maxVal = 1;
    let pointCount = 0;
    for (let s = 0; s < series.length; s++) {
      pointCount = Math.max(pointCount, series[s].data.length);
      for (let i = 0; i < series[s].data.length; i++) {
        maxVal = Math.max(maxVal, series[s].data[i]);
      }
    }

    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();

    for (let s = 0; s < series.length; s++) {
      const sr = series[s];
      ctx.strokeStyle = sr.color || "#38d9ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < sr.data.length; i++) {
        const px = padL + (i / Math.max(1, pointCount - 1)) * plotW;
        const py = padT + plotH - (sr.data[i] / maxVal) * plotH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  },

  /**
   * Draws a circular progress donut chart (used for Codex completion).
   */
  drawDonut: function (canvas, opts) {
    if (!canvas || !canvas.getContext) {
      return;
    }
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) * 0.36;
    const pct = Math.max(0, Math.min(1, opts.pct || 0));

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 8;
    ctx.stroke();

    if (pct > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.strokeStyle = opts.color || "#38d9ff";
      ctx.lineWidth = 8;
      ctx.stroke();
    }

    ctx.font = "bold 14px 'Courier New', sans-serif";
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(Math.round(pct * 100) + "%", cx, cy);
  },
};
