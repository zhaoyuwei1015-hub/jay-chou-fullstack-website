<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'

import SiteShell from '../components/SiteShell.vue'
import VariableProximity from '../components/home/VariableProximity.vue'
import { getApiErrorMessage } from '../api/http'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()
const loadError = ref('')

const displayName = computed(() =>
  authStore.user?.nickname || authStore.user?.username || '星球旅人',
)
const avatarLetter = computed(() => displayName.value.slice(0, 1).toUpperCase())
const joinedAt = computed(() => {
  const value = authStore.user?.createdAt
  if (!value) return '刚刚抵达'
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(value))
})

const journeyItems = [
  { title: '歌曲', caption: '沿着旋律，重新听见那些熟悉的瞬间', to: '/songs', number: '01' },
  { title: '专辑', caption: '从一张唱片开始，读完整的创作年代', to: '/albums', number: '02' },
  { title: '电影', caption: '镜头继续，音乐没有在片尾停下', to: '/movies', number: '03' },
  { title: '书籍', caption: '纸页之间，故事换一种速度展开', to: '/books', number: '04' },
  { title: '奖项', caption: '荣誉留在唱片上，也留在时间里', to: '/awards', number: '05' },
  { title: '合作创作', caption: '写给别人的歌，也带着他的坐标', to: '/external-works', number: '06' },
]

onMounted(async () => {
  try {
    await authStore.fetchCurrentUser()
  } catch (error) {
    loadError.value = getApiErrorMessage(error, '登录状态已失效')
    ElMessage.warning('登录状态已失效，请重新登录')
    router.replace({ name: 'login', query: { redirect: '/profile' } })
  }
})

function handleLogout() {
  authStore.logout()
  ElMessage.success('已安全退出')
  router.replace('/login')
}
</script>

<template>
  <SiteShell content-class="profile-archive-content">
    <section class="profile-archive">
      <div v-if="authStore.loading && !authStore.user" class="profile-archive__loading">
        正在校准你的星球坐标…
      </div>

      <template v-else-if="authStore.user">
        <header class="profile-archive__hero">
          <div class="profile-archive__identity">
            <div class="profile-archive__avatar">
              <img
                v-if="authStore.user.avatarUrl"
                :src="authStore.user.avatarUrl"
                :alt="`${displayName}的头像`"
              />
              <span v-else>{{ avatarLetter }}</span>
              <i title="在线"></i>
            </div>
            <div class="profile-archive__copy">
              <p class="profile-archive__eyebrow">TRAVELER PROFILE / 我的档案</p>
              <h1 aria-label="我的星球">
                <VariableProximity
                  label="我的星球"
                  :radius="170"
                  :scale="1.055"
                  :lift="0.03"
                  idle-wave
                  aria-hidden="true"
                />
              </h1>
              <p class="profile-archive__welcome">
                欢迎回来，{{ displayName }}。你收藏的旋律，都从这里继续出发。
              </p>
            </div>
          </div>

          <div class="profile-archive__actions">
            <span>{{ authStore.user.role === 'ADMIN' ? '星球管理员' : '星球旅人' }}</span>
            <button type="button" @click="handleLogout">退出登录</button>
          </div>
        </header>

        <p v-if="loadError" class="profile-archive__error" role="alert">{{ loadError }}</p>

        <dl class="profile-archive__facts">
          <div>
            <dt>用户名</dt>
            <dd>@{{ authStore.user.username }}</dd>
          </div>
          <div>
            <dt>加入时间</dt>
            <dd>{{ joinedAt }}</dd>
          </div>
          <div>
            <dt>当前身份</dt>
            <dd>{{ authStore.user.role === 'ADMIN' ? '管理员' : '旅人' }}</dd>
          </div>
          <div>
            <dt>登录状态</dt>
            <dd>坐标已确认</dd>
          </div>
        </dl>

        <section class="profile-archive__journey">
          <header>
            <p>JOURNEY / 旅程继续</p>
            <h2>从一间录音室，<br />走向一整个作品宇宙。</h2>
          </header>

          <div class="profile-archive__routes">
            <RouterLink
              v-for="item in journeyItems"
              :key="item.to"
              :to="item.to"
              class="profile-route"
            >
              <span>{{ item.number }}</span>
              <strong>{{ item.title }}</strong>
              <p>{{ item.caption }}</p>
              <i aria-hidden="true">↗</i>
            </RouterLink>
          </div>
        </section>
      </template>
    </section>
  </SiteShell>
</template>

<style scoped>
.profile-archive {
  width: 100%;
  min-height: 100svh;
  margin: 0 auto;
  padding: 142px max(28px, calc((100% - 1180px) / 2)) 110px;
  background: #f5f5f7;
  color: #1d1d1f;
}

.profile-archive__loading {
  display: grid;
  min-height: 55svh;
  place-items: center;
  color: #77777c;
  font-size: 12px;
}

.profile-archive__hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 40px;
  padding-bottom: 34px;
  border-bottom: 1px solid rgba(29, 29, 31, 0.2);
}

.profile-archive__identity {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: end;
  gap: 28px;
}

.profile-archive__avatar {
  position: relative;
  display: grid;
  width: 92px;
  height: 92px;
  overflow: hidden;
  border-radius: 50%;
  background: #18181a;
  box-shadow: 0 0 0 1px rgba(29, 29, 31, 0.1), 0 16px 34px -20px rgba(0, 0, 0, 0.5);
  color: #fff;
  font: 400 36px/1 "Smiley Sans", sans-serif;
  place-items: center;
}

.profile-archive__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-archive__avatar i {
  position: absolute;
  right: 7px;
  bottom: 7px;
  width: 11px;
  height: 11px;
  border: 2px solid #f5f5f7;
  border-radius: 50%;
  background: #28a66a;
}

.profile-archive__eyebrow,
.profile-archive__journey header > p {
  margin: 0;
  color: #77777c;
  font: 600 9px/1.4 Arial, sans-serif;
  letter-spacing: 0.16em;
}

.profile-archive h1 {
  margin: 10px 0 8px;
  font: 400 clamp(54px, 7.5vw, 108px)/0.86 "Smiley Sans", "Microsoft YaHei", sans-serif;
  letter-spacing: -0.06em;
}

.profile-archive__welcome {
  max-width: 560px;
  margin: 0;
  color: #6e6e73;
  font: 14px/1.7 "Microsoft YaHei", sans-serif;
}

.profile-archive__actions {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 4px;
}

.profile-archive__actions span {
  padding: 7px 11px;
  border: 1px solid rgba(29, 29, 31, 0.14);
  border-radius: 999px;
  color: #6e6e73;
  font-size: 10px;
}

.profile-archive__actions button {
  min-height: 34px;
  padding: 0 14px;
  border: 1px solid #1d1d1f;
  border-radius: 999px;
  background: transparent;
  color: #1d1d1f;
  font-size: 10px;
  cursor: pointer;
  transition: background-color 180ms ease, color 180ms ease;
}

.profile-archive__actions button:hover,
.profile-archive__actions button:focus-visible {
  background: #1d1d1f;
  color: #fff;
  outline: none;
}

.profile-archive__error {
  color: #9d3128;
  font-size: 12px;
}

.profile-archive__facts {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 0;
  border-bottom: 1px solid rgba(29, 29, 31, 0.13);
}

.profile-archive__facts > div {
  padding: 22px 18px 24px 0;
}

.profile-archive__facts > div + div {
  padding-left: 22px;
  border-left: 1px solid rgba(29, 29, 31, 0.1);
}

.profile-archive__facts dt {
  color: #77777c;
  font-size: 9px;
}

.profile-archive__facts dd {
  margin: 8px 0 0;
  font-size: 17px;
  letter-spacing: -0.025em;
}

.profile-archive__journey {
  padding-top: 72px;
}

.profile-archive__journey header {
  display: grid;
  grid-template-columns: 0.55fr 1.45fr;
  align-items: end;
  gap: 40px;
  padding-bottom: 24px;
  border-bottom: 1px solid rgba(29, 29, 31, 0.2);
}

.profile-archive__journey h2 {
  max-width: 760px;
  margin: 0;
  font: 400 clamp(34px, 4.5vw, 62px)/1.02 "Smiley Sans", "Microsoft YaHei", sans-serif;
  letter-spacing: -0.045em;
}

.profile-archive__routes {
  border-bottom: 1px solid rgba(29, 29, 31, 0.12);
}

.profile-route {
  display: grid;
  min-height: 84px;
  grid-template-columns: 52px minmax(130px, 0.5fr) minmax(0, 1fr) 24px;
  align-items: center;
  gap: 18px;
  border-bottom: 1px solid rgba(29, 29, 31, 0.12);
  color: inherit;
  text-decoration: none;
  transition: padding 220ms ease, background-color 220ms ease;
}

.profile-route:last-child {
  border-bottom: 0;
}

.profile-route:hover,
.profile-route:focus-visible {
  padding-inline: 14px;
  background: #fff;
  outline: none;
}

.profile-route > span {
  color: #88888d;
  font: 500 10px/1 Arial, sans-serif;
  font-variant-numeric: tabular-nums;
}

.profile-route strong {
  font: 400 clamp(22px, 2.4vw, 32px)/1 "Smiley Sans", "Microsoft YaHei", sans-serif;
}

.profile-route p {
  margin: 0;
  color: #77777c;
  font-size: 12px;
}

.profile-route i {
  justify-self: end;
  opacity: 0;
  transform: translate(-5px, 5px);
  transition: opacity 180ms ease, transform 180ms ease;
}

.profile-route:hover i,
.profile-route:focus-visible i {
  opacity: 1;
  transform: none;
}

@media (max-width: 800px) {
  .profile-archive {
    padding: 110px 20px 72px;
  }

  .profile-archive__hero,
  .profile-archive__identity {
    align-items: start;
    grid-template-columns: 1fr;
  }

  .profile-archive__hero {
    flex-direction: column;
  }

  .profile-archive__avatar {
    width: 70px;
    height: 70px;
    font-size: 28px;
  }

  .profile-archive__facts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .profile-archive__facts > div:nth-child(3) {
    border-left: 0;
  }

  .profile-archive__journey header {
    grid-template-columns: 1fr;
    gap: 14px;
  }

  .profile-route {
    grid-template-columns: 30px minmax(0, 1fr) 20px;
    padding: 16px 0;
  }

  .profile-route p {
    display: none;
  }

  .profile-route i {
    opacity: 1;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .profile-archive *,
  .profile-archive *::before,
  .profile-archive *::after {
    animation: none !important;
    transition: none !important;
  }
}
</style>
