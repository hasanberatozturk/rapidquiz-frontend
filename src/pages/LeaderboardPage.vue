<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { api, ApiError } from '@/api'
import type { LeaderboardEntry } from '@/api/types'
import LeaderboardTable from '@/components/LeaderboardTable.vue'
import MessagePanel from '@/components/MessagePanel.vue'
import PageShell from '@/components/PageShell.vue'
import { prefersReducedMotion } from '@/lib/format'
import { useCategoriesStore } from '@/stores/categories'
import { useGameStore } from '@/stores/game'

const slug = useRoute().params.category as string
const categories = useCategoriesStore()
const store = useGameStore()

const entries = ref<LeaderboardEntry[] | null>(null)
const error = ref<string | null>(null)
const notFound = ref(false)
const mine = computed(() => (store.submission?.category === slug ? store.submission : null))

async function celebrate() {
  if (!mine.value || mine.value.rank > 3 || mine.value.celebrated || prefersReducedMotion()) return
  store.markCelebrated()
  const { default: confetti } = await import('canvas-confetti')
  void confetti({
    particleCount: 120,
    spread: 80,
    origin: { y: 0.35 },
    colors: ['#8b5cf6', '#ff3d81', '#22d3ee', '#a3e635', '#facc15'],
    disableForReducedMotion: true,
  })
}

async function load() {
  error.value = null
  try {
    const [board] = await Promise.all([
      api.leaderboard(slug, mine.value !== null),
      categories.load(),
    ])
    entries.value = board.results
    void celebrate()
  } catch (e) {
    notFound.value = e instanceof ApiError && e.status === 404
    error.value = (e as Error).message
  }
}
onMounted(load)
</script>

<template>
  <PageShell>
    <h1 class="text-4xl font-bold">Skor tablosu</h1>
    <nav v-if="categories.list.length" class="mt-5 flex flex-wrap gap-2" aria-label="Kategoriler">
      <RouterLink
        v-for="category in categories.list"
        :key="category.slug"
        :to="{ name: 'leaderboard', params: { category: category.slug } }"
        replace
        :style="{ '--cat': category.color }"
        class="tab flex min-h-11 items-center rounded-lg border-2 border-line px-3 text-sm font-semibold hover:border-(--cat)"
        >{{ category.name }}</RouterLink
      >
    </nav>

    <MessagePanel
      v-if="error"
      :title="notFound ? 'Böyle bir kategori yok' : 'Skor tablosu yüklenemedi'"
      :message="notFound ? undefined : error"
    >
      <button v-if="!notFound" type="button" class="btn btn-primary" @click="load">
        Tekrar dene
      </button>
      <RouterLink class="btn btn-quiet" :to="{ name: 'home' }">Ana sayfa</RouterLink>
    </MessagePanel>

    <template v-else>
      <div class="mt-6 min-h-60">
        <p v-if="!entries" role="status" class="text-muted">Skorlar yükleniyor</p>
        <template v-else>
          <p v-if="!entries.length && !mine" class="text-lg text-muted">
            Bu kategoride henüz skor yok. İlk sırayı sen alabilirsin.
          </p>
          <LeaderboardTable v-else :entries="entries" :mine="mine" />
        </template>
      </div>
      <div class="mt-8 flex flex-col gap-3 sm:flex-row">
        <RouterLink
          class="btn btn-primary flex-1"
          :to="{ name: 'ready', params: { category: slug } }"
          >{{ mine ? 'Tekrar oyna' : 'Bu kategoride oyna' }}</RouterLink
        >
        <RouterLink class="btn btn-quiet flex-1" :to="{ name: 'home' }">Başka kategori</RouterLink>
      </div>
    </template>
  </PageShell>
</template>

<style scoped>
.tab.router-link-exact-active {
  border-color: var(--cat);
  background: var(--surface-2);
}
</style>
