# 首页背景特效基线

- 保存日期：2026-12-18
- 保存时代码提交：`9054bd8`
- 用途：暂时关闭首页动态碎片背景，等网站配置正式域名和 HTTPS 后恢复。

## 快照内容

`snapshot/` 保存了关闭前的完整源码：

- `frontend/src/components/home/AeroShards.vue`：WebGPU 主组件及失败回退入口。
- `frontend/src/components/home/aeroShardsEngine.js`：WebGPU 碎片场景渲染引擎。
- `frontend/src/components/home/AeroShardsFallback.vue`：不支持 WebGPU 时的 Canvas 兼容效果。
- `frontend/src/views/HomeView.vue`：首页懒加载、进入第二屏后挂载背景和组件参数配置。

`references/current-ip-fallback.png` 是关闭前通过 HTTP IP 访问时的兼容背景截图。完整 WebGPU 效果需要有 HTTPS 安全环境。

## 后续恢复方式

域名、ICP 备案和 HTTPS 配置完成后，按以下原则恢复：

1. 先用 `git diff` 对比当前 `HomeView.vue` 与此处的 `snapshot/frontend/src/views/HomeView.vue`，只恢复背景相关导入、预加载逻辑、模板和样式。
2. 不要直接覆盖整个当前 `HomeView.vue`，以免回退之后新增的业务功能。
3. 把三个背景组件从 `snapshot/frontend/src/components/home/` 恢复回 `frontend/src/components/home/`。
4. 删除当前的静态“WebGPU 安全限制”提示，恢复 WebGPU 背景渲染和空闲预加载。
5. 在 HTTPS 域名下重新验收完整背景、移动端、无 WebGPU 回退效果、LCP 和 CLS。
