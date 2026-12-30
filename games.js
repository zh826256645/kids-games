/**
 * 游戏目录配置
 *
 * 新增一款游戏：
 * 1. 在 `games/<slug>/` 下放入游戏页面（入口为 `index.html`）
 * 2. 在下方 `window.GAMES` 数组中追加一项配置
 *
 * 字段说明：
 * - id: 唯一标识，建议与目录名一致
 * - title: 游戏名称
 * - description: 一句话玩法简介
 * - icon: 卡片展示的表情符号或图标文字
 * - color: 卡片主题色（十六进制颜色值）
 * - path: 相对仓库根目录的入口路径，例如 "games/balloon-pop/index.html"
 * - tags: 可选标签数组，例如 ["涂鸦", "反应", "3+"]
 */
window.GAMES = [
  // {
  //   id: "balloon-pop",
  //   title: "戳气球",
  //   description: "点破飘起来的小气球，听听它们啪的一声！",
  //   icon: "🎈",
  //   color: "#FF7B54",
  //   path: "games/balloon-pop/index.html",
  //   tags: ["点击", "反应"]
  // }
];
