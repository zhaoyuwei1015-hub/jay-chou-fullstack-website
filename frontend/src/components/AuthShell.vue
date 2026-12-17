<script setup>
import PillNav from './PillNav.vue'
import VariableProximity from './home/VariableProximity.vue'

defineProps({
  eyebrow: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
})

const navItems = [
  { label: '首页', href: '/' },
  { label: '歌曲', href: '/songs' },
  { label: '专辑', href: '/albums' },
  { label: '电影', href: '/movies' },
  { label: '书籍', href: '/books' },
  { label: '奖项', href: '/awards' },
  { label: '合作', href: '/external-works' },
  { label: '我的星球', href: '/profile' },
]
</script>

<template>
  <main class="auth-page auth-page--archive">
    <header class="auth-page__nav">
      <PillNav
        :items="navItems"
        item-style="pill"
        hover-effect="fill"
        indicator="dot"
        logo-alt="返回周杰伦星球首页"
        aria-label="登录与注册页主导航"
      />
    </header>

    <section class="auth-layout">
      <div class="auth-story">
        <div class="auth-story__copy">
          <p class="eyebrow">JAY FORYOU · MEMBER ARCHIVE</p>
          <h1 aria-label="把旋律留下，把故事写进星球。">
            <VariableProximity
              class="auth-story__title-line"
              label="把旋律留下"
              :radius="220"
              :scale="1.07"
              :lift="0.03"
              idle-wave
              aria-hidden="true"
            />
            <VariableProximity
              class="auth-story__title-line auth-story__title-line--offset"
              label="把故事写进星球"
              :radius="220"
              :scale="1.07"
              :lift="0.03"
              idle-wave
              aria-hidden="true"
            />
          </h1>
          <p class="auth-story__intro">
            从一首歌开始，把喜欢的作品、留下的评论和属于你的 Jay 时光，
            都收进同一份个人档案。
          </p>

          <div class="vinyl-card">
            <div class="vinyl-card__disc">
              <span class="vinyl-card__label">JAY</span>
            </div>
            <div class="vinyl-card__info">
              <span>NOW PLAYING</span>
              <strong>星晴</strong>
              <small>手牵手一步两步三步四步望着天</small>
            </div>
            <div class="vinyl-card__bars">
              <i></i><i></i><i></i><i></i><i></i>
            </div>
          </div>
        </div>

        <p class="auth-story__footer">LISTEN · REMEMBER · RETURN</p>
      </div>

      <div class="auth-panel">
        <div class="auth-card">
          <div class="auth-card__heading">
            <p class="eyebrow">{{ eyebrow }}</p>
            <h2 :aria-label="title">
              <VariableProximity
                :label="title"
                :radius="170"
                :scale="1.055"
                :lift="0.03"
                idle-wave
                aria-hidden="true"
              />
            </h2>
            <p>{{ description }}</p>
          </div>

          <slot />
        </div>

        <p class="auth-panel__note">
          <span class="status-dot"></span>
          你的账号信息由周杰伦星球安全保管
        </p>
      </div>
    </section>
  </main>
</template>
