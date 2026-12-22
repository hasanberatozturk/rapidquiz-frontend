<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError } from '@/api'
import type { GameResult } from '@/api/types'
import MessagePanel from '@/components/MessagePanel.vue'
import PageShell from '@/components/PageShell.vue'
import { formatPoints, formatSeconds, prefersReducedMotion } from '@/lib/format'
import { nicknameError } from '@/lib/nickname'
import { GAME_LOST } from '@/router/guard'
import { isGameGone, useGameStore } from '@/stores/game'

const COUNT_UP_MS = 900

const router = useRouter()
const store = useGameStore()

const result = ref<GameResult | null>(null)
const shown = ref(0)
const loadError = ref<string | null>(null)
const nickname = ref('')
const formError = ref<string | null>(null)
const saving = ref(false)
let frame = 0

function handleGone(error: unknown): boolean {
  if (!isGameGone(error)) return false
  store.clear(GAME_LOST)
  void router.replace({ name: 'home' })
  return true
}

function countUp(target: number) {
  if (prefersReducedMotion()) {
    shown.value = target
    return
  }
  const start = performance.now()
  const step = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / COUNT_UP_MS))
    shown.value = Math.round(target * (1 - (1 - t) ** 3))
    if (t < 1) frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
}

async function load() {
  loadError.value = null
  try {
    result.value = await store.loadResult()
    countUp(result.value.total_score)
  } catch (error) {
    if (!handleGone(error)) loadError.value = (error as Error).message
  }
}

async function save() {
  if (saving.value || !result.value) return
  formError.value = nicknameError(nickname.value)
  if (formError.value) return
  saving.value = true
  const { category } = result.value
  try {
    await store.submit(nickname.value)
    await router.replace({ name: 'leaderboard', params: { category } })
  } catch (error) {
    if (handleGone(error)) return
    formError.value = (error as Error).message
    if (error instanceof ApiError && error.code === 'score_rejected') await load()
  } finally {
    saving.value = false
  }
}

onMounted(load)
onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>

<template>
  <PageShell>
    <MessagePanel v-if="loadError" title="Sonuç yüklenemedi" :message="loadError">
      <button type="button" class="btn btn-primary" @click="load">Tekrar dene</button>
    </MessagePanel>

    <div v-else-if="result" class="my-auto py-6">
      <h1 class="text-2xl font-bold">Oyun bitti</h1>
      <p class="mt-4 font-display leading-none font-bold">
        <span class="sr-only">{{ formatPoints(result.total_score) }} puan</span>
        <span class="text-7xl tabular-nums sm:text-8xl" aria-hidden="true">{{
          formatPoints(shown)
        }}</span>
        <span class="ml-3 text-2xl text-muted" aria-hidden="true">puan</span>
      </p>
      <dl class="mt-8 grid grid-cols-2 gap-x-6 border-t-2 border-line pt-5">
        <div>
          <dt class="text-muted">Doğru cevap</dt>
          <dd class="mt-1 font-display text-2xl font-bold tabular-nums">
            {{ result.correct_count }}/{{ result.total_questions }}
          </dd>
        </div>
        <div>
          <dt class="text-muted">Ortalama süre</dt>
          <dd class="mt-1 font-display text-2xl font-bold tabular-nums">
            {{ formatSeconds(result.avg_time_ms) }}
          </dd>
        </div>
      </dl>

      <form v-if="result.can_submit" class="mt-10" novalidate @submit.prevent="save">
        <label for="nickname" class="font-display text-lg font-bold">Takma adın</label>
        <p id="nickname-help" class="mt-1 text-muted">Skor tablosunda bu ad görünür.</p>
        <input
          id="nickname"
          v-model="nickname"
          type="text"
          maxlength="15"
          autocomplete="nickname"
          autocapitalize="off"
          spellcheck="false"
          enterkeyhint="done"
          class="mt-3 h-14 w-full rounded-xl border-2 border-line bg-surface px-4 text-lg font-semibold"
          :class="{ 'border-danger': formError }"
          :aria-invalid="formError ? 'true' : undefined"
          aria-describedby="nickname-help nickname-error"
        />
        <p id="nickname-error" role="alert" class="mt-2 min-h-6 text-danger">{{ formError }}</p>
        <button type="submit" class="btn btn-primary mt-2 w-full" :disabled="saving">
          {{ saving ? 'Kaydediliyor' : 'Kaydet' }}
        </button>
      </form>
      <p v-else class="mt-10 rounded-lg bg-surface-2 px-4 py-3">
        {{
          result.nickname
            ? `Bu skor ${result.nickname} adıyla kaydedildi.`
            : 'Cevaplar olağan dışı hızlı geldiği için bu skor tabloya yazılamıyor.'
        }}
      </p>

      <nav class="mt-6 flex flex-wrap gap-x-6" aria-label="Sonraki adım">
        <RouterLink
          class="link py-3"
          :to="{ name: 'ready', params: { category: result.category } }"
          >{{ result.can_submit ? 'Kaydetmeden tekrar oyna' : 'Tekrar oyna' }}</RouterLink
        >
        <RouterLink class="link py-3" :to="{ name: 'home' }">Başka kategori</RouterLink>
      </nav>
    </div>

    <p v-else role="status" class="my-auto text-muted">Sonuç hesaplanıyor</p>
  </PageShell>
</template>
