/**
 * 原木积木工坊 · 剪剪拼木盒专属拟声音效
 * 纯 Web Audio API，与全局 WoodenAudio 共享静音状态，全部操作严格异常隔离。
 */
(function attachBlockPuzzleAudio(global) {
  "use strict";

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  let ctx = null;

  function isMuted() {
    try {
      return global.WoodenAudio ? global.WoodenAudio.isMuted() : false;
    } catch (_) {
      return false;
    }
  }

  function ensureContext() {
    try {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) ctx = new AudioCtx();
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        const p = ctx.resume();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
      return ctx;
    } catch (_) {
      return null;
    }
  }

  function tone(freqStart, freqEnd, duration, type, peakGain, delaySec) {
    if (isMuted()) return;
    try {
      const audio = ensureContext();
      if (!audio) return;
      const start = audio.currentTime + (delaySec || 0);
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freqStart, start);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + duration * 0.8);
      }
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(peakGain, start + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch (_) {
      // 静默降级
    }
  }

  function snipNoise(delaySec) {
    if (isMuted()) return;
    try {
      const audio = ensureContext();
      if (!audio) return;
      const start = audio.currentTime + (delaySec || 0);
      const length = Math.floor(audio.sampleRate * 0.075);
      const buffer = audio.createBuffer(1, length, audio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, 1.8);
        data[i] = (Math.random() * 2 - 1) * env;
      }

      const src = audio.createBufferSource();
      src.buffer = buffer;

      const filter = audio.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2200, start);
      filter.frequency.exponentialRampToValueAtTime(1100, start + 0.07);
      filter.Q.value = 1.6;

      const gain = audio.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.24, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.075);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(audio.destination);
      src.start(start);
    } catch (_) {
      // 静默降级
    }
  }

  global.BlockPuzzleAudio = {
    pick() {
      tone(480, 620, 0.075, "triangle", 0.16, 0);
    },
    place() {
      tone(390, 250, 0.09, "triangle", 0.22, 0);
      tone(659.25, 659.25, 0.14, "sine", 0.12, 0.03);
    },
    bump() {
      tone(220, 150, 0.09, "sine", 0.14, 0);
    },
    rotate() {
      tone(520, 740, 0.07, "triangle", 0.15, 0);
    },
    scissorsPick() {
      tone(700, 920, 0.065, "triangle", 0.13, 0);
    },
    scissorsAlign() {
      tone(860, 760, 0.045, "sine", 0.08, 0);
    },
    snip() {
      // 柔和的纸木剪断声 + 两半露出笑脸的俏皮双音
      snipNoise(0);
      tone(640, 320, 0.06, "triangle", 0.16, 0);
      tone(659.25, 783.99, 0.16, "sine", 0.14, 0.055);
      tone(880.0, 920.0, 0.18, "sine", 0.13, 0.12);
    },
    binHop(index) {
      const freq = PENTATONIC[Math.abs(index | 0) % PENTATONIC.length];
      tone(freq * 0.85, freq * 1.12, 0.14, "sine", 0.15, 0);
    },
    win() {
      try {
        if (global.WoodenAudio) global.WoodenAudio.celebrate();
      } catch (_) {
        // ignore
      }
    },
  };
})(window);
