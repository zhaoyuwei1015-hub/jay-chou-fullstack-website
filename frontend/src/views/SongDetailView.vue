<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import ContentState from '../components/ContentState.vue'
import SiteShell from '../components/SiteShell.vue'
import { getAlbum } from '../api/albums'
import { getApiErrorMessage } from '../api/http'
import { getSong } from '../api/songs'
import { getAlbumCoverUrl } from '../utils/albumCovers'

const route = useRoute()
const song = ref(null)
const album = ref(null)
const loading = ref(false)
const loadError = ref('')

const albumTitle = computed(() => {
  return album.value?.title || (song.value?.albumId ? `专辑 #${song.value.albumId}` : '专辑信息待补充')
})

const albumYear = computed(() => {
  return album.value?.releaseDate ? String(album.value.releaseDate).slice(0, 4) : '年份待补'
})

const artworkUrl = computed(() => getAlbumCoverUrl(album.value))
const artworkStyle = computed(() => ({
  '--album-cover': artworkUrl.value ? `url("${artworkUrl.value}")` : 'none',
}))

const formattedDuration = computed(() => {
  const seconds = song.value?.durationSeconds

  if (!seconds) {
    return '时长待补'
  }

  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
})

const archiveNumber = computed(() => String(song.value?.id || 0).padStart(3, '0'))

watch(
  () => route.params.id,
  loadSongDetail,
  { immediate: true },
)

async function loadSongDetail() {
  loading.value = true
  loadError.value = ''
  song.value = null
  album.value = null

  try {
    const { data } = await getSong(route.params.id)
    song.value = data.data

    if (song.value.albumId) {
      try {
        const albumResult = await getAlbum(song.value.albumId)
        album.value = albumResult.data.data
      } catch {
        // 专辑信息是详情页的补充内容，读取失败时保留歌曲本身可浏览。
        album.value = null
      }
    }
  } catch (error) {
    loadError.value = getApiErrorMessage(error, '歌曲详情加载失败')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <SiteShell tone="archive">
    <div class="song-record">
      <ContentState
        :loading="loading"
        :error="loadError"
        :empty="!loading && !loadError && !song"
        loading-text="正在翻出这张曲目档案…"
        empty-title="没有找到这首歌"
        @retry="loadSongDetail"
      >
        <template v-if="song">
          <RouterLink class="song-record__back" :to="{ name: 'songs' }">
            ← 返回歌曲档案
          </RouterLink>

          <article class="song-record__hero">
            <div class="song-record__artwork" :style="artworkStyle" aria-label="专辑封面与唱片">
              <div class="song-record__sleeve">
                <img v-if="artworkUrl" :src="artworkUrl" :alt="`${albumTitle}专辑封面`" />
                <div v-else class="song-record__cover-fallback" aria-hidden="true">
                  <span>JAY</span>
                  <small>星球曲目档案</small>
                </div>
              </div>
              <div class="song-record__disc" aria-hidden="true">
                <i></i>
              </div>
              <span class="song-record__edition">{{ albumYear }} · 星球收录</span>
            </div>

            <div class="song-record__copy">
              <div class="song-record__meta">
                <span>曲目档案</span>
                <span>NO. {{ archiveNumber }}</span>
              </div>

              <h1>{{ song.title }}</h1>

              <RouterLink
                v-if="song.albumId"
                class="song-record__album"
                :to="{ name: 'album-detail', params: { id: song.albumId } }"
              >
                《{{ albumTitle }}》
              </RouterLink>
              <p v-else class="song-record__album">{{ albumTitle }}</p>

              <dl class="song-record__facts">
                <div>
                  <dt>曲长</dt>
                  <dd>{{ formattedDuration }}</dd>
                </div>
                <div>
                  <dt>发行</dt>
                  <dd>{{ albumYear }}</dd>
                </div>
                <div>
                  <dt>状态</dt>
                  <dd>已收录</dd>
                </div>
              </dl>

              <RouterLink
                v-if="song.albumId"
                class="song-record__album-action"
                :to="{ name: 'songs', query: { albumId: song.albumId } }"
              >
                浏览这张唱片的全部曲目
                <span aria-hidden="true">↗</span>
              </RouterLink>
            </div>
          </article>

          <section class="song-record__notes" aria-labelledby="song-notes-title">
            <div class="song-record__notes-index" aria-hidden="true">
              <span>ARCHIVE</span>
              <strong>{{ archiveNumber }}</strong>
            </div>

            <div class="song-record__notes-copy">
              <p>曲目说明</p>
              <h2 id="song-notes-title">
                这首歌已经收进星球，<br />
                更完整的页面正在整理。
              </h2>
              <p class="song-record__notes-body">
                歌曲名称、专辑、发行年份和时长来自现有曲目档案。歌词、创作故事、
                收藏和评论会在后续阶段接入，不在这里临时拼凑内容。
              </p>

              <div class="song-record__links">
                <RouterLink
                  v-if="song.albumId"
                  :to="{ name: 'album-detail', params: { id: song.albumId } }"
                >
                  查看所属专辑
                </RouterLink>
                <RouterLink :to="{ name: 'songs' }">返回全部歌曲</RouterLink>
              </div>
            </div>
          </section>
        </template>
      </ContentState>
    </div>
  </SiteShell>
</template>

<style scoped>
.song-record {
  --record-ink: #111214;
  --record-paper: #e9e3d5;
  --record-blue: #2854df;
  --record-yellow: #f0d343;
  --record-red: #c84535;
  --record-muted: #706f68;
  --record-line: rgba(17, 18, 20, 0.2);
  position: relative;
  padding: 48px 0 92px;
  color: var(--record-ink);
}

.song-record::before {
  position: absolute;
  top: 0;
  right: 7%;
  width: 1px;
  height: 100%;
  background: rgba(17, 18, 20, 0.09);
  content: "";
  pointer-events: none;
}

.song-record__back {
  display: inline-flex;
  min-height: 36px;
  align-items: center;
  margin-bottom: 22px;
  padding: 0 16px;
  border: 1px solid rgba(40, 84, 223, 0.35);
  border-radius: 999px;
  background: rgba(40, 84, 223, 0.06);
  color: var(--record-blue);
  font-size: 11px;
  transition: background 180ms ease, transform 180ms ease;
}

.song-record__back:hover {
  background: rgba(40, 84, 223, 0.12);
  transform: translateY(-1px);
}

.song-record__hero {
  display: grid;
  grid-template-columns: minmax(340px, 0.88fr) minmax(0, 1.12fr);
  gap: clamp(50px, 8vw, 112px);
  align-items: center;
  min-height: 570px;
  padding: 42px 0 58px;
  border-top: 2px solid var(--record-ink);
  border-bottom: 1px solid var(--record-ink);
}

.song-record__artwork {
  position: relative;
  width: min(100%, 450px);
  min-height: 420px;
  justify-self: center;
}

.song-record__artwork::before {
  position: absolute;
  top: 20px;
  right: -14px;
  width: 270px;
  height: 270px;
  border-radius: 50%;
  background: var(--record-yellow);
  content: "";
}

.song-record__sleeve {
  position: relative;
  z-index: 2;
  width: min(345px, 82%);
  aspect-ratio: 1;
  overflow: hidden;
  border: 1px solid var(--record-ink);
  background:
    linear-gradient(rgba(17, 18, 20, 0.08), rgba(17, 18, 20, 0.08)),
    var(--album-cover),
    #dfd7c5;
  box-shadow: 17px 19px 0 var(--record-ink);
}

.song-record__sleeve::after {
  position: absolute;
  inset: -24px;
  z-index: -1;
  background: var(--album-cover) center / cover no-repeat;
  content: "";
  filter: blur(22px);
  opacity: 0.5;
}

.song-record__sleeve img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.song-record__cover-fallback {
  display: grid;
  height: 100%;
  place-items: center;
  align-content: center;
  background:
    repeating-radial-gradient(circle at 50% 50%, transparent 0 16px, rgba(233, 227, 213, 0.08) 17px 18px),
    var(--record-blue);
  color: var(--record-paper);
}

.song-record__cover-fallback span {
  font-family: Georgia, serif;
  font-size: 76px;
  letter-spacing: -0.06em;
}

.song-record__cover-fallback small {
  margin-top: 9px;
  font-size: 9px;
  letter-spacing: 0.14em;
}

.song-record__disc {
  position: absolute;
  right: 0;
  bottom: 26px;
  display: grid;
  width: 260px;
  height: 260px;
  place-items: center;
  border-radius: 50%;
  background:
    radial-gradient(circle, var(--record-yellow) 0 15%, var(--record-ink) 16% 18%, transparent 19%),
    repeating-radial-gradient(circle, transparent 0 7px, rgba(255, 255, 255, 0.07) 8px 9px),
    #08090c;
  box-shadow: 19px 23px 42px rgba(17, 18, 20, 0.28);
  animation: song-record-spin 32s linear infinite;
}

.song-record__disc i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--record-paper);
}

.song-record__edition {
  position: absolute;
  bottom: 0;
  left: 0;
  z-index: 3;
  padding: 9px 13px;
  background: var(--record-blue);
  color: var(--record-paper);
  font-size: 9px;
  letter-spacing: 0.05em;
  transform: rotate(-1.5deg);
}

.song-record__copy {
  position: relative;
  z-index: 1;
}

.song-record__meta {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 15px;
  border-bottom: 1px solid var(--record-line);
  color: var(--record-blue);
  font-size: 10px;
  font-weight: 600;
}

.song-record h1 {
  margin: 28px 0 17px;
  font-family: "STKaiti", "KaiTi", "Songti SC", serif;
  font-size: clamp(63px, 9vw, 116px);
  font-weight: 400;
  line-height: 0.98;
  letter-spacing: -0.06em;
  text-wrap: balance;
}

.song-record__album {
  display: inline-block;
  color: var(--record-muted);
  font-family: "STKaiti", "KaiTi", "Songti SC", serif;
  font-size: 22px;
}

.song-record__album:hover {
  color: var(--record-blue);
}

.song-record__facts {
  display: flex;
  gap: 0;
  margin: 42px 0 32px;
}

.song-record__facts div {
  min-width: 110px;
  padding: 0 24px;
  border-left: 1px solid var(--record-line);
}

.song-record__facts div:first-child {
  padding-left: 0;
  border-left: 0;
}

.song-record__facts dt {
  color: var(--record-muted);
  font-size: 9px;
}

.song-record__facts dd {
  margin: 7px 0 0;
  font-family: Georgia, "Songti SC", serif;
  font-size: 20px;
}

.song-record__album-action {
  display: inline-flex;
  align-items: center;
  gap: 13px;
  min-height: 42px;
  padding: 0 18px;
  border-radius: 999px;
  background: var(--record-ink);
  color: var(--record-paper);
  font-size: 10px;
  transition: background 180ms ease, transform 180ms ease;
}

.song-record__album-action:hover {
  background: var(--record-blue);
  transform: translateY(-2px);
}

.song-record__album-action span {
  color: var(--record-yellow);
  font-size: 14px;
}

.song-record__notes {
  display: grid;
  grid-template-columns: 210px minmax(0, 1fr);
  gap: 54px;
  margin-top: 56px;
  padding: 34px 0 0;
  border-top: 1px solid var(--record-ink);
}

.song-record__notes-index {
  display: grid;
  align-content: start;
  gap: 5px;
  color: var(--record-red);
}

.song-record__notes-index span {
  font-size: 9px;
  letter-spacing: 0.12em;
}

.song-record__notes-index strong {
  font-family: Georgia, serif;
  font-size: 67px;
  font-weight: 400;
  line-height: 1;
}

.song-record__notes-copy {
  max-width: 760px;
}

.song-record__notes-copy > p:first-child {
  margin: 0;
  color: var(--record-blue);
  font-size: 10px;
  font-weight: 600;
}

.song-record__notes h2 {
  margin: 14px 0 20px;
  font-family: "STKaiti", "KaiTi", "Songti SC", serif;
  font-size: clamp(31px, 4vw, 48px);
  font-weight: 400;
  line-height: 1.32;
}

.song-record__notes-body {
  max-width: 650px;
  margin: 0;
  color: var(--record-muted);
  font-size: 13px;
  line-height: 1.95;
}

.song-record__links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 27px;
}

.song-record__links a {
  display: inline-flex;
  min-height: 37px;
  align-items: center;
  padding: 0 15px;
  border: 1px solid var(--record-ink);
  border-radius: 999px;
  color: var(--record-ink);
  font-size: 10px;
  transition: background 180ms ease, color 180ms ease;
}

.song-record__links a:hover {
  background: var(--record-ink);
  color: var(--record-paper);
}

.song-record :deep(.content-state) {
  min-height: 390px;
  border: 1px solid var(--record-ink);
  border-radius: 0;
  background: rgba(233, 227, 213, 0.72);
  color: var(--record-muted);
}

.song-record :deep(.content-state h2) {
  color: var(--record-ink);
  font-family: "STKaiti", "KaiTi", serif;
  font-size: 30px;
  font-weight: 400;
}

.song-record :deep(.content-state__icon) {
  border-color: var(--record-line);
  color: var(--record-blue);
}

@keyframes song-record-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 900px) {
  .song-record__hero {
    grid-template-columns: 1fr;
    gap: 42px;
    padding-top: 26px;
  }

  .song-record__artwork {
    width: min(100%, 500px);
    margin-right: 10px;
  }

  .song-record__copy {
    padding: 0 4px;
  }
}

@media (max-width: 720px) {
  .song-record {
    padding: 32px 0 68px;
  }

  .song-record::before {
    right: 16px;
  }

  .song-record__back {
    min-height: 34px;
    margin-bottom: 16px;
    padding: 0 13px;
    font-size: 10px;
  }

  .song-record__hero {
    gap: 34px;
    min-height: auto;
    padding: 24px 0 42px;
  }

  .song-record__artwork {
    min-height: 330px;
  }

  .song-record__artwork::before {
    top: 12px;
    right: -5px;
    width: 205px;
    height: 205px;
  }

  .song-record__sleeve {
    width: min(268px, 79%);
    box-shadow: 12px 14px 0 var(--record-ink);
  }

  .song-record__disc {
    right: -3px;
    bottom: 24px;
    width: 202px;
    height: 202px;
  }

  .song-record__edition {
    left: 2px;
    padding: 7px 10px;
    font-size: 8px;
  }

  .song-record__meta {
    padding-bottom: 12px;
  }

  .song-record h1 {
    margin: 20px 0 12px;
    font-size: clamp(54px, 17vw, 82px);
  }

  .song-record__album {
    font-size: 18px;
  }

  .song-record__facts {
    margin: 28px 0 25px;
  }

  .song-record__facts div {
    min-width: 0;
    flex: 1;
    padding: 0 14px;
  }

  .song-record__facts dd {
    font-size: 17px;
  }

  .song-record__notes {
    grid-template-columns: 1fr;
    gap: 20px;
    margin-top: 40px;
    padding-top: 27px;
  }

  .song-record__notes-index {
    display: flex;
    align-items: baseline;
    gap: 12px;
  }

  .song-record__notes-index strong {
    font-size: 38px;
  }

  .song-record__notes h2 {
    font-size: 31px;
  }

  .song-record__notes-body {
    font-size: 12px;
    line-height: 1.85;
  }
}

@media (prefers-reduced-motion: reduce) {
  .song-record__disc {
    animation: none;
  }
}
</style>
