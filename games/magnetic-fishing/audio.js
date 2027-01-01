/**
 * 原木积木工坊 · 旋转磁性钓鱼盘专属拟声与轻柔八音盒旋律
 * 纯 Web Audio API，零外部音频资源，与全局 WoodenAudio 共享静音状态且全链路异常隔离。
 */
(function attachFishingAudio(global) {
  "use strict";

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

  // 轻柔温和的五声音阶原木八音盒童谣（单位：Hz，0 表示柔拍留白）
  const MUSIC_BOX_MELODY = [
    523.25, 659.25, 783.99, 659.25,
    880.0,  783.99, 659.25, 0,
    587.33, 659.25, 783.99, 587.33,
    659.25, 523.25, 523.25, 0,
    783.99, 880.0,  1046.5, 880.0,
    783.99, 659.25, 587.33, 0,
    659.25, 783.99, 587.33, 659.25,
    523.25, 0,      523.25, 0,
  ];

  // 柔和低音木琴伴奏（每 2 拍轻弹一次）
  const MUSIC_BOX_BASS = [
    261.63, 0, 329.63, 0,
    220.0,  0, 329.63, 0,
    293.66, 0, 392.0,  0,
    261.63, 0, 261.63, 0,
    392.0,  0, 329.63, 0,
    293.66, 0, 392.0,  0,
    329.63, 0, 293.66, 0,
    261.63, 0, 0,      0,
  ];

  let ctx = null;
  let musicTimer = null;
  let musicStep = 0;
  let musicRequested = false;
  let pageHidden = false;

  function isMuted() {
    try {
      return global.WoodenAudio ? global.WoodenAudio.isMuted() : false;
    } catch (_) {
      return false;
    }
  }

  function ensureContext(shouldResume) {
    try {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) ctx = new AudioCtx();
      if (shouldResume !== false && ctx.state === "suspended" && typeof ctx.resume === "function") {
        const p = ctx.resume();
        if (p && typeof p.then === "function") {
          p.then(() => {
            if (musicRequested && !isMuted() && !pageHidden && ctx && ctx.state === "running" && musicTimer === null) {
              syncMusicLoop();
            }
          }).catch(() => {});
        }
      }
      return ctx;
    } catch (_) {
      return null;
    }
  }

  function tone(freqStart, freqEnd, duration, type, peakGain, delaySec, requireRunning) {
    if (isMuted() || pageHidden) return;
    try {
      const audio = ensureContext(!requireRunning);
      if (!audio) return;
      if (requireRunning && audio.state !== "running") return;
      const start = audio.currentTime + (delaySec || 0);
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(Math.max(40, freqStart), start);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + duration * 0.8);
      }
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(peakGain, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(start);
      osc.stop(start + duration + 0.025);
    } catch (_) {
      // 静默降级，绝不阻断交互
    }
  }

  function playMusicStep() {
    if (!musicRequested || isMuted() || pageHidden) return;
    // 严格校验 AudioContext 为 running 才调度音符，防止 iOS Safari 后台挂起或 bfcache 恢复时堆积齐鸣
    if (!ctx || ctx.state !== "running") return;
    const idx = musicStep % MUSIC_BOX_MELODY.length;
    const lead = MUSIC_BOX_MELODY[idx];
    const bass = MUSIC_BOX_BASS[idx];
    musicStep = (musicStep + 1) % MUSIC_BOX_MELODY.length;

    if (lead > 0) {
      // 温润八音盒泛音叠层，轻柔不刺耳
      tone(lead, lead * 0.998, 0.36, "sine", 0.068, 0, true);
      tone(lead * 2, lead * 1.995, 0.14, "sine", 0.018, 0, true);
    }
    if (bass > 0) {
      tone(bass, bass * 0.995, 0.42, "triangle", 0.036, 0.01, true);
    }
  }

  function stopMusicLoop() {
    if (musicTimer !== null) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function syncMusicLoop() {
    stopMusicLoop();
    if (!musicRequested || isMuted() || pageHidden) return;
    ensureContext(true);
    playMusicStep();
    musicTimer = setInterval(playMusicStep, 420);
  }

  global.FishingAudio = {
    unlock() {
      ensureContext();
      if (musicRequested && !isMuted() && !pageHidden && musicTimer === null) {
        syncMusicLoop();
      }
    },

    setMusicEnabled(enabled) {
      musicRequested = Boolean(enabled);
      syncMusicLoop();
    },

    syncMute() {
      syncMusicLoop();
    },

    setPageHidden(hidden) {
      pageHidden = Boolean(hidden);
      syncMusicLoop();
    },

    dispose() {
      musicRequested = false;
      stopMusicLoop();
    },

    woodTap() {
      try {
        if (global.WoodenAudio) {
          global.WoodenAudio.woodTap();
          return;
        }
      } catch (_) {
        // fallback below
      }
      tone(540, 260, 0.09, "triangle", 0.2, 0);
    },

    switchClick() {
      tone(420, 620, 0.06, "triangle", 0.17, 0);
      tone(740, 520, 0.05, "sine", 0.09, 0.03);
    },

    magnetLock() {
      // 轻巧的磁铁“哒”吸合双音
      tone(740, 1080, 0.075, "sine", 0.13, 0);
      tone(1180, 960, 0.06, "triangle", 0.11, 0.04);
    },

    catchLift() {
      // 吊出鱼洞的俏皮“啵咻”
      tone(340, 720, 0.14, "sine", 0.18, 0);
      tone(660, 880, 0.11, "triangle", 0.11, 0.05);
    },

    basketReady() {
      // 拎鱼对准编织鱼桶口时的温润轻铃提示
      tone(783.99, 880, 0.12, "sine", 0.1, 0);
      tone(1046.5, 1046.5, 0.09, "triangle", 0.06, 0.045);
    },

    hookRelease() {
      // 桶口松钩脱开的轻巧木质咔哒
      tone(620, 420, 0.06, "triangle", 0.12, 0);
    },

    fishSlipEscape() {
      // 半路松手或 3 秒未接手挣脱滑出的俏皮轻滑音（无挫败刺耳感）
      tone(540, 310, 0.13, "sine", 0.13, 0);
      tone(420, 260, 0.1, "triangle", 0.08, 0.04);
    },

    waterPlop() {
      // 小鱼温和“扑通”滑回旋转鱼槽的可爱水波双音
      tone(240, 150, 0.09, "sine", 0.15, 0);
      tone(310, 520, 0.11, "sine", 0.12, 0.045);
    },

    bucketPlop(count) {
      // 落入编织鱼桶的温润木琴音阶
      const note = PENTATONIC[Math.abs((count || 0) | 0) % PENTATONIC.length];
      tone(300, 190, 0.08, "triangle", 0.18, 0);
      tone(note, note * 1.01, 0.26, "sine", 0.17, 0.035);
    },

    closedFishBoop() {
      // 轻触闭嘴鱼的温和俏皮木嘟声（无挫败感）
      tone(290, 210, 0.085, "sine", 0.14, 0);
      tone(240, 280, 0.07, "triangle", 0.09, 0.055);
    },

    windmillSpin(isFast) {
      const base = isFast ? 560 : 420;
      for (let i = 0; i < 4; i++) {
        tone(base + i * 55, base * 0.72, 0.055, "triangle", 0.11, i * 0.055);
      }
    },

    signFlip() {
      tone(460, 320, 0.07, "triangle", 0.17, 0);
      tone(620, 520, 0.08, "sine", 0.12, 0.05);
    },

    palmShake() {
      tone(360, 250, 0.07, "triangle", 0.15, 0);
      tone(523.25, 480, 0.12, "sine", 0.12, 0.06);
      tone(659.25, 620, 0.13, "sine", 0.11, 0.13);
    },

    sunChime() {
      [0, 2, 3, 5].forEach((idx, i) => {
        const f = PENTATONIC[idx];
        tone(f, f * 1.01, 0.24, "sine", 0.13, i * 0.065);
      });
    },

    bubblePop() {
      tone(320, 740, 0.1, "sine", 0.16, 0);
      tone(440, 920, 0.09, "sine", 0.12, 0.08);
    },

    fishPopup(index) {
      const f = PENTATONIC[Math.abs(index | 0) % PENTATONIC.length];
      tone(f * 0.7, f * 1.04, 0.11, "sine", 0.1, 0);
    },

    celebrate() {
      const notes = [0, 2, 3, 5, 4, 6];
      notes.forEach((n, i) => {
        const f = PENTATONIC[n % PENTATONIC.length];
        tone(f, f * 1.005, 0.34, "sine", 0.16, i * 0.085);
        tone(f * 0.5, f * 0.5, 0.28, "triangle", 0.07, i * 0.085);
      });
    },
  };
})(window);
