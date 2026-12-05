/*==============================================================================
Procedural WebAudio Sci-Fi Synthesizer & Synthwave BGM Engine
100% Zero-Asset MIT-Clean Audio (Replaces Legacy Static Samples Safely)
==============================================================================*/
$.audioEngine = {
  _ctx: null,
  _master: null,
  _sfxGain: null,
  _bgmGain: null,
  _noiseBuf: null,
  _lastPlayMs: {},
  _bgmTimer: null,
  _bgmStep: 0,
  _nextNoteTime: 0,
  _unlocked: false,

  _isSupported: function () {
    return (
      typeof window !== "undefined" &&
      !!(window.AudioContext || window.webkitAudioContext)
    );
  },

  /**
   * Lazily constructs the AudioContext, compressor, and noise buffer on demand.
   */
  ensureContext: function () {
    if (!this._isSupported()) {
      return null;
    }
    if (!this._ctx) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        const ctx = new Ctor();
        const comp = ctx.createDynamicsCompressor
          ? ctx.createDynamicsCompressor()
          : null;
        const master = ctx.createGain();
        const sfxGain = ctx.createGain();
        const bgmGain = ctx.createGain();

        master.gain.value = $.mute ? 0 : 0.72;
        sfxGain.gain.value = 0.85;
        bgmGain.gain.value =
          $.storage && $.storage.settings && $.storage.settings.bgmMuted
            ? 0
            : 0.22;

        if (comp) {
          comp.threshold.value = -14;
          comp.ratio.value = 6;
          sfxGain.connect(comp);
          bgmGain.connect(comp);
          comp.connect(master);
        } else {
          sfxGain.connect(master);
          bgmGain.connect(master);
        }
        master.connect(ctx.destination);

        // Reusable 0.7s white noise buffer for explosions & impacts
        const sampleRate = ctx.sampleRate || 44100;
        const length = Math.floor(sampleRate * 0.7);
        const buf = ctx.createBuffer(1, length, sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        this._ctx = ctx;
        this._master = master;
        this._sfxGain = sfxGain;
        this._bgmGain = bgmGain;
        this._noiseBuf = buf;
      } catch (e) {
        return null;
      }
    }
    if (this._ctx && this._ctx.state === "suspended") {
      this._ctx.resume().catch(function () {});
    }
    this._unlocked = true;
    this.syncVolumes();
    if (!this._bgmTimer) {
      this.startBgm();
    }
    return this._ctx;
  },

  syncVolumes: function () {
    if (!this._ctx || !this._master) {
      return;
    }
    const now = this._ctx.currentTime;
    const muted = !!$.mute;
    const bgmMuted = !!(
      $.storage &&
      $.storage.settings &&
      $.storage.settings.bgmMuted
    );
    this._master.gain.setTargetAtTime(muted ? 0 : 0.72, now, 0.02);
    if (this._bgmGain) {
      const targetBgm = muted || bgmMuted ? 0 : $.state === "play" ? 0.24 : 0.14;
      this._bgmGain.gain.setTargetAtTime(targetBgm, now, 0.08);
    }
  },

  /**
   * Plays a procedural sci-fi sound effect with optional `.rate(r)` modulation.
   */
  play: function (key) {
    const self = this;
    let chosenRate = 1;
    let scheduled = false;

    const trigger = function (rateVal) {
      if ($.mute) {
        return;
      }
      const ctx = self.ensureContext();
      if (!ctx || !self._sfxGain) {
        return;
      }

      // Per-key throttle to keep rapid multi-bullet cascades silky
      const nowMs = Date.now();
      const minGap = key === "shoot" || key === "hit" ? 26 : 12;
      if (nowMs - (self._lastPlayMs[key] || 0) < minGap) {
        return;
      }
      self._lastPlayMs[key] = nowMs;

      const r = Math.max(0.35, Math.min(3.0, rateVal || 1));
      self._synthSound(ctx, key, r);
    };

    const handle = {
      rate: function (r) {
        chosenRate = r;
        if (!scheduled) {
          scheduled = true;
          trigger(chosenRate);
        }
        return handle;
      },
    };

    // Trigger asynchronously if `.rate()` wasn't chained synchronously, OR trigger now?
    // Chained callers invoke `.rate(...)` immediately on the same tick; setTimeout(0) catches unchained calls while letting `.rate()` apply cleanly.
    if (typeof window !== "undefined" && window.setTimeout) {
      window.setTimeout(function () {
        if (!scheduled) {
          scheduled = true;
          trigger(chosenRate);
        }
      }, 0);
    }

    return handle;
  },

  _envTone: function (ctx, dest, type, f0, f1, dur, gainPeak, startOffset) {
    const t0 = ctx.currentTime + (startOffset || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f0), t0);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.008, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.01);
  },

  _envNoise: function (ctx, dest, filterFreq, qVal, dur, gainPeak, startOffset) {
    if (!this._noiseBuf) {
      return;
    }
    const t0 = ctx.currentTime + (startOffset || 0);
    const src = ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(filterFreq, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, filterFreq * 0.25), t0 + dur);
    filter.Q.value = qVal || 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainPeak, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(t0);
    src.stop(t0 + dur + 0.01);
  },

  _synthSound: function (ctx, key, r) {
    const dest = this._sfxGain;
    switch (key) {
      case "shoot":
        this._envTone(ctx, dest, "sawtooth", 880 * r, 220 * r, 0.055, 0.14);
        break;
      case "shootAlt":
        this._envTone(ctx, dest, "square", 1180 * r, 290 * r, 0.075, 0.12);
        this._envTone(ctx, dest, "triangle", 640 * r, 180 * r, 0.07, 0.09);
        break;
      case "hit":
        this._envTone(ctx, dest, "triangle", 760 * r, 340 * r, 0.036, 0.11);
        break;
      case "hover":
        this._envTone(ctx, dest, "sine", 540 * r, 660 * r, 0.032, 0.08);
        break;
      case "click":
        this._envTone(ctx, dest, "square", 660 * r, 990 * r, 0.055, 0.11);
        break;
      case "takingDamage":
        this._envTone(ctx, dest, "sawtooth", 170 * r, 68 * r, 0.12, 0.22);
        this._envNoise(ctx, dest, 1100 * r, 1.5, 0.1, 0.14);
        break;
      case "explosion":
        this._envTone(ctx, dest, "sine", 130 * r, 34 * r, 0.22, 0.28);
        this._envNoise(ctx, dest, 950 * r, 0.8, 0.24, 0.24);
        break;
      case "explosionAlt":
        this._envTone(ctx, dest, "triangle", 460 * r, 90 * r, 0.14, 0.2);
        this._envNoise(ctx, dest, 1800 * r, 1.4, 0.13, 0.16);
        break;
      case "powerup":
        this._envTone(ctx, dest, "triangle", 440 * r, 440 * r, 0.06, 0.14, 0);
        this._envTone(ctx, dest, "triangle", 554 * r, 554 * r, 0.06, 0.14, 0.05);
        this._envTone(ctx, dest, "sine", 659 * r, 880 * r, 0.1, 0.16, 0.1);
        break;
      case "levelup":
      case "uiUnlock":
        this._envTone(ctx, dest, "triangle", 523.25 * r, 523.25 * r, 0.07, 0.16, 0);
        this._envTone(ctx, dest, "triangle", 659.25 * r, 659.25 * r, 0.07, 0.16, 0.06);
        this._envTone(ctx, dest, "triangle", 783.99 * r, 783.99 * r, 0.08, 0.16, 0.12);
        this._envTone(ctx, dest, "sine", 1046.5 * r, 1046.5 * r, 0.16, 0.2, 0.18);
        break;
      case "death":
        this._envTone(ctx, dest, "sawtooth", 340 * r, 44 * r, 0.55, 0.28);
        this._envNoise(ctx, dest, 750 * r, 0.6, 0.5, 0.28, 0.04);
        break;
      default:
        this._envTone(ctx, dest, "sine", 580 * r, 420 * r, 0.06, 0.1);
        break;
    }
  },

  /*============================================================================
  Synthwave Arpeggio & Bass Sequencer
  ============================================================================*/
  startBgm: function () {
    if (this._bgmTimer || !this._ctx) {
      return;
    }
    this._bgmStep = 0;
    this._nextNoteTime = this._ctx.currentTime + 0.05;
    const self = this;
    this._bgmTimer = window.setInterval(function () {
      self._tickBgm();
    }, 80);
  },

  stopBgm: function () {
    if (this._bgmTimer && typeof window !== "undefined") {
      window.clearInterval(this._bgmTimer);
      this._bgmTimer = null;
    }
  },

  _tickBgm: function () {
    const ctx = this._ctx;
    if (!ctx || ctx.state !== "running" || !this._bgmGain) {
      return;
    }
    this.syncVolumes();
    if (
      $.mute ||
      ($.storage && $.storage.settings && $.storage.settings.bgmMuted)
    ) {
      this._nextNoteTime = ctx.currentTime + 0.08;
      return;
    }

    // 116 BPM in normal, 130 BPM in Boss wave
    const isBoss = $.state === "play" && $.waveSystem && $.waveSystem.bossWave;
    const bpm = isBoss ? 130 : 116;
    const stepDur = 60 / bpm / 2; // eighth note

    // Am - F - G - Em synthwave progression (Hz)
    const bassProg = [55.0, 43.65, 49.0, 41.2];
    const leadScale = [220, 261.63, 329.63, 392, 440, 523.25, 493.88, 329.63];

    while (this._nextNoteTime < ctx.currentTime + 0.18) {
      const step = this._bgmStep % 32;
      const bar = Math.floor(step / 8);
      const bassHz = bassProg[bar % bassProg.length];
      const t = this._nextNoteTime;

      // Driving offbeat/eighth synth bass
      if (step % 2 === 0 || $.state === "play") {
        this._bgmNote(ctx, "sawtooth", bassHz, 320, t, stepDur * 0.85, 0.24);
      }

      // Neon synth arpeggio during combat / menus
      const leadHz = leadScale[(step + bar) % leadScale.length];
      if ($.state === "play" && (isBoss || step % 2 === 1)) {
        this._bgmNote(
          ctx,
          "triangle",
          leadHz * (isBoss ? 1.5 : 1),
          1900,
          t,
          stepDur * 0.72,
          0.1
        );
      } else if ($.state !== "play" && step % 4 === 0) {
        this._bgmNote(ctx, "sine", leadHz * 0.5, 1400, t, stepDur * 1.4, 0.08);
      }

      this._bgmStep = (this._bgmStep + 1) % 32;
      this._nextNoteTime += stepDur;
    }
  },

  _bgmNote: function (ctx, type, freq, cutoff, t0, dur, peak) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this._bgmGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },

  toggleBgm: function () {
    if ($.storage && $.storage.settings) {
      $.storage.settings.bgmMuted = !$.storage.settings.bgmMuted;
      $.updateStorage();
    }
    this.syncVolumes();
    return !(
      $.storage &&
      $.storage.settings &&
      $.storage.settings.bgmMuted
    );
  },
};
