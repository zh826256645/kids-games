/**
 * 原木积木工坊 · 剪剪拼木盒主控引擎（融合方案 D · v2 前两区纯异形拼图 + 后两区限次巧剪）
 *
 * 完整落实 DEC-001 ~ DEC-013 与既有不可删护栏：
 * - 四色木珠 36 关全开放、本地 v2 键保存通关进度与上次关卡
 * - 绿/黄前两区（18 关）无剪刀纯异形拼图（隐藏剪刀托座与小木屋，布垫全幅自适应排版）
 * - 蓝/橙后两区（18 关）解锁严格限次实体圆头安全剪刀（单托座 + 1~2 颗实木计数亮珠，严禁数字）
 * - 用完次数温和淡化锁定，轻点轻晃并脉动撤销键；撤销同步恢复木珠与剪刀，零挫败
 * - 右下角掀盖笑脸小木屋仅在存在余料的关卡显示
 * - 两段式零文字灯泡提示严格受剩余剪裁次数约束（绿区误旋转智能回退提示旋回；剪偏/次数不足温和引导撤销）
 * - 凹形异形木块 .piece-hit-shape 精确命中 + 全链路全局 window 防粘连拖拽 + iPad 单屏防下滑退全屏与防捏合 + 全异步定时器统一清理
 */
(function initBlockPuzzleGame() {
  "use strict";

  const {
    ZONES,
    normalizeCells,
    getBounds,
    rotateCellsCW,
    applyCut,
    getCutLines,
    solveTiling,
    solvePuzzleWithCuts,
  } = window.BlockPuzzleLevels;

  const WoodAudio = window.WoodenAudio;
  const PuzzleAudio = window.BlockPuzzleAudio;

  const STORAGE_SOLVED_KEY = "kids-games-block-puzzle-solved-v2";
  const STORAGE_LAST_KEY = "kids-games-block-puzzle-last-v2";

  const SOUND_ON_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor" stroke="none"/><path d="M15.2 8.8a4.6 4.6 0 0 1 0 6.4"/><path d="M18.2 6.2a8.2 8.2 0 0 1 0 11.6"/></svg>';
  const SOUND_OFF_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor" stroke="none"/><path d="M16 9l5 6"/><path d="M21 9l-5 6"/></svg>';

  const PALETTE = {
    coral: { fill: "#DC856B", lip: "#B5624A", carve: "#994D38", eye: "#763523", blush: "#F4C7A9" },
    sage:  { fill: "#91B088", lip: "#6D8C65", carve: "#53704C", eye: "#41583B", blush: "#E69A87" },
    honey: { fill: "#E9C16D", lip: "#C29A47", carve: "#9C772D", eye: "#6E521C", blush: "#DC856B" },
    sky:   { fill: "#85ABC0", lip: "#61879C", carve: "#486B7F", eye: "#365363", blush: "#E69A87" },
  };

  // DOM 引用
  const shellEl = document.getElementById("game-shell");
  const hudEl = document.querySelector(".puzzle-hud");
  const stageEl = document.getElementById("play-stage");
  const bottomBarEl = document.querySelector(".bottom-bar");

  const frameEl = document.getElementById("storybook-frame");
  const wellEl = document.getElementById("cookie-well");
  const gridEl = document.getElementById("board-grid");
  const previewLayerEl = document.getElementById("tray-preview-layer");
  const trayPiecesLayerEl = document.getElementById("tray-pieces-layer");

  const matEl = document.getElementById("linen-mat");
  const matPiecesLayerEl = document.getElementById("mat-pieces-layer");
  const houseBinEl = document.getElementById("house-bin");

  const homeBtn = document.getElementById("home-btn");
  const zoneBeadsEl = document.getElementById("zone-beads");
  const levelBeadsEl = document.getElementById("level-beads");
  const prevLevelBtn = document.getElementById("prev-level-btn");
  const nextLevelBtn = document.getElementById("next-level-btn");
  const resetBtn = document.getElementById("reset-btn");
  const fullscreenBtn = document.getElementById("fullscreen-toggle");
  const soundBtn = document.getElementById("sound-toggle");

  const scissorsCradleEl = document.getElementById("scissors-cradle");
  const cutBeadsEl = document.getElementById("cut-beads");
  const cradleScissorsHomeEl = document.getElementById("cradle-scissors-home");
  const rotateBtn = document.getElementById("rotate-btn");
  const undoBtn = document.getElementById("undo-btn");
  const hintBtn = document.getElementById("hint-btn");

  const hintLayerEl = document.getElementById("hint-layer");
  const dragLayerEl = document.getElementById("drag-layer");
  const floatingScissorsEl = document.getElementById("floating-scissors");
  const confettiLayerEl = document.getElementById("confetti-layer");

  const winModalEl = document.getElementById("win-modal");
  const winReplayBtn = document.getElementById("win-replay-btn");
  const winNextBtn = document.getElementById("win-next-btn");

  // 实体圆头儿童安全剪刀 SVG（真实交叉双臂：上刀片连下把手、下刀片连上把手，围绕铆钉 44,48 自然张合）
  function getScissorsSvgMarkup() {
    return `
      <svg class="scissors-svg" viewBox="0 0 96 96" fill="none" aria-hidden="true">
        <g class="blade-lower">
          <path d="M44 48 L82 52 C85 52 86 49 84 46 L44 44 Z" fill="#6F96AC" stroke="#486B7F" stroke-width="2.4" stroke-linejoin="round" />
          <path d="M26 36 L44 48" stroke="#6B5039" stroke-width="4" stroke-linecap="round" />
          <circle cx="19" cy="31" r="10.5" fill="#FFF8EC" stroke="#DC856B" stroke-width="4.8" />
          <circle cx="19" cy="31" r="10.5" stroke="#6B5039" stroke-width="2" />
        </g>
        <g class="blade-upper">
          <path d="M44 48 L82 44 C85 44 86 47 84 50 L44 52 Z" fill="#85ABC0" stroke="#486B7F" stroke-width="2.4" stroke-linejoin="round" />
          <path d="M26 60 L44 48" stroke="#6B5039" stroke-width="4" stroke-linecap="round" />
          <circle cx="19" cy="65" r="10.5" fill="#FFF8EC" stroke="#DC856B" stroke-width="4.8" />
          <circle cx="19" cy="65" r="10.5" stroke="#6B5039" stroke-width="2" />
        </g>
        <circle cx="44" cy="48" r="5" fill="#E9C16D" stroke="#6B5039" stroke-width="2.4" />
        <circle cx="43" cy="47" r="1.5" fill="#FFFDF8" />
      </svg>
    `;
  }

  cradleScissorsHomeEl.innerHTML = getScissorsSvgMarkup();
  floatingScissorsEl.innerHTML = getScissorsSvgMarkup();

  // ======================== 状态与异步定时器管家 ========================

  const state = {
    zoneIdx: 0,
    levelIdx: 0,
    solvedSet: loadSolvedSet(),
    pieces: [],
    cutsUsed: 0,
    nextPieceSeq: 1,
    selectedPieceId: null,
    history: [],
    isWon: false,
    isBusy: false, // 自动代做或过关回收动画期间短暂锁交互

    // 布局尺规
    isPortrait: false,
    cellSize: 78,
    cellGap: 8,
    wellPad: 10,
    framePad: 22,
    matWidth: 460,
    matHeight: 380,
    matCellSize: 72,
    matCellGap: 6,

    // 拖拽与剪刀态
    activeBlockDrag: null,
    activeScissorsDrag: null,

    // 提示态（DEC-006 两段式）
    activeHint: null,
    hasActedThisLevel: false,

    // 统一定时器集合（切关/重来/撤销全清）
    timers: new Set(),
    idleHintTimer: null,
    introTeachTimer: null,
  };

  function scheduleTimer(fn, ms) {
    const id = window.setTimeout(() => {
      state.timers.delete(id);
      fn();
    }, ms);
    state.timers.add(id);
    return id;
  }

  function clearAllTimers() {
    state.timers.forEach((id) => window.clearTimeout(id));
    state.timers.clear();
    if (state.idleHintTimer) {
      window.clearTimeout(state.idleHintTimer);
      state.idleHintTimer = null;
    }
    if (state.introTeachTimer) {
      window.clearTimeout(state.introTeachTimer);
      state.introTeachTimer = null;
    }
    confettiLayerEl.innerHTML = "";
  }

  // ======================== 本地存储读写（异常隔离） ========================

  function loadSolvedSet() {
    try {
      const raw = window.localStorage.getItem(STORAGE_SOLVED_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveSolvedSet() {
    try {
      window.localStorage.setItem(STORAGE_SOLVED_KEY, JSON.stringify([...state.solvedSet]));
    } catch (_) {
      // 无痕或受限存储忽略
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

  function getCurrentLevel() {
    return ZONES[state.zoneIdx].levels[state.levelIdx];
  }

  function levelHasScissors(lvl) {
    const target = lvl || getCurrentLevel();
    return (target.maxCuts || 0) > 0;
  }

  function levelHasHouseBin(lvl) {
    const target = lvl || getCurrentLevel();
    return Boolean(target.hasLeftover);
  }

  function getRemainingCuts() {
    const lvl = getCurrentLevel();
    return Math.max(0, (lvl.maxCuts || 0) - state.cutsUsed);
  }

  function renderCutCounter(restoredFromCount) {
    const lvl = getCurrentLevel();
    const maxCuts = lvl.maxCuts || 0;
    const remaining = getRemainingCuts();
    cutBeadsEl.innerHTML = "";

    if (maxCuts <= 0) {
      scissorsCradleEl.classList.remove("is-spent");
      return;
    }

    const frag = document.createDocumentFragment();
    for (let i = 0; i < maxCuts; i++) {
      const bead = document.createElement("span");
      bead.className = "cut-bead";
      const isLit = i < remaining;
      if (!isLit) {
        bead.classList.add("is-spent");
      } else if (typeof restoredFromCount === "number" && i >= restoredFromCount) {
        bead.classList.add("is-restored");
      }
      frag.appendChild(bead);
    }
    cutBeadsEl.appendChild(frag);
    scissorsCradleEl.classList.toggle("is-spent", remaining <= 0);
  }

  function syncLevelToolsVisibility() {
    const lvl = getCurrentLevel();
    scissorsCradleEl.hidden = !levelHasScissors(lvl);
    houseBinEl.hidden = !levelHasHouseBin(lvl);
    renderCutCounter();
  }

  function levelKey(zIdx, lIdx) {
    return ZONES[zIdx].levels[lIdx].id;
  }

  // ======================== 自适应单屏尺规（iPad 横竖屏零滚动零裁切） ========================

  function computeLayoutMetrics() {
    cancelAnyDrag();
    const lvl = getCurrentLevel();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isPortrait = vh > vw * 1.02;
    state.isPortrait = isPortrait;
    stageEl.classList.toggle("is-portrait", isPortrait);

    const hudH = hudEl ? hudEl.getBoundingClientRect().height : 84;
    const bottomH = bottomBarEl ? bottomBarEl.getBoundingClientRect().height : 96;
    const availW = Math.max(300, vw - (vw <= 620 ? 28 : 52));
    const availH = Math.max(260, vh - hudH - bottomH - 22);

    const maxDim = Math.max(lvl.rows, lvl.cols);
    const framePad = vw <= 620 ? 15 : 22;
    const wellPad = vw <= 620 ? 7 : 10;
    const cellGap = maxDim >= 5 ? 6 : 8;

    let maxTrayOuter;
    let matW;
    let matH;

    if (!isPortrait) {
      const gapX = 26;
      const trayBudgetW = (availW - gapX) * 0.47;
      maxTrayOuter = Math.min(trayBudgetW, availH - 6, 468);
      const innerAvail = Math.max(180, maxTrayOuter - framePad * 2 - wellPad * 2);
      state.cellSize = Math.floor((innerAvail - (maxDim - 1) * cellGap) / maxDim);
      state.cellSize = Math.max(44, Math.min(state.cellSize, 102));

      const trayW = state.cellSize * lvl.cols + (lvl.cols - 1) * cellGap + wellPad * 2 + framePad * 2;
      const trayH = state.cellSize * lvl.rows + (lvl.rows - 1) * cellGap + wellPad * 2 + framePad * 2;

      matW = Math.min(540, Math.max(260, Math.floor(availW - trayW - gapX)));
      matH = Math.min(availH - 6, Math.max(trayH, Math.min(460, Math.floor(availH * 0.94))));
    } else {
      const gapY = 16;
      const trayBudgetH = (availH - gapY) * 0.52;
      maxTrayOuter = Math.min(availW - 8, trayBudgetH, 456);
      const innerAvail = Math.max(170, maxTrayOuter - framePad * 2 - wellPad * 2);
      state.cellSize = Math.floor((innerAvail - (maxDim - 1) * cellGap) / maxDim);
      state.cellSize = Math.max(42, Math.min(state.cellSize, 96));

      const trayH = state.cellSize * lvl.rows + (lvl.rows - 1) * cellGap + wellPad * 2 + framePad * 2;
      matW = Math.min(availW - 4, 680);
      matH = Math.max(180, Math.floor(availH - trayH - gapY));
    }

    state.cellGap = cellGap;
    state.wellPad = wellPad;
    state.framePad = framePad;
    state.matWidth = matW;
    state.matHeight = matH;

    // 初始默认待放尺规（后续 layoutMatPiecesInitial 会按真实流式排版迭代校准至零重叠）
    state.matCellSize = Math.max(24, Math.min(state.cellSize, 84));
    state.matCellGap = Math.max(3, Math.round(state.matCellSize * 0.08));

    // 应用木盒和布垫尺寸
    const wellW = state.cellSize * lvl.cols + (lvl.cols - 1) * cellGap + wellPad * 2;
    const wellH = state.cellSize * lvl.rows + (lvl.rows - 1) * cellGap + wellPad * 2;

    frameEl.style.width = `${wellW + framePad * 2}px`;
    frameEl.style.height = `${wellH + framePad * 2}px`;
    frameEl.style.padding = `${framePad}px`;

    wellEl.style.width = `${wellW}px`;
    wellEl.style.height = `${wellH}px`;

    gridEl.style.padding = `${wellPad}px`;
    gridEl.style.gap = `${cellGap}px`;
    gridEl.style.gridTemplateColumns = `repeat(${lvl.cols}, ${state.cellSize}px)`;
    gridEl.style.gridTemplateRows = `repeat(${lvl.rows}, ${state.cellSize}px)`;

    matEl.style.width = `${matW}px`;
    matEl.style.height = `${matH}px`;
  }

  function trayCellOrigin(r, c) {
    return {
      x: state.wellPad + c * (state.cellSize + state.cellGap),
      y: state.wellPad + r * (state.cellSize + state.cellGap),
    };
  }

  // ======================== 积木渲染器（任意多联骨牌一体实木造型 + 蒙氏彩绘笑脸） ========================

  function piecePixelDimensions(cells, unitSize, unitGap) {
    const b = getBounds(cells);
    return {
      rows: b.rows,
      cols: b.cols,
      width: b.cols * unitSize + (b.cols - 1) * unitGap,
      height: b.rows * unitSize + (b.rows - 1) * unitGap,
    };
  }

  /**
   * 为任意形状积木挑选最自然美观的笑脸锚点：
   * - 若是实心矩形，且列数为偶数，直接放在几何正中心；列数为奇数（如 1x5）也正好落在中间格正中心，避开所有切缝！
   * - 若是异形（L / T / 阶梯），放在连通度最高且最靠质心的实体格中心，确保笑脸绝不悬空在缺口外！
   */
  function pickFaceAnchor(cells, unitSize, unitGap) {
    const b = getBounds(cells);
    const step = unitSize + unitGap;
    const isRect = cells.length === b.rows * b.cols;
    if (isRect) {
      return {
        x: (b.cols * unitSize + (b.cols - 1) * unitGap) / 2,
        y: (b.rows * unitSize + (b.rows - 1) * unitGap) / 2,
        scale: Math.min(1.12, Math.max(0.72, unitSize / 76)),
      };
    }

    const cellSet = new Set(cells.map(([r, c]) => r + "," + c));
    let sumR = 0;
    let sumC = 0;
    cells.forEach(([r, c]) => {
      sumR += r;
      sumC += c;
    });
    const avgR = sumR / cells.length;
    const avgC = sumC / cells.length;

    let bestCell = cells[0];
    let bestScore = -Infinity;
    for (let i = 0; i < cells.length; i++) {
      const [r, c] = cells[i];
      let neighbors = 0;
      if (cellSet.has(r - 1 + "," + c)) neighbors++;
      if (cellSet.has(r + 1 + "," + c)) neighbors++;
      if (cellSet.has(r + "," + (c - 1))) neighbors++;
      if (cellSet.has(r + "," + (c + 1))) neighbors++;
      const dist = Math.hypot(r - avgR, c - avgC);
      const score = neighbors * 1.35 - dist;
      if (score > bestScore) {
        bestScore = score;
        bestCell = [r, c];
      }
    }

    return {
      x: bestCell[1] * step + unitSize / 2,
      y: bestCell[0] * step + unitSize / 2,
      scale: Math.min(0.95, Math.max(0.68, unitSize / 82)),
    };
  }

  function buildPieceSvg(piece, unitSize, unitGap, isPlaced) {
    const pal = PALETTE[piece.color] || PALETTE.coral;
    const { width, height } = piecePixelDimensions(piece.cells, unitSize, unitGap);
    const step = unitSize + unitGap;
    const radius = Math.max(10, Math.round(unitSize * 0.24));
    const lipH = Math.max(5, Math.round(unitSize * 0.085));
    const cellSet = new Set(piece.cells.map(([r, c]) => r + "," + c));

    // 生成一体实体积木的矩形与相邻格桥接，使 L/T/阶梯块浑然一体
    function shapeRects(dy, inset) {
      let out = "";
      const ins = inset || 0;
      for (let i = 0; i < piece.cells.length; i++) {
        const [r, c] = piece.cells[i];
        const x = c * step + ins;
        const y = r * step + dy + ins;
        const w = unitSize - ins * 2;
        const h = unitSize - ins * 2;
        out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.max(4, radius - ins)}" />`;

        // 向右桥接相邻格
        if (cellSet.has(r + "," + (c + 1))) {
          out += `<rect x="${x + w - radius}" y="${y}" width="${unitGap + radius * 2}" height="${h}" />`;
        }
        // 向下桥接相邻格
        if (cellSet.has(r + 1 + "," + c)) {
          out += `<rect x="${x}" y="${y + h - radius}" width="${w}" height="${unitGap + radius * 2}" />`;
        }
        // 2x2 满角填补，确保实心拐角无缝
        if (
          cellSet.has(r + "," + (c + 1)) &&
          cellSet.has(r + 1 + "," + c) &&
          cellSet.has(r + 1 + "," + (c + 1))
        ) {
          out += `<rect x="${x + w - radius}" y="${y + h - radius}" width="${unitGap + radius * 2}" height="${unitGap + radius * 2}" />`;
        }
      }
      return out;
    }

    // 内部共享格缝虚线（帮助 3.5 岁看清单位格数）
    let seamLines = "";
    const padLine = Math.max(8, Math.round(unitSize * 0.14));
    for (let i = 0; i < piece.cells.length; i++) {
      const [r, c] = piece.cells[i];
      if (cellSet.has(r + "," + (c + 1))) {
        const lx = c * step + unitSize + unitGap / 2;
        seamLines += `<line x1="${lx}" y1="${r * step + padLine}" x2="${lx}" y2="${r * step + unitSize - padLine}" />`;
      }
      if (cellSet.has(r + 1 + "," + c)) {
        const ly = r * step + unitSize + unitGap / 2;
        seamLines += `<line x1="${c * step + padLine}" y1="${ly}" x2="${c * step + unitSize - padLine}" y2="${ly}" />`;
      }
    }

    // 柔和木纹细线（裁剪在木块主体内）
    const clipId = `clip-${piece.id}-${isPlaced ? "t" : "m"}-${Math.round(unitSize)}`;
    let grainLines = "";
    for (let y = 7; y < height; y += 9) {
      grainLines += `<line x1="0" y1="${y}" x2="${width}" y2="${y - 2}" stroke="rgba(255,255,255,0.08)" stroke-width="2" />`;
    }

    // 蒙氏彩绘笑脸：待放区豆豆眼微笑，落入木盒切换开心弯月眯眯眼（DEC-003）
    const face = pickFaceAnchor(piece.cells, unitSize, unitGap);
    const fs = face.scale;
    const eyeDx = 14.5 * fs;
    const eyeY = -3.5 * fs;
    const blushDx = 22.5 * fs;
    const blushY = 5 * fs;
    const mouthY = 6 * fs;

    let eyesMarkup;
    if (isPlaced) {
      // 落盘后开心弯月眯眯眼
      eyesMarkup = `
        <path d="M${-eyeDx - 6.5 * fs} ${eyeY + 2 * fs} Q${-eyeDx} ${eyeY - 6 * fs} ${-eyeDx + 6.5 * fs} ${eyeY + 2 * fs}" fill="none" stroke="${pal.eye}" stroke-width="${3.6 * fs}" stroke-linecap="round" />
        <path d="M${eyeDx - 6.5 * fs} ${eyeY + 2 * fs} Q${eyeDx} ${eyeY - 6 * fs} ${eyeDx + 6.5 * fs} ${eyeY + 2 * fs}" fill="none" stroke="${pal.eye}" stroke-width="${3.6 * fs}" stroke-linecap="round" />
      `;
    } else {
      // 待放区柔和豆豆眼
      eyesMarkup = `
        <circle cx="${-eyeDx}" cy="${eyeY}" r="${4.9 * fs}" fill="${pal.eye}" />
        <circle cx="${-eyeDx - 1.5 * fs}" cy="${eyeY - 1.6 * fs}" r="${1.7 * fs}" fill="#FFFDF8" />
        <circle cx="${eyeDx}" cy="${eyeY}" r="${4.9 * fs}" fill="${pal.eye}" />
        <circle cx="${eyeDx - 1.5 * fs}" cy="${eyeY - 1.6 * fs}" r="${1.7 * fs}" fill="#FFFDF8" />
      `;
    }

    const faceMarkup = `
      <g transform="translate(${face.x} ${face.y})">
        ${eyesMarkup}
        <ellipse cx="${-blushDx}" cy="${blushY}" rx="${6.2 * fs}" ry="${3.5 * fs}" fill="${pal.blush}" opacity="0.52" />
        <ellipse cx="${blushDx}" cy="${blushY}" rx="${6.2 * fs}" ry="${3.5 * fs}" fill="${pal.blush}" opacity="0.52" />
        <path d="M${-8 * fs} ${mouthY} Q0 ${mouthY + 8.5 * fs} ${8 * fs} ${mouthY}" fill="none" stroke="${pal.eye}" stroke-width="${3.4 * fs}" stroke-linecap="round" />
      </g>
    `;

    return `
      <svg class="piece-svg" viewBox="0 0 ${width} ${height + lipH}" width="${width}" height="${height + lipH}" fill="none">
        <defs>
          <clipPath id="${clipId}">
            ${shapeRects(0, 0)}
          </clipPath>
        </defs>
        <!-- 实木厚底唇边 -->
        <g class="piece-hit-shape" fill="${pal.lip}">${shapeRects(lipH, 0)}</g>
        <!-- 实木主体 -->
        <g class="piece-hit-shape" fill="${pal.fill}">${shapeRects(0, 0)}</g>
        <!-- 顶部温润柔光 + 底部柔阴 + 轻微木纹（无内部接缝线） -->
        <g clip-path="url(#${clipId})">
          <rect x="0" y="0" width="${width}" height="${Math.max(18, height * 0.36)}" fill="rgba(255,255,255,0.18)" />
          <rect x="0" y="${Math.max(0, height - 10)}" width="${width}" height="10" fill="rgba(80,52,28,0.08)" />
          ${grainLines}
        </g>
        <!-- 内部格缝刻线 -->
        <g stroke="${pal.carve}" stroke-opacity="0.28" stroke-width="2" stroke-dasharray="5 6" stroke-linecap="round">
          ${seamLines}
        </g>
        ${faceMarkup}
      </svg>
    `;
  }

  /**
   * 为待放区木块生成超宽暖金切槽层（融合方案 C：每条有效切缝宽度 ≥ 52px 触控友好视觉带）
   */
  function buildCutGroovesMarkup(piece, unitSize, unitGap) {
    const lines = getCutLines(piece.cells);
    if (lines.length === 0) return "";
    const step = unitSize + unitGap;
    const bandThickness = Math.max(24, Math.min(34, Math.round(unitSize * 0.38)));

    let html = '<div class="cut-grooves-layer">';
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      if (ln.axis === "v") {
        const cx = ln.pos * step - unitGap / 2;
        const top = ln.minSpan * step - 6;
        const h = (ln.maxSpan - ln.minSpan) * step - unitGap + 12;
        html += `<div class="cut-groove cut-groove--v" data-axis="v" data-pos="${ln.pos}" style="left:${cx - bandThickness / 2}px; top:${top}px; width:${bandThickness}px; height:${h}px;"></div>`;
      } else {
        const cy = ln.pos * step - unitGap / 2;
        const left = ln.minSpan * step - 6;
        const w = (ln.maxSpan - ln.minSpan) * step - unitGap + 12;
        html += `<div class="cut-groove cut-groove--h" data-axis="h" data-pos="${ln.pos}" style="left:${left}px; top:${cy - bandThickness / 2}px; width:${w}px; height:${bandThickness}px;"></div>`;
      }
    }
    html += "</div>";
    return html;
  }

  // ======================== 待放区亚麻布垫零重叠自适应排版（REV-001） ========================

  function getHouseBinSafeZone() {
    if (!levelHasHouseBin()) {
      return {
        enabled: false,
        x0: state.matWidth,
        y0: state.matHeight,
        width: 0,
        height: 0,
      };
    }
    const vw = window.innerWidth;
    let binW = 104;
    let binH = 94;
    let rightOff = 16;
    let bottomOff = 14;
    if (vw <= 480) {
      binW = 68;
      binH = 62;
      rightOff = 8;
      bottomOff = 6;
    } else if (vw <= 820) {
      binW = 86;
      binH = 78;
      rightOff = 12;
      bottomOff = 10;
    }
    const margin = 8;
    return {
      enabled: true,
      x0: state.matWidth - binW - rightOff - margin,
      y0: state.matHeight - binH - bottomOff - margin,
      width: binW + rightOff + margin,
      height: binH + bottomOff + margin,
    };
  }

  function tryPackMatPieces(matPieces, unitSize, sortByHeight) {
    const unitGap = Math.max(3, Math.round(unitSize * 0.08));
    const lipH = Math.max(4, Math.round(unitSize * 0.085));
    const tiltPad = 6; // 预留 ±1.8deg 倾角与厚底视觉边距
    const padX = Math.max(12, Math.min(22, Math.round(state.matWidth * 0.036)));
    const padY = Math.max(12, Math.min(20, Math.round(state.matHeight * 0.045)));
    const gapX = Math.max(10, Math.min(18, Math.round(unitSize * 0.24)));
    const gapY = Math.max(10, Math.min(18, Math.round(unitSize * 0.24)));
    const binZone = getHouseBinSafeZone();

    const ordered = matPieces.map((p, origIdx) => {
      const dim = piecePixelDimensions(p.cells, unitSize, unitGap);
      return {
        p,
        origIdx,
        w: dim.width,
        h: dim.height,
        boxW: dim.width + tiltPad,
        boxH: dim.height + lipH + tiltPad,
      };
    });
    if (sortByHeight) {
      ordered.sort((a, b) => (b.boxH !== a.boxH ? b.boxH - a.boxH : b.boxW - a.boxW));
    }

    const fullRowW = state.matWidth - padX * 2;
    const binSafeRowW = binZone.enabled ? binZone.x0 - padX : fullRowW;
    if (fullRowW <= 20) return null;

    // 逐行试排：若存在小木屋安全区，纵坐标落入小木屋高度的行严格限制行宽在 binZone.x0 左侧
    const rows = [];
    let curY = padY;
    let i = 0;

    while (i < ordered.length) {
      const rowItems = [];
      let rowW = 0;
      let rowH = 0;

      while (i < ordered.length) {
        const item = ordered[i];
        const nextRowH = Math.max(rowH, item.boxH);
        const entersBinY = binZone.enabled && curY + nextRowH > binZone.y0;
        const allowedW = entersBinY ? binSafeRowW : fullRowW;
        const neededW = rowItems.length === 0 ? item.boxW : rowW + gapX + item.boxW;

        if (neededW <= allowedW) {
          rowItems.push(item);
          rowW = neededW;
          rowH = nextRowH;
          i++;
        } else if (rowItems.length === 0) {
          // 即使单块也放不进该行可用宽度（说明 unitSize 仍偏大）
          return null;
        } else {
          break;
        }
      }

      rows.push({ items: rowItems, width: rowW, height: rowH, y: curY });
      curY += rowH + gapY;
    }

    const totalH = rows.reduce((acc, r) => acc + r.height, 0) + Math.max(0, rows.length - 1) * gapY;
    const usableH = state.matHeight - padY * 2;
    if (totalH > usableH) return null;

    // 计算安全垂直居中偏移（存在小木屋时，不能因下移导致上方满宽行压进小木屋！）
    let maxShiftY = Math.max(0, Math.floor((usableH - totalH) / 2));
    if (binZone.enabled) {
      for (let rIdx = 0; rIdx < rows.length; rIdx++) {
        const row = rows[rIdx];
        if (padX + row.width > binZone.x0) {
          const safeDown = Math.floor(binZone.y0 - (row.y + row.height));
          if (safeDown < 0) return null;
          maxShiftY = Math.min(maxShiftY, safeDown);
        }
      }
    }
    const shiftY = Math.max(0, maxShiftY);

    const placements = [];
    for (let rIdx = 0; rIdx < rows.length; rIdx++) {
      const row = rows[rIdx];
      const ry = row.y + shiftY;
      const entersBinY = binZone.enabled && ry + row.height > binZone.y0;
      const rowAvailW = entersBinY ? binSafeRowW : fullRowW;
      let cx = padX + Math.max(0, Math.floor((rowAvailW - row.width) / 2));

      for (let k = 0; k < row.items.length; k++) {
        const item = row.items[k];
        const px = cx + Math.floor(tiltPad / 2);
        const py = ry + Math.floor((row.height - item.boxH) / 2) + Math.floor(tiltPad / 2);

        // 严格边界与（如有）小木屋零碰撞核验
        if (px < 10 || py < 10) return null;
        if (px + item.w + 3 > state.matWidth - 10) return null;
        if (py + item.h + lipH + 3 > state.matHeight - 10) return null;
        if (binZone.enabled && px + item.w + 4 > binZone.x0 && py + item.h + lipH + 4 > binZone.y0) return null;

        placements.push({
          piece: item.p,
          origIdx: item.origIdx,
          x: px,
          y: py,
          rx1: px - 2,
          ry1: py - 2,
          rx2: px + item.w + 2,
          ry2: py + item.h + lipH + 2,
        });
        cx += item.boxW + gapX;
      }
    }

    // 显式两两碰撞核验：确保任意两块之间零重叠
    for (let a = 0; a < placements.length; a++) {
      for (let b = a + 1; b < placements.length; b++) {
        const pa = placements[a];
        const pb = placements[b];
        if (pa.rx1 < pb.rx2 && pa.rx2 > pb.rx1 && pa.ry1 < pb.ry2 && pa.ry2 > pb.ry1) {
          return null;
        }
      }
    }

    return { unitSize, unitGap, placements };
  }

  function layoutMatPiecesInitial() {
    const matPieces = state.pieces.filter((p) => p.location === "mat");
    if (matPieces.length === 0) return;

    const maxUnit = Math.min(state.cellSize, 84);
    let chosen = null;

    // 从最舒适大尺寸向下 2px 步进迭代，找到能保证零重叠且不压小木屋的最大尺寸
    for (let u = maxUnit; u >= 18; u -= 2) {
      chosen = tryPackMatPieces(matPieces, u, false) || tryPackMatPieces(matPieces, u, true);
      if (chosen) break;
    }

    // 极端窄屏极限兜底
    if (!chosen) {
      chosen = tryPackMatPieces(matPieces, 16, true) || tryPackMatPieces(matPieces, 14, true);
    }

    const tilts = [-1.4, 1.2, -1.0, 1.4, -1.2];
    if (chosen) {
      state.matCellSize = chosen.unitSize;
      state.matCellGap = chosen.unitGap;
      chosen.placements.forEach((pl) => {
        pl.piece.x = pl.x;
        pl.piece.y = pl.y;
        pl.piece.tilt = tilts[pl.origIdx % tilts.length];
      });
    }
  }

  function clampMatPosition(x, y, width, height) {
    const pad = 10;
    const lipH = Math.max(4, Math.round(state.matCellSize * 0.085));
    const maxX = Math.max(pad, state.matWidth - width - pad);
    const maxY = Math.max(pad, state.matHeight - height - lipH - pad);
    return {
      x: Math.max(pad, Math.min(maxX, x)),
      y: Math.max(pad, Math.min(maxY, y)),
    };
  }

  // ======================== 场景渲染 ========================

  function renderBoardGrid() {
    const lvl = getCurrentLevel();
    gridEl.innerHTML = "";
    const frag = document.createDocumentFragment();
    for (let r = 0; r < lvl.rows; r++) {
      for (let c = 0; c < lvl.cols; c++) {
        const cell = document.createElement("div");
        cell.className = lvl.mask[r][c] === 1 ? "cookie-cell" : "cookie-cell cookie-cell--solid";
        frag.appendChild(cell);
      }
    }
    gridEl.appendChild(frag);
  }

  function renderAllPieces(animateSplitIds) {
    trayPiecesLayerEl.innerHTML = "";
    matPiecesLayerEl.innerHTML = "";
    const splitSet = new Set(animateSplitIds || []);

    state.pieces.forEach((piece) => {
      const isPlaced = piece.location === "tray";
      const unitSize = isPlaced ? state.cellSize : state.matCellSize;
      const unitGap = isPlaced ? state.cellGap : state.matCellGap;
      const dim = piecePixelDimensions(piece.cells, unitSize, unitGap);

      const el = document.createElement("div");
      el.className = "puzzle-piece";
      el.dataset.pieceId = piece.id;
      el.style.width = `${dim.width}px`;
      el.style.height = `${dim.height}px`;

      let px;
      let py;
      let rot = 0;

      if (isPlaced) {
        const org = trayCellOrigin(piece.trayR, piece.trayC);
        px = org.x;
        py = org.y;
        rot = 0;
      } else {
        const clamped = clampMatPosition(piece.x, piece.y, dim.width, dim.height);
        piece.x = clamped.x;
        piece.y = clamped.y;
        px = piece.x;
        py = piece.y;
        rot = state.activeScissorsDrag ? 0 : piece.tilt || 0;
      }

      el.style.setProperty("--px", `${px}px`);
      el.style.setProperty("--py", `${py}px`);
      el.style.setProperty("--rot", `${rot}deg`);
      el.style.transform = `translate3d(${px}px, ${py}px, 0) rotate(${rot}deg)`;

      if (piece.id === state.selectedPieceId && !isPlaced) {
        el.classList.add("is-selected");
      }
      if (splitSet.has(piece.id)) {
        el.classList.add("is-just-split");
      }

      el.innerHTML =
        buildPieceSvg(piece, unitSize, unitGap, isPlaced) +
        (isPlaced ? "" : buildCutGroovesMarkup(piece, unitSize, unitGap));

      el.addEventListener("pointerdown", (e) => onPiecePointerDown(e, piece.id));
      el.addEventListener("dragstart", (e) => e.preventDefault());

      if (isPlaced) {
        trayPiecesLayerEl.appendChild(el);
      } else {
        matPiecesLayerEl.appendChild(el);
      }
    });

    syncActionButtons();
  }

  function renderZoneBeads() {
    const activeZoneId = ZONES[state.zoneIdx].id;
    shellEl.dataset.zone = activeZoneId;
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
        safeWoodTap();
        loadLevel(state.zoneIdx, idx);
      });
      frag.appendChild(btn);
    });
    levelBeadsEl.appendChild(frag);
  }

  function syncActionButtons() {
    undoBtn.disabled = state.history.length === 0 || state.isWon || state.isBusy;
    const hasMatPiece = state.pieces.some((p) => p.location === "mat");
    rotateBtn.disabled = !hasMatPiece || state.isWon || state.isBusy;
    hintBtn.disabled = state.isWon || state.isBusy;
  }

  function safeWoodTap() {
    try {
      if (WoodAudio) WoodAudio.woodTap();
    } catch (_) {
      // ignore
    }
  }

  // ======================== 历史快照与盘面占用检查 ========================

  function pushHistory() {
    state.history.push({
      cutsUsed: state.cutsUsed,
      pieces: state.pieces.map((p) => ({
        id: p.id,
        color: p.color,
        cells: p.cells.map(([r, c]) => [r, c]),
        location: p.location,
        trayR: p.trayR,
        trayC: p.trayC,
        x: p.x,
        y: p.y,
        tilt: p.tilt,
      })),
    });
    if (state.history.length > 60) state.history.shift();
    syncActionButtons();
  }

  function buildOccupiedMatrix(excludePieceId) {
    const lvl = getCurrentLevel();
    const occ = Array.from({ length: lvl.rows }, () => Array(lvl.cols).fill(null));
    for (let i = 0; i < state.pieces.length; i++) {
      const p = state.pieces[i];
      if (p.location !== "tray" || p.id === excludePieceId) continue;
      for (let k = 0; k < p.cells.length; k++) {
        const r = p.trayR + p.cells[k][0];
        const c = p.trayC + p.cells[k][1];
        if (r >= 0 && r < lvl.rows && c >= 0 && c < lvl.cols) {
          occ[r][c] = p.id;
        }
      }
    }
    return occ;
  }

  function canPlaceAt(cells, baseR, baseC, occ) {
    const lvl = getCurrentLevel();
    for (let i = 0; i < cells.length; i++) {
      const r = baseR + cells[i][0];
      const c = baseC + cells[i][1];
      if (r < 0 || r >= lvl.rows || c < 0 || c >= lvl.cols) return false;
      if (lvl.mask[r][c] !== 1) return false;
      if (occ[r][c] !== null) return false;
    }
    return true;
  }

  function isTrayComplete() {
    const lvl = getCurrentLevel();
    const occ = buildOccupiedMatrix(null);
    for (let r = 0; r < lvl.rows; r++) {
      for (let c = 0; c < lvl.cols; c++) {
        if (lvl.mask[r][c] === 1 && occ[r][c] === null) return false;
      }
    }
    return true;
  }

  // ======================== 关卡加载与切换 ========================

  function loadLevel(zoneIdx, levelIdx, opts) {
    cancelAnyDrag();
    clearAllTimers();
    hideHint();
    winModalEl.hidden = true;
    houseBinEl.classList.remove("is-open", "is-bounce");
    undoBtn.classList.remove("is-beckoning");
    hintBtn.classList.remove("is-beckoning");

    state.zoneIdx = zoneIdx;
    state.levelIdx = levelIdx;
    state.isWon = false;
    state.isBusy = false;
    state.cutsUsed = 0;
    state.history = [];
    state.hasActedThisLevel = false;
    state.nextPieceSeq = 1;

    const lvl = getCurrentLevel();
    state.pieces = lvl.pieces.map((p) => ({
      id: `b${state.nextPieceSeq++}`,
      color: p.color,
      cells: normalizeCells(p.cells),
      location: "mat",
      trayR: 0,
      trayC: 0,
      x: 24,
      y: 24,
      tilt: 0,
    }));
    state.selectedPieceId = state.pieces[0] ? state.pieces[0].id : null;

    saveLastCursor();
    renderZoneBeads();
    renderLevelBeads();
    syncLevelToolsVisibility();
    computeLayoutMetrics();
    renderBoardGrid();
    layoutMatPiecesInitial();
    renderAllPieces();
    resetIdleTimer();

    // 零文字温和示范：启蒙前 2 关（纯拖放）与蓝区第 1 关（首次解锁限次剪刀）
    const shouldAutoTeach =
      (!opts || !opts.skipTeach) &&
      ((zoneIdx === 0 && (levelIdx === 0 || levelIdx === 1)) || (zoneIdx === 2 && levelIdx === 0));
    if (shouldAutoTeach) {
      state.introTeachTimer = window.setTimeout(() => {
        state.introTeachTimer = null;
        if (!state.hasActedThisLevel && !state.isWon && !state.activeBlockDrag && !state.activeScissorsDrag) {
          showHintStep(false);
        }
      }, 2000);
    }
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
      const prevZ = state.zoneIdx - 1;
      loadLevel(prevZ, ZONES[prevZ].levels.length - 1);
    } else {
      const lastZ = ZONES.length - 1;
      loadLevel(lastZ, ZONES[lastZ].levels.length - 1);
    }
  }

  // ======================== 积木拖拽与轻点旋转（全局防粘连） ========================

  function onPiecePointerDown(e, pieceId) {
    if (state.isWon || state.isBusy) return;
    if (e.pointerType === "mouse" && e.button !== undefined && e.button !== 0) return;
    if (state.activeScissorsDrag) return;

    if (state.activeBlockDrag) {
      if (e.pointerType === "mouse" && state.activeBlockDrag.pointerType === "mouse") {
        finishBlockDrag(false);
      } else {
        return;
      }
    }

    const piece = state.pieces.find((p) => p.id === pieceId);
    if (!piece) return;

    e.preventDefault();
    state.hasActedThisLevel = true;
    hideHint();
    undoBtn.classList.remove("is-beckoning");
    hintBtn.classList.remove("is-beckoning");
    if (state.introTeachTimer) {
      window.clearTimeout(state.introTeachTimer);
      state.introTeachTimer = null;
    }

    const origEl = e.currentTarget;
    const rect = origEl.getBoundingClientRect();
    const isTouch = e.pointerType === "touch";
    const liftOffsetY = isTouch ? Math.min(48, Math.round(state.cellSize * 0.56)) : 0;

    // 统一按盘内尺寸在浮空层渲染拖拽块，落盘时 1:1 严丝合缝！
    const dragDim = piecePixelDimensions(piece.cells, state.cellSize, state.cellGap);
    const ratioX = Math.max(0.15, Math.min(0.85, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const ratioY = Math.max(0.15, Math.min(0.85, (e.clientY - rect.top) / Math.max(1, rect.height)));

    const ghost = document.createElement("div");
    ghost.className = "puzzle-piece is-dragging is-no-transition";
    ghost.style.width = `${dragDim.width}px`;
    ghost.style.height = `${dragDim.height}px`;
    ghost.innerHTML = buildPieceSvg(piece, state.cellSize, state.cellGap, false);

    dragLayerEl.innerHTML = "";
    dragLayerEl.appendChild(ghost);
    origEl.style.visibility = "hidden";

    const captureEl = origEl.parentElement || origEl;
    let hasCapture = false;
    try {
      captureEl.setPointerCapture(e.pointerId);
      hasCapture = true;
    } catch (_) {
      hasCapture = false;
    }

    state.selectedPieceId = piece.id;
    document.body.classList.add("is-dragging-item");
    PuzzleAudio.pick();

    state.activeBlockDrag = {
      pieceId: piece.id,
      origEl,
      captureEl,
      ghost,
      pointerId: e.pointerId,
      pointerType: e.pointerType || "mouse",
      hasCapture,
      startClientX: e.clientX,
      startClientY: e.clientY,
      curClientX: e.clientX,
      curClientY: e.clientY,
      anchorRatioX: ratioX,
      anchorRatioY: ratioY,
      dragW: dragDim.width,
      dragH: dragDim.height,
      liftOffsetY,
      movedPx: 0,
      fromLocation: piece.location,
      occ: buildOccupiedMatrix(piece.id),
      snapCandidate: null,
    };

    updateBlockDragVisual();
    attachGlobalDragListeners();
  }

  function hitsBoardBoundary(cells, baseR, baseC, lvl) {
    for (let i = 0; i < cells.length; i++) {
      const r = baseR + cells[i][0];
      const c = baseC + cells[i][1];
      if (r < 0 || r >= lvl.rows || c < 0 || c >= lvl.cols) return true;
      if (lvl.mask[r][c] !== 1) return true;
    }
    return false;
  }

  function updateBlockDragVisual() {
    const drag = state.activeBlockDrag;
    if (!drag) return;
    const piece = state.pieces.find((p) => p.id === drag.pieceId);
    if (!piece) return;

    const left = drag.curClientX - drag.dragW * drag.anchorRatioX;
    const top = drag.curClientY - drag.dragH * drag.anchorRatioY - drag.liftOffsetY;
    drag.ghost.style.transform = `translate3d(${left}px, ${top}px, 0) scale(1.03)`;

    previewLayerEl.innerHTML = "";
    drag.snapCandidate = null;

    // 待放区木块尚未进入拖动前不触发木盒预览，避免竖屏触屏轻点旋转因上抬偏移误闪预览
    if (drag.fromLocation === "mat" && drag.movedPx < 10) return;

    const frameRect = frameEl.getBoundingClientRect();
    const wellRect = wellEl.getBoundingClientRect();
    const matRect = matEl.getBoundingClientRect();

    const pieceCenterX = left + drag.dragW / 2;
    const pieceCenterY = top + drag.dragH / 2;

    const centerOnMat =
      pieceCenterX >= matRect.left &&
      pieceCenterX <= matRect.right &&
      pieceCenterY >= matRect.top &&
      pieceCenterY <= matRect.bottom;
    const pointerOnMat =
      drag.curClientX >= matRect.left &&
      drag.curClientX <= matRect.right &&
      drag.curClientY >= matRect.top &&
      drag.curClientY <= matRect.bottom;
    const centerInFrame =
      pieceCenterX >= frameRect.left &&
      pieceCenterX <= frameRect.right &&
      pieceCenterY >= frameRect.top &&
      pieceCenterY <= frameRect.bottom;

    // 布垫优先防误吸护栏：块中心进入布垫，或指针进入布垫且块中心已离木盒外框，立即脱离木盒
    if (centerOnMat || (pointerOnMat && !centerInFrame)) return;

    // 外木框重叠兜底：彻底离开木盒外框后绝不隔空拉回
    const overFrame =
      left + drag.dragW > frameRect.left &&
      left < frameRect.right &&
      top + drag.dragH > frameRect.top &&
      top < frameRect.bottom;
    if (!overFrame) return;

    // 计算相对木盒凹槽的网格落点（全盘合法位扫描 + 分方向贴边/异形内壁宽容吸附）
    const step = state.cellSize + state.cellGap;
    const relX = left - (wellRect.left + state.wellPad);
    const relY = top - (wellRect.top + state.wellPad);
    const approxC = Math.round(relX / step);
    const approxR = Math.round(relY / step);

    const b = getBounds(piece.cells);
    const lvl = getCurrentLevel();

    const outerEdgeTol = step * 1.25;
    const matEdgeTol = step * 0.85;
    const interiorTol = step * 0.92;

    let bestValid = null;
    let bestDist = Infinity;

    for (let rr = 0; rr <= lvl.rows - b.rows; rr++) {
      for (let cc = 0; cc <= lvl.cols - b.cols; cc++) {
        if (!canPlaceAt(piece.cells, rr, cc, drag.occ)) continue;

        const dx = relX - cc * step;
        const dy = relY - rr * step;
        const absDx = Math.abs(dx);
        const absDy = Math.abs(dy);

        const wallX = dx !== 0 && hitsBoardBoundary(piece.cells, rr, cc + Math.sign(dx), lvl);
        const wallY = dy !== 0 && hitsBoardBoundary(piece.cells, rr + Math.sign(dy), cc, lvl);

        if (!wallX && !wallY) {
          const dist = Math.hypot(dx, dy);
          if (dist <= interiorTol && dist < bestDist) {
            bestDist = dist;
            bestValid = { r: rr, c: cc };
          }
          continue;
        }

        const isMatFacingX = !state.isPortrait && dx > 0 && cc + b.cols >= lvl.cols;
        const isMatFacingY = state.isPortrait && dy > 0 && rr + b.rows >= lvl.rows;
        const limitX = wallX ? (isMatFacingX ? matEdgeTol : outerEdgeTol) : interiorTol;
        const limitY = wallY ? (isMatFacingY ? matEdgeTol : outerEdgeTol) : interiorTol;

        if (absDx <= limitX && absDy <= limitY) {
          const dist = Math.hypot(dx, dy);
          if (dist < bestDist) {
            bestDist = dist;
            bestValid = { r: rr, c: cc };
          }
        }
      }
    }

    if (bestValid) {
      drag.snapCandidate = { valid: true, r: bestValid.r, c: bestValid.c };
      renderTrayPreview(piece.cells, bestValid.r, bestValid.c, true);
    } else if (
      approxR >= -1 &&
      approxC >= -1 &&
      approxR <= lvl.rows &&
      approxC <= lvl.cols
    ) {
      drag.snapCandidate = { valid: false, r: approxR, c: approxC };
      renderTrayPreview(piece.cells, approxR, approxC, false);
    }
  }

  function renderTrayPreview(cells, baseR, baseC, isValid) {
    const lvl = getCurrentLevel();
    const frag = document.createDocumentFragment();
    for (let i = 0; i < cells.length; i++) {
      const r = baseR + cells[i][0];
      const c = baseC + cells[i][1];
      if (r < 0 || r >= lvl.rows || c < 0 || c >= lvl.cols) continue;
      if (lvl.mask[r][c] !== 1) continue;
      const org = trayCellOrigin(r, c);
      const div = document.createElement("div");
      div.className = `preview-cell ${isValid ? "preview-cell--valid" : "preview-cell--invalid"}`;
      div.style.left = `${org.x}px`;
      div.style.top = `${org.y}px`;
      div.style.width = `${state.cellSize}px`;
      div.style.height = `${state.cellSize}px`;
      frag.appendChild(div);
    }
    previewLayerEl.appendChild(frag);
  }

  function finishBlockDrag(commit) {
    const drag = state.activeBlockDrag;
    if (!drag) return;
    detachGlobalDragListeners();

    if (drag.hasCapture) {
      try {
        drag.captureEl.releasePointerCapture(drag.pointerId);
      } catch (_) {
        // ignore
      }
    }

    const piece = state.pieces.find((p) => p.id === drag.pieceId);
    const left = drag.curClientX - drag.dragW * drag.anchorRatioX;
    const top = drag.curClientY - drag.dragH * drag.anchorRatioY - drag.liftOffsetY;

    previewLayerEl.innerHTML = "";
    dragLayerEl.innerHTML = "";
    document.body.classList.remove("is-dragging-item");
    state.activeBlockDrag = null;

    if (!piece) {
      renderAllPieces();
      return;
    }

    // 轻点（移动 < 10px）：待放区积木顺时针旋转 90°（DEC-005）
    if (commit && drag.movedPx < 10) {
      if (piece.location === "mat") {
        rotatePieceById(piece.id);
      } else {
        renderAllPieces();
      }
      resetIdleTimer();
      return;
    }

    if (commit && drag.snapCandidate && drag.snapCandidate.valid) {
      const changed =
        piece.location !== "tray" ||
        piece.trayR !== drag.snapCandidate.r ||
        piece.trayC !== drag.snapCandidate.c;
      if (changed) pushHistory();
      piece.location = "tray";
      piece.trayR = drag.snapCandidate.r;
      piece.trayC = drag.snapCandidate.c;
      PuzzleAudio.place();
      renderAllPieces();
      checkWinCondition();
      resetIdleTimer();
      return;
    }

    if (commit && drag.snapCandidate && !drag.snapCandidate.valid) {
      PuzzleAudio.bump();
    }

    // 未落入合法凹槽：若从盘内拎出且拖到布垫或外部，稳妥放回布垫对应位置
    const matRect = matEl.getBoundingClientRect();
    const dimMat = piecePixelDimensions(piece.cells, state.matCellSize, state.matCellGap);
    const centerInMatX = left + drag.dragW / 2 - matRect.left - dimMat.width / 2;
    const centerInMatY = top + drag.dragH / 2 - matRect.top - dimMat.height / 2;

    const droppedOnMat =
      drag.curClientX >= matRect.left - 24 &&
      drag.curClientX <= matRect.right + 24 &&
      drag.curClientY >= matRect.top - 24 &&
      drag.curClientY <= matRect.bottom + 24;

    if (commit && (droppedOnMat || drag.fromLocation === "tray")) {
      if (piece.location === "tray") pushHistory();
      piece.location = "mat";
      const clamped = clampMatPosition(centerInMatX, centerInMatY, dimMat.width, dimMat.height);
      piece.x = clamped.x;
      piece.y = clamped.y;
    }

    renderAllPieces();
    resetIdleTimer();
  }

  function rotatePieceById(pieceId) {
    const piece = state.pieces.find((p) => p.id === pieceId && p.location === "mat");
    if (!piece) return false;
    pushHistory();
    const oldDim = piecePixelDimensions(piece.cells, state.matCellSize, state.matCellGap);
    const cx = piece.x + oldDim.width / 2;
    const cy = piece.y + oldDim.height / 2;

    piece.cells = rotateCellsCW(piece.cells);
    const newDim = piecePixelDimensions(piece.cells, state.matCellSize, state.matCellGap);
    const clamped = clampMatPosition(cx - newDim.width / 2, cy - newDim.height / 2, newDim.width, newDim.height);
    piece.x = clamped.x;
    piece.y = clamped.y;
    state.selectedPieceId = piece.id;

    PuzzleAudio.rotate();
    renderAllPieces();
    const el = matPiecesLayerEl.querySelector(`[data-piece-id="${piece.id}"]`);
    if (el) {
      el.classList.add("is-spin-pop");
      scheduleTimer(() => el.classList.remove("is-spin-pop"), 260);
    }
    return true;
  }

  // ======================== 实体可拖动剪刀引擎（DEC-007 / DEC-008 / DEC-009） ========================

  function getCradleCenter() {
    const r = scissorsCradleEl.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function onScissorsPointerDown(e) {
    if (state.isWon || state.isBusy) return;
    if (!levelHasScissors()) return;
    if (e.pointerType === "mouse" && e.button !== undefined && e.button !== 0) return;
    if (state.activeBlockDrag) return;
    if (state.activeScissorsDrag) {
      if (e.pointerType === "mouse" && state.activeScissorsDrag.pointerType === "mouse") {
        finishScissorsDrag(false);
      } else {
        return;
      }
    }

    e.preventDefault();
    state.hasActedThisLevel = true;
    hideHint();
    hintBtn.classList.remove("is-beckoning");
    if (state.introTeachTimer) {
      window.clearTimeout(state.introTeachTimer);
      state.introTeachTimer = null;
    }

    // DEC-011 / DEC-012：剩余剪裁次数用完时锁定，轻点轻晃并温和脉动撤销键（零挫败）
    if (getRemainingCuts() <= 0) {
      PuzzleAudio.bump();
      scissorsCradleEl.classList.remove("is-wiggle");
      void scissorsCradleEl.offsetWidth;
      scissorsCradleEl.classList.add("is-wiggle");
      scheduleTimer(() => scissorsCradleEl.classList.remove("is-wiggle"), 480);
      if (state.history.length > 0) {
        undoBtn.classList.add("is-beckoning");
      }
      resetIdleTimer();
      return;
    }

    undoBtn.classList.remove("is-beckoning");

    let hasCapture = false;
    try {
      scissorsCradleEl.setPointerCapture(e.pointerId);
      hasCapture = true;
    } catch (_) {
      hasCapture = false;
    }

    const isTouch = e.pointerType === "touch";
    const liftOffsetY = isTouch ? 42 : 0;

    // 托座变空留虚线剪影，待放区木块归正并亮起超宽暖金切槽（仅待放区，盒内受保护 DEC-009）
    scissorsCradleEl.classList.add("is-empty");
    shellEl.classList.add("is-scissors-lifted");
    document.body.classList.add("is-dragging-item");

    // 归正待放区木块角度让切槽垂直水平清晰对齐
    matPiecesLayerEl.querySelectorAll(".puzzle-piece").forEach((el) => {
      const px = el.style.getPropertyValue("--px");
      const py = el.style.getPropertyValue("--py");
      el.style.transform = `translate3d(${px}, ${py}, 0) rotate(0deg)`;
    });

    floatingScissorsEl.hidden = false;
    floatingScissorsEl.classList.remove("is-returning", "is-auto-flying", "is-open", "is-snipping");
    PuzzleAudio.scissorsPick();

    state.activeScissorsDrag = {
      pointerId: e.pointerId,
      pointerType: e.pointerType || "mouse",
      hasCapture,
      startClientX: e.clientX,
      startClientY: e.clientY,
      curClientX: e.clientX,
      curClientY: e.clientY,
      liftOffsetY,
      movedPx: 0,
      snapTarget: null, // { pieceId, axis, pos, seamX, seamY, grooveEl, pieceEl, key }
      lastSnapKey: null,
    };

    updateScissorsDragVisual();
    attachGlobalDragListeners();
  }

  function findClosestMatSeam(tipX, tipY) {
    const matRect = matEl.getBoundingClientRect();
    const step = state.matCellSize + state.matCellGap;
    const snapRadius = Math.max(34, Math.round(state.matCellSize * 0.52));

    let best = null;
    let bestDist = Infinity;

    for (let i = 0; i < state.pieces.length; i++) {
      const p = state.pieces[i];
      // DEC-009: 仅可剪待放亚麻布垫上的木块，木盒内积木完全受保护
      if (p.location !== "mat") continue;
      const lines = getCutLines(p.cells);
      if (lines.length === 0) continue;

      const baseX = matRect.left + p.x;
      const baseY = matRect.top + p.y;

      for (let li = 0; li < lines.length; li++) {
        const ln = lines[li];
        let segX1;
        let segY1;
        let segX2;
        let segY2;
        if (ln.axis === "v") {
          const sx = baseX + ln.pos * step - state.matCellGap / 2;
          segX1 = sx;
          segX2 = sx;
          segY1 = baseY + ln.minSpan * step;
          segY2 = baseY + ln.maxSpan * step - state.matCellGap;
        } else {
          const sy = baseY + ln.pos * step - state.matCellGap / 2;
          segY1 = sy;
          segY2 = sy;
          segX1 = baseX + ln.minSpan * step;
          segX2 = baseX + ln.maxSpan * step - state.matCellGap;
        }

        // 点到线段的最近距离
        const dx = segX2 - segX1;
        const dy = segY2 - segY1;
        const lenSq = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((tipX - segX1) * dx + (tipY - segY1) * dy) / lenSq));
        const projX = segX1 + t * dx;
        const projY = segY1 + t * dy;
        const dist = Math.hypot(tipX - projX, tipY - projY);

        if (dist <= snapRadius && dist < bestDist) {
          bestDist = dist;
          best = {
            pieceId: p.id,
            axis: ln.axis,
            pos: ln.pos,
            seamX: (segX1 + segX2) / 2,
            seamY: (segY1 + segY2) / 2,
            key: `${p.id}:${ln.axis}:${ln.pos}`,
          };
        }
      }
    }

    return best;
  }

  function clearCutTargetHighlights() {
    matPiecesLayerEl.querySelectorAll(".cut-groove.is-targeted").forEach((el) => el.classList.remove("is-targeted"));
    matPiecesLayerEl.querySelectorAll(".puzzle-piece.is-cut-ready").forEach((el) => el.classList.remove("is-cut-ready"));
  }

  function updateScissorsDragVisual() {
    const drag = state.activeScissorsDrag;
    if (!drag) return;

    const rawX = drag.curClientX;
    const rawY = drag.curClientY - drag.liftOffsetY;
    const hit = findClosestMatSeam(rawX, rawY);

    clearCutTargetHighlights();
    drag.snapTarget = hit;

    if (hit) {
      // 自动贴齐切缝方向：竖缝剪刀向下/沿缝 (-90deg)，横缝剪刀水平对准 (0deg)
      const angle = hit.axis === "v" ? 90 : 0;
      const sx = hit.axis === "v" ? hit.seamX : hit.seamX - 24;
      const sy = hit.axis === "v" ? hit.seamY - 24 : hit.seamY;

      floatingScissorsEl.style.transform = `translate3d(${sx}px, ${sy}px, 0) rotate(${angle}deg) scale(1.12)`;
      floatingScissorsEl.classList.add("is-open");

      const pieceEl = matPiecesLayerEl.querySelector(`[data-piece-id="${hit.pieceId}"]`);
      if (pieceEl) {
        pieceEl.classList.add("is-cut-ready");
        const grooveEl = pieceEl.querySelector(
          `.cut-groove[data-axis="${hit.axis}"][data-pos="${hit.pos}"]`
        );
        if (grooveEl) grooveEl.classList.add("is-targeted");
      }

      if (drag.lastSnapKey !== hit.key) {
        drag.lastSnapKey = hit.key;
        PuzzleAudio.scissorsAlign();
      }
    } else {
      drag.lastSnapKey = null;
      floatingScissorsEl.classList.remove("is-open");
      floatingScissorsEl.style.transform = `translate3d(${rawX}px, ${rawY}px, 0) rotate(-18deg) scale(1.04)`;
    }
  }

  function performCutOnPiece(pieceId, axis, pos, burstX, burstY) {
    if (getRemainingCuts() <= 0) return false;
    const idx = state.pieces.findIndex((p) => p.id === pieceId && p.location === "mat");
    if (idx < 0) return false;

    const orig = state.pieces[idx];
    const parts = applyCut(orig.cells, axis, pos);
    if (!parts || parts.length < 2) return false;

    pushHistory();
    state.cutsUsed += 1;
    const step = state.matCellSize + state.matCellGap;
    const newIds = [];
    const created = parts.map((part, partIdx) => {
      const id = `b${state.nextPieceSeq++}`;
      newIds.push(id);
      const sep = partIdx === 0 ? -10 : 10;
      const nx = orig.x + part.offsetC * step + (axis === "v" ? sep : 0);
      const ny = orig.y + part.offsetR * step + (axis === "h" ? sep : 0);
      const dim = piecePixelDimensions(part.cells, state.matCellSize, state.matCellGap);
      const clamped = clampMatPosition(nx, ny, dim.width, dim.height);
      return {
        id,
        color: orig.color,
        cells: part.cells,
        location: "mat",
        trayR: 0,
        trayC: 0,
        x: clamped.x,
        y: clamped.y,
        tilt: partIdx === 0 ? -2.2 : 2.2,
      };
    });

    state.pieces.splice(idx, 1, ...created);
    state.selectedPieceId = created[0].id;
    PuzzleAudio.snip();
    spawnSparkleBurst(burstX, burstY, 16);
    renderCutCounter();
    renderAllPieces(newIds);
    return true;
  }

  function returnScissorsToCradle(delayMs) {
    const home = getCradleCenter();
    const runReturn = () => {
      floatingScissorsEl.classList.remove("is-open", "is-snipping", "is-auto-flying");
      floatingScissorsEl.classList.add("is-returning");
      floatingScissorsEl.style.transform = `translate3d(${home.x}px, ${home.y}px, 0) rotate(0deg) scale(0.7)`;
      scheduleTimer(() => {
        floatingScissorsEl.hidden = true;
        floatingScissorsEl.classList.remove("is-returning");
        scissorsCradleEl.classList.remove("is-empty");
        shellEl.classList.remove("is-scissors-lifted");
        clearCutTargetHighlights();
        renderAllPieces();
      }, 290);
    };

    if (delayMs > 0) {
      scheduleTimer(runReturn, delayMs);
    } else {
      runReturn();
    }
  }

  function finishScissorsDrag(commit) {
    const drag = state.activeScissorsDrag;
    if (!drag) return;
    detachGlobalDragListeners();

    if (drag.hasCapture) {
      try {
        scissorsCradleEl.releasePointerCapture(drag.pointerId);
      } catch (_) {
        // ignore
      }
    }

    const snap = drag.snapTarget;
    const movedPx = drag.movedPx;
    document.body.classList.remove("is-dragging-item");
    state.activeScissorsDrag = null;

    // 仅轻点了一下剪刀托座：友好晃动托座提示“可以抓起来拖动！”
    if (commit && movedPx < 10 && !snap) {
      floatingScissorsEl.hidden = true;
      scissorsCradleEl.classList.remove("is-empty");
      shellEl.classList.remove("is-scissors-lifted");
      clearCutTargetHighlights();
      renderAllPieces();
      scissorsCradleEl.classList.add("is-wiggle");
      scheduleTimer(() => scissorsCradleEl.classList.remove("is-wiggle"), 480);
      resetIdleTimer();
      return;
    }

    // DEC-008: 松手时若对准了有效切缝 → 咔嚓合拢剪断！
    if (commit && snap) {
      const angle = snap.axis === "v" ? 90 : 0;
      const sx = snap.axis === "v" ? snap.seamX : snap.seamX - 18;
      const sy = snap.axis === "v" ? snap.seamY - 18 : snap.seamY;
      floatingScissorsEl.classList.remove("is-open");
      floatingScissorsEl.classList.add("is-snipping");
      floatingScissorsEl.style.transform = `translate3d(${sx}px, ${sy}px, 0) rotate(${angle}deg) scale(1.06)`;

      clearCutTargetHighlights();
      performCutOnPiece(snap.pieceId, snap.axis, snap.pos, snap.seamX, snap.seamY);
      returnScissorsToCradle(170);
      resetIdleTimer();
      return;
    }

    // 空处松手：不剪，轻快飞回托座
    clearCutTargetHighlights();
    returnScissorsToCradle(0);
    resetIdleTimer();
  }

  // ======================== 全局防粘连指针监听器 ========================

  function attachGlobalDragListeners() {
    window.addEventListener("pointermove", onGlobalPointerMove, { passive: false });
    window.addEventListener("pointerup", onGlobalPointerEnd);
    window.addEventListener("pointercancel", onGlobalPointerCancel);
    window.addEventListener("blur", onGlobalInterrupt);
    window.addEventListener("contextmenu", onGlobalContextMenu);
    window.addEventListener("mouseup", onGlobalMouseUpFallback);
    document.addEventListener("visibilitychange", onVisibilityInterrupt);
  }

  function detachGlobalDragListeners() {
    window.removeEventListener("pointermove", onGlobalPointerMove);
    window.removeEventListener("pointerup", onGlobalPointerEnd);
    window.removeEventListener("pointercancel", onGlobalPointerCancel);
    window.removeEventListener("blur", onGlobalInterrupt);
    window.removeEventListener("contextmenu", onGlobalContextMenu);
    window.removeEventListener("mouseup", onGlobalMouseUpFallback);
    document.removeEventListener("visibilitychange", onVisibilityInterrupt);
  }

  function onGlobalPointerMove(e) {
    if (state.activeBlockDrag && e.pointerId === state.activeBlockDrag.pointerId) {
      if (e.pointerType === "mouse" && typeof e.buttons === "number" && (e.buttons & 1) === 0) {
        finishBlockDrag(false);
        return;
      }
      e.preventDefault();
      const d = state.activeBlockDrag;
      d.curClientX = e.clientX;
      d.curClientY = e.clientY;
      d.movedPx = Math.max(d.movedPx, Math.hypot(e.clientX - d.startClientX, e.clientY - d.startClientY));
      updateBlockDragVisual();
      return;
    }

    if (state.activeScissorsDrag && e.pointerId === state.activeScissorsDrag.pointerId) {
      if (e.pointerType === "mouse" && typeof e.buttons === "number" && (e.buttons & 1) === 0) {
        finishScissorsDrag(false);
        return;
      }
      e.preventDefault();
      const d = state.activeScissorsDrag;
      d.curClientX = e.clientX;
      d.curClientY = e.clientY;
      d.movedPx = Math.max(d.movedPx, Math.hypot(e.clientX - d.startClientX, e.clientY - d.startClientY));
      updateScissorsDragVisual();
    }
  }

  function onGlobalPointerEnd(e) {
    if (state.activeBlockDrag && e.pointerId === state.activeBlockDrag.pointerId) {
      finishBlockDrag(true);
      return;
    }
    if (state.activeScissorsDrag && e.pointerId === state.activeScissorsDrag.pointerId) {
      finishScissorsDrag(true);
    }
  }

  function onGlobalPointerCancel(e) {
    if (state.activeBlockDrag && e.pointerId === state.activeBlockDrag.pointerId) {
      finishBlockDrag(false);
      return;
    }
    if (state.activeScissorsDrag && e.pointerId === state.activeScissorsDrag.pointerId) {
      finishScissorsDrag(false);
    }
  }

  function onGlobalMouseUpFallback() {
    if (state.activeBlockDrag && state.activeBlockDrag.pointerType === "mouse") {
      finishBlockDrag(true);
    }
    if (state.activeScissorsDrag && state.activeScissorsDrag.pointerType === "mouse") {
      finishScissorsDrag(true);
    }
  }

  function onGlobalContextMenu(e) {
    e.preventDefault();
    cancelAnyDrag();
  }

  function onGlobalInterrupt() {
    cancelAnyDrag();
  }

  function onVisibilityInterrupt() {
    if (document.hidden) cancelAnyDrag();
  }

  function resetFloatingScissorsImmediate() {
    floatingScissorsEl.hidden = true;
    floatingScissorsEl.classList.remove("is-open", "is-snipping", "is-returning", "is-auto-flying");
    scissorsCradleEl.classList.remove("is-empty");
    shellEl.classList.remove("is-scissors-lifted");
    document.body.classList.remove("is-dragging-item");
    clearCutTargetHighlights();
  }

  function cancelAnyDrag() {
    if (state.activeBlockDrag) finishBlockDrag(false);
    if (state.activeScissorsDrag) {
      const drag = state.activeScissorsDrag;
      detachGlobalDragListeners();
      if (drag.hasCapture) {
        try {
          scissorsCradleEl.releasePointerCapture(drag.pointerId);
        } catch (_) {
          // ignore
        }
      }
      state.activeScissorsDrag = null;
      resetFloatingScissorsImmediate();
      renderAllPieces();
    }
  }

  // ======================== 两段式零文字灯泡提示（DEC-006 / REV-002） ========================

  function computeLiveHint() {
    const lvl = getCurrentLevel();
    const occ = buildOccupiedMatrix(null);
    const remainingCuts = getRemainingCuts();

    // 1. 构建剩余空凹槽掩码
    const emptyMask = Array.from({ length: lvl.rows }, (_, r) =>
      Array.from({ length: lvl.cols }, (_, c) => (lvl.mask[r][c] === 1 && occ[r][c] === null ? 1 : 0))
    );
    const matPieces = state.pieces
      .filter((p) => p.location === "mat")
      .map((p) => ({ id: p.id, cells: p.cells }));

    // 1a. 优先尝试 0 刀直放：启蒙关优先不旋转；若因玩家主动旋歪导致不旋转无法 0 刀解，则回退允许旋转提示旋回
    let direct = null;
    if (lvl.noRotate) {
      direct = solveTiling(lvl.rows, lvl.cols, emptyMask, matPieces, false, 12000);
    }
    if (!direct) {
      direct = solveTiling(lvl.rows, lvl.cols, emptyMask, matPieces, true, 12000);
    }
    if (direct && direct.length > 0) {
      const next = direct[0];
      return {
        type: "place",
        pieceId: next.pieceId,
        targetR: next.r,
        targetC: next.c,
        turns: next.turns,
        cells: next.cells,
      };
    }

    // 1b. 需要剪裁时：严格受当前 remainingCuts 上限约束（DEC-012）
    if (remainingCuts > 0) {
      const solWithRot = solvePuzzleWithCuts(lvl.rows, lvl.cols, emptyMask, matPieces, {
        allowRotate: true,
        maxCuts: remainingCuts,
        budget: 65000,
      });
      const solNoRot = lvl.noRotate
        ? solvePuzzleWithCuts(lvl.rows, lvl.cols, emptyMask, matPieces, {
            allowRotate: false,
            maxCuts: remainingCuts,
            budget: 24000,
          })
        : null;

      let bestCutSol = solWithRot;
      if (solNoRot && (!solWithRot || solNoRot.cuts.length <= solWithRot.cuts.length)) {
        bestCutSol = solNoRot;
      }

      if (bestCutSol && bestCutSol.cuts.length > 0) {
        const firstCut = bestCutSol.cuts[0];
        return {
          type: "cut",
          pieceId: firstCut.pieceId,
          axis: firstCut.axis,
          pos: firstCut.pos,
        };
      }
    }

    // 2. 若盘内已有误放木块挡住了出路，严格在当前 remainingCuts 约束下检查拿出后是否仍可解
    const placedPieces = state.pieces.filter((p) => p.location === "tray");
    if (placedPieces.length > 0) {
      const allPieces = state.pieces.map((p) => ({ id: p.id, cells: p.cells }));
      const fullSol =
        remainingCuts > 0
          ? solvePuzzleWithCuts(lvl.rows, lvl.cols, lvl.mask, allPieces, {
              allowRotate: true,
              maxCuts: remainingCuts,
              budget: 52000,
            })
          : solveTiling(lvl.rows, lvl.cols, lvl.mask, allPieces, true, 16000);
      if (fullSol) {
        return {
          type: "lift",
          pieceId: placedPieces[placedPieces.length - 1].id,
        };
      }
    }

    // 3. 当前已剪偏或剩余次数不足导致无解：温和引导点撤销键（点 2 次自动撤销恢复剪刀次数）
    if (state.history.length > 0) {
      return { type: "undo" };
    }
    return null;
  }

  function hideHint() {
    state.activeHint = null;
    hintLayerEl.innerHTML = "";
    matPiecesLayerEl.querySelectorAll(".is-hint-cut-piece").forEach((el) => el.classList.remove("is-hint-cut-piece"));
    clearCutTargetHighlights();
    undoBtn.classList.remove("is-beckoning");
    rotateBtn.classList.remove("is-beckoning");
  }

  function showHintStep(withSound) {
    if (state.isWon || state.isBusy) return;
    if (withSound) safeWoodTap();
    hintBtn.classList.remove("is-beckoning");

    // 第 2 次点击灯泡：自动动画代做当前提示步骤（DEC-006）
    if (state.activeHint) {
      const action = state.activeHint;
      hideHint();
      executeAutoHintAction(action);
      return;
    }

    const action = computeLiveHint();
    if (!action) return;
    state.activeHint = action;
    renderHintVisual(action);
  }

  function renderHintVisual(action) {
    hintLayerEl.innerHTML = "";

    if (action.type === "undo") {
      undoBtn.classList.add("is-beckoning");
      return;
    }

    if (action.type === "place") {
      const piece = state.pieces.find((p) => p.id === action.pieceId);
      const srcEl = matPiecesLayerEl.querySelector(`[data-piece-id="${action.pieceId}"]`);
      if (!piece || !srcEl) return;

      const wellRect = wellEl.getBoundingClientRect();
      const targetOrg = trayCellOrigin(action.targetR, action.targetC);
      const targetDim = piecePixelDimensions(action.cells, state.cellSize, state.cellGap);

      // 盘内目标位置半透明虚影木块
      const ghost = document.createElement("div");
      ghost.className = "hint-ghost-block";
      ghost.style.left = `${wellRect.left + targetOrg.x}px`;
      ghost.style.top = `${wellRect.top + targetOrg.y}px`;
      ghost.style.width = `${targetDim.width}px`;
      ghost.style.height = `${targetDim.height}px`;
      ghost.innerHTML = buildPieceSvg(
        { id: "hint", color: piece.color, cells: action.cells },
        state.cellSize,
        state.cellGap,
        true
      );
      hintLayerEl.appendChild(ghost);

      // 若该块需要先旋转再放入，同步选中它并柔和脉动旋转木纽扣提示孩子（零文字）
      if (action.turns > 0) {
        state.selectedPieceId = action.pieceId;
        rotateBtn.classList.add("is-beckoning");
      }

      // 小手从待放木块平滑拖到目标位置
      const srcRect = srcEl.getBoundingClientRect();
      const hand = createHintHandEl(
        srcRect.left + srcRect.width / 2,
        srcRect.top + srcRect.height / 2,
        wellRect.left + targetOrg.x + targetDim.width / 2,
        wellRect.top + targetOrg.y + targetDim.height / 2
      );
      hintLayerEl.appendChild(hand);
      return;
    }

    if (action.type === "cut") {
      const pieceEl = matPiecesLayerEl.querySelector(`[data-piece-id="${action.pieceId}"]`);
      if (!pieceEl) return;
      pieceEl.classList.add("is-hint-cut-piece");
      const grooveEl = pieceEl.querySelector(
        `.cut-groove[data-axis="${action.axis}"][data-pos="${action.pos}"]`
      );
      if (!grooveEl) return;
      grooveEl.classList.add("is-targeted");

      const cradle = getCradleCenter();
      const gr = grooveEl.getBoundingClientRect();
      const gx = gr.left + gr.width / 2;
      const gy = gr.top + gr.height / 2;
      const srot = action.axis === "v" ? "90deg" : "0deg";

      const ghostScissors = document.createElement("div");
      ghostScissors.className = "hint-ghost-scissors";
      ghostScissors.style.setProperty("--sx1", `${cradle.x}px`);
      ghostScissors.style.setProperty("--sy1", `${cradle.y}px`);
      ghostScissors.style.setProperty("--sx2", `${action.axis === "v" ? gx : gx - 20}px`);
      ghostScissors.style.setProperty("--sy2", `${action.axis === "v" ? gy - 20 : gy}px`);
      ghostScissors.style.setProperty("--srot", srot);
      ghostScissors.innerHTML = getScissorsSvgMarkup();
      hintLayerEl.appendChild(ghostScissors);
      return;
    }

    if (action.type === "lift") {
      const srcEl = trayPiecesLayerEl.querySelector(`[data-piece-id="${action.pieceId}"]`);
      if (!srcEl) return;
      const sr = srcEl.getBoundingClientRect();
      const mr = matEl.getBoundingClientRect();
      const hand = createHintHandEl(
        sr.left + sr.width / 2,
        sr.top + sr.height / 2,
        mr.left + mr.width * 0.45,
        mr.top + mr.height * 0.45
      );
      hintLayerEl.appendChild(hand);
    }
  }

  function createHintHandEl(x1, y1, x2, y2) {
    const hand = document.createElement("div");
    hand.className = "hint-glide-hand";
    hand.style.setProperty("--hx1", `${x1}px`);
    hand.style.setProperty("--hy1", `${y1}px`);
    hand.style.setProperty("--hx2", `${x2}px`);
    hand.style.setProperty("--hy2", `${y2}px`);
    hand.innerHTML = `
      <svg viewBox="0 0 64 64" fill="none">
        <path
          d="M27 10C27 7.8 28.8 6 31 6C33.2 6 35 7.8 35 10V26.5C36.4 25.5 38.4 25.5 39.8 26.8C41.5 26 43.8 26.6 44.8 28.4C46.8 28.1 48.8 29.5 49 31.6L49.4 38.2C49.8 46.2 44.2 53.6 36.2 54.8L31.4 55.4C24.8 56.2 18.6 52.3 16.4 46L11.8 35.6C10.8 33.4 11.7 30.8 13.8 29.7C15.9 28.6 18.5 29.4 19.7 31.4L23.5 37.5L27 35.2V10Z"
          fill="#FFF8EC"
          fill-opacity="0.96"
          stroke="#6B5039"
          stroke-width="3"
          stroke-linejoin="round"
        />
        <circle cx="31" cy="12" r="5" fill="#E9C16D" fill-opacity="0.6" />
      </svg>
    `;
    return hand;
  }

  function executeAutoHintAction(action) {
    if (action.type === "undo") {
      performUndo();
      return;
    }

    if (action.type === "place") {
      const piece = state.pieces.find((p) => p.id === action.pieceId && p.location === "mat");
      if (!piece) return;
      pushHistory();
      piece.cells = action.cells.map(([r, c]) => [r, c]);
      piece.location = "tray";
      piece.trayR = action.targetR;
      piece.trayC = action.targetC;
      PuzzleAudio.place();
      renderAllPieces();
      checkWinCondition();
      resetIdleTimer();
      return;
    }

    if (action.type === "lift") {
      const piece = state.pieces.find((p) => p.id === action.pieceId && p.location === "tray");
      if (!piece) return;
      pushHistory();
      piece.location = "mat";
      const dim = piecePixelDimensions(piece.cells, state.matCellSize, state.matCellGap);
      const clamped = clampMatPosition(state.matWidth * 0.25, state.matHeight * 0.25, dim.width, dim.height);
      piece.x = clamped.x;
      piece.y = clamped.y;
      PuzzleAudio.pick();
      renderAllPieces();
      resetIdleTimer();
      return;
    }

    if (action.type === "cut") {
      if (getRemainingCuts() <= 0) return;
      // 实体剪刀自动飞去对准切缝 → 张口 → 咔嚓剪断 → 飞回托座！
      const pieceEl = matPiecesLayerEl.querySelector(`[data-piece-id="${action.pieceId}"]`);
      if (!pieceEl) return;
      const grooveEl = pieceEl.querySelector(
        `.cut-groove[data-axis="${action.axis}"][data-pos="${action.pos}"]`
      );
      if (!grooveEl) return;

      state.isBusy = true;
      syncActionButtons();
      const cradle = getCradleCenter();
      const gr = grooveEl.getBoundingClientRect();
      const gx = gr.left + gr.width / 2;
      const gy = gr.top + gr.height / 2;
      const angle = action.axis === "v" ? 90 : 0;
      const tx = action.axis === "v" ? gx : gx - 20;
      const ty = action.axis === "v" ? gy - 20 : gy;

      scissorsCradleEl.classList.add("is-empty");
      shellEl.classList.add("is-scissors-lifted");
      pieceEl.classList.add("is-cut-ready");
      grooveEl.classList.add("is-targeted");

      floatingScissorsEl.hidden = false;
      floatingScissorsEl.classList.remove("is-returning", "is-snipping");
      floatingScissorsEl.classList.add("is-open");
      floatingScissorsEl.style.transform = `translate3d(${cradle.x}px, ${cradle.y}px, 0) rotate(0deg) scale(0.8)`;
      PuzzleAudio.scissorsPick();

      // 下一帧起飞至目标切缝
      window.requestAnimationFrame(() => {
        floatingScissorsEl.classList.add("is-auto-flying");
        floatingScissorsEl.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${angle}deg) scale(1.12)`;
      });

      scheduleTimer(() => {
        floatingScissorsEl.classList.remove("is-open");
        floatingScissorsEl.classList.add("is-snipping");
        performCutOnPiece(action.pieceId, action.axis, action.pos, gx, gy);

        scheduleTimer(() => {
          returnScissorsToCradle(0);
          scheduleTimer(() => {
            state.isBusy = false;
            syncActionButtons();
            resetIdleTimer();
          }, 310);
        }, 170);
      }, 450);
    }
  }

  // ======================== 撤销、庆祝与余料自动进笑脸小木屋 ========================

  function performUndo() {
    cancelAnyDrag();
    if (state.history.length === 0 || state.isWon || state.isBusy) return;
    // REV-004: 撤销时统一清理剪刀返航/彩纸等异步定时器并立即复位浮空剪刀与高亮状态
    clearAllTimers();
    resetFloatingScissorsImmediate();
    safeWoodTap();
    hideHint();
    const prevRemaining = getRemainingCuts();
    const snap = state.history.pop();
    state.pieces = snap.pieces;
    state.cutsUsed = snap.cutsUsed || 0;
    const firstMat = state.pieces.find((p) => p.location === "mat");
    state.selectedPieceId = firstMat ? firstMat.id : null;
    renderCutCounter(getRemainingCuts() > prevRemaining ? prevRemaining : undefined);
    renderAllPieces();
    resetIdleTimer();
  }

  function spawnSparkleBurst(cx, cy, count) {
    const colors = ["#DC856B", "#91B088", "#E9C16D", "#85ABC0", "#EAD9C0"];
    const total = count || 18;
    const nodes = [];

    for (let i = 0; i < total; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.4;
      const dist = 42 + Math.random() * 96;
      piece.style.left = `${cx}px`;
      piece.style.top = `${cy}px`;
      piece.style.backgroundColor = colors[i % colors.length];
      piece.style.borderRadius = i % 2 === 0 ? "50%" : "3px";
      piece.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      piece.style.setProperty("--dy", `${Math.sin(angle) * dist - 28}px`);
      piece.style.setProperty("--rot", `${(Math.random() - 0.5) * 440}deg`);
      confettiLayerEl.appendChild(piece);
      nodes.push(piece);
    }

    scheduleTimer(() => {
      nodes.forEach((n) => n.remove());
    }, 1050);
  }

  function checkWinCondition() {
    if (state.isWon || !isTrayComplete()) return;

    state.isWon = true;
    state.isBusy = true;
    clearAllTimers();
    hideHint();
    hintBtn.classList.remove("is-beckoning");
    syncActionButtons();

    // 持久化通关木珠
    state.solvedSet.add(levelKey(state.zoneIdx, state.levelIdx));
    saveSolvedSet();
    renderLevelBeads();

    // 多余木块依次欢快跳进右下角掀盖笑脸小木屋（仅在存在余料且小木屋可见的关卡播放）
    const leftovers = state.pieces.filter((p) => p.location === "mat");
    let finishDelay = 340;
    if (leftovers.length > 0 && levelHasHouseBin()) {
      const binRect = houseBinEl.getBoundingClientRect();
      const matRect = matEl.getBoundingClientRect();
      const targetX = binRect.left - matRect.left + binRect.width * 0.28;
      const targetY = binRect.top - matRect.top + binRect.height * 0.25;

      houseBinEl.classList.add("is-open");
      leftovers.forEach((p, idx) => {
        scheduleTimer(() => {
          if (!state.isWon) return;
          const el = matPiecesLayerEl.querySelector(`[data-piece-id="${p.id}"]`);
          if (el) {
            el.classList.add("is-hopping-bin");
            el.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) scale(0.24) rotate(18deg)`;
            el.style.opacity = "0";
          }
          PuzzleAudio.binHop(idx);
          houseBinEl.classList.remove("is-bounce");
          void houseBinEl.offsetWidth;
          houseBinEl.classList.add("is-bounce");
        }, 120 + idx * 170);
      });

      const closeAt = 120 + leftovers.length * 170 + 340;
      scheduleTimer(() => {
        if (!state.isWon) return;
        houseBinEl.classList.remove("is-open");
      }, closeAt);
      finishDelay = closeAt + 220;
    }

    const frameRect = frameEl.getBoundingClientRect();
    scheduleTimer(() => {
      if (!state.isWon) return;
      spawnSparkleBurst(frameRect.left + frameRect.width / 2, frameRect.top + frameRect.height / 2, 26);
      PuzzleAudio.win();
    }, Math.max(180, finishDelay - 180));

    scheduleTimer(() => {
      if (!state.isWon) return;
      state.isBusy = false;
      winModalEl.hidden = false;
    }, finishDelay + 260);
  }

  function resetIdleTimer() {
    if (state.idleHintTimer) window.clearTimeout(state.idleHintTimer);
    hintBtn.classList.remove("is-beckoning");
    if (state.isWon) return;

    state.idleHintTimer = window.setTimeout(() => {
      if (!state.isWon && !state.activeBlockDrag && !state.activeScissorsDrag && !state.activeHint) {
        hintBtn.classList.add("is-beckoning");
      }
    }, 12000);
  }

  // ======================== 控件事件绑定与 iPad 触屏防误触护栏 ========================

  function initControls() {
    // 四色木珠分区切换（全开放，自动跳至该区首个未通关卡）
    zoneBeadsEl.querySelectorAll(".zone-bead").forEach((btn) => {
      btn.addEventListener("click", () => {
        const zIdx = ZONES.findIndex((z) => z.id === btn.dataset.zone);
        if (zIdx < 0) return;
        safeWoodTap();
        let targetIdx = 0;
        const zone = ZONES[zIdx];
        for (let i = 0; i < zone.levels.length; i++) {
          if (!state.solvedSet.has(levelKey(zIdx, i))) {
            targetIdx = i;
            break;
          }
        }
        loadLevel(zIdx, targetIdx);
      });
    });

    // 返回首页：严格保留原生 <a href="../../index.html"> 零阻断直达
    let lastHomeTapAt = 0;
    const playHomeTap = () => safeWoodTap();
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
      if (Date.now() - lastHomeTapAt > 400) playHomeTap();
    });

    // 实体剪刀抓起
    scissorsCradleEl.addEventListener("pointerdown", onScissorsPointerDown);
    scissorsCradleEl.addEventListener("dragstart", (e) => e.preventDefault());

    // 底部大旋转木纽扣（旋转当前选中或首个待放积木）
    rotateBtn.addEventListener("click", () => {
      if (state.isWon || state.isBusy) return;
      state.hasActedThisLevel = true;
      hideHint();
      let target = state.pieces.find((p) => p.id === state.selectedPieceId && p.location === "mat");
      if (!target) target = state.pieces.find((p) => p.location === "mat");
      if (target) rotatePieceById(target.id);
      resetIdleTimer();
    });

    undoBtn.addEventListener("click", performUndo);

    hintBtn.addEventListener("click", () => {
      state.hasActedThisLevel = true;
      showHintStep(true);
      resetIdleTimer();
    });

    resetBtn.addEventListener("click", () => {
      safeWoodTap();
      loadLevel(state.zoneIdx, state.levelIdx, { skipTeach: true });
    });

    prevLevelBtn.addEventListener("click", () => {
      safeWoodTap();
      goToPrevLevel();
    });

    nextLevelBtn.addEventListener("click", () => {
      safeWoodTap();
      goToNextLevel();
    });

    // 声音开关同步
    function syncSoundBtn() {
      const muted = WoodAudio ? WoodAudio.isMuted() : false;
      soundBtn.innerHTML = muted ? SOUND_OFF_SVG : SOUND_ON_SVG;
      soundBtn.setAttribute("aria-pressed", muted ? "true" : "false");
    }
    soundBtn.addEventListener("click", () => {
      try {
        if (WoodAudio) WoodAudio.toggleMute();
      } catch (_) {
        // ignore
      }
      syncSoundBtn();
    });
    syncSoundBtn();

    // 全屏按钮挂载
    if (window.WoodenFullscreen) {
      window.WoodenFullscreen.mountButton(fullscreenBtn);
    }

    // 庆祝浮层按钮
    winReplayBtn.addEventListener("click", () => {
      safeWoodTap();
      loadLevel(state.zoneIdx, state.levelIdx, { skipTeach: true });
    });
    winNextBtn.addEventListener("click", () => {
      safeWoodTap();
      goToNextLevel();
    });

    // iPadOS / 触屏防下滑退全屏与防捏合护栏（严禁全局拦截单指 touchstart，确保原生链接与按钮零阻断）
    document.addEventListener(
      "touchmove",
      (e) => {
        if (e.cancelable) e.preventDefault();
      },
      { passive: false }
    );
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

    // 视口横竖屏与全屏切换重排
    const handleResize = () => {
      hideHint();
      computeLayoutMetrics();
      renderBoardGrid();
      layoutMatPiecesInitial();
      renderAllPieces();
    };
    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", () => window.setTimeout(handleResize, 90));
    document.addEventListener("fullscreenchange", () => window.setTimeout(handleResize, 90));
    document.addEventListener("webkitfullscreenchange", () => window.setTimeout(handleResize, 90));
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", handleResize);
    }

    // 防止往返缓存残留按下态或拖拽态
    window.addEventListener("pageshow", () => {
      homeBtn.classList.remove("is-pressed");
      cancelAnyDrag();
    });
  }

  // 启动游戏
  initControls();
  const saved = loadLastCursor();
  if (saved) {
    loadLevel(saved.zoneIdx, saved.levelIdx);
  } else {
    loadLevel(0, 0);
  }
})();
