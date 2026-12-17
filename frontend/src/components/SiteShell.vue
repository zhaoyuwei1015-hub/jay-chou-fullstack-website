<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'

import PillNav from './PillNav.vue'
import StarField from './StarField.vue'
import { useAuthStore } from '../stores/auth'

const FadeContent = defineAsyncComponent(() => import('./FadeContent.vue'))
const authStore = useAuthStore()

const props = defineProps({
  contentClass: {
    type: String,
    default: '',
  },
  tone: {
    type: String,
    default: 'cosmic',
  },
  minimal: {
    type: Boolean,
    default: false,
  },
  contentReveal: {
    type: Boolean,
    default: true,
  },
})

const route = useRoute()
const isHome = computed(() => route.name === 'home')
const lightArchiveRoutes = new Set([
  'songs',
  'albums',
  'profile',
  'movies',
  'books',
  'awards',
  'external-works',
])
const usesLightArchive = computed(() => lightArchiveRoutes.has(route.name))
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
const activeHref = computed(() => {
  const path = route.path
  return navItems.find(
    (item) => item.href !== '/' && (path === item.href || path.startsWith(`${item.href}/`)),
  )?.href || ''
})
</script>

<template>
  <main
    class="site-page"
    :class="[
      `site-page--${props.tone}`,
      {
        'site-page--home': isHome,
        'site-page--light-archive': usesLightArchive,
      },
    ]"
  >
    <StarField v-if="!isHome && props.tone === 'cosmic' && !usesLightArchive" />
    <div v-if="props.tone === 'cosmic' && !usesLightArchive" class="site-orbit site-orbit--one" aria-hidden="true"></div>
    <div v-if="props.tone === 'cosmic' && !usesLightArchive" class="site-orbit site-orbit--two" aria-hidden="true"></div>

    <FadeContent
      v-if="!isHome && !props.minimal"
      tag="header"
      class="site-pill-header"
      effect="mist"
      :duration="0.95"
      ease="power2.out"
      :stagger="0"
      trigger="mount"
    >
      <PillNav
        v-if="usesLightArchive"
        :items="navItems"
        :active-href="activeHref"
        item-style="pill"
        hover-effect="fill"
        indicator="dot"
        logo-alt="返回周杰伦星球首页"
        aria-label="主导航"
      />
      <template v-else>
        <RouterLink class="brand" to="/" aria-label="周杰伦星球首页">
          <span class="brand__orbit" aria-hidden="true">
            <span class="brand__planet"></span>
          </span>
          <span>
            <strong>周杰伦星球</strong>
            <small>JAY FORYOU</small>
          </span>
        </RouterLink>

        <nav class="site-nav" aria-label="主导航">
          <RouterLink class="site-nav__link" to="/">首页</RouterLink>
          <RouterLink class="site-nav__link" to="/songs">歌曲</RouterLink>
          <RouterLink class="site-nav__link" to="/albums">专辑</RouterLink>
          <RouterLink class="site-nav__link" to="/movies">电影</RouterLink>
          <RouterLink class="site-nav__link" to="/books">书籍</RouterLink>
          <RouterLink class="site-nav__link" to="/awards">奖项</RouterLink>
          <RouterLink class="site-nav__link" to="/external-works">合作创作</RouterLink>

          <template v-if="authStore.isLoggedIn">
            <RouterLink class="site-nav__link" to="/profile">我的星球</RouterLink>
          </template>
          <template v-else>
            <RouterLink class="site-nav__link" to="/login">登录</RouterLink>
            <RouterLink class="site-nav__cta" to="/register">领取通行证</RouterLink>
          </template>
        </nav>
      </template>
    </FadeContent>

    <FadeContent
      v-if="!isHome && props.contentReveal"
      tag="section"
      class="site-content"
      :class="contentClass"
      effect="mist"
      :duration="1.3"
      ease="power2.out"
      :stagger="0.24"
      :threshold="0.15"
      trigger="mount"
      target-selector=":scope > :only-child > *"
    >
      <slot />
    </FadeContent>
    <section v-else class="site-content" :class="contentClass">
      <slot />
    </section>

    <FadeContent
      v-if="!isHome && !props.minimal"
      tag="footer"
      class="site-footer"
      effect="mist"
      :duration="0.95"
      ease="power2.out"
      :stagger="0"
      trigger="mount"
    >
      <span>JAY FORYOU · 周杰伦星球</span>
      <span>让每一段旋律都有落脚的地方</span>
    </FadeContent>
  </main>
</template>
