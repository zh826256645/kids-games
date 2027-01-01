/**
 * 游戏注册表（原木积木工坊 · 零文字视觉卡片）
 *
 * 字段说明：
 * - id: 唯一标识，建议与 games/<slug> 目录名一致
 * - ariaLabel: 供无障碍读取的简短名称（不显示在屏幕上）
 * - theme: 预设木块漆色 "coral" | "sage" | "honey" | "sky"（也可改用 color/lip/carve 自定义）
 * - coverImage: 推荐，木质风 SVG/图片封面路径（例如 "games/balloon-pop/cover.svg"）
 * - icon: 未提供 coverImage 时的图形备选
 * - path: 游戏入口路径（例如 "games/balloon-pop/index.html"）
 */
window.GAMES = [
  {
    id: "car-escape",
    ariaLabel: "移车出库",
    theme: "sky",
    coverImage: "games/car-escape/cover.svg",
    path: "games/car-escape/index.html",
  },
  {
    id: "block-puzzle",
    ariaLabel: "剪剪拼木盒",
    theme: "coral",
    coverImage: "games/block-puzzle/cover.svg",
    path: "games/block-puzzle/index.html",
  },
  {
    id: "magnetic-fishing",
    ariaLabel: "旋转磁性钓鱼盘",
    theme: "honey",
    coverImage: "games/magnetic-fishing/cover.svg",
    path: "games/magnetic-fishing/index.html",
  },
];
