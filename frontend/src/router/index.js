import { createRouter, createWebHistory } from 'vue-router'

import { preloadRouteContent } from '../utils/contentPreload'
import { finishRouteCurtain, startRouteCurtain } from '../utils/routeCurtain'

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('../views/HomeView.vue'),
  },
  {
    path: '/songs',
    name: 'songs',
    component: () => import('../views/SongListView.vue'),
  },
  {
    path: '/songs/:id',
    name: 'song-detail',
    component: () => import('../views/SongDetailView.vue'),
  },
  {
    path: '/albums',
    name: 'albums',
    component: () => import('../views/AlbumListView.vue'),
  },
  {
    path: '/albums/:id',
    name: 'album-detail',
    component: () => import('../views/AlbumDetailView.vue'),
    meta: {
      transition: 'album-disc',
    },
  },
  {
    path: '/movies',
    name: 'movies',
    component: () => import('../views/MovieListView.vue'),
  },
  {
    path: '/movies/:id',
    name: 'movie-detail',
    component: () => import('../views/MovieDetailView.vue'),
  },
  {
    path: '/books',
    name: 'books',
    component: () => import('../views/BookListView.vue'),
  },
  {
    path: '/books/:id',
    name: 'book-detail',
    component: () => import('../views/BookDetailView.vue'),
  },
  {
    path: '/awards',
    name: 'awards',
    component: () => import('../views/AwardListView.vue'),
  },
  {
    path: '/awards/:id',
    name: 'award-detail',
    component: () => import('../views/AwardDetailView.vue'),
  },
  {
    path: '/external-works',
    name: 'external-works',
    component: () => import('../views/ExternalWorkListView.vue'),
  },
  {
    path: '/external-works/:id',
    name: 'external-work-detail',
    component: () => import('../views/ExternalWorkDetailView.vue'),
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: {
      guestOnly: true,
    },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('../views/RegisterView.vue'),
    meta: {
      guestOnly: true,
    },
  },
  {
    path: '/profile',
    name: 'profile',
    component: () => import('../views/ProfileView.vue'),
    meta: {
      requiresAuth: true,
    },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    }

    // 旧页面离场时先不要跳顶，否则首页会在淡出前闪回第一屏。
    // 新页面真正挂载前再由 App.vue 设置滚动位置。
    return false
  },
})

router.afterEach((to, from) => {
  finishRouteCurtain()
  if (to.name === 'home' && from.name && from.name !== 'home') {
    window.__jayReturnToHomeJourney = true
  }
})

router.beforeEach(async (to, from) => {
  startRouteCurtain(to, from)
  const hasToken = Boolean(localStorage.getItem('jay_foryou_token'))

  if (to.meta.requiresAuth && !hasToken) {
    return {
      name: 'login',
      query: {
        redirect: to.fullPath,
      },
    }
  }

  if (to.meta.guestOnly && hasToken) {
    return {
      name: 'profile',
    }
  }

  await preloadRouteContent(to)
  return true
})

export default router
