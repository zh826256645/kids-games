/**
 * 原木积木工坊共享全屏控制（兼容标准与 iPad Safari WebKit 前缀接口）
 *
 * 规则：
 * - 已处于主屏幕 PWA 全屏/独立模式时自动隐藏按钮，避免多余控件。
 * - 浏览器不支持全屏 API 时自动隐藏按钮，不留无效按钮。
 * - 图标纯图形零文字，自动监听全屏状态变化（含手势或 Esc 退出）。
 */
(function attachWoodenFullscreen(global) {
  const ENTER_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V5a1 1 0 0 1 1-1h4"/><path d="M20 9V5a1 1 0 0 0-1-1h-4"/><path d="M4 15v4a1 1 0 0 0 1 1h4"/><path d="M20 15v4a1 1 0 0 1-1 1h-4"/></svg>';

  const EXIT_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v4a1 1 0 0 1-1 1H4"/><path d="M15 4v4a1 1 0 0 0 1 1h4"/><path d="M9 20v-4a1 1 0 0 0-1-1H4"/><path d="M15 20v-4a1 1 0 0 1 1-1h4"/></svg>';

  function isStandalone() {
    if (global.navigator && global.navigator.standalone === true) return true;
    if (global.matchMedia) {
      return (
        global.matchMedia("(display-mode: standalone)").matches ||
        global.matchMedia("(display-mode: fullscreen)").matches
      );
    }
    return false;
  }

  function getElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function isActive() {
    return Boolean(getElement());
  }

  function isSupported() {
    const root = document.documentElement;
    if (!root) return false;
    const enabled =
      document.fullscreenEnabled !== undefined
        ? document.fullscreenEnabled
        : document.webkitFullscreenEnabled;
    if (enabled === false) return false;
    return Boolean(root.requestFullscreen || root.webkitRequestFullscreen);
  }

  function enter() {
    const root = document.documentElement;
    if (root.requestFullscreen) {
      return root.requestFullscreen({ navigationUI: "hide" }).catch(() => root.requestFullscreen());
    }
    if (root.webkitRequestFullscreen) {
      return Promise.resolve(root.webkitRequestFullscreen());
    }
    return Promise.resolve();
  }

  function exit() {
    if (document.exitFullscreen) {
      return document.exitFullscreen();
    }
    if (document.webkitExitFullscreen) {
      return Promise.resolve(document.webkitExitFullscreen());
    }
    return Promise.resolve();
  }

  function toggle() {
    const action = isActive() ? exit() : enter();
    return Promise.resolve(action).catch(() => {
      // 用户手势限制或系统拒绝全屏时静默回退，避免打断儿童操作
    });
  }

  function mountButton(buttonEl) {
    if (!buttonEl) return;

    if (isStandalone() || !isSupported()) {
      buttonEl.hidden = true;
      return;
    }

    function sync() {
      const active = isActive();
      buttonEl.innerHTML = active ? EXIT_SVG : ENTER_SVG;
      buttonEl.setAttribute("aria-pressed", active ? "true" : "false");
    }

    buttonEl.addEventListener("click", () => {
      if (global.WoodenAudio) global.WoodenAudio.woodTap();
      toggle().finally(sync);
    });

    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    sync();
  }

  global.WoodenFullscreen = {
    isStandalone,
    isSupported,
    isActive,
    enter,
    exit,
    toggle,
    mountButton,
  };
})(window);
