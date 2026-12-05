/*==============================================================================
Event Hook Bus
==============================================================================*/
$.hookBus = {
  _listeners: {},

  /**
   * Clears all registered hook listeners (called on run reset).
   */
  clear: function () {
    this._listeners = {};
  },

  /**
   * Registers an object mapping event names to handler functions under a source ID.
   */
  register: function (id, hooksObj, priority) {
    if (!hooksObj) {
      return;
    }
    const prio = typeof priority === "number" ? priority : 0;
    for (let eventName in hooksObj) {
      if (typeof hooksObj[eventName] !== "function") {
        continue;
      }
      if (!this._listeners[eventName]) {
        this._listeners[eventName] = [];
      }
      this._listeners[eventName].push({
        id: id,
        fn: hooksObj[eventName],
        priority: prio,
      });
      this._listeners[eventName].sort((a, b) => b.priority - a.priority);
    }
  },

  /**
   * Unregisters all hook handlers associated with the given source ID.
   */
  unregister: function (id) {
    for (let eventName in this._listeners) {
      this._listeners[eventName] = this._listeners[eventName].filter(
        (entry) => entry.id !== id
      );
    }
  },

  /**
   * Emits an event with a shared mutable context object.
   */
  emit: function (eventName, ctx) {
    const list = this._listeners[eventName];
    if (!list || list.length === 0) {
      return ctx;
    }
    for (let i = 0; i < list.length; i++) {
      list[i].fn(ctx);
    }
    return ctx;
  },
};
