/*==============================================================================
Touch Virtual Joysticks & Gamepad Input System
==============================================================================*/
$.touchInput = {
  isTouchDevice:
    typeof window !== "undefined" &&
    ("ontouchstart" in window || (navigator && navigator.maxTouchPoints > 0)),
  isTouchActive: false,
  mode: "auto", // "auto" (left stick + auto-aim/fire + skill btn) | "dual" (left stick + right aim stick)
  moveVec: { x: 0, y: 0 },
  aimVec: { x: 0, y: 0, active: false },
  rightFireDown: false,
  gamepadMove: { x: 0, y: 0 },
  gamepadAim: { x: 0, y: 0, active: false },
  gamepadFire: false,
  _pendingSkillCast: false,
  _prevGamepadSkill: false,

  _leftStick: {
    id: null,
    originX: 0,
    originY: 0,
    currX: 0,
    currY: 0,
    maxRadius: 46,
  },
  _rightStick: {
    id: null,
    originX: 0,
    originY: 0,
    currX: 0,
    currY: 0,
    maxRadius: 46,
  },

  /**
   * Binds touch events to the main gameplay canvas.
   */
  bind: function (canvas) {
    if (!canvas) {
      return;
    }
    const self = this;

    const toLogical = function (touch) {
      const scale = $.gameScale || 1;
      const off = $.cOffset || { left: 0, top: 0 };
      return {
        x: (touch.pageX - off.left) / scale,
        y: (touch.pageY - off.top) / scale,
      };
    };

    const getSkillBtnCenter = function () {
      return { x: $.cw - 68, y: $.ch - 70, r: 34 };
    };

    canvas.addEventListener(
      "touchstart",
      function (e) {
        if ($.state !== "play") {
          return;
        }
        e.preventDefault();
        self.isTouchActive = true;

        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          const pt = toLogical(t);
          const skillBtn = getSkillBtnCenter();
          const distSkill = $.util.distance(pt.x, pt.y, skillBtn.x, skillBtn.y);

          if (distSkill <= skillBtn.r + 14) {
            self._pendingSkillCast = true;
            continue;
          }

          if (pt.x < $.cw * 0.5 && self._leftStick.id === null) {
            self._leftStick.id = t.identifier;
            self._leftStick.originX = pt.x;
            self._leftStick.originY = pt.y;
            self._leftStick.currX = pt.x;
            self._leftStick.currY = pt.y;
            self.moveVec.x = 0;
            self.moveVec.y = 0;
          } else if (
            self.mode === "dual" &&
            pt.x >= $.cw * 0.5 &&
            self._rightStick.id === null
          ) {
            self._rightStick.id = t.identifier;
            self._rightStick.originX = pt.x;
            self._rightStick.originY = pt.y;
            self._rightStick.currX = pt.x;
            self._rightStick.currY = pt.y;
            self.aimVec.active = false;
            self.rightFireDown = false;
          }
        }
      },
      { passive: false }
    );

    canvas.addEventListener(
      "touchmove",
      function (e) {
        if ($.state !== "play") {
          return;
        }
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          const pt = toLogical(t);

          if (t.identifier === self._leftStick.id) {
            const st = self._leftStick;
            let dx = pt.x - st.originX;
            let dy = pt.y - st.originY;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d > st.maxRadius) {
              dx = (dx / d) * st.maxRadius;
              dy = (dy / d) * st.maxRadius;
            }
            st.currX = st.originX + dx;
            st.currY = st.originY + dy;
            self.moveVec.x = dx / st.maxRadius;
            self.moveVec.y = dy / st.maxRadius;
          } else if (t.identifier === self._rightStick.id) {
            const st = self._rightStick;
            let dx = pt.x - st.originX;
            let dy = pt.y - st.originY;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d > st.maxRadius) {
              dx = (dx / d) * st.maxRadius;
              dy = (dy / d) * st.maxRadius;
            }
            st.currX = st.originX + dx;
            st.currY = st.originY + dy;
            if (d > 10) {
              self.aimVec.x = dx / d;
              self.aimVec.y = dy / d;
              self.aimVec.active = true;
              self.rightFireDown = d > 14;
            } else {
              self.rightFireDown = false;
            }
          }
        }
      },
      { passive: false }
    );

    const endTouch = function (e) {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === self._leftStick.id) {
          self._leftStick.id = null;
          self.moveVec.x = 0;
          self.moveVec.y = 0;
        } else if (t.identifier === self._rightStick.id) {
          self._rightStick.id = null;
          self.aimVec.active = false;
          self.rightFireDown = false;
        }
      }
    };

    canvas.addEventListener("touchend", endTouch, { passive: false });
    canvas.addEventListener("touchcancel", endTouch, { passive: false });
  },

  /**
   * Resets transient stick/fire state (called on pause or state transition).
   */
  reset: function () {
    this._leftStick.id = null;
    this._rightStick.id = null;
    this.moveVec.x = 0;
    this.moveVec.y = 0;
    this.aimVec.active = false;
    this.rightFireDown = false;
    this._pendingSkillCast = false;
  },

  /**
   * Polls connected standard Gamepad axes and buttons (PC / Steam Deck).
   */
  pollGamepad: function () {
    this.gamepadMove.x = 0;
    this.gamepadMove.y = 0;
    this.gamepadAim.active = false;
    this.gamepadFire = false;

    if (typeof navigator === "undefined" || !navigator.getGamepads) {
      return;
    }
    const pads = navigator.getGamepads();
    const gp = pads && pads[0];
    if (!gp) {
      return;
    }

    const lx = gp.axes[0] || 0;
    const ly = gp.axes[1] || 0;
    if (Math.sqrt(lx * lx + ly * ly) > 0.18) {
      this.gamepadMove.x = lx;
      this.gamepadMove.y = ly;
    }

    const rx = gp.axes[2] || 0;
    const ry = gp.axes[3] || 0;
    const rMag = Math.sqrt(rx * rx + ry * ry);
    if (rMag > 0.22) {
      this.gamepadAim.x = rx / rMag;
      this.gamepadAim.y = ry / rMag;
      this.gamepadAim.active = true;
      this.gamepadFire = true;
    }

    const btnFire =
      (gp.buttons[0] && gp.buttons[0].pressed) ||
      (gp.buttons[7] && gp.buttons[7].pressed);
    if (btnFire) {
      this.gamepadFire = true;
    }

    const btnSkill =
      (gp.buttons[2] && gp.buttons[2].pressed) ||
      (gp.buttons[5] && gp.buttons[5].pressed) ||
      (gp.buttons[6] && gp.buttons[6].pressed);
    if (btnSkill && !this._prevGamepadSkill) {
      this._pendingSkillCast = true;
    }
    this._prevGamepadSkill = !!btnSkill;
  },

  /**
   * Returns true and clears the pending skill cast flag if triggered.
   */
  consumeSkillCast: function () {
    if (this._pendingSkillCast) {
      this._pendingSkillCast = false;
      return true;
    }
    return false;
  },

  /**
   * Checks if touch dual-stick, auto-aim, or gamepad overrides mouse aiming.
   */
  hasAimOverride: function () {
    return (
      this.aimVec.active ||
      this.gamepadAim.active ||
      (this.isTouchActive && this.mode === "auto")
    );
  },

  /**
   * Computes aim direction from right stick, gamepad, or nearest visible enemy.
   */
  getAimDirection: function (hero) {
    if (this.aimVec.active) {
      return Math.atan2(this.aimVec.y, this.aimVec.x);
    }
    if (this.gamepadAim.active) {
      return Math.atan2(this.gamepadAim.y, this.gamepadAim.x);
    }
    // Touch auto-aim: lock onto closest visible enemy
    let nearest = null;
    let bestDistSq = Infinity;
    for (let i = 0; i < $.enemies.length; i++) {
      const e = $.enemies[i];
      if (!e.inView) {
        continue;
      }
      const dx = e.x - hero.x;
      const dy = e.y - hero.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        nearest = e;
      }
    }
    if (nearest) {
      return Math.atan2(nearest.y - hero.y, nearest.x - hero.x);
    }
    if (Math.abs(this.moveVec.x) > 0.1 || Math.abs(this.moveVec.y) > 0.1) {
      return Math.atan2(this.moveVec.y, this.moveVec.x);
    }
    return hero.direction;
  },

  /**
   * Renders virtual joysticks and skill button on touch-active sessions.
   */
  render: function (ctx) {
    if (!this.isTouchActive || $.state !== "play") {
      return;
    }

    const drawStick = function (st, color) {
      if (st.id === null) {
        return;
      }
      $.util.strokeCircle(
        ctx,
        st.originX,
        st.originY,
        st.maxRadius,
        color,
        1.5
      );
      $.util.fillCircle(ctx, st.currX, st.currY, 16, color);
    };

    drawStick(this._leftStick, "hsla(195, 100%, 70%, 0.35)");
    drawStick(this._rightStick, "hsla(35, 100%, 70%, 0.35)");

    // Skill button indicator on bottom-right
    const sx = $.cw - 68;
    const sy = $.ch - 70;
    const ready = $.hero && $.hero.skillCharges > 0;
    $.util.fillCircle(
      ctx,
      sx,
      sy,
      32,
      ready ? "hsla(195, 100%, 50%, 0.24)" : "hsla(0, 0%, 40%, 0.18)"
    );
    $.util.strokeCircle(
      ctx,
      sx,
      sy,
      32,
      ready ? "hsla(195, 100%, 75%, 0.8)" : "hsla(0, 0%, 60%, 0.35)",
      2
    );
  },
};

$.getMoveVector = function () {
  const kbX = ($.keys.state.right ? 1 : 0) - ($.keys.state.left ? 1 : 0);
  const kbY = ($.keys.state.down ? 1 : 0) - ($.keys.state.up ? 1 : 0);
  const tx = $.touchInput ? $.touchInput.moveVec.x : 0;
  const ty = $.touchInput ? $.touchInput.moveVec.y : 0;
  const gx = $.touchInput ? $.touchInput.gamepadMove.x : 0;
  const gy = $.touchInput ? $.touchInput.gamepadMove.y : 0;
  return {
    x: Math.max(-1, Math.min(1, kbX + tx + gx)),
    y: Math.max(-1, Math.min(1, kbY + ty + gy)),
  };
};
