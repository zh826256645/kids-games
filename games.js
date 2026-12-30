/**
 * 游戏注册表（纯视觉卡片，界面不展示说明文字）
 *
 * 字段说明：
 * - id: 唯一标识，建议与 games/<slug> 目录名一致
 * - ariaLabel: 供无障碍读取的简短名称（不显示在屏幕上）
 * - icon: 卡片主视觉表情或简短图形符号（未提供 coverImage 时展示）
 * - coverImage: 可选，自定义插画封面路径（例如 "games/balloon-pop/cover.svg"）
 * - color: 卡片背景主色
 * - accent: 卡片底部阴影/播放徽章辅助色
 * - path: 游戏入口路径（例如 "games/balloon-pop/index.html"）
 */
window.GAMES = [
  // {
  //   id: "balloon-pop",
  //   ariaLabel: "戳气球",
  //   icon: "🎈",
  //   color: "#FF8A65",
  //   accent: "#E65100",
  //   path: "games/balloon-pop/index.html"
  // }
];
