# kids-games

专门给儿子做的小游戏合集，纯静态网页架构，可直接通过 GitHub Pages 在手机、iPad 或电脑浏览器中打开游玩。

- 在线地址：`https://zh826256645.github.io/kids-games/`

## 目录结构

```text
kids-games/
├── index.html      # 游乐场首页（游戏卡片入口）
├── styles.css      # 首页样式
├── games.js        # 游戏注册表
└── games/          # 各个独立小游戏目录
    └── <slug>/
        └── index.html
```

## 添加一款新游戏

1. 在 `games/` 下新建目录，例如 `games/balloon-pop/`，放好入口文件 `index.html` 与所需资源。
2. 在 [games.js](games.js) 的 `window.GAMES` 中添加一条记录：

```js
{
  id: "balloon-pop",
  title: "戳气球",
  description: "点破飘起来的小气球！",
  icon: "🎈",
  color: "#FF7B54",
  path: "games/balloon-pop/index.html",
  tags: ["点击", "反应"]
}
```

3. 推送到 `main` 分支后，GitHub Pages 会自动更新。

## 本地预览

可以直接在浏览器打开 `index.html`，或在项目根目录启动本地静态服务：

```bash
python3 -m http.server 8000
```

然后访问 `http://localhost:8000`。
