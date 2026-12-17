import axios from 'axios'

import http, { getApiErrorMessage } from './http'

const CHAT_ENDPOINT = import.meta.env.VITE_ACHOU_CHAT_ENDPOINT || '/api/ai/chat'
const externalClient = /^https?:\/\//i.test(CHAT_ENDPOINT)
  ? axios.create({ headers: { 'Content-Type': 'application/json' } })
  : null

function normalizeSteps(value) {
  if (!Array.isArray(value)) {
    return []
  }

  return value
    .map((step) => {
      if (typeof step === 'string') {
        return step.trim()
      }

      return String(step?.label || step?.title || step?.name || '').trim()
    })
    .filter(Boolean)
    .slice(0, 8)
}

function normalizeResponse(response, fallbackSessionId) {
  const root = response?.data ?? response ?? {}
  const payload = root?.data && typeof root.data === 'object' ? root.data : root
  const content =
    (typeof payload === 'string' ? payload : '') ||
    payload?.answer ||
    payload?.reply ||
    payload?.content ||
    payload?.message?.content ||
    payload?.message ||
    ''

  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('阿 chou 没有返回可显示的回答')
  }

  return {
    content: content.trim(),
    sessionId: payload?.sessionId || payload?.session_id || fallbackSessionId,
    steps: normalizeSteps(payload?.steps || payload?.trace || payload?.thinkingSteps),
  }
}

export function getAChouErrorMessage(error) {
  if (error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError') {
    return '这次回答已停止'
  }

  if (!error?.response) {
    return error?.message === '阿 chou 没有返回可显示的回答'
      ? error.message
      : '暂时没连上阿 chou，请稍后再试'
  }

  if (error.response.status === 401 || error.response.status === 403) {
    return '阿 chou 接口需要登录或授权，请重新登录后再试'
  }

  if (error.response.status === 404) {
    return '后端还没有接入阿 chou 提问接口'
  }

  if (error.response.status === 429) {
    return '提问得有点快，缓一会儿再问吧'
  }

  return getApiErrorMessage(error, '阿 chou 暂时没有回答，请稍后再试')
}

/**
 * 前端只调用受控的代理接口，不直接接触豆包或 Coze 的密钥。
 * 约定请求：{ message, sessionId, style }
 * 约定响应：{ answer, sessionId?, steps? }，也兼容 data 包裹和常见别名字段。
 */
export async function askAChou({ message, sessionId, style = 'balanced', signal }) {
  const client = externalClient || http
  const response = await client.post(
    CHAT_ENDPOINT,
    {
      message,
      sessionId,
      style,
    },
    {
      signal,
      timeout: 120000,
    },
  )

  return normalizeResponse(response, sessionId)
}

