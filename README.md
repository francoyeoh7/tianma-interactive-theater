# 天马 · 互动剧场

分支互动短剧原型。UI 基于 Figma 高保真稿还原，纯静态，无构建。

## 本地运行

任意静态服务器指向本目录即可，例如：

```
npx serve .
```

需要支持 HTTP Range 才能拖动播放 mp4（多数静态服务器默认支持）。

## 结构

- `index.html` 骨架
- `style.css` 全部样式
- `story.js` 剧情图（57 节点 / 19 结局）
- `scenes.js` CG 渲染与节点映射
- `shell.js` 大厅 / 详情 / 弹层
- `app.js` 播放器 / 时间轴 / 手势
- `generated/figma-editable/assets/` 图片、图标、CG、视频
