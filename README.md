# kids-games

给 3 岁半儿子做的小游戏合集，采用 **原木积木工坊（Montessori Wooden Toybox）** 视觉风格，面向 iPad 触屏游玩，通过 GitHub Pages 直接打开（推荐在 Safari 中“添加到主屏幕”全屏玩）。

- 在线地址：`https://zh826256645.github.io/kids-games/`

## 设计规矩

完整规范与色板见 [AGENTS.md](AGENTS.md)，核心三条：

1. **无文字指引**：不用文字教玩法，改用图标、动效、示范和木质拟声引导。
2. **界面无多余文字**：不放说明段落、标签或页脚文案，保留干净的实木大图形界面。
3. **iPad 触摸友好**：大触控热区、防误触（禁选中、禁长按菜单、禁双击缩放与滚动回弹）、横竖屏自适应。

## 目录结构

```text
kids-games/
├── AGENTS.md                 # 幼龄儿童、iPad 触屏与原木风视觉规矩
├── index.html                # 游乐场首页（原木积木块入口）
├── styles.css                # 首页布局样式
├── games.js                  # 游戏注册表
├── manifest.json             # iPad 主屏幕全屏 PWA 配置
├── shared/
│   ├── wooden-theme.css      # 共享原木色板、木纹、圆木按钮与游戏顶栏
│   ├── wooden-audio.js       # 共享木质拟声音效（纯 Web Audio API）
│   ├── wooden-fullscreen.js  # 共享全屏切换（兼容标准与 iPad Safari WebKit）
│   └── icon-180.png / 512    # iPad 主屏幕图标
└── games/                    # 各个独立小游戏目录
    └── <slug>/
        ├── index.html
        └── cover.svg
```

## 添加一款新游戏

1. 在 `games/` 下新建目录，例如 `games/balloon-pop/index.html`，引入 `../../shared/wooden-theme.css`、`../../shared/wooden-audio.js` 与 `../../shared/wooden-fullscreen.js`，顶部使用 `.hud-bar` + `.wood-icon-btn` 提供无文字返回首页、全屏与声音图标按钮。
2. 在 [games.js](games.js) 的 `window.GAMES` 中追加一项：

```js
{
  id: "balloon-pop",
  ariaLabel: "戳气球",
  theme: "coral",
  coverImage: "games/balloon-pop/cover.svg",
  path: "games/balloon-pop/index.html"
}
```

3. 推送到 `main` 分支后，GitHub Pages 自动更新。

## 本地预览

```bash
python3 -m http.server 8000
```

然后访问 `http://localhost:8000`。
