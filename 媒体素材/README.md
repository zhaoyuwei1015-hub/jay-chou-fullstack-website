# 项目媒体素材

这个目录保存网站直接使用的媒体文件。它们不是临时素材，删除、改名或移动后会导致页面缺图或视频无法播放。

## 目录

- `albums/covers/`：专辑封面，由 `frontend/src/utils/albumCovers.js` 自动扫描并按文件名匹配专辑标题。
- `albums/videos/`：网页播放的视频，由 `frontend/src/data/albumEditorial.js` 引用。

## 修改规则

1. 替换封面时保留原有文件名和扩展名，或者同步修改自动扫描支持的文件扩展名。
2. 替换视频时保留 `sun-child-mv-1080.mp4` 文件名，或者同步修改 `albumEditorial.js`。
3. 移动整个 `媒体素材` 目录时，必须同步修改两个代码引用和 `frontend/vite.config.js` 的开发目录白名单。
4. 修改后运行 `npm run build`，确认媒体文件仍会进入 `frontend/dist/assets/`。
