<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  working: {
    type: Boolean,
    default: false,
  },
  steps: {
    type: Array,
    default: () => [],
  },
  label: {
    type: String,
    default: '正在整理',
  },
  doneLabel: {
    type: String,
    default: '资料依据',
  },
  seconds: {
    type: Number,
    default: 0,
  },
  collapsible: {
    type: Boolean,
    default: true,
  },
})

const expanded = ref(!props.collapsible)
const canExpand = computed(() => props.steps.length > 0)
const title = computed(() => {
  if (props.working) {
    return props.label
  }

  return props.seconds > 0 ? `${props.doneLabel} · ${props.seconds}s` : props.doneLabel
})

function toggle() {
  if (canExpand.value && props.collapsible) {
    expanded.value = !expanded.value
  }
}
</script>

<template>
  <div
    class="thought"
    :class="{ 'is-working': working, 'is-expanded': expanded, 'is-static': !canExpand }"
  >
    <button
      type="button"
      class="thought__toggle"
      :aria-expanded="canExpand && collapsible ? expanded : undefined"
      :disabled="!canExpand || !collapsible"
      @click="toggle"
    >
      <span class="thought__glyph" aria-hidden="true">
        <svg viewBox="0 0 20 20">
          <path d="M10 1.8c.85 4.9 3.3 7.35 8.2 8.2-4.9.85-7.35 3.3-8.2 8.2-.85-4.9-3.3-7.35-8.2-8.2 4.9-.85 7.35-3.3 8.2-8.2Z" />
        </svg>
      </span>
      <span>{{ title }}</span>
      <svg v-if="canExpand && collapsible" viewBox="0 0 16 16" class="thought__arrow" aria-hidden="true">
        <path d="m4 6 4 4 4-4" />
      </svg>
    </button>

    <Transition name="thought-fold">
      <ol v-if="canExpand && expanded" class="thought__steps">
        <li v-for="(step, index) in steps" :key="`${index}-${step}`">
          <span aria-hidden="true"></span>
          {{ step }}
        </li>
      </ol>
    </Transition>
  </div>
</template>

<style scoped>
.thought {
  color: rgba(244, 241, 232, 0.56);
  font: 500 12px/1.4 var(--font-body);
}

.thought__toggle {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font: inherit;
}

.thought__toggle:disabled {
  cursor: default;
  opacity: 1;
}

.thought__toggle:focus-visible {
  border-radius: 5px;
  outline: 2px solid #8b5cf6;
  outline-offset: 4px;
}

.thought__glyph {
  display: grid;
  width: 17px;
  height: 17px;
  place-items: center;
  color: #a986ff;
}

.thought__glyph svg {
  width: 15px;
  height: 15px;
  fill: currentColor;
}

.thought.is-working .thought__glyph svg {
  animation: thought-breathe 1.4s ease-in-out infinite;
}

.thought__arrow {
  width: 13px;
  height: 13px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.6;
  transition: transform 220ms ease;
}

.thought.is-expanded .thought__arrow {
  transform: rotate(180deg);
}

.thought__steps {
  display: grid;
  gap: 7px;
  margin: 10px 0 0 8px;
  padding: 0 0 0 17px;
  border-left: 1px solid rgba(244, 241, 232, 0.12);
  list-style: none;
}

.thought__steps li {
  position: relative;
  color: rgba(244, 241, 232, 0.44);
}

.thought__steps li > span {
  position: absolute;
  top: 0.52em;
  left: -20px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #8b5cf6;
}

.thought-fold-enter-active,
.thought-fold-leave-active {
  transition:
    opacity 180ms ease,
    transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.thought-fold-enter-from,
.thought-fold-leave-to {
  opacity: 0;
  transform: translateY(-5px);
}

@keyframes thought-breathe {
  50% {
    opacity: 0.42;
    transform: scale(0.72) rotate(18deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .thought__glyph svg,
  .thought-fold-enter-active,
  .thought-fold-leave-active {
    animation: none;
    transition-duration: 1ms;
  }
}
</style>

