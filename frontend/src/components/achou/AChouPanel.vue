<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

import { askAChou, getAChouErrorMessage } from '../../api/achou'
import AChouGlideSelect from './AChouGlideSelect.vue'
import AChouSlingButton from './AChouSlingButton.vue'
import AChouThinking from './AChouThinking.vue'
import AChouThoughtLine from './AChouThoughtLine.vue'

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  contextKey: {
    type: String,
    default: 'default',
  },
})

const emit = defineEmits(['close'])

const responseStyles = [
  { value: 'concise', label: '简洁回答', tag: '先给结论' },
  { value: 'balanced', label: '平衡回答', tag: '推荐' },
  { value: 'detailed', label: '详细解释', tag: '多讲一点' },
]

const suggestionSets = {
  songs: [
    '推荐一首适合夜晚安静听的歌',
    '想家了，推荐一首合适的歌',
    '随机推荐一首歌',
  ],
  albums: [
    '《八度空间》里有哪些战争题材歌曲？',
    '随机推荐一张专辑',
    '《太阳之子》是什么主题？',
  ],
  home: [
    '推荐《八度空间》里和战争有关的歌',
    '想家了，推荐一首合适的歌',
    '随机推荐一首适合夜晚安静听的歌',
  ],
  default: [
    '推荐一首适合夜晚安静听的歌',
    '想家了，推荐一首合适的歌',
    '随机推荐一首适合夜晚安静听的歌',
  ],
}

const welcomeTitles = {
  songs: '今天，听哪首？',
  albums: '翻哪张唱片？',
  home: '想从哪里开始听？',
  default: '今晚，想听什么？',
}

const suggestions = computed(
  () => suggestionSets[props.contextKey] || suggestionSets.default,
)
const welcomeTitle = computed(
  () => welcomeTitles[props.contextKey] || welcomeTitles.default,
)

const textareaRef = ref(null)
const streamRef = ref(null)
const messages = ref([])
const draft = ref('')
const busy = ref(false)
const activeSeconds = ref(0)
const responseStyle = ref('balanced')
const requestController = ref(null)

let requestTimer = null
let requestStartedAt = 0
let suppressCancellationMessage = false

const SESSION_KEY = 'jay_foryou_achou_session'

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID()
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function readSessionId() {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY)
    if (existing) {
      return existing
    }

    const created = createId()
    sessionStorage.setItem(SESSION_KEY, created)
    return created
  } catch {
    return createId()
  }
}

function saveSessionId(value) {
  sessionId.value = value
  try {
    sessionStorage.setItem(SESSION_KEY, value)
  } catch {
    // 私密浏览或存储受限时只保留当前页面的会话。
  }
}

const sessionId = ref(readSessionId())

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

function scrollToBottom(behavior = 'smooth') {
  nextTick(() => {
    const stream = streamRef.value
    if (!stream) {
      return
    }

    stream.scrollTo({
      top: stream.scrollHeight,
      behavior: prefersReducedMotion() ? 'auto' : behavior,
    })
  })
}

function focusComposer() {
  nextTick(() => {
    textareaRef.value?.focus({ preventScroll: true })
  })
}

function resizeTextarea() {
  const textarea = textareaRef.value
  if (!textarea) {
    return
  }

  textarea.style.height = 'auto'
  textarea.style.height = `${Math.min(textarea.scrollHeight, 136)}px`
}

function handleInput() {
  resizeTextarea()
}

function startTimer() {
  window.clearInterval(requestTimer)
  requestStartedAt = performance.now()
  activeSeconds.value = 0
  requestTimer = window.setInterval(() => {
    activeSeconds.value = Math.max(0, Math.floor((performance.now() - requestStartedAt) / 1000))
  }, 250)
}

function stopTimer() {
  window.clearInterval(requestTimer)
  requestTimer = null
}

function resetTimers() {
  stopTimer()
  activeSeconds.value = 0
}

async function sendMessage(value) {
  const text = (typeof value === 'string' ? value : draft.value).trim()
  if (!text || busy.value) {
    return
  }

  messages.value.push({
    id: createId(),
    role: 'user',
    content: text,
  })
  draft.value = ''
  resizeTextarea()
  busy.value = true
  startTimer()
  scrollToBottom()

  requestController.value = new AbortController()
  const startedAt = performance.now()
  let keepBusyUntilReply = true

  try {
    const result = await askAChou({
      message: text,
      sessionId: sessionId.value,
      style: responseStyle.value,
      signal: requestController.value.signal,
    })

    saveSessionId(result.sessionId)
    messages.value.push({
      id: createId(),
      role: 'assistant',
      content: result.content,
      steps: result.steps,
      seconds: Math.max(1, Math.round((performance.now() - startedAt) / 1000)),
    })
  } catch (error) {
    if (error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError') {
      if (!suppressCancellationMessage) {
        messages.value.push({
          id: createId(),
          role: 'assistant',
          content: '这次回答已经停下了。想继续时，可以重新问一次。',
          interrupted: true,
        })
      }
    } else {
      messages.value.push({
        id: createId(),
        role: 'assistant',
        content: getAChouErrorMessage(error),
        error: true,
        retryText: text,
      })
    }
  } finally {
    if (keepBusyUntilReply) {
      busy.value = false
      requestController.value = null
      resetTimers()
      scrollToBottom()
    }
  }
}

function stopRequest() {
  requestController.value?.abort()
}

function retryMessage(message) {
  if (message?.retryText && !busy.value) {
    messages.value = messages.value.filter((item) => item.id !== message.id)
    sendMessage(message.retryText)
  }
}

function startNewConversation() {
  suppressCancellationMessage = true
  requestController.value?.abort()
  messages.value = []
  draft.value = ''
  busy.value = false
  resetTimers()
  saveSessionId(createId())
  resizeTextarea()
  focusComposer()
  window.setTimeout(() => {
    suppressCancellationMessage = false
  }, 100)
}

function closePanel() {
  emit('close')
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      focusComposer()
      scrollToBottom('auto')
    }
  },
)

defineExpose({ focusComposer })

onBeforeUnmount(() => {
  requestController.value?.abort()
  stopTimer()
})
</script>

<template>
  <section
    class="achou-panel"
    :class="{ 'is-open': open }"
    :aria-hidden="!open"
    :inert="!open"
    role="dialog"
    aria-modal="true"
    aria-labelledby="achou-panel-title"
  >
    <header class="achou-panel__header">
      <div class="achou-panel__identity">
        <span class="achou-mark achou-mark--large" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M12 2.4c1 5.9 3.7 8.6 9.6 9.6-5.9 1-8.6 3.7-9.6 9.6-1-5.9-3.7-8.6-9.6-9.6 5.9-1 8.6-3.7 9.6-9.6Z" />
            <circle cx="18.5" cy="5.5" r="1.6" />
          </svg>
        </span>
        <span>
          <strong id="achou-panel-title">阿 chou</strong>
          <small>周杰伦星球内容向导</small>
        </span>
      </div>

      <div class="achou-panel__actions">
        <button
          type="button"
          class="achou-pill-action achou-pill-action--new"
          title="开始新对话"
          aria-label="开始新对话"
          @click="startNewConversation"
        >
          <span>新对话</span>
          <i aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M19 8a7.5 7.5 0 1 0 .7 6" />
              <path d="M19 3v5h-5" />
            </svg>
          </i>
        </button>
        <button
          type="button"
          class="achou-pill-action achou-pill-action--close"
          title="关闭阿 chou"
          aria-label="关闭阿 chou"
          @click="closePanel"
        >
          <span>关闭</span>
          <i aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="m7 7 10 10M17 7 7 17" />
            </svg>
          </i>
        </button>
      </div>
    </header>

    <div ref="streamRef" class="achou-panel__stream" aria-live="polite">
      <div v-if="!messages.length" class="achou-welcome">
        <div class="achou-welcome__stamp">
          <span class="achou-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M12 2.4c1 5.9 3.7 8.6 9.6 9.6-5.9 1-8.6 3.7-9.6 9.6-1-5.9-3.7-8.6-9.6-9.6 5.9-1 8.6-3.7 9.6-9.6Z" />
            </svg>
          </span>
          <span>我是阿 chou</span>
        </div>
        <span class="achou-welcome__record" aria-hidden="true">
          <i></i>
          <i></i>
          <b></b>
        </span>
        <h2>{{ welcomeTitle }}</h2>

        <div class="achou-suggestions" aria-label="可以这样问">
          <button
            v-for="suggestion in suggestions"
            :key="suggestion"
            type="button"
            @click="sendMessage(suggestion)"
          >
            <span>{{ suggestion }}</span>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 10h11M11 6l4 4-4 4" />
            </svg>
          </button>
        </div>
      </div>

      <div v-else class="achou-thread">
        <article
          v-for="message in messages"
          :key="message.id"
          class="achou-message"
          :class="[`achou-message--${message.role}`, { 'is-error': message.error }]"
        >
          <div v-if="message.role === 'assistant'" class="achou-message__author">
            <span class="achou-mark achou-mark--mini" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M12 2.4c1 5.9 3.7 8.6 9.6 9.6-5.9 1-8.6 3.7-9.6 9.6-1-5.9-3.7-8.6-9.6-9.6 5.9-1 8.6-3.7 9.6-9.6Z" />
              </svg>
            </span>
            <span>阿 chou</span>
            <small v-if="message.seconds">{{ message.seconds }}s</small>
          </div>

          <AChouThoughtLine
            v-if="message.steps?.length"
            :steps="message.steps"
            :seconds="message.seconds"
            done-label="资料依据"
            collapsible
          />

          <p class="achou-message__copy">{{ message.content }}</p>

          <button
            v-if="message.error && message.retryText"
            type="button"
            class="achou-retry"
            @click="retryMessage(message)"
          >
            再试一次
          </button>
        </article>

        <AChouThinking v-if="busy" :seconds="activeSeconds" status="working" />
      </div>
    </div>

    <footer class="achou-panel__footer">
      <form class="achou-composer" @submit.prevent="sendMessage()">
        <textarea
          ref="textareaRef"
          v-model="draft"
          rows="1"
          maxlength="1200"
          placeholder="问阿 chou：想听什么、适合什么场景…"
          aria-label="向阿 chou 提问"
          @input="handleInput"
          @keydown.enter.exact.prevent="sendMessage()"
        ></textarea>

        <div class="achou-composer__toolbar">
          <AChouGlideSelect
            v-model="responseStyle"
            :options="responseStyles"
            aria-label="选择回答方式"
            show-tags
            placement="top"
            align="left"
            :menu-width="196"
            :radius="11"
          />

          <AChouSlingButton
            :busy="busy"
            :disabled="!busy && !draft.trim()"
            pad-color="#ffffff"
            :size="54"
            :stroke-width="2.6"
            :max-pull="150"
            :particles="14"
            :spread="60"
            axis="any"
            tap-sends
            @send="sendMessage()"
            @stop="stopRequest"
          />
        </div>
      </form>
    </footer>
  </section>
</template>

<style scoped>
.achou-panel {
  --panel-paper: #f4f1e8;
  --panel-ink: #17161a;
  --panel-muted: rgba(244, 241, 232, 0.56);
  --panel-line: rgba(244, 241, 232, 0.11);
  --panel-violet: #8b5cf6;
  position: fixed;
  z-index: 4320;
  top: 0;
  right: 0;
  display: grid;
  width: clamp(480px, 56vw, 720px);
  height: 100vh;
  height: 100dvh;
  grid-template-rows: auto minmax(0, 1fr) auto;
  overflow: hidden;
  border-left: 1px solid rgba(244, 241, 232, 0.13);
  border-radius: 34px 0 0 34px;
  background:
    radial-gradient(circle at 86% 0%, rgba(139, 92, 246, 0.14), transparent 33%),
    linear-gradient(180deg, #17161b 0%, #121116 100%);
  box-shadow: -28px 0 80px rgba(3, 2, 8, 0.42);
  color: var(--panel-paper);
  opacity: 0;
  pointer-events: none;
  clip-path: inset(0 0 0 100% round 34px 0 0 34px);
  transform: translate3d(54px, 0, 0) scale(0.985);
  transform-origin: right center;
  visibility: hidden;
  transition:
    clip-path 650ms cubic-bezier(0.16, 1, 0.3, 1),
    transform 650ms cubic-bezier(0.16, 1, 0.3, 1),
    opacity 220ms ease,
    visibility 0s linear 660ms;
  isolation: isolate;
}

.achou-panel::before {
  position: absolute;
  z-index: 8;
  top: 0;
  bottom: 0;
  left: 0;
  width: 5px;
  background: linear-gradient(
    180deg,
    #b99eff 0%,
    #7c4cff 46%,
    rgba(124, 76, 255, 0) 100%
  );
  content: "";
  pointer-events: none;
  transform: scaleY(0);
  transform-origin: bottom;
  transition: transform 520ms 90ms cubic-bezier(0.16, 1, 0.3, 1);
}

.achou-panel.is-open {
  opacity: 1;
  pointer-events: auto;
  clip-path: inset(0 0 0 0 round 34px 0 0 34px);
  transform: translate3d(0, 0, 0);
  visibility: visible;
  transition-delay: 0s;
}

.achou-panel.is-open::before {
  transform: scaleY(1);
}

.achou-panel__header {
  display: grid;
  min-height: 78px;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
  padding: 15px 20px 14px 24px;
  border-bottom: 1px solid var(--panel-line);
}

.achou-panel__identity {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 12px;
}

.achou-panel__identity > span:last-child {
  display: grid;
  min-width: 0;
  gap: 2px;
}

.achou-panel__identity strong {
  font: 400 25px/1 var(--font-smiley);
  letter-spacing: -0.025em;
}

.achou-panel__identity small {
  overflow: hidden;
  color: var(--panel-muted);
  font: 500 11px/1.4 var(--font-body);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.achou-mark {
  display: grid;
  width: 28px;
  height: 28px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid rgba(244, 241, 232, 0.16);
  border-radius: 50%;
  background: rgba(139, 92, 246, 0.15);
  color: #bda4ff;
}

.achou-mark--large {
  width: 42px;
  height: 42px;
}

.achou-mark--mini {
  width: 23px;
  height: 23px;
}

.achou-mark svg {
  width: 55%;
  height: 55%;
  fill: currentColor;
}

.achou-panel__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.achou-pill-action {
  display: inline-flex;
  height: 42px;
  align-items: center;
  gap: 10px;
  padding: 4px 4px 4px 14px;
  border: 1px solid rgba(244, 241, 232, 0.72);
  border-radius: 999px;
  background: #f5f3ee;
  box-shadow: 0 7px 20px rgba(0, 0, 0, 0.2);
  color: #17161a;
  cursor: pointer;
  font: 650 12px/1 var(--font-body);
  transition:
    border-color 180ms ease,
    box-shadow 180ms ease,
    transform 180ms ease;
}

.achou-pill-action:hover {
  border-color: #fff;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.28);
  transform: translateY(-1px);
}

.achou-pill-action:active {
  transform: scale(0.96);
}

.achou-pill-action:focus-visible {
  outline: 2px solid var(--panel-violet);
  outline-offset: 3px;
}

.achou-pill-action i {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  font-style: normal;
}

.achou-pill-action--new i {
  background: #8b5cf6;
}

.achou-pill-action--close i {
  background: #ff6b68;
}

.achou-pill-action svg {
  width: 17px;
  height: 17px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
}

.achou-panel__stream {
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 40px clamp(24px, 4vw, 44px) 30px;
  scrollbar-color: rgba(244, 241, 232, 0.18) transparent;
  scrollbar-width: thin;
}

.achou-welcome {
  position: relative;
  display: flex;
  min-height: 100%;
  max-width: 560px;
  flex-direction: column;
  justify-content: center;
  margin: 0 auto;
  padding: 24px 0 42px;
}

.achou-welcome__record {
  position: absolute;
  z-index: -1;
  top: 55px;
  right: -54px;
  width: 230px;
  height: 230px;
  border: 1px solid rgba(244, 241, 232, 0.08);
  border-radius: 50%;
  background:
    repeating-radial-gradient(
      circle,
      transparent 0 7px,
      rgba(244, 241, 232, 0.035) 8px,
      transparent 9px 13px
    ),
    radial-gradient(circle at 50% 50%, #2c2737 0 10%, #16141b 10.5% 60%, #0d0c10 61%);
  box-shadow: 0 26px 70px rgba(0, 0, 0, 0.36);
  opacity: 0;
  pointer-events: none;
  transform: translate3d(36px, 18px, 0) rotate(-16deg) scale(0.84);
}

.achou-welcome__record i {
  position: absolute;
  inset: 17%;
  border: 1px solid rgba(244, 241, 232, 0.07);
  border-radius: 50%;
}

.achou-welcome__record i:nth-child(2) {
  inset: 31%;
}

.achou-welcome__record b {
  position: absolute;
  inset: 42%;
  border: 1px solid rgba(190, 166, 255, 0.26);
  border-radius: 50%;
  background: #8b5cf6;
  box-shadow: 0 0 24px rgba(139, 92, 246, 0.28);
}

.achou-panel.is-open .achou-welcome__record {
  opacity: 1;
  transform: translate3d(0, 0, 0) rotate(0deg) scale(1);
  transition:
    opacity 500ms 140ms ease,
    transform 820ms 100ms cubic-bezier(0.16, 1, 0.3, 1);
  animation: achou-record-spin 26s 1s linear infinite;
}

.achou-welcome__stamp {
  display: inline-flex;
  width: fit-content;
  align-items: center;
  gap: 9px;
  margin-bottom: 22px;
  color: rgba(244, 241, 232, 0.64);
  font: 500 12px/1 var(--font-body);
}

.achou-panel.is-open .achou-welcome__stamp {
  animation: achou-rise-in 480ms 140ms both;
}

.achou-welcome h2 {
  max-width: 9em;
  margin: 0;
  color: #f8f4eb;
  font: 400 clamp(48px, 5.6vw, 76px) / 0.92 var(--font-smiley);
  letter-spacing: -0.055em;
  text-wrap: balance;
}

.achou-panel.is-open .achou-welcome h2 {
  animation: achou-title-unfold 640ms 190ms both cubic-bezier(0.16, 1, 0.3, 1);
}

.achou-suggestions {
  display: grid;
  gap: 8px;
  margin-top: 44px;
}

.achou-panel.is-open .achou-suggestions button {
  animation: achou-rise-in 500ms both cubic-bezier(0.16, 1, 0.3, 1);
}

.achou-panel.is-open .achou-suggestions button:nth-child(1) {
  animation-delay: 260ms;
}

.achou-panel.is-open .achou-suggestions button:nth-child(2) {
  animation-delay: 320ms;
}

.achou-panel.is-open .achou-suggestions button:nth-child(3) {
  animation-delay: 380ms;
}

.achou-suggestions button {
  display: flex;
  min-height: 49px;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 10px 15px 10px 17px;
  border: 1px solid rgba(244, 241, 232, 0.1);
  border-radius: 13px;
  background: rgba(244, 241, 232, 0.035);
  color: rgba(244, 241, 232, 0.74);
  cursor: pointer;
  font: 500 13px/1.45 var(--font-body);
  text-align: left;
  transition:
    border-color 180ms ease,
    background 180ms ease,
    color 180ms ease,
    transform 180ms ease;
  backdrop-filter: blur(12px);
}

.achou-suggestions button:hover {
  border-color: rgba(169, 134, 255, 0.38);
  background: rgba(139, 92, 246, 0.09);
  color: #fff;
  transform: translateX(3px);
}

.achou-suggestions button:focus-visible {
  outline: 2px solid var(--panel-violet);
  outline-offset: 2px;
}

.achou-suggestions svg {
  width: 17px;
  height: 17px;
  flex: 0 0 auto;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.5;
}

.achou-thread {
  display: grid;
  max-width: 610px;
  gap: 28px;
  margin: 0 auto;
  padding-bottom: 16px;
}

.achou-message {
  display: grid;
  gap: 10px;
}

.achou-panel.is-open .achou-message {
  animation: achou-message-in 460ms both cubic-bezier(0.16, 1, 0.3, 1);
}

.achou-message--user {
  justify-items: end;
}

.achou-message__copy {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font: 400 15px/1.85 var(--font-body);
}

.achou-message--user .achou-message__copy {
  max-width: min(86%, 500px);
  padding: 11px 15px 12px;
  border-radius: 17px 17px 5px 17px;
  background: var(--panel-paper);
  color: var(--panel-ink);
  font-size: 14px;
  line-height: 1.7;
}

.achou-message--assistant {
  position: relative;
  padding-left: 17px;
}

.achou-message--assistant::before {
  position: absolute;
  top: 33px;
  bottom: 2px;
  left: 0;
  width: 1px;
  background: linear-gradient(180deg, rgba(139, 92, 246, 0.7), rgba(139, 92, 246, 0.08));
  content: "";
}

.achou-message__author {
  display: flex;
  align-items: center;
  gap: 7px;
  color: rgba(244, 241, 232, 0.72);
  font: 600 12px/1 var(--font-body);
}

.achou-message__author small {
  color: rgba(244, 241, 232, 0.32);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.achou-message.is-error .achou-message__copy {
  color: #f4b3bb;
}

.achou-retry {
  width: fit-content;
  padding: 7px 11px;
  border: 1px solid rgba(239, 106, 106, 0.34);
  border-radius: 9px;
  background: rgba(239, 106, 106, 0.08);
  color: #f4b3bb;
  cursor: pointer;
  font: 500 12px/1 var(--font-body);
}

.achou-retry:focus-visible {
  outline: 2px solid #ef6a6a;
  outline-offset: 2px;
}

.achou-panel__footer {
  position: relative;
  z-index: 3;
  padding: 15px clamp(20px, 3.8vw, 40px) 13px;
  border-top: 1px solid var(--panel-line);
  background: rgba(18, 17, 22, 0.94);
  backdrop-filter: blur(16px);
}

.achou-composer {
  max-width: 610px;
  margin: 0 auto;
  padding: 16px 14px 12px 19px;
  border: 1px solid rgba(244, 241, 232, 0.13);
  border-radius: 28px 28px 24px 24px;
  background:
    radial-gradient(circle at 16% 20%, rgba(139, 92, 246, 0.1), transparent 34%),
    linear-gradient(135deg, rgba(244, 241, 232, 0.02), transparent 48%),
    #1a191f;
  box-shadow:
    0 12px 32px rgba(0, 0, 0, 0.22),
    inset 0 1px 0 rgba(255, 255, 255, 0.035);
  transition:
    border-color 180ms ease,
    box-shadow 180ms ease;
}

.achou-composer:focus-within {
  border-color: rgba(169, 134, 255, 0.36);
  box-shadow:
    0 16px 38px rgba(0, 0, 0, 0.26),
    0 0 0 3px rgba(139, 92, 246, 0.07);
}

.achou-composer textarea {
  display: block;
  width: 100%;
  min-height: 28px;
  max-height: 136px;
  padding: 0 5px 0 2px;
  overflow-y: auto;
  border: 0;
  outline: 0;
  background: transparent;
  color: #f4f1e8;
  font: 400 15px/1.7 var(--font-body);
  resize: none;
  scrollbar-width: thin;
}

.achou-composer textarea::placeholder {
  color: rgba(244, 241, 232, 0.34);
}

.achou-composer__toolbar {
  display: flex;
  min-height: 54px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
}

@media (max-width: 760px) {
  .achou-panel {
    width: 100vw;
    border-left: 0;
    border-radius: 0;
    box-shadow: none;
    clip-path: inset(0 0 0 100% round 0);
  }

  .achou-panel.is-open {
    clip-path: inset(0 0 0 0 round 0);
  }

  .achou-panel__header {
    min-height: 68px;
    padding: 12px 13px 11px 17px;
  }

  .achou-panel__identity strong {
    font-size: 22px;
  }

  .achou-panel__identity small {
    max-width: 180px;
  }

  .achou-mark--large {
    width: 38px;
    height: 38px;
  }

  .achou-panel__actions {
    gap: 5px;
  }

  .achou-pill-action {
    height: 38px;
    gap: 7px;
    padding: 3px 3px 3px 10px;
    font-size: 11px;
  }

  .achou-pill-action i {
    width: 29px;
    height: 29px;
  }

  .achou-panel__stream {
    padding: 28px 18px 24px;
  }

  .achou-welcome {
    justify-content: flex-start;
    padding-top: 8vh;
  }

  .achou-welcome h2 {
    font-size: clamp(46px, 15vw, 66px);
  }

  .achou-welcome__record {
    top: 52px;
    right: -92px;
    width: 190px;
    height: 190px;
  }

  .achou-panel__footer {
    padding: 11px 12px max(10px, env(safe-area-inset-bottom));
  }

  .achou-composer {
    padding: 13px 11px 10px 15px;
    border-radius: 21px;
  }

  .achou-composer__toolbar {
    justify-content: space-between;
  }
}

@media (max-height: 650px) and (min-width: 761px) {
  .achou-welcome {
    justify-content: flex-start;
    padding-top: 5vh;
  }

  .achou-welcome h2 {
    font-size: 52px;
  }

  .achou-suggestions {
    margin-top: 22px;
  }
}

@keyframes achou-rise-in {
  from {
    opacity: 0;
    transform: translateY(12px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes achou-title-unfold {
  from {
    opacity: 0;
    clip-path: inset(0 0 100% 0);
    transform: translateY(22px) skewY(1.5deg);
  }

  to {
    opacity: 1;
    clip-path: inset(0 0 0 0);
    transform: translateY(0) skewY(0);
  }
}

@keyframes achou-record-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes achou-message-in {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.985);
  }

  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .achou-panel,
  .achou-panel::before,
  .achou-suggestions button,
  .achou-composer,
  .achou-welcome__record {
    animation: none !important;
    transition-duration: 1ms;
  }

  .achou-welcome__stamp,
  .achou-welcome h2,
  .achou-message {
    animation: none !important;
  }
}
</style>

