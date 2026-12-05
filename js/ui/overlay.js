/*==============================================================================
DOM UI Overlay Manager
==============================================================================*/
$.ui = $.ui || {};

$.ui.overlay = {
  _el: null,
  _open: false,

  /**
   * Initializes and caches the #ui-overlay DOM container.
   */
  init: function () {
    this._el = document.getElementById("ui-overlay");
    if (this._el) {
      this._el.addEventListener("mousedown", function (e) {
        e.stopPropagation();
      });
      this._el.addEventListener("mouseup", function (e) {
        e.stopPropagation();
      });
    }
  },

  /**
   * Renders HTML content into the overlay and reveals it.
   */
  show: function (html) {
    if (!this._el) {
      this.init();
    }
    if (!this._el) {
      return;
    }
    this._el.innerHTML = html || "";
    this._el.classList.remove("hidden");
    this._open = true;
    if ($.mouse) {
      $.mouse.down = 0;
      $.mouse.rightDown = 0;
      $.mouse.justPressed = 0;
    }
  },

  /**
   * Hides and clears the DOM overlay.
   */
  hide: function () {
    if (!this._el) {
      return;
    }
    this._el.innerHTML = "";
    this._el.classList.add("hidden");
    this._open = false;
  },

  /**
   * Returns true if the DOM overlay is currently active.
   */
  isOpen: function () {
    return this._open;
  },

  /**
   * Returns the root DOM element for binding interactive events.
   */
  getElement: function () {
    return this._el;
  },
};
