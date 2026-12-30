/**
 * 原木积木工坊 · 移车出库主交互控制器
 *
 * 完整落实 DEC-001 ~ DEC-006：
 * - 4x4 → 5x5 → 6x6 四色木珠渐进成长（50 关全开放，进度存 localStorage）
 * - 多主角实时切换（警车 / 消防车 / 救护车，偏好存 localStorage，不重置当前局面）
 * - 出口红绿灯 + 右侧木质红白栏杆三态联动 + 畅通轻推自动巡航出库
 * - 首关 2 秒静止小手教学 + 任意凌乱局面 BFS 实时提示 + 12 秒静止灯泡柔和脉动
 * - iPad 横竖屏动态精算棋盘尺寸，严格一屏无滚动、防误触
 */
(function initCarEscapeGame() {
  "use strict";

  const { ZONES, isHeroClear, getSlideBounds, solveBFS } = window.CarEscapeLevels;
  const { HERO_TYPES, HERO_BADGE_SVGS, getVehicleSvg, getHeroTopSvg } = window.CarEscapeAssets;
  const CarAudio = window.CarEscapeAudio;
  const WoodAudio = window.WoodenAudio;

  const STORAGE_PROGRESS_KEY = "kids-games-car-escape-solved-v1";
  const STORAGE_HERO_KEY = "kids-games-car-escape-hero-v1";
  const STORAGE_LAST_KEY = "kids-games-car-escape-last-v1";

  const SOUND_ON_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor" stroke="none"/><path d="M15.2 8.8a4.6 4.6 0 0 1 0 6.4"/><path d="M18.2 6.2a8.2 8.2 0 0 1 0 11.6"/></svg>';
  const SOUND_OFF_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor" stroke="none"/><path d="M16 9l5 6"/><path d="M21 9l-5 6"/></svg>';

  // DOM 引用
  const shellEl = document.getElementById("game-shell");
  const hudEl = document.querySelector(".car-hud");
  const dockEl = document.querySelector(".level-dock");
  const assemblyEl = document.getElementById("board-assembly");
  const trayEl = document.getElementById("board-tray");
  const gridEl = document.getElementById("board-grid");
  const vehiclesLayerEl = document.getElementById("vehicles-layer");
  const hintOverlayEl = document.getElementById("hint-overlay");
  const hintDashLineEl = document.getElementById("hint-dash-line");
  const hintArrowHeadEl = document.getElementById("hint-arrow-head");
  const confettiLayerEl = document.getElementById("confetti-layer");

  const homeBtn = document.getElementById("home-btn");
  const heroSwitcherEl = document.getElementById("hero-switcher");
  const zoneBeadsEl = document.getElementById("zone-beads");
  const levelBeadsEl = document.getElementById("level-beads");
  const hintBtn = document.getElementById("hint-btn");
  const undoBtn = document.getElementById("undo-btn");
  const resetBtn = document.getElementById("reset-btn");
  const prevLevelBtn = document.getElementById("prev-level-btn");
  const nextLevelBtn = document.getElementById("next-level-btn");
  const soundBtn = document.getElementById("sound-toggle");
  const fullscreenBtn = document.getElementById("fullscreen-toggle");

  const winModalEl = document.getElementById("win-modal");
  const winHeroShowcaseEl = document.getElementById("win-hero-showcase");
  const winReplayBtn = document.getElementById("win-replay-btn");
  const winNextBtn = document.getElementById("win-next-btn");

  // 状态
  const state = {
    zoneIdx: 0,
    levelIdx: 0,
    heroType: loadHeroPreference(),
    solvedSet: loadSolvedSet(),
    vehicles: [],
    positions: [],
    history: [],
    wasClear: false,
    isWon: false,
    cellSize: 90,
    cellGap: 8,
    boardInner: 384,
    activeDrag: null,
    vehicleEls: [],
    idleHintTimer: null,
    introTeachTimer: null,
    winCelebrateTimer: null,
    winModalTimer: null,
    confettiTimer: null,
    hasMovedThisLevel: false,
  };

  // ======================== 本地存储读写（容错） ========================

  function loadSolvedSet() {
    try {
      const raw = window.localStorage.getItem(STORAGE_PROGRESS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveSolvedSet() {
    try {
      window.localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify([...state.solvedSet]));
    } catch (_) {
      // 无痕模式忽略
    }
  }

  function loadHeroPreference() {
    try {
      const saved = window.localStorage.getItem(STORAGE_HERO_KEY);
      if (HERO_TYPES.includes(saved)) return saved;
    } catch (_) {
      // ignore
    }
    return "police";
  }

  function saveHeroPreference(heroType) {
    try {
      window.localStorage.setItem(STORAGE_HERO_KEY, heroType);
    } catch (_) {
      // ignore
    }
  }

  function loadLastCursor() {
    try {
      const raw = window.localStorage.getItem(STORAGE_LAST_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        Number.isInteger(parsed.zoneIdx) &&
        Number.isInteger(parsed.levelIdx) &&
        ZONES[parsed.zoneIdx] &&
        ZONES[parsed.zoneIdx].levels[parsed.levelIdx]
      ) {
        return parsed;
      }
    } catch (_) {
      // ignore
    }
    return null;
  }

  function saveLastCursor() {
    try {
      window.localStorage.setItem(
        STORAGE_LAST_KEY,
        JSON.stringify({ zoneIdx: state.zoneIdx, levelIdx: state.levelIdx })
      );
    } catch (_) {
      // ignore
    }
  }

  function levelKey(zoneIdx, levelIdx) {
    return `${ZONES[zoneIdx].id}:${levelIdx}`;
  }

  // ======================== 棋盘动态尺规（横竖屏零滚动、零裁切） ========================

  function computeLayoutMetrics() {
    if (state.activeDrag) {
      cancelActiveDrag();
    }
    const zone = ZONES[state.zoneIdx];
    const size = zone.size;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const hudH = hudEl ? hudEl.getBoundingClientRect().height : 90;
    const dockH = dockEl ? dockEl.getBoundingClientRect().height : 84;

    const frame = vw <= 600 ? 14 : 20;
    const gap = size === 4 ? (vw <= 600 ? 6 : 9) : size === 5 ? (vw <= 600 ? 5 : 8) : (vw <= 600 ? 4 : 6);
    const rampLen = vw <= 600 ? 56 : 82;

    const availH = Math.max(220, vh - hudH - dockH - frame * 2 - 22);
    const availW = Math.max(220, vw - frame * 2 - rampLen - 42);
    const maxCap = size === 4 ? 460 : size === 5 ? 490 : 520;
    const boardInner = Math.floor(Math.min(availH, availW, maxCap));

    const cellSize = (boardInner - (size - 1) * gap) / size;

    state.boardInner = boardInner;
    state.cellGap = gap;
    state.cellSize = cellSize;

    assemblyEl.style.setProperty("--grid-size", String(size));
    assemblyEl.style.setProperty("--exit-row", String(zone.exitRow));
    assemblyEl.style.setProperty("--board-inner", `${boardInner}px`);
    assemblyEl.style.setProperty("--tray-frame", `${frame}px`);
    assemblyEl.style.setProperty("--cell-gap", `${gap}px`);
    assemblyEl.style.setProperty("--ramp-len", `${rampLen}px`);

    layoutAllVehicles();
    if (hintOverlayEl.classList.contains("is-visible") && state.currentHintMove) {
      renderHintVisual(state.currentHintMove);
    }
  }

  function cellToPx(gridCoord) {
    return gridCoord * (state.cellSize + state.cellGap);
  }

  function spanToPx(len) {
    return len * state.cellSize + (len - 1) * state.cellGap;
  }

  // ======================== 渲染棋盘与车辆 ========================

  function renderGridCells() {
    const zone = ZONES[state.zoneIdx];
    const size = zone.size;
    gridEl.innerHTML = "";
    const frag = document.createDocumentFragment();
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = document.createElement("div");
        cell.className = r === zone.exitRow ? "grid-cell grid-cell--exit-lane" : "grid-cell";
        frag.appendChild(cell);
      }
    }
    gridEl.appendChild(frag);
  }

  function renderVehicles() {
    vehiclesLayerEl.innerHTML = "";
    state.vehicleEls = [];

    const frag = document.createDocumentFragment();
    state.vehicles.forEach((v, idx) => {
      const el = document.createElement("div");
      el.className = `vehicle dir-${v.dir}${idx === 0 ? " is-hero" : ""}`;
      el.dataset.index = String(idx);
      el.dataset.kind = v.kind;

      const inner = document.createElement("div");
      inner.className = "vehicle-inner";

      if (v.dir === "h") {
        inner.innerHTML = getVehicleSvg(v.kind, state.heroType);
      } else {
        const wrap = document.createElement("div");
        wrap.className = "vehicle-svg-wrap";
        wrap.innerHTML = getVehicleSvg(v.kind, state.heroType);
        inner.appendChild(wrap);
      }

      el.appendChild(inner);
      el.addEventListener("pointerdown", (e) => onVehiclePointerDown(e, idx));
      frag.appendChild(el);
      state.vehicleEls.push(el);
    });

    vehiclesLayerEl.appendChild(frag);
    layoutAllVehicles();
  }

  function layoutAllVehicles() {
    const { cellSize } = state;
    state.vehicles.forEach((v, idx) => {
      const el = state.vehicleEls[idx];
      if (!el) return;
      const w = v.dir === "h" ? spanToPx(v.len) : cellSize;
      const h = v.dir === "h" ? cellSize : spanToPx(v.len);
      el.style.width = `${w}px`;
      el.style.height = `${h}px`;

      if (v.dir === "v") {
        const wrap = el.querySelector(".vehicle-svg-wrap");
        if (wrap) {
          wrap.style.width = `${h - 6}px`;
          wrap.style.height = `${w - 6}px`;
        }
      }

      const x = v.dir === "h" ? cellToPx(state.positions[idx]) : cellToPx(v.c);
      const y = v.dir === "h" ? cellToPx(v.r) : cellToPx(state.positions[idx]);
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    });
  }

  function refreshHeroSkin() {
    const heroEl = state.vehicleEls[0];
    if (heroEl) {
      const inner = heroEl.querySelector(".vehicle-inner");
      if (inner) inner.innerHTML = getHeroTopSvg(state.heroType);
    }
    heroSwitcherEl.querySelectorAll(".hero-chip").forEach((chip) => {
      const active = chip.dataset.hero === state.heroType;
      chip.setAttribute("aria-checked", active ? "true" : "false");
    });
  }

  // ======================== 红绿灯 + 红白木质栏杆三态联动 ========================

  function syncClearState(withSound) {
    const zone = ZONES[state.zoneIdx];
    const clear = isHeroClear(zone.size, zone.exitRow, state.vehicles, state.positions);
    trayEl.classList.toggle("is-clear", clear);

    if (withSound && clear !== state.wasClear) {
      if (clear) {
        CarAudio.gateOpen();
      } else {
        CarAudio.gateClose();
      }
    }
    state.wasClear = clear;
    return clear;
  }

  // ======================== 关卡加载与切换 ========================

  function loadLevel(zoneIdx, levelIdx, options = {}) {
    cancelActiveDrag();
    clearTimers();
    hideHint();
    hideWinModal();

    state.zoneIdx = zoneIdx;
    state.levelIdx = levelIdx;
    const zone = ZONES[zoneIdx];
    const level = zone.levels[levelIdx];

    shellEl.dataset.zone = zone.id;
    state.vehicles = level.vehicles.map((v) => ({ ...v }));
    state.positions = state.vehicles.map((v) => (v.dir === "h" ? v.c : v.r));
    state.history = [];
    state.isWon = false;
    state.activeDrag = null;
    state.hasMovedThisLevel = false;

    saveLastCursor();
    renderZoneBeads();
    renderLevelBeads();
    renderGridCells();
    renderVehicles();
    computeLayoutMetrics();
    syncUndoButton();

    state.wasClear = false;
    syncClearState(false);

    // 首关（sage 第 1 关）2 秒静止自动触发小手教学示范
    if (zoneIdx === 0 && levelIdx === 0 && !options.skipTeach) {
      state.introTeachTimer = window.setTimeout(() => {
        if (!state.hasMovedThisLevel && !state.isWon && !state.activeDrag) {
          triggerBfsHint(false);
        }
      }, 2000);
    }

    resetIdleTimer();
  }

  function renderZoneBeads() {
    const activeZoneId = ZONES[state.zoneIdx].id;
    zoneBeadsEl.querySelectorAll(".zone-bead").forEach((btn) => {
      btn.setAttribute("aria-selected", btn.dataset.zone === activeZoneId ? "true" : "false");
    });
  }

  function renderLevelBeads() {
    const zone = ZONES[state.zoneIdx];
    levelBeadsEl.innerHTML = "";
    const frag = document.createDocumentFragment();
    zone.levels.forEach((_, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "level-bead";
      if (state.solvedSet.has(levelKey(state.zoneIdx, idx))) {
        btn.classList.add("is-solved");
      }
      if (idx === state.levelIdx) {
        btn.classList.add("is-current");
        btn.setAttribute("aria-selected", "true");
      } else {
        btn.setAttribute("aria-selected", "false");
      }
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-label", `关卡 ${idx + 1}`);
      btn.addEventListener("click", () => {
        WoodAudio.woodTap();
        loadLevel(state.zoneIdx, idx);
      });
      frag.appendChild(btn);
    });
    levelBeadsEl.appendChild(frag);
  }

  function syncUndoButton() {
    undoBtn.disabled = state.history.length === 0 || state.isWon;
  }

  function goToNextLevel() {
    const zone = ZONES[state.zoneIdx];
    if (state.levelIdx + 1 < zone.levels.length) {
      loadLevel(state.zoneIdx, state.levelIdx + 1);
    } else if (state.zoneIdx + 1 < ZONES.length) {
      loadLevel(state.zoneIdx + 1, 0);
    } else {
      loadLevel(0, 0);
    }
  }

  function goToPrevLevel() {
    if (state.levelIdx > 0) {
      loadLevel(state.zoneIdx, state.levelIdx - 1);
    } else if (state.zoneIdx > 0) {
      const prevZone = state.zoneIdx - 1;
      loadLevel(prevZone, ZONES[prevZone].levels.length - 1);
    } else {
      const lastZone = ZONES.length - 1;
      loadLevel(lastZone, ZONES[lastZone].levels.length - 1);
    }
  }

  // ======================== 单轴磁吸拖拽引擎 ========================

  function onVehiclePointerDown(e, idx) {
    if (state.isWon) return;
    if (e.pointerType === "mouse" && e.button !== undefined && e.button !== 0) return;

    // 触屏保持单指锁（防止幼龄手掌或第二指误触打断）；鼠标若残留旧拖拽态，先安全收尾再开启新拖拽
    if (state.activeDrag) {
      if (e.pointerType === "mouse" && state.activeDrag.pointerType === "mouse") {
        finishActiveDrag({ allowNudge: false });
      } else {
        return;
      }
    }

    e.preventDefault();
    clearTimers();
    hideHint();
    hintBtn.classList.remove("is-beckoning");

    const zone = ZONES[state.zoneIdx];
    const v = state.vehicles[idx];
    const el = state.vehicleEls[idx];
    if (!v || !el) return;

    const startGrid = state.positions[idx];
    const bounds = getSlideBounds(zone.size, state.vehicles, state.positions, idx);
    const clearAtStart = idx === 0 && isHeroClear(zone.size, zone.exitRow, state.vehicles, state.positions);
    const maxGrid = clearAtStart ? zone.size - v.len + 1.35 : bounds.max;

    let hasCapture = false;
    try {
      el.setPointerCapture(e.pointerId);
      hasCapture = typeof el.hasPointerCapture === "function" ? el.hasPointerCapture(e.pointerId) : true;
    } catch (_) {
      // 某些自动化模拟指针或受限环境可能无 capture id，完全依赖 window 全局监听兜底
      hasCapture = false;
    }

    el.classList.remove("is-nudge-h", "is-nudge-v");
    el.classList.add("is-dragging");
    document.body.classList.add("is-car-dragging");
    WoodAudio.woodTap();

    state.activeDrag = {
      idx,
      el,
      pointerId: e.pointerId,
      pointerType: e.pointerType || "mouse",
      hasCapture,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startGrid,
      curGrid: startGrid,
      lastTickGrid: startGrid,
      minGrid: bounds.min,
      maxGrid,
      clearAtStart,
      bumpedSide: null,
      movedPx: 0,
    };

    window.addEventListener("pointermove", onGlobalPointerMove, { passive: false });
    window.addEventListener("pointerup", onGlobalPointerEnd);
    window.addEventListener("pointercancel", onGlobalPointerEnd);
    window.addEventListener("blur", onDragInterrupt);
    window.addEventListener("contextmenu", onDragContextMenu);
    document.addEventListener("visibilitychange", onVisibilityInterrupt);
    if (state.activeDrag.pointerType === "mouse") {
      window.addEventListener("mouseup", onGlobalMouseUpFallback);
    }
    if (hasCapture) {
      el.addEventListener("lostpointercapture", onVehicleLostPointerCapture);
    }
  }

  function onGlobalPointerMove(e) {
    const drag = state.activeDrag;
    if (!drag || e.pointerId !== drag.pointerId) return;

    // 桌面鼠标核心防粘连兜底：左键已松开（bit 0 为 0）说明漏接了 pointerup，立即收口落格
    if (e.pointerType === "mouse" && typeof e.buttons === "number" && (e.buttons & 1) === 0) {
      finishActiveDrag({ allowNudge: false });
      return;
    }

    e.preventDefault();

    const v = state.vehicles[drag.idx];
    const el = drag.el;
    if (!v || !el) {
      cancelActiveDrag();
      return;
    }
    const stepPx = state.cellSize + state.cellGap;
    if (stepPx <= 0) return;

    const deltaPx = v.dir === "h" ? e.clientX - drag.startClientX : e.clientY - drag.startClientY;
    drag.movedPx = Math.max(drag.movedPx, Math.abs(deltaPx));

    const rawGrid = drag.startGrid + deltaPx / stepPx;
    let clamped = rawGrid;

    if (rawGrid < drag.minGrid) {
      // 撞到小端障碍/边框：温和阻尼 + 闷木声
      const over = rawGrid - drag.minGrid;
      clamped = drag.minGrid + Math.max(-0.08, over * 0.16);
      if (drag.bumpedSide !== "min" && rawGrid < drag.minGrid - 0.12) {
        drag.bumpedSide = "min";
        CarAudio.bump();
      }
    } else if (rawGrid > drag.maxGrid) {
      const over = rawGrid - drag.maxGrid;
      clamped = drag.maxGrid + Math.min(0.08, over * 0.16);
      if (drag.bumpedSide !== "max" && rawGrid > drag.maxGrid + 0.12) {
        drag.bumpedSide = "max";
        CarAudio.bump();
      }
    } else {
      drag.bumpedSide = null;
    }

    drag.curGrid = clamped;

    // 跨过整数格时发出木槽咔哒声
    const nearest = Math.round(Math.max(drag.minGrid, Math.min(drag.maxGrid, clamped)));
    if (nearest !== drag.lastTickGrid) {
      drag.lastTickGrid = nearest;
      CarAudio.tick();
    }

    const x = v.dir === "h" ? cellToPx(clamped) : cellToPx(v.c);
    const y = v.dir === "h" ? cellToPx(v.r) : cellToPx(clamped);
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;

    // 畅通态下主角向右拖出出口阈值直接触发丝滑自动出警巡航！
    const zone = ZONES[state.zoneIdx];
    if (drag.clearAtStart && clamped >= zone.size - v.len + 0.35) {
      finishDragAndTriggerWin();
    }
  }

  function onGlobalPointerEnd(e) {
    const drag = state.activeDrag;
    if (!drag || e.pointerId !== drag.pointerId) return;
    finishActiveDrag({ allowNudge: e.type === "pointerup" });
  }

  function onGlobalMouseUpFallback(e) {
    const drag = state.activeDrag;
    if (!drag || drag.pointerType !== "mouse") return;
    if (e.button !== undefined && e.button !== 0 && typeof e.buttons === "number" && (e.buttons & 1) !== 0) {
      return;
    }
    finishActiveDrag({ allowNudge: false });
  }

  function onVehicleLostPointerCapture(e) {
    const drag = state.activeDrag;
    if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.pointerId)) return;
    finishActiveDrag({ allowNudge: false });
  }

  function onDragContextMenu(e) {
    if (!state.activeDrag) return;
    e.preventDefault();
    finishActiveDrag({ allowNudge: false });
  }

  function onDragInterrupt() {
    if (!state.activeDrag) return;
    finishActiveDrag({ allowNudge: false });
  }

  function onVisibilityInterrupt() {
    if (document.hidden && state.activeDrag) {
      finishActiveDrag({ allowNudge: false });
    }
  }

  function cleanupDragState(drag) {
    if (!drag) return;
    const el = drag.el;
    if (el) {
      el.classList.remove("is-dragging");
      el.removeEventListener("lostpointercapture", onVehicleLostPointerCapture);
      if (drag.hasCapture) {
        try {
          if (typeof el.hasPointerCapture !== "function" || el.hasPointerCapture(drag.pointerId)) {
            el.releasePointerCapture(drag.pointerId);
          }
        } catch (_) {
          // ignore
        }
      }
    }

    document.body.classList.remove("is-car-dragging");

    window.removeEventListener("pointermove", onGlobalPointerMove);
    window.removeEventListener("pointerup", onGlobalPointerEnd);
    window.removeEventListener("pointercancel", onGlobalPointerEnd);
    window.removeEventListener("mouseup", onGlobalMouseUpFallback);
    window.removeEventListener("blur", onDragInterrupt);
    window.removeEventListener("contextmenu", onDragContextMenu);
    document.removeEventListener("visibilitychange", onVisibilityInterrupt);
  }

  function finishActiveDrag(options = {}) {
    const drag = state.activeDrag;
    if (!drag) return;
    state.activeDrag = null;
    cleanupDragState(drag);

    if (state.isWon) return;

    const zone = ZONES[state.zoneIdx];
    const v = state.vehicles[drag.idx];
    const el = drag.el;
    if (!zone || !v) return;

    const snapped = Math.round(Math.max(drag.minGrid, Math.min(drag.maxGrid, drag.curGrid)));

    // 幼龄防挫败捷径：畅通态下只要主角被明显向右推（>= 0.45 格或落点到最右两格），自动冲出缺口通关！
    if (
      drag.clearAtStart &&
      (drag.curGrid - drag.startGrid >= 0.45 || (snapped >= zone.size - v.len && drag.curGrid > drag.startGrid + 0.12))
    ) {
      triggerWinSequence();
      return;
    }

    const finalGrid = Math.max(drag.minGrid, Math.min(zone.size - v.len, snapped));

    if (finalGrid !== drag.startGrid) {
      state.history.push(state.positions.slice());
      state.positions[drag.idx] = finalGrid;
      state.hasMovedThisLevel = true;
      layoutAllVehicles();
      syncUndoButton();
      syncClearState(true);
    } else {
      layoutAllVehicles();
      // 如果只是轻点小车（位移 < 8px），沿可移动轴温柔弹性晃一下提示滑动方向
      if (options.allowNudge !== false && el && drag.movedPx < 8) {
        const cls = v.dir === "h" ? "is-nudge-h" : "is-nudge-v";
        el.classList.remove("is-nudge-h", "is-nudge-v");
        void el.offsetWidth;
        el.classList.add(cls);
      }
    }

    resetIdleTimer();
  }

  function cancelActiveDrag() {
    const drag = state.activeDrag;
    if (!drag) return;
    state.activeDrag = null;
    cleanupDragState(drag);
  }

  function finishDragAndTriggerWin() {
    cancelActiveDrag();
    triggerWinSequence();
  }

  // ======================== 通关出警动画与无文字木质庆祝 ========================

  function triggerWinSequence() {
    if (state.isWon) return;
    cancelActiveDrag();
    state.isWon = true;
    clearTimers();
    hideHint();
    hintBtn.classList.remove("is-beckoning");
    syncUndoButton();

    const zone = ZONES[state.zoneIdx];
    const heroEl = state.vehicleEls[0];
    trayEl.classList.add("is-clear");

    // 持久化已通关卡并点亮对应底部木珠
    state.solvedSet.add(levelKey(state.zoneIdx, state.levelIdx));
    saveSolvedSet();
    renderLevelBeads();

    // 主角自动加速滑出右侧短木轨
    CarAudio.heroExit(state.heroType);
    if (heroEl) {
      heroEl.classList.add("is-exiting");
      const exitX = cellToPx(zone.size + 2.2);
      const exitY = cellToPx(zone.exitRow);
      heroEl.style.transform = `translate3d(${exitX}px, ${exitY}px, 0)`;
    }

    spawnWoodConfetti();
    state.winCelebrateTimer = window.setTimeout(() => {
      state.winCelebrateTimer = null;
      if (!state.isWon) return;
      WoodAudio.celebrate();
    }, 240);

    state.winModalTimer = window.setTimeout(() => {
      state.winModalTimer = null;
      if (!state.isWon) return;
      winHeroShowcaseEl.innerHTML = getHeroTopSvg(state.heroType);
      winModalEl.hidden = false;
    }, 620);
  }

  function hideWinModal() {
    winModalEl.hidden = true;
  }

  function spawnWoodConfetti() {
    if (state.confettiTimer) {
      window.clearTimeout(state.confettiTimer);
      state.confettiTimer = null;
    }
    confettiLayerEl.innerHTML = "";
    const colors = ["#DC856B", "#91B088", "#E9C16D", "#85ABC0", "#EAD9C0"];
    const rect = trayEl.getBoundingClientRect();
    const originX = rect.right - 10;
    const originY = rect.top + rect.height * 0.45;

    for (let i = 0; i < 24; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.35;
      const dist = 70 + Math.random() * 140;
      piece.style.left = `${originX}px`;
      piece.style.top = `${originY}px`;
      piece.style.backgroundColor = colors[i % colors.length];
      piece.style.borderRadius = i % 2 === 0 ? "50%" : "4px";
      piece.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      piece.style.setProperty("--dy", `${Math.sin(angle) * dist - 40}px`);
      piece.style.setProperty("--rot", `${(Math.random() - 0.5) * 520}deg`);
      confettiLayerEl.appendChild(piece);
    }
    state.confettiTimer = window.setTimeout(() => {
      state.confettiTimer = null;
      confettiLayerEl.innerHTML = "";
    }, 1300);
  }

  // ======================== 实时 BFS 智能小手提示与 12 秒静默提醒 ========================

  function triggerBfsHint(withTapSound) {
    if (state.isWon) return;
    if (withTapSound) WoodAudio.woodTap();
    hintBtn.classList.remove("is-beckoning");

    const zone = ZONES[state.zoneIdx];
    const result = solveBFS(zone.size, zone.exitRow, state.vehicles, state.positions);
    if (!result.solvable || !result.firstMove) return;

    state.currentHintMove = result.firstMove;
    renderHintVisual(result.firstMove);
  }

  function renderHintVisual(move) {
    clearHintHighlights();
    const v = state.vehicles[move.index];
    const el = state.vehicleEls[move.index];
    if (!v || !el) return;

    el.classList.add("is-hint-target");

    const w = v.dir === "h" ? spanToPx(v.len) : state.cellSize;
    const h = v.dir === "h" ? state.cellSize : spanToPx(v.len);

    const x1 = (v.dir === "h" ? cellToPx(move.from) : cellToPx(v.c)) + w / 2;
    const y1 = (v.dir === "h" ? cellToPx(v.r) : cellToPx(move.from)) + h / 2;
    const x2 = (v.dir === "h" ? cellToPx(move.to) : cellToPx(v.c)) + w / 2;
    const y2 = (v.dir === "h" ? cellToPx(v.r) : cellToPx(move.to)) + h / 2;

    hintOverlayEl.style.setProperty("--hx1", `${x1}px`);
    hintOverlayEl.style.setProperty("--hy1", `${y1}px`);
    hintOverlayEl.style.setProperty("--hx2", `${x2}px`);
    hintOverlayEl.style.setProperty("--hy2", `${y2}px`);

    const viewSize = state.boardInner;
    const svg = document.getElementById("hint-path-svg");
    svg.setAttribute("viewBox", `0 0 ${viewSize} ${viewSize}`);

    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    const arrowLen = 14;
    const lineEndX = x2 - ux * arrowLen;
    const lineEndY = y2 - uy * arrowLen;

    hintDashLineEl.setAttribute("x1", String(x1));
    hintDashLineEl.setAttribute("y1", String(y1));
    hintDashLineEl.setAttribute("x2", String(lineEndX));
    hintDashLineEl.setAttribute("y2", String(lineEndY));

    const px = -uy;
    const py = ux;
    const p1 = `${x2},${y2}`;
    const p2 = `${lineEndX + px * 8.5},${lineEndY + py * 8.5}`;
    const p3 = `${lineEndX - px * 8.5},${lineEndY - py * 8.5}`;
    hintArrowHeadEl.setAttribute("points", `${p1} ${p2} ${p3}`);

    hintOverlayEl.classList.add("is-visible");
  }

  function clearHintHighlights() {
    state.vehicleEls.forEach((el) => el.classList.remove("is-hint-target"));
  }

  function hideHint() {
    state.currentHintMove = null;
    clearHintHighlights();
    hintOverlayEl.classList.remove("is-visible");
  }

  function clearTimers() {
    const keys = [
      "idleHintTimer",
      "introTeachTimer",
      "winCelebrateTimer",
      "winModalTimer",
      "confettiTimer",
    ];
    for (const k of keys) {
      if (state[k]) {
        window.clearTimeout(state[k]);
        state[k] = null;
      }
    }
    confettiLayerEl.innerHTML = "";
  }

  function resetIdleTimer() {
    if (state.idleHintTimer) window.clearTimeout(state.idleHintTimer);
    hintBtn.classList.remove("is-beckoning");
    if (state.isWon) return;

    // 12 秒无操作：灯泡按钮柔和闪烁提醒（不打断独立思考）
    state.idleHintTimer = window.setTimeout(() => {
      if (!state.isWon && !state.activeDrag) {
        hintBtn.classList.add("is-beckoning");
      }
    }, 12000);
  }

  // ======================== 顶部与底部事件绑定 ========================

  function initControls() {
    // 填充多主角切换器 SVG 图标
    heroSwitcherEl.querySelectorAll(".hero-chip").forEach((chip) => {
      const type = chip.dataset.hero;
      chip.innerHTML = HERO_BADGE_SVGS[type] || "";
      chip.addEventListener("click", () => {
        if (state.heroType === type) {
          CarAudio.heroSwitch(type);
          return;
        }
        state.heroType = type;
        saveHeroPreference(type);
        refreshHeroSkin();
        CarAudio.heroSwitch(type);
        if (!winModalEl.hidden) {
          winHeroShowcaseEl.innerHTML = getHeroTopSvg(state.heroType);
        }
      });
    });

    // 四色大木珠难度分区切换（全开放）
    zoneBeadsEl.querySelectorAll(".zone-bead").forEach((btn) => {
      btn.addEventListener("click", () => {
        const zIdx = ZONES.findIndex((z) => z.id === btn.dataset.zone);
        if (zIdx < 0) return;
        WoodAudio.woodTap();
        // 自动跳至该分区第一个尚未通关的关卡（全通则回到第 1 关）
        let targetLevel = 0;
        const zone = ZONES[zIdx];
        for (let i = 0; i < zone.levels.length; i++) {
          if (!state.solvedSet.has(levelKey(zIdx, i))) {
            targetLevel = i;
            break;
          }
        }
        loadLevel(zIdx, targetLevel);
      });
    });

    // 返回首页：保留原生 <a href> 零阻断直达，仅温和触发轻叩音效与按下态
    let lastHomeTapAt = 0;
    const playHomeTap = () => {
      try {
        if (WoodAudio) WoodAudio.woodTap();
      } catch (_) {
        // 音频受限时静默忽略，绝不阻断返回首页
      }
    };
    homeBtn.addEventListener("pointerdown", () => {
      lastHomeTapAt = Date.now();
      homeBtn.classList.add("is-pressed");
      playHomeTap();
    });
    const clearHomePressed = () => homeBtn.classList.remove("is-pressed");
    homeBtn.addEventListener("pointercancel", clearHomePressed);
    homeBtn.addEventListener("pointerleave", clearHomePressed);
    homeBtn.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (Date.now() - lastHomeTapAt > 400) {
        playHomeTap();
      }
    });

    // 灯泡实时 BFS 智能提示
    hintBtn.addEventListener("click", () => {
      triggerBfsHint(true);
      resetIdleTimer();
    });

    // 撤销一步
    undoBtn.addEventListener("click", () => {
      cancelActiveDrag();
      if (state.history.length === 0 || state.isWon) return;
      WoodAudio.woodTap();
      hideHint();
      state.positions = state.history.pop();
      layoutAllVehicles();
      syncUndoButton();
      syncClearState(true);
      resetIdleTimer();
    });

    // 重来本关
    resetBtn.addEventListener("click", () => {
      WoodAudio.woodTap();
      loadLevel(state.zoneIdx, state.levelIdx, { skipTeach: true });
    });

    // 底部左右切关大箭头
    prevLevelBtn.addEventListener("click", () => {
      WoodAudio.woodTap();
      goToPrevLevel();
    });

    nextLevelBtn.addEventListener("click", () => {
      WoodAudio.woodTap();
      goToNextLevel();
    });

    // 声音开关同步
    function syncSoundBtn() {
      const muted = WoodAudio.isMuted();
      soundBtn.innerHTML = muted ? SOUND_OFF_SVG : SOUND_ON_SVG;
      soundBtn.setAttribute("aria-pressed", muted ? "true" : "false");
    }
    soundBtn.addEventListener("click", () => {
      WoodAudio.toggleMute();
      syncSoundBtn();
    });
    syncSoundBtn();

    // 全屏开关挂载（PWA 独立全屏下自动隐藏）
    window.WoodenFullscreen.mountButton(fullscreenBtn);

    // 庆祝浮层按钮
    winReplayBtn.addEventListener("click", () => {
      WoodAudio.woodTap();
      loadLevel(state.zoneIdx, state.levelIdx, { skipTeach: true });
    });

    winNextBtn.addEventListener("click", () => {
      WoodAudio.woodTap();
      goToNextLevel();
    });

    // 拦截棋盘层原生拖图与右键菜单，防止桌面手势/右键打断指针流
    vehiclesLayerEl.addEventListener("dragstart", (e) => {
      e.preventDefault();
    });
    vehiclesLayerEl.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (state.activeDrag) {
        finishActiveDrag({ allowNudge: false });
      }
    });

    // iPadOS / 触屏防误滑与防捏合加固：
    // 1. 全局拦截非被动 touchmove，防止空白格/边框/竖车下滑冒泡触发页面回弹或 Safari 下滑退全屏；
    //    绝不对单指 touchstart 做全局 preventDefault，确保原生 <a href> 跳转与全部按钮点击零阻断。
    document.addEventListener(
      "touchmove",
      (e) => {
        if (e.cancelable) e.preventDefault();
      },
      { passive: false }
    );
    // 2. 拦截多指触摸与 Safari 专有捏合手势，防止幼龄手掌/双指误触缩放或捏合退全屏
    document.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches && e.touches.length > 1 && e.cancelable) {
          e.preventDefault();
        }
      },
      { passive: false }
    );
    const preventSafariGesture = (e) => {
      if (e.cancelable) e.preventDefault();
    };
    document.addEventListener("gesturestart", preventSafariGesture, { passive: false });
    document.addEventListener("gesturechange", preventSafariGesture, { passive: false });

    // 视口横竖屏/尺寸/全屏切换变更响应
    const scheduleLayoutMetrics = () => {
      computeLayoutMetrics();
      window.setTimeout(computeLayoutMetrics, 80);
    };
    window.addEventListener("resize", computeLayoutMetrics);
    window.addEventListener("orientationchange", () => {
      window.setTimeout(computeLayoutMetrics, 80);
    });
    document.addEventListener("fullscreenchange", scheduleLayoutMetrics);
    document.addEventListener("webkitfullscreenchange", scheduleLayoutMetrics);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", computeLayoutMetrics);
    }
    // 防止浏览器往返缓存（bfcache）恢复时残留按下态或活跃拖拽
    window.addEventListener("pageshow", () => {
      homeBtn.classList.remove("is-pressed");
      cancelActiveDrag();
    });
  }

  // 启动游戏
  initControls();
  refreshHeroSkin();
  const savedCursor = loadLastCursor();
  if (savedCursor) {
    loadLevel(savedCursor.zoneIdx, savedCursor.levelIdx);
  } else {
    loadLevel(0, 0);
  }
})();
