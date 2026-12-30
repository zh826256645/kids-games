/**
 * 原木积木工坊共享木质拟声音效（纯 Web Audio API，零外部音频依赖）
 * 静音状态通过 localStorage 在首页与所有小游戏间同步。
 */
(function attachWoodenAudio(global) {
  const STORAGE_KEY = "kids-games-muted";
  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

  let ctx = null;

  function isMuted() {
    try {
      return global.localStorage.getItem(STORAGE_KEY) === "1";
    } catch (_) {
      // 无痕模式或受限环境无法访问 localStorage 时默认开启声音
      return false;
    }
  }

  function setMuted(muted) {
    try {
      global.localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
    } catch (_) {
      // 忽略受限存储写入失败
    }
  }

  function ensureContext() {
    try {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) ctx = new AudioCtx();
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        const resumed = ctx.resume();
        if (resumed && typeof resumed.catch === "function") {
          resumed.catch(() => {});
        }
      }
      return ctx;
    } catch (_) {
      return null;
    }
  }

  function playTone(freqStart, freqEnd, duration, type, peakGain) {
    if (isMuted()) return;
    try {
      const audio = ensureContext();
      if (!audio) return;

      const now = audio.currentTime;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration * 0.75);
      }

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (_) {
      // 音频受限或异常时静默降级，绝不阻断用户交互
    }
  }

  global.WoodenAudio = {
    isMuted,
    setMuted,
    toggleMute() {
      const next = !isMuted();
      setMuted(next);
      if (!next) this.woodTap();
      return next;
    },
    woodTap() {
      playTone(540, 260, 0.09, "triangle", 0.22);
    },
    marimba(index) {
      const note = PENTATONIC[Math.abs(index | 0) % PENTATONIC.length];
      playTone(note, note * 0.995, 0.28, "sine", 0.18);
    },
    celebrate() {
      if (isMuted()) return;
      [0, 2, 3, 5].forEach((n, i) => {
        setTimeout(() => this.marimba(n), i * 95);
      });
    },
  };
})(window);
