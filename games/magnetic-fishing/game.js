/**
 * 原木积木工坊 · 旋转磁性钓鱼盘主控引擎
 *
 * 完整落实 DEC-001 ~ DEC-014 与仓库历史护栏：
 * - DEC-001: 自由玩具桌 + 亲子双人同屏双模式（顶栏无文字 1P/2P 切换）
 * - DEC-002 / DEC-010 / DEC-013: 拖动磁钩吸附为主 + 直接轻点张嘴小鱼自动甩竿吸住微提悬钩（直点给 3 秒扭动接手窗，超时未接手扑通滑回原空槽）
 * - DEC-008 / DEC-009 / DEC-011 / DEC-014: 吸住后自动“啵咻”微提悬吊晃动 → 手动拖至鱼桶口（暖金目标光环 + 桶微抬迎合）松手落桶（悬停 0.8s 兜底自动落，移除点桶快捷放篮）；半路桶外松手温和“扑通”滑回旋转中的原空槽；钓满 15 条全盘庆祝并冒出新一盘
 * - DEC-004: 双环 15 条大鱼（触控热区 ≥ 72px）+ 暂停 / 慢速 / 欢快切换（默认慢速、张嘴 2.5–3.5s）
 * - DEC-005: 原木工坊 × 奶咖沙滩桌高还原（鼠尾草绿 / 焦糖橙 / 奶油白三色搞怪鱼 + 沙滩配件）
 * - DEC-006: 6 个沙滩配件全可点彩蛋（风车切快慢、路标切正反转、椰树晃叶、彩虹太阳奏音、泳圈海星冒泡）+ 桌前无文字三档滑块（停转 / 静转拟声 / 转动+八音盒童谣）
 * - DEC-007 / DEC-012: 双人横屏左右各一竿一桶、竖屏上下对坐各一竿一桶，默认呼唤本方同色桶且支持拖入对方桶口“亲子互赠”，合作钓空双桶齐庆祝（无胜负）
 * - 护栏：原生链接返首页、全局 window 防拖拽粘连、独立 pointerId 多点触控 + iPad 防下滑/防捏合、Web Audio 异常隔离、定时器/RAF 统一清理
 */
(function initMagneticFishingGame() {
  "use strict";

  const WoodAudio = window.WoodenAudio;
  const FishAudio = window.FishingAudio;
  const Assets = window.FishingAssets;

  const SOUND_ON_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor" stroke="none"/><path d="M15.2 8.8a4.6 4.6 0 0 1 0 6.4"/><path d="M18.2 6.2a8.2 8.2 0 0 1 0 11.6"/></svg>';
  const SOUND_OFF_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor" stroke="none"/><path d="M16 9l5 6"/><path d="M21 9l-5 6"/></svg>';

  // 15 条小鱼的均衡三色与三款搞怪表情配置（外环 10 + 内环 5 = 5 绿 / 5 橙 / 5 奶白）
  const FISH_SPECS = [
    // 外环 10 条（36° 均布）
    { ring: "outer", idxInRing: 0, color: "sage",    eye: "swirl"  },
    { ring: "outer", idxInRing: 1, color: "cream",   eye: "wide"   },
    { ring: "outer", idxInRing: 2, color: "caramel", eye: "sleepy" },
    { ring: "outer", idxInRing: 3, color: "sage",    eye: "wide"   },
    { ring: "outer", idxInRing: 4, color: "cream",   eye: "swirl"  },
    { ring: "outer", idxInRing: 5, color: "caramel", eye: "wide"   },
    { ring: "outer", idxInRing: 6, color: "sage",    eye: "sleepy" },
    { ring: "outer", idxInRing: 7, color: "cream",   eye: "sleepy" },
    { ring: "outer", idxInRing: 8, color: "caramel", eye: "swirl"  },
    { ring: "outer", idxInRing: 9, color: "sage",    eye: "swirl"  },
    // 内环 5 条（72° 均布 + 18° 错峰）
    { ring: "inner", idxInRing: 0, color: "caramel", eye: "sleepy" },
    { ring: "inner", idxInRing: 1, color: "cream",   eye: "wide"   },
    { ring: "inner", idxInRing: 2, color: "sage",    eye: "wide"   },
    { ring: "inner", idxInRing: 3, color: "caramel", eye: "swirl"  },
    { ring: "inner", idxInRing: 4, color: "cream",   eye: "sleepy" },
  ];

  // 鱼桶内最多 15 条小鱼的层叠摆位（百分比坐标 + 倾角）
  const BASKET_PILE_SLOTS = [
    { left: 10, top: 36, rot: -16 },
    { left: 46, top: 34, rot: 14 },
    { left: 28, top: 44, rot: 4 },
    { left: 6,  top: 22, rot: -24 },
    { left: 52, top: 20, rot: 22 },
    { left: 28, top: 26, rot: -6 },
    { left: 14, top: 12, rot: 12 },
    { left: 44, top: 10, rot: -14 },
    { left: 30, top: 14, rot: 6 },
    { left: 4,  top: 30, rot: -10 },
    { left: 54, top: 30, rot: 18 },
    { left: 20, top: 4,  rot: -18 },
    { left: 42, top: 3,  rot: 15 },
    { left: 30, top: 2,  rot: 2 },
    { left: 26, top: -4, rot: -8 },
  ];

  // 旋转速度配置（弧度/秒）
  const DISC_SPEED_SLOW = (Math.PI * 2) / 26; // ~26 秒一圈（默认温和慢速）
  const DISC_SPEED_FAST = (Math.PI * 2) / 15; // ~15 秒一圈（欢快模式）

  // 提鱼与放篮交互节奏配置（落实 DEC-008 ~ DEC-014）
  const LIFT_ANIM_DURATION = 0.24; // 吸住后自动“啵咻”微提动画时长
  const GRAB_WINDOW_SECONDS = 3.0; // 直点起手微提悬钩后的 3 秒扭动接手窗（DEC-013:A）
  const BASKET_HOVER_AUTO_DROP_SECONDS = 0.8; // 桶口对准悬停 0.8s 兜底自动落桶（DEC-014:A）
  const RETURN_GRACE_SECONDS = 0.45; // 扑通滑回原槽后的短暂防瞬吸缓冲

  // DOM 引用
  const shellEl = document.getElementById("game-shell");
  const arenaEl = document.getElementById("arena");
  const tableEl = document.getElementById("toy-table");
  const pondWellEl = document.getElementById("pond-well");
  const pondDiscEl = document.getElementById("pond-disc");
  const slotsLayerEl = document.getElementById("pond-slots-layer");
  const rodsSvgEl = document.getElementById("rods-svg-layer");
  const flyingLayerEl = document.getElementById("flying-fish-layer");
  const particlesLayerEl = document.getElementById("fx-particles-layer");
  const confettiLayerEl = document.getElementById("confetti-layer");
  const introHintEl = document.getElementById("intro-hint");

  const homeBtn = document.getElementById("home-btn");
  const mode1pBtn = document.getElementById("mode-1p-btn");
  const mode2pBtn = document.getElementById("mode-2p-btn");
  const fullscreenBtn = document.getElementById("fullscreen-toggle");
  const soundBtn = document.getElementById("sound-toggle");
  const resetBtn = document.getElementById("reset-btn");

  const sliderSwitchEl = document.getElementById("slider-switch");
  const sliderTrackWrapEl = document.getElementById("slider-track-wrap");
  const sliderStopBtns = Array.from(sliderSwitchEl.querySelectorAll(".slider-stop"));

  const propWindmillEl = document.getElementById("prop-windmill");
  const propSignEl = document.getElementById("prop-sign");
  const propPalmEl = document.getElementById("prop-palm");
  const propRainbowEl = document.getElementById("prop-rainbow");
  const propLifebuoyEl = document.getElementById("prop-lifebuoy");
  const propStarfishEl = document.getElementById("prop-starfish");
  const speedBreezeEl = document.getElementById("speed-breeze");

  const basketsDom = [
    {
      wrap: document.getElementById("basket-0"),
      body: document.getElementById("basket-body-0"),
      svgSlot: document.getElementById("basket-svg-0"),
      pile: document.getElementById("basket-pile-0"),
    },
    {
      wrap: document.getElementById("basket-1"),
      body: document.getElementById("basket-body-1"),
      svgSlot: document.getElementById("basket-svg-1"),
      pile: document.getElementById("basket-pile-1"),
    },
  ];

  const winModalEl = document.getElementById("win-modal");
  const winShowcaseEl = document.getElementById("win-showcase");
  const winReplayBtn = document.getElementById("win-replay-btn");

  // 注入 6 个桌边配件 SVG
  propWindmillEl.innerHTML = Assets.PROP_SVGS.windmill;
  propSignEl.innerHTML = Assets.PROP_SVGS.sign;
  propPalmEl.innerHTML = Assets.PROP_SVGS.palm;
  propRainbowEl.innerHTML = Assets.PROP_SVGS.rainbow;
  propLifebuoyEl.innerHTML = Assets.PROP_SVGS.lifebuoy;
  propStarfishEl.innerHTML = Assets.PROP_SVGS.starfish;

  const windmillBladesEl = propWindmillEl.querySelector(".windmill-blades");

  // ======================== 状态与定时器管家 ========================

  const activeTimers = new Set();
  function schedule(fn, delayMs) {
    const id = window.setTimeout(() => {
      activeTimers.delete(id);
      fn();
    }, delayMs);
    activeTimers.add(id);
    return id;
  }
  function clearAllTimers() {
    activeTimers.forEach((id) => window.clearTimeout(id));
    activeTimers.clear();
  }

  const state = {
    mode: "1p", // "1p" | "2p"
    orientation: "landscape", // "landscape" | "portrait"
    sliderPos: 1, // 0: 停转 | 1: 静转拟声 | 2: 转动+八音盒童谣
    speedMode: "slow", // "slow" | "fast"
    discDirection: -1, // -1: 逆时针（默认） | 1: 顺时针
    discAngle: 0,
    windmillAngle: 0,
    windmillBoost: 0,
    simTime: 0,
    hasEverCaught: false,
    isCelebrating: false,
    rafId: null,
    lastFrameTs: 0,
    sliderDragPointerId: null,
    layout: null,
    fishes: [],
    basketsCaught: [[], []],
    rods: [],
    flyingFishes: [],
    returningFishes: [],
  };

  function createRodState(index) {
    return {
      index,
      accent: index === 0 ? "sage" : "coral",
      activePointerId: null,
      pointerType: "touch",
      state: "idle", // "idle" | "dragging" | "autoCast" | "locking" | "carrying"
      baseX: 0,
      baseY: 0,
      restTipX: 0,
      restTipY: 0,
      tipX: 0,
      tipY: 0,
      targetTipX: 0,
      targetTipY: 0,
      hookX: 0,
      hookY: 0,
      hookVx: 0,
      hookVy: 0,
      pointerX: 0,
      pointerY: 0,
      lockFishId: null,
      lockTimer: 0,
      autoCastFishId: null,
      autoCastTimer: 0,
      carriedFishId: null,
      liftAnimTimer: 0,
      grabWindowActive: false,
      grabWindowRemaining: 0,
      hasMovedSinceTakeover: true,
      takeoverOriginX: 0,
      takeoverOriginY: 0,
      carryElapsed: 0,
      fishSwingAngle: 0,
      fishSwingVel: 0,
      hoverBasketIdx: -1,
      hoverBasketTimer: 0,
      lastReadySoundBasketIdx: -1,
      lastReadySoundAt: 0,
      cooldown: 0,
    };
  }

  state.rods = [createRodState(0), createRodState(1)];

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function safeUnlockAudio() {
    try {
      if (FishAudio) FishAudio.unlock();
    } catch (_) {
      // ignore
    }
  }

  // ======================== 布局精算（横竖屏 × 1P/2P 单屏无滚动 + ≥72px 鱼热区） ========================

  function renderBasketArt() {
    if (state.mode === "1p") {
      basketsDom[0].svgSlot.innerHTML = Assets.getBasketSvg("maple");
      basketsDom[1].wrap.hidden = true;
    } else {
      basketsDom[0].svgSlot.innerHTML = Assets.getBasketSvg("sage");
      basketsDom[1].svgSlot.innerHTML = Assets.getBasketSvg("coral");
      basketsDom[1].wrap.hidden = false;
    }
  }

  function computeLayout() {
    const rect = arenaEl.getBoundingClientRect();
    const W = Math.max(320, rect.width);
    const H = Math.max(360, rect.height);
    const orientation = W >= H ? "landscape" : "portrait";
    state.orientation = orientation;
    shellEl.dataset.orientation = orientation;

    let tableW, tableH, tableLeft, tableTop, discD, discCenterX, discCenterY;
    let basketSize;
    const basketBoxes = [
      { left: 0, top: 0, size: 120, centerX: 0, centerY: 0 },
      { left: 0, top: 0, size: 120, centerX: 0, centerY: 0 },
    ];

    if (state.mode === "1p") {
      if (orientation === "landscape") {
        tableH = Math.round(clamp(Math.min(H - 22, W * 0.72), 340, 660));
        tableW = Math.round(clamp(Math.min(W - 44, tableH * 1.18), 380, 790));
        basketSize = Math.round(clamp(tableH * 0.255, 108, 166));
        tableLeft = Math.round(clamp((W - tableW) / 2 + basketSize * 0.08, basketSize * 0.26, W - tableW - 12));
        tableTop = Math.round(Math.max(8, (H - tableH) / 2 - 4));

        const maxDiscH = tableH - 166;
        const maxDiscW = tableW - 134;
        discD = Math.round(clamp(Math.min(maxDiscH, maxDiscW), 240, 488));
        discCenterX = tableW * 0.5;
        discCenterY = tableH * 0.436;

        // 1P 鱼桶挂在桌子左下角（高度还原确认参考图 1）
        const bLeft = Math.round(Math.max(6, tableLeft - basketSize * 0.22));
        const bTop = Math.round(Math.min(H - basketSize - 4, tableTop + tableH - basketSize * 0.88));
        basketBoxes[0] = {
          left: bLeft,
          top: bTop,
          size: basketSize,
          centerX: bLeft + basketSize * 0.5,
          centerY: bTop + basketSize * 0.46,
        };
      } else {
        // 1P 竖屏
        tableW = Math.round(clamp(W - 24, 320, 680));
        tableH = Math.round(clamp(Math.min(H - 110, tableW * 1.06), 360, 700));
        basketSize = Math.round(clamp(tableW * 0.23, 106, 152));
        tableLeft = Math.round((W - tableW) / 2);
        tableTop = Math.round(Math.max(10, (H - tableH) * 0.4));

        discD = Math.round(clamp(Math.min(tableW - 84, tableH - 170), 240, 484));
        discCenterX = tableW * 0.5;
        discCenterY = tableH * 0.436;

        const bLeft = Math.round(Math.max(8, tableLeft - 4));
        const bTop = Math.round(Math.min(H - basketSize - 6, tableTop + tableH - basketSize * 0.42));
        basketBoxes[0] = {
          left: bLeft,
          top: bTop,
          size: basketSize,
          centerX: bLeft + basketSize * 0.5,
          centerY: bTop + basketSize * 0.46,
        };
      }
    } else if (orientation === "landscape") {
      // 2P 横屏：左右各一桶一竿（高度还原确认参考图 2）
      basketSize = Math.round(clamp(Math.min(W * 0.145, H * 0.24), 98, 152));
      const sideGap = 14;
      tableW = Math.round(clamp(Math.min(W - basketSize * 2 - sideGap * 2 - 20, H * 1.08), 340, 690));
      tableH = Math.round(clamp(Math.min(H - 22, tableW * 0.96), 340, 640));
      tableLeft = Math.round((W - tableW) / 2);
      tableTop = Math.round(Math.max(8, (H - tableH) / 2 - 4));

      discD = Math.round(clamp(Math.min(tableW - 96, tableH - 166), 240, 468));
      discCenterX = tableW * 0.5;
      discCenterY = tableH * 0.436;

      const bTop = Math.round(tableTop + tableH * 0.3);
      const b0Left = Math.round(Math.max(6, tableLeft - basketSize - sideGap));
      const b1Left = Math.round(Math.min(W - basketSize - 6, tableLeft + tableW + sideGap));

      basketBoxes[0] = {
        left: b0Left,
        top: bTop,
        size: basketSize,
        centerX: b0Left + basketSize * 0.5,
        centerY: bTop + basketSize * 0.46,
      };
      basketBoxes[1] = {
        left: b1Left,
        top: bTop,
        size: basketSize,
        centerX: b1Left + basketSize * 0.5,
        centerY: bTop + basketSize * 0.46,
      };
    } else {
      // 2P 竖屏：上下对坐各一竿一桶（DEC-007）
      basketSize = Math.round(clamp(Math.min(W * 0.185, H * 0.142), 92, 134));
      const bandPad = basketSize + 14;
      tableW = Math.round(clamp(W - 22, 320, 650));
      tableH = Math.round(clamp(Math.min(H - bandPad * 2 - 8, tableW * 0.96), 340, 616));
      tableLeft = Math.round((W - tableW) / 2);
      tableTop = Math.round((H - tableH) / 2);

      discD = Math.round(clamp(Math.min(tableW - 84, tableH - 166), 240, 456));
      discCenterX = tableW * 0.5;
      discCenterY = tableH * 0.436;

      const b0Left = Math.round(tableLeft + 14);
      const b0Top = Math.round(Math.max(4, tableTop - basketSize - 8));
      const b1Left = Math.round(tableLeft + 14);
      const b1Top = Math.round(Math.min(H - basketSize - 4, tableTop + tableH + 10));

      basketBoxes[0] = {
        left: b0Left,
        top: b0Top,
        size: basketSize,
        centerX: b0Left + basketSize * 0.5,
        centerY: b0Top + basketSize * 0.46,
      };
      basketBoxes[1] = {
        left: b1Left,
        top: b1Top,
        size: basketSize,
        centerX: b1Left + basketSize * 0.5,
        centerY: b1Top + basketSize * 0.46,
      };
    }

    // 应用桌子位置与尺寸
    tableEl.style.left = `${tableLeft}px`;
    tableEl.style.top = `${tableTop}px`;
    tableEl.style.width = `${tableW}px`;
    tableEl.style.height = `${tableH}px`;

    // 应用中央旋转鱼盘位置与尺寸
    const wellSize = discD + 12;
    const wellLeft = Math.round(discCenterX - wellSize / 2);
    const wellTop = Math.round(discCenterY - wellSize / 2);
    pondWellEl.style.left = `${wellLeft}px`;
    pondWellEl.style.top = `${wellTop}px`;
    pondWellEl.style.width = `${wellSize}px`;
    pondWellEl.style.height = `${wellSize}px`;

    // 桌边 6 个沙滩配件精准落位于圆盘外侧四角空位（全 ≥ 68px 且不挡鱼盘）
    const propScale = clamp(tableW / 680, 0.78, 1.08);
    const windmillSize = Math.round(Math.max(70, 82 * propScale));
    const signSize = Math.round(Math.max(68, 72 * propScale));
    const palmSize = Math.round(Math.max(72, 86 * propScale));
    const rainbowSize = Math.round(Math.max(72, 86 * propScale));
    const buoySize = Math.round(Math.max(68, 72 * propScale));
    const starSize = Math.round(Math.max(68, 68 * propScale));

    const in2pPortrait = state.mode === "2p" && orientation === "portrait";
    const topPropOffset = in2pPortrait ? 4 : -14;

    propWindmillEl.style.width = `${windmillSize}px`;
    propWindmillEl.style.height = `${Math.round(windmillSize * 1.1)}px`;
    propWindmillEl.style.left = `${Math.round(tableW * 0.035)}px`;
    propWindmillEl.style.top = `${topPropOffset}px`;

    speedBreezeEl.style.left = `${Math.round(tableW * 0.035 + windmillSize * 0.84)}px`;
    speedBreezeEl.style.top = `${topPropOffset + 12}px`;

    propSignEl.style.width = `${signSize}px`;
    propSignEl.style.height = `${signSize}px`;
    propSignEl.style.left = `${Math.round(tableW * 0.21)}px`;
    propSignEl.style.top = `${in2pPortrait ? 2 : -10}px`;

    propPalmEl.style.width = `${palmSize}px`;
    propPalmEl.style.height = `${Math.round(palmSize * 1.04)}px`;
    propPalmEl.style.right = `${Math.round(tableW * 0.04)}px`;
    propPalmEl.style.top = `${topPropOffset}px`;

    propRainbowEl.style.width = `${rainbowSize}px`;
    propRainbowEl.style.height = `${Math.round(rainbowSize * 0.86)}px`;
    propRainbowEl.style.right = `${Math.round(tableW * 0.02)}px`;
    propRainbowEl.style.top = `${Math.round(tableH * 0.2)}px`;

    propLifebuoyEl.style.width = `${buoySize}px`;
    propLifebuoyEl.style.height = `${buoySize}px`;
    propLifebuoyEl.style.right = `${Math.round(tableW * 0.032)}px`;
    propLifebuoyEl.style.bottom = `${Math.round(tableH * 0.14)}px`;

    propStarfishEl.style.width = `${starSize}px`;
    propStarfishEl.style.height = `${starSize}px`;
    propStarfishEl.style.right = `${Math.round(tableW * 0.145)}px`;
    propStarfishEl.style.bottom = `${Math.round(tableH * 0.035)}px`;

    // 前缘无文字三档物理滑块开关（居于鱼盘下方木缘正中，确保与鱼盘外环留有清晰间距）
    const sliderW = Math.round(clamp(tableW * 0.42, 224, 290));
    const spaceBelowWell = tableH - (wellTop + wellSize);
    const sliderBottom = Math.round(clamp((spaceBelowWell - 72) * 0.32, 4, 16));
    sliderSwitchEl.style.width = `${sliderW}px`;
    sliderSwitchEl.style.left = `${Math.round((tableW - sliderW) / 2)}px`;
    sliderSwitchEl.style.bottom = `${sliderBottom}px`;

    // 放置编织鱼桶
    for (let i = 0; i < 2; i++) {
      const box = basketBoxes[i];
      basketsDom[i].wrap.style.left = `${box.left}px`;
      basketsDom[i].wrap.style.top = `${box.top}px`;
      basketsDom[i].wrap.style.width = `${box.size}px`;
      basketsDom[i].wrap.style.height = `${Math.round(box.size * 0.94)}px`;
    }

    // 鱼盘中心在 arena 坐标系下的绝对位置
    const pondCenterX = tableLeft + discCenterX;
    const pondCenterY = tableTop + discCenterY;
    const pondRadius = discD / 2;

    // 15 条小鱼的尺寸：确保 iPad 横竖屏均 ≥ 72px，同时内外环互不遮挡
    const fishSize = Math.round(clamp(discD * 0.184, 52, 92));
    const outerR = discD * 0.365;
    const innerR = discD * 0.158;

    // 同步全部鱼槽尺寸与极坐标位置
    state.fishes.forEach((fish) => {
      const r = fish.ring === "outer" ? outerR : innerR;
      fish.localRadius = r;
      const lx = pondRadius + Math.cos(fish.localAngle) * r;
      const ly = pondRadius + Math.sin(fish.localAngle) * r;
      fish.slotEl.style.width = `${fishSize}px`;
      fish.slotEl.style.height = `${fishSize}px`;
      fish.slotEl.style.left = `${lx}px`;
      fish.slotEl.style.top = `${ly}px`;
    });

    // 设定鱼竿基座与默认停靠位置
    if (state.mode === "1p") {
      const r0 = state.rods[0];
      r0.accent = "maple";
      r0.baseX = Math.min(W - 8, tableLeft + tableW + (orientation === "landscape" ? 86 : 16));
      r0.baseY = Math.min(H - 8, tableTop + tableH + (orientation === "landscape" ? 18 : 66));
      r0.restTipX = pondCenterX + pondRadius * 0.42;
      r0.restTipY = pondCenterY - pondRadius * 0.08;
    } else if (orientation === "landscape") {
      // 2P 横屏：左竿鼠尾草绿、右竿焦糖橙
      const r0 = state.rods[0];
      r0.accent = "sage";
      r0.baseX = Math.max(12, basketBoxes[0].left + basketBoxes[0].size * 0.25);
      r0.baseY = Math.min(H - 12, tableTop + tableH - 8);
      r0.restTipX = pondCenterX - pondRadius * 0.46;
      r0.restTipY = pondCenterY + pondRadius * 0.04;

      const r1 = state.rods[1];
      r1.accent = "coral";
      r1.baseX = Math.min(W - 12, basketBoxes[1].left + basketBoxes[1].size * 0.75);
      r1.baseY = Math.min(H - 12, tableTop + tableH - 8);
      r1.restTipX = pondCenterX + pondRadius * 0.46;
      r1.restTipY = pondCenterY + pondRadius * 0.04;
    } else {
      // 2P 竖屏：上竿鼠尾草绿（对坐家长）、下竿焦糖橙（孩子）
      const r0 = state.rods[0];
      r0.accent = "sage";
      r0.baseX = Math.min(W - 22, tableLeft + tableW - 20);
      r0.baseY = Math.max(14, tableTop - basketSize * 0.42);
      r0.restTipX = pondCenterX + pondRadius * 0.14;
      r0.restTipY = pondCenterY - pondRadius * 0.46;

      const r1 = state.rods[1];
      r1.accent = "coral";
      r1.baseX = Math.min(W - 22, tableLeft + tableW - 20);
      r1.baseY = Math.min(H - 14, tableTop + tableH + basketSize * 0.46);
      r1.restTipX = pondCenterX + pondRadius * 0.14;
      r1.restTipY = pondCenterY + pondRadius * 0.46;
    }

    // 初始化或钳位鱼竿当前坐标
    const activeRodCount = state.mode === "2p" ? 2 : 1;
    for (let i = 0; i < activeRodCount; i++) {
      const rod = state.rods[i];
      if (!state.layout || rod.state === "idle") {
        rod.tipX = rod.restTipX;
        rod.tipY = rod.restTipY;
        rod.targetTipX = rod.restTipX;
        rod.targetTipY = rod.restTipY;
        const dropY = getHookDropY(rod);
        rod.hookX = rod.tipX;
        rod.hookY = rod.tipY + dropY;
      } else {
        rod.tipX = clamp(rod.tipX, 24, W - 24);
        rod.tipY = clamp(rod.tipY, 24, H - 24);
        rod.targetTipX = clamp(rod.targetTipX, 24, W - 24);
        rod.targetTipY = clamp(rod.targetTipY, 24, H - 24);
      }
    }

    rodsSvgEl.setAttribute("viewBox", `0 0 ${W} ${H}`);

    state.layout = {
      W,
      H,
      tableLeft,
      tableTop,
      tableW,
      tableH,
      pondCenterX,
      pondCenterY,
      pondRadius,
      discD,
      fishSize,
      outerR,
      innerR,
      basketBoxes,
    };
  }

  function getHookDropY(rod) {
    // 2P 竖屏上方玩家拎鱼时略微缩短垂线，便于轻松把悬吊小鱼送到顶部鱼桶口
    if (state.mode === "2p" && state.orientation === "portrait" && rod.index === 0) {
      return rod.state === "carrying" ? 30 : 42;
    }
    return 50;
  }

  function getHangingFishScale() {
    const L = state.layout;
    if (!L) return 1;
    return clamp(L.fishSize / 76, 0.78, 1.15);
  }

  function getHangingFishWorldPos(rod) {
    const swingRad = (rod.fishSwingAngle * Math.PI) / 180;
    const scale = getHangingFishScale();
    const offset = 34 * scale;
    return {
      x: rod.hookX - Math.sin(swingRad) * offset,
      y: rod.hookY + 10 + Math.cos(swingRad) * offset,
    };
  }

  // 判断点是否落在某个鱼桶的落篮椭圆区域内（padScale > 1 时用于外扩屏蔽区）
  function getBasketDropZoneNormDist(x, y, box, padScale) {
    const pad = padScale || 1;
    const rimX = box.centerX;
    const rimY = box.top + box.size * 0.36;
    const rx = box.size * 0.6 * pad;
    const ryUp = box.size * 0.66 * pad;
    const ryDown = box.size * 0.56 * pad;
    const dx = (x - rimX) / rx;
    const dy = y < rimY ? (y - rimY) / ryUp : (y - rimY) / ryDown;
    return Math.hypot(dx, dy);
  }

  // 检测指针是否落在任一可见鱼桶及其落篮光环/提手外扩区域内（彻底禁止 3 秒接手窗点桶隔空放篮，落实 DEC-014:A）
  function findBasketAtPointer(x, y) {
    const L = state.layout;
    if (!L) return -1;
    const basketCount = state.mode === "2p" ? 2 : 1;
    for (let i = 0; i < basketCount; i++) {
      const box = L.basketBoxes[i];
      const inRect =
        x >= box.left - 18 &&
        x <= box.left + box.size + 18 &&
        y >= box.top - 18 &&
        y <= box.top + box.size * 0.98 + 18;
      if (inRect || getBasketDropZoneNormDist(x, y, box, 1.18) <= 1.0) {
        return i;
      }
    }
    return -1;
  }

  // 检测悬钩小鱼是否对准任一有效鱼桶落点区（2P 支持本方桶与对方桶互赠，落实 DEC-012:A）
  function findTargetBasketForRod(rod) {
    const L = state.layout;
    if (!L || rod.state !== "carrying" || rod.carriedFishId === null) return -1;
    const basketCount = state.mode === "2p" ? 2 : 1;
    const fishPos = getHangingFishWorldPos(rod);
    const probes = [
      { x: fishPos.x, y: fishPos.y, isPointer: false },
      { x: rod.hookX, y: rod.hookY + 12, isPointer: false },
    ];
    // 仅在主动拖动且非接手窗未移动原位点击时，允许将手指探针纳入辅助判定（同时校验鱼钩已跟随到位，防隔空瞬移落篮）
    if (rod.activePointerId !== null && rod.hasMovedSinceTakeover) {
      probes.push({ x: rod.pointerX, y: rod.pointerY, isPointer: true });
    }

    let bestIdx = -1;
    let bestNormDist = Infinity;

    for (let i = 0; i < basketCount; i++) {
      const box = L.basketBoxes[i];
      const hookNearPointer =
        Math.hypot(rod.hookX - rod.pointerX, rod.hookY - rod.pointerY) < Math.max(190, box.size * 1.55);

      for (let p = 0; p < probes.length; p++) {
        const pt = probes[p];
        if (pt.isPointer && !hookNearPointer) continue;
        const normD = getBasketDropZoneNormDist(pt.x, pt.y, box, 1.0);
        if (normD <= 1.0 && normD < bestNormDist) {
          bestNormDist = normD;
          bestIdx = i;
        }
      }
    }
    return bestIdx;
  }

  // ======================== 15 条小鱼初始化与世界坐标计算 ========================

  function buildFishPool(withPopupAnim) {
    slotsLayerEl.innerHTML = "";
    state.fishes = FISH_SPECS.map((spec, id) => {
      const angle =
        spec.ring === "outer"
          ? (spec.idxInRing / 10) * Math.PI * 2 - Math.PI / 2
          : (spec.idxInRing / 5) * Math.PI * 2 - Math.PI / 2 + Math.PI / 10;

      // 周期 6.8–8.0s，每次张嘴持续 2.7–3.4s（满足 DEC-004 2.5–3.5s 要求），交错相位确保时刻有 5–7 条鱼张嘴
      const period = 6.9 + (id % 4) * 0.34;
      const openDuration = 2.85 + (id % 3) * 0.28;
      const phaseOffset = ((id * 2.17) % period);

      const slotEl = document.createElement("div");
      slotEl.className = "fish-slot";
      slotEl.dataset.fishId = String(id);
      slotEl.innerHTML = `<div class="fish-hole"></div><div class="fish-orient"><div class="fish-body-wrap">${Assets.getPondFishSvg(spec.color, spec.eye)}</div></div>`;

      const orientEl = slotEl.querySelector(".fish-orient");
      const bodyWrapEl = slotEl.querySelector(".fish-body-wrap");
      // 静态朝向仅作用于独立外层 .fish-orient，内层 .fish-body-wrap 自由执行放大/冒出/摇头动效不跳变
      const localFacingDeg = (angle * 180) / Math.PI + 90;
      orientEl.style.transform = `rotate(${localFacingDeg.toFixed(1)}deg)`;

      if (withPopupAnim) {
        slotEl.classList.add("is-popping-in");
        bodyWrapEl.style.animationDelay = `${id * 35}ms`;
        schedule(() => {
          slotEl.classList.remove("is-popping-in");
          bodyWrapEl.style.animationDelay = "";
        }, id * 35 + 540);
        schedule(() => {
          try {
            if (FishAudio) FishAudio.fishPopup(id);
          } catch (_) {
            // ignore
          }
        }, id * 35);
      }

      slotsLayerEl.appendChild(slotEl);

      return {
        id,
        ring: spec.ring,
        color: spec.color,
        eye: spec.eye,
        localAngle: angle,
        localRadius: 0,
        period,
        openDuration,
        phaseOffset,
        isOpen: false,
        caught: false,
        status: "pond", // "pond" | "carried" | "dropping" | "returning" | "inBasket"
        returnGraceTimer: 0,
        lockingByRod: null,
        wiggleCooldown: 0,
        slotEl,
        bodyWrapEl,
      };
    });

    computeLayout();
    updateFishMouthStates(0);
  }

  function getFishWorldPos(fish) {
    const L = state.layout;
    if (!L) return { x: 0, y: 0 };
    const worldAngle = fish.localAngle + state.discAngle;
    return {
      x: L.pondCenterX + Math.cos(worldAngle) * fish.localRadius,
      y: L.pondCenterY + Math.sin(worldAngle) * fish.localRadius,
    };
  }

  function updateFishMouthStates(dt) {
    const speedFactor = state.sliderPos === 0 ? 0.72 : state.speedMode === "fast" ? 1.18 : 1.0;
    state.simTime += dt * speedFactor;

    for (let i = 0; i < state.fishes.length; i++) {
      const fish = state.fishes[i];
      if (fish.wiggleCooldown > 0) fish.wiggleCooldown = Math.max(0, fish.wiggleCooldown - dt);
      if (fish.returnGraceTimer > 0) fish.returnGraceTimer = Math.max(0, fish.returnGraceTimer - dt);
      if (fish.status !== "pond") continue;

      // 刚扑通滑回原槽的小鱼短暂保持闭嘴缓冲，避免落槽瞬间被误吸
      if (fish.returnGraceTimer > 0) {
        if (fish.isOpen) {
          fish.isOpen = false;
          fish.slotEl.classList.remove("is-open");
        }
        continue;
      }

      // 已被磁力锁定中，或正处于直点 autoCast 短保活窗（<0.75s）的小鱼保持张嘴，避免临门闭嘴挫败
      const heldByAutoCast = state.rods.some(
        (r) => r.state === "autoCast" && r.autoCastFishId === fish.id && r.autoCastTimer < 0.75
      );
      if (fish.lockingByRod !== null || heldByAutoCast) {
        if (!fish.isOpen) {
          fish.isOpen = true;
          fish.slotEl.classList.add("is-open");
        }
        continue;
      }

      const cycleT = (state.simTime + fish.phaseOffset) % fish.period;
      // 暂停模式稍延长张嘴窗至 ~3.5s 方便幼龄练习
      const effectiveOpen = state.sliderPos === 0 ? Math.min(fish.period * 0.54, fish.openDuration + 0.45) : fish.openDuration;
      const shouldOpen = cycleT < effectiveOpen;
      if (shouldOpen !== fish.isOpen) {
        fish.isOpen = shouldOpen;
        fish.slotEl.classList.toggle("is-open", shouldOpen);
      }
    }
  }

  function triggerClosedFishWiggle(fish) {
    if (fish.wiggleCooldown > 0 || fish.status !== "pond") return;
    fish.wiggleCooldown = 0.5;
    fish.slotEl.classList.remove("is-wiggling");
    void fish.slotEl.offsetWidth;
    fish.slotEl.classList.add("is-wiggling");
    schedule(() => fish.slotEl.classList.remove("is-wiggling"), 420);
    try {
      if (FishAudio) FishAudio.closedFishBoop();
    } catch (_) {
      // ignore
    }
  }

  // ======================== 鱼竿渲染与磁力波纹 SVG ========================

  function renderRodsSvg() {
    const activeCount = state.mode === "2p" ? 2 : 1;
    let html = "";

    for (let i = 0; i < activeCount; i++) {
      const rod = state.rods[i];
      const dx = rod.tipX - rod.baseX;
      const dy = rod.tipY - rod.baseY;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;

      // 鱼竿木握柄长度与漆色装饰环
      const handleLen = Math.min(82, len * 0.28);
      const handleEndX = rod.baseX + ux * handleLen;
      const handleEndY = rod.baseY + uy * handleLen;
      const ringColor = rod.accent === "sage" ? "#8DAE82" : rod.accent === "coral" ? "#DC856B" : "#E9C16D";
      const ringStroke = rod.accent === "sage" ? "#4E6946" : rod.accent === "coral" ? "#8C4834" : "#9C772D";

      // 垂线柔弧控制点（自然悬垂感）
      const midX = (rod.tipX + rod.hookX) * 0.5 + (rod.hookX - rod.tipX) * 0.14;
      const midY = (rod.tipY + rod.hookY) * 0.5 + 10;

      // 若正处于磁力锁定，绘制脉冲磁力波纹线
      let wavesMarkup = "";
      if (rod.state === "locking" && rod.lockFishId !== null) {
        const fish = state.fishes[rod.lockFishId];
        if (fish && fish.status === "pond") {
          const fp = getFishWorldPos(fish);
          const wx = (rod.hookX + fp.x) * 0.5;
          const wy = (rod.hookY + fp.y) * 0.5;
          const ang = (Math.atan2(fp.y - rod.hookY, fp.x - rod.hookX) * 180) / Math.PI - 90;
          const pulse = 0.88 + Math.sin(performance.now() * 0.025) * 0.14;
          wavesMarkup = `
            <g transform="translate(${wx.toFixed(1)} ${wy.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${pulse.toFixed(2)})">
              <path d="M-12 -6 Q0 2 12 -6" fill="none" stroke="#FFF9E6" stroke-width="3.6" stroke-linecap="round" opacity="0.95" />
              <path d="M-18 2 Q0 12 18 2" fill="none" stroke="#F7DF9C" stroke-width="3.2" stroke-linecap="round" opacity="0.88" />
              <path d="M-24 11 Q0 22 24 11" fill="none" stroke="#FFF9E6" stroke-width="2.6" stroke-linecap="round" opacity="0.72" />
            </g>
          `;
        }
      }

      // 悬垂吊起的小鱼 + 3秒接手窗纯视觉脉冲光环 + 首次放篮柔和虚线引导
      let carriedFishMarkup = "";
      let carryGuideMarkup = "";
      if (rod.state === "carrying" && rod.carriedFishId !== null) {
        const carriedFish = state.fishes[rod.carriedFishId];
        if (carriedFish) {
          const scale = getHangingFishScale();
          const liftT = clamp(rod.liftAnimTimer / LIFT_ANIM_DURATION, 0, 1);
          const liftEase = 1 - Math.pow(1 - liftT, 3);
          const fishScale = scale * (0.86 + liftEase * 0.16);

          let tailAngle;
          let urgencyRingMarkup = "";
          if (rod.grabWindowActive) {
            const ratio = clamp(rod.grabWindowRemaining / GRAB_WINDOW_SECONDS, 0, 1);
            const urgency = 1 - ratio;
            const freq = 10 + urgency * 18;
            const amp = 14 + urgency * 18;
            tailAngle = Math.sin(state.simTime * freq + rod.index * 1.7) * amp;

            // 纯零文字进度光环：外圈柔和暖白底环 + 琥珀橙→陶土红收缩进度弧，在黄鱼盘上清晰醒目
            const ringR = 40 * scale;
            const circ = 2 * Math.PI * ringR;
            const dashOffset = circ * (1 - ratio);
            const pulseScale = 1 + Math.sin(state.simTime * (6 + urgency * 14)) * (0.03 + urgency * 0.04);
            const ringStroke = urgency > 0.5 ? "#DC7258" : "#E09A48";
            urgencyRingMarkup = `
              <g transform="translate(0 ${(36 * fishScale).toFixed(1)}) scale(${pulseScale.toFixed(3)})">
                <circle cx="0" cy="0" r="${ringR.toFixed(1)}" fill="none" stroke="rgba(107,80,57,0.34)" stroke-width="9" />
                <circle cx="0" cy="0" r="${ringR.toFixed(1)}" fill="none" stroke="rgba(255,250,238,0.88)" stroke-width="5.6" />
                <circle cx="0" cy="0" r="${ringR.toFixed(1)}" fill="none" stroke="${ringStroke}" stroke-width="5.8"
                        stroke-linecap="round"
                        stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}"
                        transform="rotate(-90)" />
              </g>
            `;
          } else {
            tailAngle = Math.sin(state.simTime * 11 + rod.index * 1.7) * 14;
          }

          // 悬垂小鱼挂在磁钩底部银色磁片正下方 (0, 10)
          carriedFishMarkup = `
            <g class="carried-fish-entity" data-fish-id="${carriedFish.id}" data-rod-index="${rod.index}"
               transform="translate(${rod.hookX.toFixed(1)} ${(rod.hookY + 10).toFixed(1)}) rotate(${rod.fishSwingAngle.toFixed(1)})">
              ${urgencyRingMarkup}
              <g transform="scale(${fishScale.toFixed(3)})" style="filter: drop-shadow(0 6px 8px rgba(80,52,24,0.24))">
                ${Assets.getHangingFishInnerSvg(carriedFish.color, carriedFish.eye, tailAngle)}
              </g>
            </g>
          `;

          // 仅在首次尚未成功入桶时，超过 1.1s 自动浮现一条柔和零文字虚线弧指向本方鱼桶
          if (!state.hasEverCaught && rod.carryElapsed > 1.1 && rod.hoverBasketIdx === -1 && state.layout) {
            const ownBasketIdx = state.mode === "2p" ? rod.index : 0;
            const bBox = state.layout.basketBoxes[ownBasketIdx];
            const fPos = getHangingFishWorldPos(rod);
            const endX = bBox.centerX;
            const endY = bBox.top + bBox.size * 0.34;
            const cX = (fPos.x + endX) * 0.5;
            const cY = Math.min(fPos.y, endY) - 46;
            const dotT = (state.simTime * 0.85) % 1;
            const inv = 1 - dotT;
            const dotX = inv * inv * fPos.x + 2 * inv * dotT * cX + dotT * dotT * endX;
            const dotY = inv * inv * fPos.y + 2 * inv * dotT * cY + dotT * dotT * endY;
            carryGuideMarkup = `
              <g class="carry-first-guide" opacity="0.78">
                <path d="M ${fPos.x.toFixed(1)} ${fPos.y.toFixed(1)} Q ${cX.toFixed(1)} ${cY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}"
                      fill="none" stroke="#E9C16D" stroke-width="4" stroke-dasharray="8 9" stroke-linecap="round" />
                <circle cx="${dotX.toFixed(1)}" cy="${dotY.toFixed(1)}" r="6.5" fill="#FFF8E6" stroke="#C89B42" stroke-width="2.6" />
              </g>
            `;
          }
        }
      }

      const hookTilt = clamp((rod.hookX - rod.tipX) * 0.45, -24, 24);
      const isDragging = rod.activePointerId !== null;
      const hookScale = isDragging || rod.state === "carrying" ? 1.1 : 1.0;

      html += `
        <g class="rod-entity rod-entity--${rod.accent}" data-rod-state="${rod.state}">
          ${carryGuideMarkup}
          ${wavesMarkup}
          <!-- 鱼竿柔影 -->
          <line x1="${(rod.baseX + 6).toFixed(1)}" y1="${(rod.baseY + 10).toFixed(1)}"
                x2="${(rod.tipX + 6).toFixed(1)}" y2="${(rod.tipY + 12).toFixed(1)}"
                stroke="rgba(80,52,24,0.16)" stroke-width="10" stroke-linecap="round" />

          <!-- 垂钓细绳 -->
          <path d="M ${rod.tipX.toFixed(1)} ${rod.tipY.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${rod.hookX.toFixed(1)} ${rod.hookY.toFixed(1)}"
                fill="none" stroke="#7A5D41" stroke-width="3" stroke-linecap="round" />

          <!-- 悬垂在磁钩下方的小鱼 -->
          ${carriedFishMarkup}

          <!-- 磁性木质浮标钓钩 -->
          <g transform="translate(${rod.hookX.toFixed(1)} ${rod.hookY.toFixed(1)}) rotate(${hookTilt.toFixed(1)}) scale(${hookScale.toFixed(2)})">
            ${rod.state === "carrying" ? "" : '<ellipse cx="0" cy="14" rx="14" ry="5.5" fill="rgba(80,52,24,0.18)" />'}
            <!-- 两侧小勾耳 -->
            <path d="M-13 2 Q-17 7 -11 10 M13 2 Q17 7 11 10" fill="none" stroke="#6B5039" stroke-width="3" stroke-linecap="round" />
            <!-- 木质圆柱钩身 -->
            <rect x="-11" y="-9" width="22" height="19" rx="7" fill="#E3C79E" stroke="#6B5039" stroke-width="2.6" />
            <rect x="-8" y="-5" width="16" height="4.5" rx="2.2" fill="${ringColor}" opacity="0.88" />
            <!-- 底部银色磁铁片 -->
            <rect x="-7.5" y="6.5" width="15" height="5" rx="2.5" fill="#D5DEE3" stroke="#5A6972" stroke-width="1.6" />
            <circle cx="-2.5" cy="8.8" r="1.3" fill="#FFFFFF" />
          </g>

          <!-- 原木鱼竿主杆 -->
          <line x1="${rod.baseX.toFixed(1)}" y1="${rod.baseY.toFixed(1)}"
                x2="${rod.tipX.toFixed(1)}" y2="${rod.tipY.toFixed(1)}"
                stroke="#6B5039" stroke-width="13.5" stroke-linecap="round" />
          <line x1="${rod.baseX.toFixed(1)}" y1="${rod.baseY.toFixed(1)}"
                x2="${rod.tipX.toFixed(1)}" y2="${rod.tipY.toFixed(1)}"
                stroke="#E5CCA6" stroke-width="8.5" stroke-linecap="round" />

          <!-- 粗实木握柄与玩家识别漆环 -->
          <line x1="${rod.baseX.toFixed(1)}" y1="${rod.baseY.toFixed(1)}"
                x2="${handleEndX.toFixed(1)}" y2="${handleEndY.toFixed(1)}"
                stroke="${ringStroke}" stroke-width="21" stroke-linecap="round" />
          <line x1="${rod.baseX.toFixed(1)}" y1="${rod.baseY.toFixed(1)}"
                x2="${handleEndX.toFixed(1)}" y2="${handleEndY.toFixed(1)}"
                stroke="${ringColor}" stroke-width="15" stroke-linecap="round" />

          <!-- 竿尖穿线圆环 -->
          <circle class="rod-tip-ring" cx="${rod.tipX.toFixed(1)}" cy="${rod.tipY.toFixed(1)}" r="5.2" fill="#F2DEC0" stroke="#6B5039" stroke-width="2.4" />
        </g>
      `;
    }

    rodsSvgEl.innerHTML = html;
  }

  // ======================== 提鱼悬钩、桶口落篮与扑通回槽动画 ========================

  function clearRodCarryFields(rod) {
    rod.carriedFishId = null;
    rod.liftAnimTimer = 0;
    rod.grabWindowActive = false;
    rod.grabWindowRemaining = 0;
    rod.hasMovedSinceTakeover = true;
    rod.carryElapsed = 0;
    rod.fishSwingAngle = 0;
    rod.fishSwingVel = 0;
    rod.hoverBasketIdx = -1;
    rod.hoverBasketTimer = 0;
    rod.lastReadySoundBasketIdx = -1;
  }

  /**
   * 磁吸锁定结束后自动“啵咻”微提离槽、挂在磁钩下悬垂晃动（DEC-008:B + DEC-010:A + DEC-013:A）
   */
  function liftFishOntoHook(rod, fish) {
    if (!fish || fish.status !== "pond") return;
    const L = state.layout;
    if (!L) return;

    fish.status = "carried";
    fish.lockingByRod = null;
    fish.slotEl.classList.remove("is-open", "is-locking");
    fish.slotEl.classList.add("is-empty");

    hideIntroHint();

    const startPos = getFishWorldPos(fish);

    rod.state = "carrying";
    rod.lockFishId = null;
    rod.lockTimer = 0;
    rod.autoCastFishId = null;
    rod.autoCastTimer = 0;
    rod.carriedFishId = fish.id;
    rod.liftAnimTimer = 0;
    rod.hasMovedSinceTakeover = true;
    rod.carryElapsed = 0;
    rod.fishSwingAngle = 0;
    rod.fishSwingVel = 0;
    rod.hoverBasketIdx = -1;
    rod.hoverBasketTimer = 0;
    rod.lastReadySoundBasketIdx = -1;

    // 自动垂直微提离槽：赋予轻快向上的初速度
    rod.hookVy = Math.min(rod.hookVy, -220);

    if (rod.activePointerId === null) {
      // 直点起手且手指已松开 → 自动微提悬停在原鱼洞正上方并启动 3 秒扭动接手窗（DEC-013:A）
      rod.grabWindowActive = true;
      rod.grabWindowRemaining = GRAB_WINDOW_SECONDS;
      const dropY = getHookDropY(rod);
      const liftHeight = Math.min(62, L.fishSize * 0.78);
      rod.targetTipX = clamp(startPos.x, 26, L.W - 26);
      rod.targetTipY = clamp(startPos.y - dropY - liftHeight, 12, L.H - 76);
    } else {
      // 孩子正按住鱼竿/屏幕 → 直接随手微提悬吊进入运鱼投篮
      rod.grabWindowActive = false;
      rod.grabWindowRemaining = 0;
    }

    try {
      if (FishAudio) FishAudio.catchLift();
    } catch (_) {
      // ignore
    }

    // 提离瞬间迸发闪星与清透小水滴
    spawnSparkles(startPos.x, startPos.y - 6, 4);
    spawnWaterDrops(startPos.x, startPos.y, 3);
  }

  /**
   * 悬钩小鱼在有效鱼桶口松手（或悬停 0.8s 兜底）→ 脱钩垂直落入该鱼桶（DEC-009:B + DEC-012:A + DEC-014:A）
   */
  function releaseCarriedFishToBasket(rod, basketIdx) {
    if (rod.state !== "carrying" || rod.carriedFishId === null) return;
    const L = state.layout;
    if (!L) return;
    const fish = state.fishes[rod.carriedFishId];
    if (!fish) {
      clearRodCarryFields(rod);
      rod.state = rod.activePointerId !== null ? "dragging" : "idle";
      return;
    }

    const dropStart = getHangingFishWorldPos(rod);
    const basketBox = L.basketBoxes[basketIdx];

    fish.status = "dropping";
    clearRodCarryFields(rod);
    rod.cooldown = 0.32;

    if (rod.activePointerId !== null) {
      // 悬停 0.8s 自动兜底落桶时手指仍在屏幕，顺滑切回 dragging 便于直接回去钓下一条
      rod.state = "dragging";
    } else {
      rod.state = "idle";
      rod.targetTipX = rod.restTipX;
      rod.targetTipY = rod.restTipY;
    }

    try {
      if (FishAudio) FishAudio.hookRelease();
    } catch (_) {
      // ignore
    }

    const flyEl = document.createElement("div");
    flyEl.className = "flying-fish";
    const scale = getHangingFishScale();
    const w = Math.round(68 * scale);
    const h = Math.round(86 * scale);
    flyEl.style.width = `${w}px`;
    flyEl.style.height = `${h}px`;
    flyEl.style.left = `${dropStart.x.toFixed(1)}px`;
    flyEl.style.top = `${dropStart.y.toFixed(1)}px`;
    flyEl.innerHTML = Assets.getHangingFishSvg(fish.color, fish.eye);
    flyingLayerEl.appendChild(flyEl);

    const endX = basketBox.centerX;
    const endY = basketBox.top + basketBox.size * 0.46;

    state.flyingFishes.push({
      el: flyEl,
      fishId: fish.id,
      fishColor: fish.color,
      fishEye: fish.eye,
      basketIdx,
      startX: dropStart.x,
      startY: dropStart.y,
      endX,
      endY,
      elapsed: 0,
      duration: 0.24,
    });
  }

  /**
   * 桶口外松手 / 3秒未接手 / 失焦取消 → 小鱼温和“扑通”滑回旋转中的原空槽重钓（DEC-011:B + DEC-013:A）
   */
  function returnCarriedFishToPond(rod, instant) {
    if (rod.state !== "carrying" || rod.carriedFishId === null) return;
    const fish = state.fishes[rod.carriedFishId];
    const startPos = getHangingFishWorldPos(rod);

    clearRodCarryFields(rod);
    rod.cooldown = 0.22;
    rod.state = "idle";
    rod.targetTipX = rod.restTipX;
    rod.targetTipY = rod.restTipY;

    if (!fish) return;

    if (instant || !state.layout) {
      fish.status = "pond";
      fish.caught = false;
      fish.isOpen = false;
      fish.returnGraceTimer = RETURN_GRACE_SECONDS;
      fish.slotEl.classList.remove("is-empty", "is-open", "is-locking");
      return;
    }

    fish.status = "returning";
    try {
      if (FishAudio) FishAudio.fishSlipEscape();
    } catch (_) {
      // ignore
    }
    spawnWaterDrops(startPos.x, startPos.y, 2);

    const retEl = document.createElement("div");
    retEl.className = "flying-fish";
    const flySize = Math.round(clamp(state.layout.fishSize * 0.94, 58, 84));
    retEl.style.width = `${flySize}px`;
    retEl.style.height = `${Math.round(flySize * 0.72)}px`;
    retEl.style.left = `${startPos.x.toFixed(1)}px`;
    retEl.style.top = `${startPos.y.toFixed(1)}px`;
    retEl.innerHTML = Assets.getMiniFishSvg(fish.color, fish.eye);
    flyingLayerEl.appendChild(retEl);

    state.returningFishes.push({
      el: retEl,
      fishId: fish.id,
      startX: startPos.x,
      startY: startPos.y,
      elapsed: 0,
      duration: 0.42,
    });
  }

  function syncBasketVisualStates() {
    const activeRodCount = state.mode === "2p" ? 2 : 1;
    const basketCount = state.mode === "2p" ? 2 : 1;

    for (let bIdx = 0; bIdx < 2; bIdx++) {
      if (bIdx >= basketCount) {
        basketsDom[bIdx].wrap.classList.remove("is-beckoning", "is-target-ready");
        continue;
      }

      let isReady = false;
      for (let rIdx = 0; rIdx < activeRodCount; rIdx++) {
        const r = state.rods[rIdx];
        if (r.state === "carrying" && r.activePointerId !== null && r.hoverBasketIdx === bIdx) {
          isReady = true;
          break;
        }
      }

      // 2P 下默认仅呼唤本方同色鱼桶；对方鱼桶仅在被拖到桶口上方时才亮暖金光环迎合（DEC-012:A）
      const ownRod = state.rods[state.mode === "2p" ? bIdx : 0];
      const isBeckoning = !isReady && ownRod.state === "carrying" && ownRod.hoverBasketIdx === -1;

      basketsDom[bIdx].wrap.classList.toggle("is-target-ready", isReady);
      basketsDom[bIdx].wrap.classList.toggle("is-beckoning", isBeckoning);
    }
  }

  function addFishToBasketVisual(basketIdx, color, eye) {
    const caughtList = state.basketsCaught[basketIdx];
    const slotIdx = caughtList.length;
    caughtList.push({ color, eye });

    const dom = basketsDom[basketIdx];
    const slot = BASKET_PILE_SLOTS[slotIdx % BASKET_PILE_SLOTS.length];

    const miniEl = document.createElement("div");
    miniEl.className = "basket-mini-fish";
    miniEl.style.left = `${slot.left}%`;
    miniEl.style.top = `${slot.top}%`;
    miniEl.style.zIndex = String(slotIdx + 1);
    miniEl.style.transform = `rotate(${slot.rot}deg)`;
    miniEl.innerHTML = Assets.getMiniFishSvg(color, eye);
    dom.pile.appendChild(miniEl);

    // 篮子弹跳 + 落桶木琴音阶 + 小闪星
    dom.body.classList.remove("is-bouncing");
    void dom.body.offsetWidth;
    dom.body.classList.add("is-bouncing");
    schedule(() => dom.body.classList.remove("is-bouncing"), 460);

    const totalCaught = state.basketsCaught[0].length + state.basketsCaught[1].length;
    try {
      if (FishAudio) FishAudio.bucketPlop(totalCaught - 1);
    } catch (_) {
      // ignore
    }

    if (state.layout) {
      const box = state.layout.basketBoxes[basketIdx];
      spawnSparkles(box.centerX, box.centerY - 12, 4);
    }

    // 全部 15 条小鱼入桶 → 触发满盘合作庆祝！
    if (totalCaught >= state.fishes.length && !state.isCelebrating) {
      schedule(() => triggerPondClearCelebration(), 220);
    }
  }

  function triggerPondClearCelebration() {
    if (state.isCelebrating) return;
    state.isCelebrating = true;
    releaseAllRodDrags(true);
    syncBasketVisualStates();
    hideIntroHint();

    try {
      if (FishAudio) FishAudio.celebrate();
    } catch (_) {
      // ignore
    }

    // 风车加速欢庆 + 彩虹太阳眨眼
    state.windmillBoost = 4.2;
    bounceProp(propRainbowEl, 700);

    // 鱼桶欢跳 + 双桶/单桶喷发木质彩带烟花
    const basketCount = state.mode === "2p" ? 2 : 1;
    for (let i = 0; i < basketCount; i++) {
      basketsDom[i].body.classList.remove("is-bouncing");
      void basketsDom[i].body.offsetWidth;
      basketsDom[i].body.classList.add("is-bouncing");
      if (state.layout) {
        const box = state.layout.basketBoxes[i];
        spawnConfettiBurst(box.centerX, box.centerY - 18, 22);
      }
    }
    if (state.layout) {
      spawnConfettiBurst(state.layout.pondCenterX, state.layout.pondCenterY - 20, 26);
    }

    // 展示零文字满盘庆祝浮层（双人展示满载双篮合作无胜负）
    if (state.mode === "2p") {
      winShowcaseEl.innerHTML = `${Assets.getFullBasketSvg("sage")}${Assets.getFullBasketSvg("coral")}`;
    } else {
      winShowcaseEl.innerHTML = `${Assets.getMiniFishSvg("sage", "swirl")}${Assets.getMiniFishSvg("caramel", "wide")}${Assets.getMiniFishSvg("cream", "sleepy")}`;
    }

    schedule(() => {
      if (state.isCelebrating) {
        winModalEl.hidden = false;
      }
    }, 640);
  }

  // ======================== 彩蛋粒子与庆祝烟花 ========================

  function spawnSparkles(x, y, count) {
    const colors = ["#E9C16D", "#DC856B", "#91B088", "#FFF9EC"];
    for (let i = 0; i < count; i++) {
      const el = document.createElement("div");
      el.className = "fx-particle";
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.6;
      const dist = 16 + Math.random() * 26;
      el.style.left = `${x + Math.cos(ang) * dist * 0.4}px`;
      el.style.top = `${y + Math.sin(ang) * dist * 0.4}px`;
      el.style.setProperty("--dx", `${Math.round(Math.cos(ang) * dist)}px`);
      const size = 14 + Math.round(Math.random() * 8);
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      const col = colors[i % colors.length];
      el.innerHTML = `<svg viewBox="0 0 24 24" fill="${col}"><path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6L12 2z"/></svg>`;
      particlesLayerEl.appendChild(el);
      schedule(() => el.remove(), 980);
    }
  }

  function spawnBubbles(x, y, count) {
    for (let i = 0; i < count; i++) {
      const el = document.createElement("div");
      el.className = "fx-particle fx-bubble";
      const size = 12 + Math.round(Math.random() * 12);
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.left = `${x + (Math.random() - 0.5) * 34}px`;
      el.style.top = `${y + (Math.random() - 0.5) * 18}px`;
      el.style.setProperty("--dx", `${Math.round((Math.random() - 0.5) * 38)}px`);
      particlesLayerEl.appendChild(el);
      schedule(() => el.remove(), 980);
    }
  }

  function spawnWaterDrops(x, y, count) {
    for (let i = 0; i < count; i++) {
      const el = document.createElement("div");
      el.className = "fx-particle fx-water-drop";
      const side = i % 2 === 0 ? -1 : 1;
      const spread = 14 + Math.random() * 24;
      el.style.left = `${x + side * (6 + Math.random() * 8)}px`;
      el.style.top = `${y}px`;
      el.style.setProperty("--dx", `${Math.round(side * spread)}px`);
      el.style.setProperty("--dy", `${Math.round(-22 - Math.random() * 18)}px`);
      particlesLayerEl.appendChild(el);
      schedule(() => el.remove(), 560);
    }
  }

  function spawnWaterRipples(x, y) {
    const baseSize = state.layout ? Math.round(state.layout.fishSize * 0.92) : 68;
    for (let i = 0; i < 2; i++) {
      const el = document.createElement("div");
      el.className = "fx-particle fx-water-ripple";
      el.style.width = `${baseSize}px`;
      el.style.height = `${baseSize}px`;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.animationDelay = `${i * 110}ms`;
      particlesLayerEl.appendChild(el);
      schedule(() => el.remove(), 760);
    }
  }

  function spawnMusicNotes(x, y, count) {
    const colors = ["#E9C16D", "#DC856B", "#85ABC0"];
    for (let i = 0; i < count; i++) {
      const el = document.createElement("div");
      el.className = "fx-particle";
      el.style.width = "22px";
      el.style.height = "22px";
      el.style.left = `${x + (i - 1) * 18}px`;
      el.style.top = `${y - 6}px`;
      el.style.setProperty("--dx", `${Math.round((i - 1) * 20)}px`);
      const c = colors[i % colors.length];
      el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"><path d="M10 17V6l8-2v11"/><circle cx="7.5" cy="17.5" r="2.6" fill="${c}" stroke="none"/><circle cx="15.5" cy="15.5" r="2.6" fill="${c}" stroke="none"/></svg>`;
      particlesLayerEl.appendChild(el);
      schedule(() => el.remove(), 980);
    }
  }

  function spawnCoconut(x, y) {
    const el = document.createElement("div");
    el.className = "fx-particle fx-coconut";
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.setProperty("--dx", `${Math.round((Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 14))}px`);
    particlesLayerEl.appendChild(el);
    schedule(() => el.remove(), 700);
  }

  function spawnConfettiBurst(originX, originY, count) {
    const palette = ["#DC856B", "#91B088", "#E9C16D", "#85ABC0", "#F4EAD8"];
    for (let i = 0; i < count; i++) {
      const el = document.createElement("div");
      el.className = "confetti-piece";
      const w = 10 + Math.round(Math.random() * 8);
      const h = 8 + Math.round(Math.random() * 10);
      const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const dist = 70 + Math.random() * 165;
      el.style.width = `${w}px`;
      el.style.height = `${h}px`;
      el.style.backgroundColor = palette[i % palette.length];
      el.style.left = `${originX}px`;
      el.style.top = `${originY}px`;
      el.style.setProperty("--tx", `${Math.round(Math.cos(ang) * dist)}px`);
      el.style.setProperty("--ty", `${Math.round(Math.sin(ang) * dist)}px`);
      el.style.setProperty("--rot", `${Math.round((Math.random() - 0.5) * 420)}deg`);
      el.style.animationDelay = `${Math.round(Math.random() * 140)}ms`;
      confettiLayerEl.appendChild(el);
      schedule(() => el.remove(), 1600);
    }
  }

  // ======================== 零文字首次引导 ========================

  function scheduleIntroHint() {
    if (state.hasEverCaught) return;
    schedule(() => {
      if (state.hasEverCaught || state.isCelebrating) return;
      introHintEl.hidden = false;
    }, 4200);
  }

  function hideIntroHint() {
    introHintEl.hidden = true;
  }

  function updateIntroHintPosition() {
    if (introHintEl.hidden) return;
    const openFish = state.fishes.find((f) => f.status === "pond" && f.isOpen);
    if (!openFish) return;
    const pos = getFishWorldPos(openFish);
    introHintEl.style.left = `${pos.x}px`;
    introHintEl.style.top = `${pos.y}px`;
  }

  // ======================== 桌边 6 个沙滩配件彩蛋 & 三档滑块 ========================

  function getPropCenterInArena(propEl) {
    const aRect = arenaEl.getBoundingClientRect();
    const pRect = propEl.getBoundingClientRect();
    return {
      x: pRect.left - aRect.left + pRect.width * 0.5,
      y: pRect.top - aRect.top + pRect.height * 0.5,
    };
  }

  function bounceProp(propEl, durationMs) {
    propEl.classList.remove("is-bouncing");
    void propEl.offsetWidth;
    propEl.classList.add("is-bouncing");
    schedule(() => propEl.classList.remove("is-bouncing"), durationMs || 560);
  }

  function setSliderPos(pos, withSound) {
    const clamped = clamp(pos | 0, 0, 2);
    const changed = clamped !== state.sliderPos;
    state.sliderPos = clamped;
    sliderSwitchEl.dataset.pos = String(clamped);

    sliderStopBtns.forEach((btn) => {
      const isMatch = Number(btn.dataset.pos) === clamped;
      btn.classList.toggle("is-active", isMatch);
      btn.setAttribute("aria-checked", isMatch ? "true" : "false");
    });

    try {
      if (FishAudio) {
        FishAudio.setMusicEnabled(clamped === 2);
        if (withSound && changed) FishAudio.switchClick();
      }
    } catch (_) {
      // ignore
    }

    if (clamped === 2 && changed && state.layout) {
      const swRect = sliderSwitchEl.getBoundingClientRect();
      const aRect = arenaEl.getBoundingClientRect();
      spawnMusicNotes(swRect.left - aRect.left + swRect.width * 0.84, swRect.top - aRect.top + 8, 2);
    }
  }

  function bindPropsAndSlider() {
    // 1. 风车：点击加速转动 + 切换慢速 / 欢快节奏（若处于停转则顺便启动转动）
    propWindmillEl.addEventListener("click", (e) => {
      e.stopPropagation();
      safeUnlockAudio();
      if (state.sliderPos === 0) {
        setSliderPos(1, false);
      } else {
        state.speedMode = state.speedMode === "slow" ? "fast" : "slow";
      }
      shellEl.dataset.speed = state.speedMode;
      state.windmillBoost = state.speedMode === "fast" ? 5.2 : 2.8;
      const c = getPropCenterInArena(propWindmillEl);
      spawnSparkles(c.x, c.y - 8, 3);
      try {
        if (FishAudio) FishAudio.windmillSpin(state.speedMode === "fast");
      } catch (_) {
        // ignore
      }
    });

    // 2. 绿色路标：点击翻转箭头方向 + 切换鱼盘顺/逆时针旋转
    propSignEl.addEventListener("click", (e) => {
      e.stopPropagation();
      safeUnlockAudio();
      state.discDirection = -state.discDirection;
      propSignEl.classList.toggle("is-cw", state.discDirection > 0);
      const c = getPropCenterInArena(propSignEl);
      spawnSparkles(c.x, c.y - 6, 3);
      try {
        if (FishAudio) FishAudio.signFlip();
      } catch (_) {
        // ignore
      }
    });

    // 3. 椰子树：点击摇晃树冠 + 掉落弹跳小椰子
    propPalmEl.addEventListener("click", (e) => {
      e.stopPropagation();
      safeUnlockAudio();
      bounceProp(propPalmEl, 580);
      const c = getPropCenterInArena(propPalmEl);
      spawnCoconut(c.x, c.y);
      try {
        if (FishAudio) FishAudio.palmShake();
      } catch (_) {
        // ignore
      }
    });

    // 4. 彩虹太阳：点击太阳眨眼欢呼 + 飘音符 + 五声音阶琶音
    propRainbowEl.addEventListener("click", (e) => {
      e.stopPropagation();
      safeUnlockAudio();
      bounceProp(propRainbowEl, 640);
      const c = getPropCenterInArena(propRainbowEl);
      spawnMusicNotes(c.x, c.y - 10, 3);
      try {
        if (FishAudio) FishAudio.sunChime();
      } catch (_) {
        // ignore
      }
    });

    // 5. 游泳圈：点击软弹 + 冒水泡
    propLifebuoyEl.addEventListener("click", (e) => {
      e.stopPropagation();
      safeUnlockAudio();
      bounceProp(propLifebuoyEl, 500);
      const c = getPropCenterInArena(propLifebuoyEl);
      spawnBubbles(c.x, c.y, 4);
      try {
        if (FishAudio) FishAudio.bubblePop();
      } catch (_) {
        // ignore
      }
    });

    // 6. 海星：点击软弹 + 冒水泡与星光
    propStarfishEl.addEventListener("click", (e) => {
      e.stopPropagation();
      safeUnlockAudio();
      bounceProp(propStarfishEl, 500);
      const c = getPropCenterInArena(propStarfishEl);
      spawnBubbles(c.x, c.y, 3);
      spawnSparkles(c.x, c.y, 2);
      try {
        if (FishAudio) FishAudio.bubblePop();
      } catch (_) {
        // ignore
      }
    });

    // 三档物理滑块：既支持直接点击三档图标，也支持左右拖动木钮
    sliderStopBtns.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        safeUnlockAudio();
        setSliderPos(Number(btn.dataset.pos), true);
      });
    });

    function mapClientXToSliderPos(clientX) {
      const rect = sliderSwitchEl.getBoundingClientRect();
      const ratio = (clientX - rect.left) / Math.max(1, rect.width);
      if (ratio < 0.34) return 0;
      if (ratio > 0.66) return 2;
      return 1;
    }

    sliderTrackWrapEl.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      e.stopPropagation();
      safeUnlockAudio();
      state.sliderDragPointerId = e.pointerId;
      setSliderPos(mapClientXToSliderPos(e.clientX), true);
    });

    window.addEventListener("pointermove", (e) => {
      if (state.sliderDragPointerId !== e.pointerId) return;
      if (e.pointerType === "mouse" && e.buttons === 0) {
        state.sliderDragPointerId = null;
        return;
      }
      setSliderPos(mapClientXToSliderPos(e.clientX), true);
    });

    const endSliderDrag = (e) => {
      if (state.sliderDragPointerId === null) return;
      if (e && e.pointerId !== undefined && e.pointerId !== state.sliderDragPointerId) return;
      state.sliderDragPointerId = null;
    };
    window.addEventListener("pointerup", endSliderDrag);
    window.addEventListener("pointercancel", endSliderDrag);
  }

  // ======================== 双轨钓鱼交互（拖磁钩 + 直点张嘴鱼 + 2P 多指独立追踪） ========================

  function toArenaPoint(clientX, clientY) {
    const rect = arenaEl.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }

  function findFishAtPoint(x, y, extraRadius) {
    const L = state.layout;
    if (!L) return null;
    const maxDist = L.fishSize * 0.62 + (extraRadius || 0);
    let best = null;
    let bestDist = maxDist;
    for (let i = 0; i < state.fishes.length; i++) {
      const f = state.fishes[i];
      if (f.status !== "pond") continue;
      const fp = getFishWorldPos(f);
      const d = Math.hypot(x - fp.x, y - fp.y);
      if (d < bestDist) {
        bestDist = d;
        best = f;
      }
    }
    return best;
  }

  function pickRodForPointer(pt) {
    if (state.mode === "1p") {
      const r0 = state.rods[0];
      if (r0.activePointerId !== null || r0.state === "locking") return null;
      if (r0.state === "carrying") {
        // 3 秒接手窗等待接管中：严格禁止点击鱼桶快捷放篮（DEC-014:A）
        if (r0.grabWindowActive && findBasketAtPointer(pt.x, pt.y) === -1) {
          return r0;
        }
        return null;
      }
      return r0;
    }

    // 2P 模式严格先按半场归属定位本方鱼竿，绝不跨半场抢占对方鱼竿（含对方 3 秒接手窗悬垂鱼）
    const L = state.layout;
    const tappedBasket = findBasketAtPointer(pt.x, pt.y) !== -1;
    const preferredRod =
      state.orientation === "landscape"
        ? pt.x <= L.pondCenterX
          ? state.rods[0]
          : state.rods[1]
        : pt.y <= L.pondCenterY
          ? state.rods[0]
          : state.rods[1];

    if (!preferredRod || preferredRod.activePointerId !== null) return null;
    if (preferredRod.state === "carrying") {
      // 本方鱼竿正处于 3 秒接手窗时才允许接管，且严禁点鱼桶/光环外缘隔空放篮（DEC-014:A）
      if (preferredRod.grabWindowActive && !tappedBasket) {
        return preferredRod;
      }
      return null;
    }
    if (preferredRod.state === "locking" || preferredRod.state === "autoCast") {
      return null;
    }
    return preferredRod;
  }

  function updateRodTargetFromPointer(rod, pt, pointerType) {
    const L = state.layout;
    if (!L) return;
    const dropY = getHookDropY(rod);
    // 触屏拖动时磁钩微露在手指正上方一点点，避免幼龄小手遮挡磁钩视觉
    const touchOffset = pointerType === "touch" ? -16 : 0;
    const minTipY = state.mode === "2p" && state.orientation === "portrait" && rod.index === 0 ? 4 : 14;
    rod.pointerX = clamp(pt.x, 12, L.W - 12);
    rod.pointerY = clamp(pt.y, 12, L.H - 12);
    rod.targetTipX = clamp(pt.x, 16, L.W - 16);
    rod.targetTipY = clamp(pt.y - dropY + touchOffset, minTipY, L.H - 24);
  }

  function syncDraggingBodyClass() {
    const anyDragging = state.rods.some((r) => r.activePointerId !== null);
    document.body.classList.toggle("is-dragging-rod", anyDragging);
  }

  function releaseRodByPointerId(pointerId) {
    for (let i = 0; i < state.rods.length; i++) {
      const rod = state.rods[i];
      if (rod.activePointerId === pointerId) {
        if (rod.state === "carrying") {
          // 清空 activePointerId 前先用手指与悬钩双探针判定，避免快速拖到桶口松手时弹簧滞后误判回槽
          const targetBasketIdx = findTargetBasketForRod(rod);
          rod.activePointerId = null;
          if (targetBasketIdx !== -1) {
            releaseCarriedFishToBasket(rod, targetBasketIdx);
          } else {
            returnCarriedFishToPond(rod, false);
          }
        } else {
          rod.activePointerId = null;
          if (rod.state === "dragging") {
            rod.state = "idle";
            rod.targetTipX = rod.restTipX;
            rod.targetTipY = rod.restTipY;
          }
        }
      }
    }
    syncDraggingBodyClass();
  }

  function releaseAllRodDrags(instantReturn) {
    for (let i = 0; i < state.rods.length; i++) {
      const rod = state.rods[i];
      rod.activePointerId = null;
      if (rod.lockFishId !== null) {
        const f = state.fishes[rod.lockFishId];
        if (f) {
          f.lockingByRod = null;
          f.slotEl.classList.remove("is-locking");
        }
      }
      if (rod.state === "carrying" && rod.carriedFishId !== null) {
        returnCarriedFishToPond(rod, Boolean(instantReturn));
      } else {
        clearRodCarryFields(rod);
        rod.lockFishId = null;
        rod.lockTimer = 0;
        rod.autoCastFishId = null;
        rod.autoCastTimer = 0;
        rod.state = "idle";
        rod.targetTipX = rod.restTipX;
        rod.targetTipY = rod.restTipY;
      }
    }
    state.sliderDragPointerId = null;
    syncDraggingBodyClass();
  }

  function bindFishingPointers() {
    arenaEl.addEventListener("pointerdown", (e) => {
      if (state.isCelebrating) return;
      if (e.button !== undefined && e.button !== 0) return;
      // 放行桌边彩蛋配件与三档开关，不抢占其点击
      if (e.target.closest(".table-prop, .slider-switch, button, a")) return;

      safeUnlockAudio();
      const pt = toArenaPoint(e.clientX, e.clientY);
      const rod = pickRodForPointer(pt);
      if (!rod) return;

      hideIntroHint();

      // 若该鱼竿正处于直点微提后的 3 秒扭动接手窗，按住即无缝接管拖动运往鱼桶（DEC-013:A）
      if (rod.state === "carrying" && rod.grabWindowActive) {
        rod.activePointerId = e.pointerId;
        rod.pointerType = e.pointerType || "touch";
        rod.grabWindowActive = false;
        rod.grabWindowRemaining = 0;
        rod.hasMovedSinceTakeover = false;
        rod.takeoverOriginX = pt.x;
        rod.takeoverOriginY = pt.y;
        updateRodTargetFromPointer(rod, pt, rod.pointerType);
        syncDraggingBodyClass();
        return;
      }

      // 检查是否直接轻点了某条小鱼（轨 2：直点张嘴鱼自动甩竿吸住微提；闭嘴鱼温和摇头）
      const tappedFish = findFishAtPoint(pt.x, pt.y, 6);
      if (tappedFish && tappedFish.lockingByRod === null) {
        if (tappedFish.isOpen && rod.state !== "locking") {
          rod.activePointerId = e.pointerId;
          rod.pointerType = e.pointerType || "touch";
          rod.state = "autoCast";
          rod.autoCastFishId = tappedFish.id;
          rod.autoCastTimer = 0;
          rod.cooldown = 0;
          const fp = getFishWorldPos(tappedFish);
          const dropY = getHookDropY(rod);
          rod.targetTipX = fp.x;
          rod.targetTipY = Math.max(18, fp.y - dropY);
          rod.pointerX = fp.x;
          rod.pointerY = fp.y;
          syncDraggingBodyClass();
          return;
        } else if (!tappedFish.isOpen) {
          triggerClosedFishWiggle(tappedFish);
        }
      }

      if (rod.state === "locking" || rod.state === "carrying") return;

      // 轨 1：抓住鱼竿/磁钩自由拖动垂钓
      rod.activePointerId = e.pointerId;
      rod.pointerType = e.pointerType || "touch";
      rod.state = "dragging";
      rod.autoCastFishId = null;
      rod.autoCastTimer = 0;
      updateRodTargetFromPointer(rod, pt, rod.pointerType);
      syncDraggingBodyClass();
    });

    // 全链路全局 window 监听：绝不粘连
    window.addEventListener("pointermove", (e) => {
      const rod = state.rods.find((r) => r.activePointerId === e.pointerId);
      if (!rod) return;
      if (e.pointerType === "mouse" && e.buttons === 0) {
        releaseRodByPointerId(e.pointerId);
        return;
      }

      const pt = toArenaPoint(e.clientX, e.clientY);
      if (rod.state === "autoCast") {
        // 若孩子按住并大幅拖拽，无缝切换为自由拖动鱼竿
        if (Math.hypot(pt.x - rod.pointerX, pt.y - rod.pointerY) > 28) {
          rod.state = "dragging";
          rod.autoCastFishId = null;
          rod.autoCastTimer = 0;
          updateRodTargetFromPointer(rod, pt, e.pointerType || "touch");
        }
        return;
      }

      if (rod.state === "dragging" || rod.state === "carrying") {
        if (
          rod.state === "carrying" &&
          !rod.hasMovedSinceTakeover &&
          Math.hypot(pt.x - rod.takeoverOriginX, pt.y - rod.takeoverOriginY) >= 14
        ) {
          rod.hasMovedSinceTakeover = true;
        }
        updateRodTargetFromPointer(rod, pt, e.pointerType || "touch");
      }
    });

    window.addEventListener("pointerup", (e) => releaseRodByPointerId(e.pointerId));
    window.addEventListener("pointercancel", (e) => releaseRodByPointerId(e.pointerId));
    window.addEventListener("blur", () => releaseAllRodDrags(false));
    window.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      releaseAllRodDrags(false);
    });
  }

  // ======================== 单一 60fps 主仿真循环 ========================

  function updateRodsPhysicsAndMagnet(dt) {
    const L = state.layout;
    if (!L) return;

    const activeCount = state.mode === "2p" ? 2 : 1;
    const magnetRadius = Math.max(54, L.fishSize * 0.68);

    for (let i = 0; i < activeCount; i++) {
      const rod = state.rods[i];
      if (rod.cooldown > 0) rod.cooldown = Math.max(0, rod.cooldown - dt);

      const dropY = getHookDropY(rod);

      // 自动甩竿模式：实时追踪目标张嘴小鱼，附短保活超时保护与非张嘴即刻退出，绝不粘着闭嘴鱼空转
      if (rod.state === "autoCast" && rod.autoCastFishId !== null) {
        rod.autoCastTimer += dt;
        const targetFish = state.fishes[rod.autoCastFishId];
        if (
          !targetFish ||
          targetFish.status !== "pond" ||
          !targetFish.isOpen ||
          rod.autoCastTimer >= 0.85 ||
          (targetFish.lockingByRod !== null && targetFish.lockingByRod !== rod.index)
        ) {
          rod.autoCastFishId = null;
          rod.autoCastTimer = 0;
          if (rod.activePointerId !== null) {
            rod.state = "dragging";
          } else {
            rod.state = "idle";
            rod.targetTipX = rod.restTipX;
            rod.targetTipY = rod.restTipY;
          }
        } else {
          const fp = getFishWorldPos(targetFish);
          rod.targetTipX = fp.x;
          rod.targetTipY = Math.max(18, fp.y - dropY);
        }
      } else if (rod.state === "locking" && rod.lockFishId !== null) {
        const lockFish = state.fishes[rod.lockFishId];
        if (!lockFish || lockFish.status !== "pond") {
          rod.state = rod.activePointerId !== null ? "dragging" : "idle";
          rod.lockFishId = null;
          rod.lockTimer = 0;
        } else {
          const fp = getFishWorldPos(lockFish);
          rod.targetTipX = fp.x;
          rod.targetTipY = Math.max(18, fp.y - dropY * 0.72);
        }
      } else if (rod.state === "carrying") {
        // 悬钩拎鱼态：更新微提动画、钟摆物理、3 秒接手窗与桶口 0.8s 悬停兜底
        rod.liftAnimTimer = Math.min(LIFT_ANIM_DURATION, rod.liftAnimTimer + dt);
        rod.carryElapsed += dt;

        if (rod.grabWindowActive) {
          // 悬停待接手时温和浮动，同时推进 3 秒挣脱倒计时（DEC-013:A）
          rod.grabWindowRemaining = Math.max(0, rod.grabWindowRemaining - dt);
          if (rod.grabWindowRemaining <= 0) {
            returnCarriedFishToPond(rod, false);
            continue;
          }
        }
      } else if (rod.state === "idle") {
        // 静止时轻微呼吸浮动，更具生命力
        const bob = Math.sin(state.simTime * 1.9 + i * 2.1) * 5;
        rod.targetTipX = rod.restTipX + Math.cos(state.simTime * 1.3 + i) * 4;
        rod.targetTipY = rod.restTipY + bob;
      }

      // 鱼竿尖端平滑追踪
      const followRate =
        rod.state === "autoCast" || rod.state === "locking"
          ? 22
          : rod.state === "dragging" || rod.state === "carrying"
            ? 24
            : 7;
      const alpha = 1 - Math.exp(-followRate * dt);
      rod.tipX += (rod.targetTipX - rod.tipX) * alpha;
      rod.tipY += (rod.targetTipY - rod.tipY) * alpha;

      // 磁钩弹簧阻尼摆动（呈现真实鱼线微晃物理感）
      let desiredHookX = rod.tipX;
      let desiredHookY = rod.tipY + dropY;
      if (rod.state === "locking" && rod.lockFishId !== null) {
        const lf = state.fishes[rod.lockFishId];
        if (lf && lf.status === "pond") {
          const fp = getFishWorldPos(lf);
          desiredHookX = fp.x;
          desiredHookY = fp.y - 10;
        }
      } else if (rod.state === "carrying" && rod.liftAnimTimer < LIFT_ANIM_DURATION) {
        // 自动微提瞬间给磁钩一个明显的柔和上扬抛峰，强化“提离鱼洞”视觉质感（DEC-008:B）
        const liftPeak = Math.sin((rod.liftAnimTimer / LIFT_ANIM_DURATION) * Math.PI);
        desiredHookY -= liftPeak * 28;
      }

      const springK = rod.state === "locking" || rod.state === "autoCast" ? 260 : 175;
      const damp = 18;
      const ax = (desiredHookX - rod.hookX) * springK - rod.hookVx * damp;
      const ay = (desiredHookY - rod.hookY) * springK - rod.hookVy * damp;
      rod.hookVx += ax * dt;
      rod.hookVy += ay * dt;
      rod.hookX += rod.hookVx * dt;
      rod.hookY += rod.hookVy * dt;

      // 悬钩拎鱼态：更新小鱼钟摆摆动与桶口目标检测
      if (rod.state === "carrying" && rod.carriedFishId !== null) {
        // 惯性钟摆角 + 小鱼扭动
        const inertiaTarget = clamp(rod.hookVx * 0.085, -34, 34);
        let wiggle = Math.sin(state.simTime * 7.5 + rod.index * 1.5) * 5;
        if (rod.grabWindowActive) {
          const urgency = clamp(1 - rod.grabWindowRemaining / GRAB_WINDOW_SECONDS, 0, 1);
          wiggle = Math.sin(state.simTime * (8 + urgency * 16) + rod.index * 1.5) * (6 + urgency * 14);
        }
        const desiredSwing = clamp(inertiaTarget + wiggle, -42, 42);
        const swingAcc = (desiredSwing - rod.fishSwingAngle) * 140 - rod.fishSwingVel * 14;
        rod.fishSwingVel += swingAcc * dt;
        rod.fishSwingAngle += rod.fishSwingVel * dt;

        // 拖动中检测是否悬停在有效鱼桶口上方（DEC-009:B + DEC-012:A + DEC-014:A）
        if (rod.activePointerId !== null) {
          const targetIdx = findTargetBasketForRod(rod);
          if (targetIdx !== -1) {
            if (rod.hoverBasketIdx !== targetIdx) {
              rod.hoverBasketIdx = targetIdx;
              rod.hoverBasketTimer = 0;
              const nowTs = performance.now();
              if (rod.lastReadySoundBasketIdx !== targetIdx || nowTs - rod.lastReadySoundAt > 360) {
                rod.lastReadySoundBasketIdx = targetIdx;
                rod.lastReadySoundAt = nowTs;
                try {
                  if (FishAudio) FishAudio.basketReady();
                } catch (_) {
                  // ignore
                }
              }
            } else {
              rod.hoverBasketTimer += dt;
              if (rod.hoverBasketTimer >= BASKET_HOVER_AUTO_DROP_SECONDS) {
                // 对准桶口持续悬停 0.8s 温和兜底自动落桶（DEC-014:A）
                releaseCarriedFishToBasket(rod, targetIdx);
              }
            }
          } else {
            rod.hoverBasketIdx = -1;
            rod.hoverBasketTimer = 0;
            rod.lastReadySoundBasketIdx = -1;
          }
        } else {
          rod.hoverBasketIdx = -1;
          rod.hoverBasketTimer = 0;
        }
        continue;
      }

      // 磁力锁定计时推进 → 完成后自动“啵咻”微提悬吊到磁钩下方（DEC-008:B）
      if (rod.state === "locking" && rod.lockFishId !== null) {
        rod.lockTimer += dt;
        if (rod.lockTimer >= 0.14) {
          liftFishOntoHook(rod, state.fishes[rod.lockFishId]);
        }
        continue;
      }

      // 磁性吸附检测（拖动中 或 自动甩竿到位时）
      if (!state.isCelebrating && rod.cooldown <= 0 && (rod.state === "dragging" || rod.state === "autoCast")) {
        let candidate = null;
        let bestD = magnetRadius;

        const fishesToCheck =
          rod.state === "autoCast" && rod.autoCastFishId !== null
            ? [state.fishes[rod.autoCastFishId]].filter(Boolean)
            : state.fishes;

        for (let fIdx = 0; fIdx < fishesToCheck.length; fIdx++) {
          const fish = fishesToCheck[fIdx];
          if (fish.status !== "pond" || fish.lockingByRod !== null) continue;
          const fp = getFishWorldPos(fish);
          const dHook = Math.hypot(rod.hookX - fp.x, rod.hookY - fp.y);
          // 兼顾磁钩与手指位置（幼龄防偏移）
          const dPtr =
            rod.state === "dragging" && rod.activePointerId !== null
              ? Math.hypot(rod.pointerX - fp.x, rod.pointerY - fp.y)
              : Infinity;
          const d = Math.min(dHook, dPtr * 1.06);

          if (fish.isOpen && d < bestD) {
            bestD = d;
            candidate = fish;
          } else if (!fish.isOpen && rod.state === "dragging" && dHook < L.fishSize * 0.36) {
            // 拖钩碰到闭嘴小鱼时温和摇头提示
            triggerClosedFishWiggle(fish);
          }
        }

        if (candidate) {
          rod.state = "locking";
          rod.lockFishId = candidate.id;
          rod.lockTimer = 0;
          candidate.lockingByRod = rod.index;
          candidate.slotEl.classList.add("is-locking");
          try {
            if (FishAudio) FishAudio.magnetLock();
          } catch (_) {
            // ignore
          }
        }
      }
    }
  }

  function updateFlyingFishes(dt) {
    for (let i = state.flyingFishes.length - 1; i >= 0; i--) {
      const ff = state.flyingFishes[i];
      ff.elapsed += dt;
      const t = clamp(ff.elapsed / ff.duration, 0, 1);
      // 垂直加速落入编织木篮（重力抛落感）
      const easeX = 1 - Math.pow(1 - t, 1.8);
      const easeY = t * t;
      const x = ff.startX + (ff.endX - ff.startX) * easeX;
      const y = ff.startY + (ff.endY - ff.startY) * easeY;
      const scale = 1.0 - t * 0.24;
      const rot = (ff.endX >= ff.startX ? 1 : -1) * t * 14;

      ff.el.style.left = `${x.toFixed(1)}px`;
      ff.el.style.top = `${y.toFixed(1)}px`;
      ff.el.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;

      if (t >= 1) {
        ff.el.remove();
        state.flyingFishes.splice(i, 1);
        const fish = state.fishes[ff.fishId];
        if (fish) {
          fish.status = "inBasket";
          fish.caught = true;
        }
        state.hasEverCaught = true;
        hideIntroHint();
        addFishToBasketVisual(ff.basketIdx, ff.fishColor, ff.fishEye);
      }
    }
  }

  function updateReturningFishes(dt) {
    const L = state.layout;
    for (let i = state.returningFishes.length - 1; i >= 0; i--) {
      const rf = state.returningFishes[i];
      rf.elapsed += dt;
      const fish = state.fishes[rf.fishId];
      if (!fish || !L) {
        rf.el.remove();
        state.returningFishes.splice(i, 1);
        continue;
      }

      // 动态追踪旋转鱼盘上原空槽的实时世界坐标（DEC-011:B）
      const endPos = getFishWorldPos(fish);
      const ctrlX = (rf.startX + endPos.x) * 0.5;
      const ctrlY = Math.min(rf.startY, endPos.y) - Math.max(64, L.H * 0.11);

      const t = clamp(rf.elapsed / rf.duration, 0, 1);
      const ease = 1 - Math.pow(1 - t, 1.85);
      const inv = 1 - ease;
      const x = inv * inv * rf.startX + 2 * inv * ease * ctrlX + ease * ease * endPos.x;
      const y = inv * inv * rf.startY + 2 * inv * ease * ctrlY + ease * ease * endPos.y;
      const scale = 1.02 - ease * 0.16;
      const rot = (endPos.x >= rf.startX ? 1 : -1) * (ease * 38 - 14);

      rf.el.style.left = `${x.toFixed(1)}px`;
      rf.el.style.top = `${y.toFixed(1)}px`;
      rf.el.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;

      if (t >= 1) {
        rf.el.remove();
        state.returningFishes.splice(i, 1);

        // 扑通落回原空槽：恢复鱼态 + 水波纹涟漪 + 可爱气泡 + 水声
        fish.status = "pond";
        fish.caught = false;
        fish.isOpen = false;
        fish.returnGraceTimer = RETURN_GRACE_SECONDS;
        fish.slotEl.classList.remove("is-empty", "is-open", "is-locking", "is-splashing-back");
        void fish.slotEl.offsetWidth;
        fish.slotEl.classList.add("is-splashing-back");
        schedule(() => fish.slotEl.classList.remove("is-splashing-back"), 460);

        spawnWaterRipples(endPos.x, endPos.y);
        spawnBubbles(endPos.x, endPos.y, 3);
        try {
          if (FishAudio) FishAudio.waterPlop();
        } catch (_) {
          // ignore
        }
      }
    }
  }

  function tick(ts) {
    if (!state.lastFrameTs) state.lastFrameTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - state.lastFrameTs) / 1000));
    state.lastFrameTs = ts;

    // 1. 鱼盘 360° 旋转（三档开关 pos=0 时平稳暂停）
    if (state.sliderPos > 0) {
      const omega = state.speedMode === "fast" ? DISC_SPEED_FAST : DISC_SPEED_SLOW;
      state.discAngle = (state.discAngle + omega * state.discDirection * dt) % (Math.PI * 2);
      pondDiscEl.style.transform = `rotate(${((state.discAngle * 180) / Math.PI).toFixed(2)}deg)`;
    }

    // 2. 风车扇叶随鱼盘转速与点击加速顺滑旋转
    const baseWindSpeed = state.sliderPos === 0 ? 0 : state.speedMode === "fast" ? 3.2 : 1.15;
    if (state.windmillBoost > 0) {
      state.windmillBoost = Math.max(0, state.windmillBoost - dt * 2.2);
    }
    const totalWind = baseWindSpeed + state.windmillBoost;
    if (totalWind > 0.01 && windmillBladesEl) {
      state.windmillAngle = (state.windmillAngle + totalWind * dt * 58) % 360;
      windmillBladesEl.style.transform = `rotate(${state.windmillAngle.toFixed(1)}deg)`;
    }

    // 3. 小鱼张合嘴波浪节律
    updateFishMouthStates(dt);

    // 4. 鱼竿物理、悬钩摆动与磁性吸附检测
    updateRodsPhysicsAndMagnet(dt);
    syncBasketVisualStates();
    renderRodsSvg();

    // 5. 落桶与扑通回槽动画更新
    updateFlyingFishes(dt);
    updateReturningFishes(dt);

    // 6. 首次闲置引导手位置跟随
    updateIntroHintPosition();

    state.rafId = window.requestAnimationFrame(tick);
  }

  function startLoop() {
    if (state.rafId !== null) return;
    state.lastFrameTs = 0;
    state.rafId = window.requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (state.rafId !== null) {
      window.cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  // ======================== 重置一盘 / 切换 1P·2P 模式 ========================

  function clearRuntimeEffects() {
    clearAllTimers();
    releaseAllRodDrags(true);
    state.flyingFishes.forEach((ff) => ff.el.remove());
    state.flyingFishes = [];
    state.returningFishes.forEach((rf) => rf.el.remove());
    state.returningFishes = [];
    particlesLayerEl.innerHTML = "";
    confettiLayerEl.innerHTML = "";
    basketsDom[0].pile.innerHTML = "";
    basketsDom[1].pile.innerHTML = "";
    basketsDom[0].body.classList.remove("is-bouncing");
    basketsDom[1].body.classList.remove("is-bouncing");
    basketsDom[0].wrap.classList.remove("is-beckoning", "is-target-ready");
    basketsDom[1].wrap.classList.remove("is-beckoning", "is-target-ready");
    [propWindmillEl, propSignEl, propPalmEl, propRainbowEl, propLifebuoyEl, propStarfishEl].forEach((el) => {
      el.classList.remove("is-bouncing");
    });
    state.basketsCaught = [[], []];
    state.isCelebrating = false;
    winModalEl.hidden = true;
  }

  function resetPond(withPopupAnim) {
    clearRuntimeEffects();
    buildFishPool(withPopupAnim !== false);
    if (!state.hasEverCaught) {
      scheduleIntroHint();
    }
  }

  function setMode(nextMode) {
    const mode = nextMode === "2p" ? "2p" : "1p";
    if (mode === state.mode) return;
    state.mode = mode;
    shellEl.dataset.mode = mode;

    mode1pBtn.classList.toggle("is-active", mode === "1p");
    mode1pBtn.setAttribute("aria-checked", mode === "1p" ? "true" : "false");
    mode2pBtn.classList.toggle("is-active", mode === "2p");
    mode2pBtn.setAttribute("aria-checked", mode === "2p" ? "true" : "false");

    renderBasketArt();
    resetPond(true);
    try {
      if (FishAudio) FishAudio.woodTap();
    } catch (_) {
      // ignore
    }
  }

  // ======================== 顶栏控制与 iPad 防误触护栏 ========================

  function initHudAndGuards() {
    mode1pBtn.addEventListener("click", () => {
      safeUnlockAudio();
      setMode("1p");
    });
    mode2pBtn.addEventListener("click", () => {
      safeUnlockAudio();
      setMode("2p");
    });

    resetBtn.addEventListener("click", () => {
      safeUnlockAudio();
      try {
        if (FishAudio) FishAudio.woodTap();
      } catch (_) {
        // ignore
      }
      resetPond(true);
    });

    winReplayBtn.addEventListener("click", () => {
      safeUnlockAudio();
      try {
        if (FishAudio) FishAudio.woodTap();
      } catch (_) {
        // ignore
      }
      resetPond(true);
    });

    // 原生链接返回首页：仅轻叩木声与按压反馈，绝不阻断跳转
    homeBtn.addEventListener("pointerdown", () => {
      homeBtn.classList.add("is-pressed");
      try {
        if (WoodAudio) WoodAudio.woodTap();
      } catch (_) {
        // ignore
      }
    });
    const clearHomePress = () => homeBtn.classList.remove("is-pressed");
    homeBtn.addEventListener("pointercancel", clearHomePress);
    homeBtn.addEventListener("pointerleave", clearHomePress);

    // 声音开关与全局 WoodenAudio + FishingAudio BGM 同步
    function syncSoundBtn() {
      let muted = false;
      try {
        muted = WoodAudio ? WoodAudio.isMuted() : false;
      } catch (_) {
        muted = false;
      }
      soundBtn.innerHTML = muted ? SOUND_OFF_SVG : SOUND_ON_SVG;
      soundBtn.setAttribute("aria-pressed", muted ? "true" : "false");
      try {
        if (FishAudio) FishAudio.syncMute();
      } catch (_) {
        // ignore
      }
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

    // 挂载全屏控制（主屏 PWA 模式自动隐藏）
    try {
      if (window.WoodenFullscreen) {
        window.WoodenFullscreen.mountButton(fullscreenBtn);
      }
    } catch (_) {
      // ignore
    }

    // iPadOS 防下滑退全屏与防捏合缩放护栏（2P 模式允许双指同屏操作两支鱼竿，拦截 ≥3 指与 Safari 捏合手势）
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
        const maxAllowedTouches = state.mode === "2p" ? 2 : 1;
        if (e.touches && e.touches.length > maxAllowedTouches && e.cancelable) {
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

    // 视口横竖屏、全屏切换即时重排
    const handleResize = () => {
      computeLayout();
      renderRodsSvg();
    };
    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", () => schedule(handleResize, 90));
    document.addEventListener("fullscreenchange", () => schedule(handleResize, 90));
    document.addEventListener("webkitfullscreenchange", () => schedule(handleResize, 90));
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", handleResize);
    }

    // 离页/切后台停止动画帧与八音盒循环，返回时清洁恢复
    document.addEventListener("visibilitychange", () => {
      const hidden = document.hidden;
      try {
        if (FishAudio) FishAudio.setPageHidden(hidden);
      } catch (_) {
        // ignore
      }
      if (hidden) {
        releaseAllRodDrags(true);
        syncBasketVisualStates();
        stopLoop();
      } else {
        startLoop();
      }
    });

    window.addEventListener("pagehide", () => {
      releaseAllRodDrags(true);
      // 收口在途落桶与回槽鱼体，防止 bfcache 暂停定时器造成状态悬挂
      for (let i = state.flyingFishes.length - 1; i >= 0; i--) {
        const ff = state.flyingFishes[i];
        ff.el.remove();
        const fish = state.fishes[ff.fishId];
        if (fish) {
          fish.status = "inBasket";
          fish.caught = true;
        }
        const caughtList = state.basketsCaught[ff.basketIdx];
        const slotIdx = caughtList.length;
        caughtList.push({ color: ff.fishColor, eye: ff.fishEye });
        const slot = BASKET_PILE_SLOTS[slotIdx % BASKET_PILE_SLOTS.length];
        const miniEl = document.createElement("div");
        miniEl.className = "basket-mini-fish";
        miniEl.style.left = `${slot.left}%`;
        miniEl.style.top = `${slot.top}%`;
        miniEl.style.zIndex = String(slotIdx + 1);
        miniEl.style.transform = `rotate(${slot.rot}deg)`;
        miniEl.innerHTML = Assets.getMiniFishSvg(ff.fishColor, ff.fishEye);
        basketsDom[ff.basketIdx].pile.appendChild(miniEl);
      }
      state.flyingFishes = [];
      for (let i = state.returningFishes.length - 1; i >= 0; i--) {
        const rf = state.returningFishes[i];
        rf.el.remove();
        const fish = state.fishes[rf.fishId];
        if (fish) {
          fish.status = "pond";
          fish.caught = false;
          fish.isOpen = false;
          fish.slotEl.classList.remove("is-empty", "is-open", "is-locking", "is-splashing-back");
        }
      }
      state.returningFishes = [];
      particlesLayerEl.innerHTML = "";
      confettiLayerEl.innerHTML = "";
      basketsDom[0].body.classList.remove("is-bouncing");
      basketsDom[1].body.classList.remove("is-bouncing");
      syncBasketVisualStates();
      clearAllTimers();
      stopLoop();
      try {
        if (FishAudio) FishAudio.dispose();
      } catch (_) {
        // ignore
      }
    });

    window.addEventListener("pageshow", () => {
      homeBtn.classList.remove("is-pressed");
      releaseAllRodDrags(true);
      syncBasketVisualStates();
      try {
        if (FishAudio) FishAudio.setPageHidden(Boolean(document.hidden));
      } catch (_) {
        // ignore
      }
      syncSoundBtn();
      if (state.sliderPos === 2) {
        try {
          if (FishAudio) FishAudio.setMusicEnabled(true);
        } catch (_) {
          // ignore
        }
      }
      computeLayout();
      // 核对满盘与庆祝弹窗收口：防止 pagehide 清除 220ms/640ms 延迟定时器后恢复卡死
      const totalCaught = state.basketsCaught[0].length + state.basketsCaught[1].length;
      if (state.isCelebrating && winModalEl.hidden) {
        if (!winShowcaseEl.innerHTML) {
          winShowcaseEl.innerHTML =
            state.mode === "2p"
              ? `${Assets.getFullBasketSvg("sage")}${Assets.getFullBasketSvg("coral")}`
              : `${Assets.getMiniFishSvg("sage", "swirl")}${Assets.getMiniFishSvg("caramel", "wide")}${Assets.getMiniFishSvg("cream", "sleepy")}`;
        }
        winModalEl.hidden = false;
      } else if (!state.isCelebrating && state.fishes.length > 0 && totalCaught >= state.fishes.length) {
        triggerPondClearCelebration();
      }
      startLoop();
    });
  }

  // ======================== 启动 ========================

  shellEl.dataset.speed = state.speedMode;
  renderBasketArt();
  setSliderPos(1, false);
  bindPropsAndSlider();
  bindFishingPointers();
  initHudAndGuards();
  resetPond(false);
  startLoop();
})();
