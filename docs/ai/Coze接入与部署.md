# 阿 chou 的 Coze 项目部署接入

阿 chou 当前部署在 `*.coze.site`，使用 `project_id` 和部署 API Token。它不是普通“扣子智能体”，不需要 `bot_id`。

回答链路是：

`浏览器 → Spring Boot 的 POST /api/ai/chat → coze.site 项目的 /v1/chat/completions → 浏览器`

Coze 的 API Token 只保存在 Spring Boot 后端，浏览器不能接触它。网站自己的 `/api/ai/chat` 允许登录用户和游客使用；游客按 IP 默认每分钟 10 次，登录用户按账号默认每分钟 20 次，全站所有调用合计默认每分钟最多 60 次。三个额度都通过环境变量配置。

## 一、需要的三个值

从 Coze 项目部署结果取得：

1. `COZE_SITE_URL`：部署域名，例如 `https://kr7s4m3ht9.coze.site`。
2. `COZE_SITE_TOKEN`：部署时生成的完整 API Token。
3. `COZE_PROJECT_ID`：部署项目的 `project_id`。

本项目当前使用的值已经放在根目录 `.env.local` 中。该文件被 Git 忽略，不会提交。`.env.example` 只有模板，后端不会读取它。

这三个值都不要发到聊天、截图或提交到 Git。截图同样可能泄露 Token。

## 二、在本机启用

确认项目根目录 `D:\第一个项目\.env.local` 含有：

```properties
COZE_SITE_URL=https://你的部署编号.coze.site
COZE_SITE_TOKEN=部署时生成的完整API Token
COZE_PROJECT_ID=你的project_id
```

修改后必须重启后端，因为 Spring Boot 只会在启动时读取配置：

```powershell
cd D:\第一个项目\backend
mvn.cmd spring-boot:run
```

再启动前端：

```powershell
cd D:\第一个项目\frontend
npm.cmd run dev
```

打开网站后即可向阿 chou 提问，无需先登录。浏览器开发者工具的“网络”面板中应看到 `POST http://localhost:8081/api/ai/chat` 返回 200，其中 `data.answer` 是最终回答。

## 三、后端实际发送的请求

Spring Boot 会调用：

```text
POST https://你的部署编号.coze.site/v1/chat/completions
Authorization: Bearer <API Token>
Content-Type: application/json
```

请求体形式：

```json
{
  "model": "你的 project_id",
  "session_id": "后端按登录用户或游客 IP 与浏览器会话生成的编号",
  "messages": [
    {
      "role": "user",
      "content": "回答方式要求与用户问题"
    }
  ],
  "stream": false
}
```

阿 chou 带知识检索时会一次返回多条 `choices`，顺序通常是 `assistant/tool_calls`、`tool` 检索资料、最后的 `assistant/stop` 自然语言回答。后端会遍历全部 `choices`，跳过工具调用和工具资料，只读取最后一条非空的助手回答；同时兼容 `answer`、`content` 和 `data.answer` 字段。前端最终仍收到统一的：

```json
{
  "answer": "阿 chou 的回答",
  "sessionId": "浏览器会话编号",
  "steps": []
}
```

## 四、部署到服务器

后端服务器设置：

```text
COZE_SITE_URL=https://你的部署编号.coze.site
COZE_SITE_TOKEN=部署 API Token
COZE_PROJECT_ID=部署项目的 project_id
GUEST_AI_RATE_LIMIT_PER_MINUTE=10
USER_AI_RATE_LIMIT_PER_MINUTE=20
GLOBAL_AI_RATE_LIMIT_PER_MINUTE=60
CORS_ALLOWED_ORIGINS=https://你的前端域名
```

`CORS_ALLOWED_ORIGINS` 写浏览器地址栏里的完整来源，包含 `http` 或 `https`，末尾不要加 `/`。多个来源用英文逗号分隔。

构建前端时，让浏览器访问部署后的后端：

```powershell
$env:VITE_API_BASE_URL = "https://你的后端域名"
$env:VITE_ACHOU_CHAT_ENDPOINT = "/api/ai/chat"
npm.cmd run build
```

如果前端请求仍指向 `localhost:8081`，说明构建时的 `VITE_API_BASE_URL` 没有生效，需要重新构建和发布前端。

## 五、常见错误

| 现象 | 常见原因 | 处理办法 |
| --- | --- | --- |
| 401 或“需要登录或授权” | 当前运行的仍是旧后端，或请求没有发送到 `/api/ai/chat` | 重启并确认后端已升级为允许游客调用的版本 |
| 503 或“还没有完成部署配置” | 缺少三个 `COZE_SITE_* / COZE_PROJECT_ID` 变量，或改后没重启 | 核对 `.env.local` 并重启后端 |
| “部署授权无效” | API Token 错误、被撤销或已经轮换 | 在 Coze 重新取得 Token，更新 `.env.local` 并重启 |
| 502 且后端日志出现 `No module named 'utils.helper'` | Coze 宿主依赖 `coze_coding_utils` 的 OpenAI handler 需要项目提供 `utils.helper` 转发层，但生产实例没有加载它 | 在 Coze 部署版本中选中最新的兼容修复版本，并点击重新部署；不能只生成 tar 包 |
| 502 且日志出现 `session_id is required` | Coze 项目的接口要求会话语义 | 检查后端是否升级为当前站点适配版本 |
| 429 | 提问频率超过 Coze 限额 | 稍后再试 |
| 浏览器提示 CORS | 后端没有允许前端实际域名 | 更新 `CORS_ALLOWED_ORIGINS` 并重启后端 |

排查 Coze 项目本身时，可以请求它公开的 `/health`、`/openapi.json` 和 `/docs`。这些地址同样要求 `Authorization: Bearer <Token>`。

## 六、安全边界

- 不在 Vue 源码、`.env.example`、截图或 Git 提交中保存 API Token。
- 不让浏览器直接请求 `coze.site`，否则 Token 会暴露给访客。
- `/api/ai/chat` 默认允许游客每 IP 每分钟 10 次、登录用户每账号每分钟 20 次，全站合计每分钟最多 60 次；分别通过 `GUEST_AI_RATE_LIMIT_PER_MINUTE`、`USER_AI_RATE_LIMIT_PER_MINUTE`、`GLOBAL_AI_RATE_LIMIT_PER_MINUTE` 调整。
- 浏览器传上来的会话编号不会原样给 Coze，而是和登录用户名一起做 SHA-256 摘要，避免不同用户碰撞或串话。
- 游客没有账号时使用“访客 IP + 浏览器会话编号”的 SHA-256 摘要，不会与登录用户的会话共用编号。
- `project_id` 不是密钥，但 API Token 是密钥；Token 一旦出现在截图或聊天记录中，应视为已经泄露并重新生成。
