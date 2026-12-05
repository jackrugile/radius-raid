/*==============================================================================
Collision Helpers (Circle/Rect Push-Out, Bullet Reflection, Segment Distance)
==============================================================================*/
$.collision = {
  /**
   * Circle vs circle penetration test. Returns { nx, ny, depth } or null.
   */
  circleCircle: function (x, y, r, ox, oy, or) {
    const dx = x - ox;
    const dy = y - oy;
    const rr = r + or;
    const dSq = dx * dx + dy * dy;
    if (dSq >= rr * rr) {
      return null;
    }
    const d = Math.sqrt(dSq);
    if (d < 0.0001) {
      return { nx: 1, ny: 0, depth: rr };
    }
    return { nx: dx / d, ny: dy / d, depth: rr - d };
  },

  /**
   * Circle vs axis-aligned rectangle penetration test.
   */
  circleRect: function (x, y, r, rx, ry, rw, rh) {
    const cx = Math.max(rx, Math.min(x, rx + rw));
    const cy = Math.max(ry, Math.min(y, ry + rh));
    const dx = x - cx;
    const dy = y - cy;
    const dSq = dx * dx + dy * dy;
    if (dSq >= r * r) {
      return null;
    }
    if (dSq > 0.000001) {
      const d = Math.sqrt(dSq);
      return { nx: dx / d, ny: dy / d, depth: r - d };
    }
    // Center is inside the rectangle: push out along the shallowest axis
    const left = x - rx;
    const right = rx + rw - x;
    const top = y - ry;
    const bottom = ry + rh - y;
    const m = Math.min(left, right, top, bottom);
    if (m === left) {
      return { nx: -1, ny: 0, depth: left + r };
    }
    if (m === right) {
      return { nx: 1, ny: 0, depth: right + r };
    }
    if (m === top) {
      return { nx: 0, ny: -1, depth: top + r };
    }
    return { nx: 0, ny: 1, depth: bottom + r };
  },

  /**
   * Tests a circle against a single obstacle instance.
   */
  obstacleHit: function (x, y, r, ob) {
    if (!ob || ob.alive === false || ob.passable) {
      return null;
    }
    if (ob.shape === "circle") {
      return this.circleCircle(x, y, r, ob.x, ob.y, ob.r);
    }
    return this.circleRect(x, y, r, ob.x, ob.y, ob.w, ob.h);
  },

  /**
   * Returns the first obstacle overlapping the given circle, with its normal.
   */
  firstObstacleAt: function (x, y, r) {
    const list = $.mapEngine ? $.mapEngine.obstacles : null;
    if (!list) {
      return null;
    }
    for (let i = 0; i < list.length; i++) {
      const ob = list[i];
      const hit = this.obstacleHit(x, y, r, ob);
      if (hit) {
        return { obstacle: ob, nx: hit.nx, ny: hit.ny, depth: hit.depth };
      }
    }
    return null;
  },

  /**
   * Pushes an entity out of all obstacles and removes velocity into them.
   * Returns the last hit { obstacle, nx, ny } or null.
   */
  resolveEntity: function (ent, r) {
    const list = $.mapEngine ? $.mapEngine.obstacles : null;
    if (!list || list.length === 0) {
      return null;
    }
    let lastHit = null;
    for (let i = 0; i < list.length; i++) {
      const ob = list[i];
      const hit = this.obstacleHit(ent.x, ent.y, r, ob);
      if (!hit) {
        continue;
      }
      ent.x += hit.nx * hit.depth;
      ent.y += hit.ny * hit.depth;
      if (typeof ent.vx === "number" && typeof ent.vy === "number") {
        const vn = ent.vx * hit.nx + ent.vy * hit.ny;
        if (vn < 0) {
          ent.vx -= vn * hit.nx;
          ent.vy -= vn * hit.ny;
        }
      }
      lastHit = { obstacle: ob, nx: hit.nx, ny: hit.ny };
    }
    return lastHit;
  },

  /**
   * Reflects a direction vector about a surface normal.
   */
  reflect: function (dir, nx, ny) {
    const vx = Math.cos(dir);
    const vy = Math.sin(dir);
    const dot = vx * nx + vy * ny;
    const rx = vx - 2 * dot * nx;
    const ry = vy - 2 * dot * ny;
    return Math.atan2(ry, rx);
  },

  /**
   * Shortest distance from a point to a line segment.
   */
  pointToSegment: function (px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 0.000001) {
      return $.util.distance(px, py, x1, y1);
    }
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return $.util.distance(px, py, x1 + t * dx, y1 + t * dy);
  },
};
