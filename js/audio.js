/*==============================================================================
Audio Interface (Routes to Procedural WebAudio Engine, Zero Static Sample Risk)
==============================================================================*/
$.audio = {};

$.audio.play = function (key) {
  if ($.audioEngine && typeof $.audioEngine.play === "function") {
    return $.audioEngine.play(key);
  }
  const noop = {
    rate: function () {
      return noop;
    },
  };
  return noop;
};

$.audio.syncMute = function () {
  if ($.audioEngine && typeof $.audioEngine.syncVolumes === "function") {
    $.audioEngine.syncVolumes();
  }
};
