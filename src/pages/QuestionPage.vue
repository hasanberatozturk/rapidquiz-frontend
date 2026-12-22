<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api'
import type { AnswerResult } from '@/api/types'
import ChoiceButton, { type ChoiceState } from '@/components/ChoiceButton.vue'
import MessagePanel from '@/components/MessagePanel.vue'
import TimerBar from '@/components/TimerBar.vue'
import { formatPoints } from '@/lib/format'
import { play } from '@/lib/sound'
import { GAME_LOST } from '@/router/guard'
import { isGameGone, useGameStore } from '@/stores/game'

const FEEDBACK_MS = 800

const router = useRouter()
const address = useRoute().params.position as string
const store = useGameStore()

// Snapshots: this page shows one question, even while the store moves on.
const served = store.current
const gameId = store.game?.gameId ?? ''
const total = store.game?.totalQuestions ?? 20

const locked = ref(false)
const chosen = ref<number | null>(null)
const result = ref<AnswerResult | null>(null)
const failed = ref(served === null)
const retrying = ref(false)
const heading = ref<HTMLElement | null>(null)
let feedbackTimer: ReturnType<typeof setTimeout> | undefined

const verdict = computed(() => {
  if (!result.value) return ''
  if (result.value.is_correct) return `Doğru, +${result.value.points}`
  return result.value.timed_out || chosen.value === null ? 'Süre doldu' : 'Yanlış'
})

function stateOf(id: number): ChoiceState {
  if (!result.value) return chosen.value === id ? 'pending' : 'idle'
  if (id === result.value.correct_choice_id) return 'correct'
  return id === chosen.value ? 'wrong' : 'dimmed'
}

function fail(error: unknown) {
  if (isGameGone(error)) {
    store.clear(GAME_LOST)
    void router.replace({ name: 'home' })
    return
  }
  store.current = null
  failed.value = true
}

/** Loads whatever the server says is next and goes there. */
async function advance() {
  try {
    if (!store.game?.finished) await store.loadCurrent()
    if (store.game?.finished) {
      await router.replace({ name: 'result', params: { gameId } })
    } else {
      const position = store.current!.position
      // Same address: the router would do nothing, so remount the page instead.
      if (String(position) === address) store.reloads++
      else await router.replace({ name: 'question', params: { gameId, position } })
    }
  } catch (error) {
    fail(error)
  }
}

async function choose(id: number | null) {
  if (locked.value || failed.value) return
  locked.value = true
  chosen.value = id
  try {
    result.value = await store.answer(id)
  } catch (error) {
    // 409: the server already closed this question; follow it to the next one.
    if (error instanceof ApiError && error.status === 409) await advance()
    else fail(error)
    return
  }
  play(result.value.is_correct ? 'correct' : 'wrong')
  feedbackTimer = setTimeout(advance, FEEDBACK_MS)
}

async function retry() {
  retrying.value = true
  await advance()
  retrying.value = false
}

function onKey(event: KeyboardEvent) {
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return
  const choice = served?.question.choices.find((c) => String(c.id) === event.key)
  if (choice) void choose(choice.id)
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  heading.value?.focus({ preventScroll: true })
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  clearTimeout(feedbackTimer)
})
</script>

<template>
  <main class="mx-auto flex min-h-dvh w-full max-w-160 flex-col px-5 pt-5 pb-6">
    <MessagePanel
      v-if="failed"
      title="Bağlantı sorunu"
      message="Sunucuya ulaşamadık. Oyunun kaldığı yerden devam eder, ama açık olan sorunun süresi işlemeyi sürdürür."
    >
      <button type="button" class="btn btn-primary" :disabled="retrying" @click="retry">
        Tekrar dene
      </button>
      <RouterLink class="btn btn-quiet" :to="{ name: 'home' }">Ana sayfa</RouterLink>
    </MessagePanel>

    <template v-else-if="served">
      <TimerBar
        :deadline="served.deadline"
        :limit-ms="served.timeLimitMs"
        :stopped="locked"
        @expire="choose(null)"
      />
      <div class="mt-3 flex items-baseline justify-between gap-4 text-muted tabular-nums">
        <span
          ><span class="sr-only">Soru </span
          ><b class="font-display text-lg text-text">{{ served.position + 1 }}</b
          >/{{ total }}</span
        >
        <span v-if="store.game && store.game.streak >= 2" class="font-semibold text-accent"
          >{{ store.game.streak }} doğru üst üste</span
        >
        <span
          ><b class="font-display text-lg text-text">{{ formatPoints(store.game?.score ?? 0) }}</b>
          puan</span
        >
      </div>

      <div class="flex flex-1 flex-col justify-center py-6">
        <h1
          ref="heading"
          tabindex="-1"
          class="text-2xl leading-snug font-bold wrap-anywhere sm:text-3xl sm:leading-snug"
        >
          {{ served.question.text }}
        </h1>
        <pre
          v-if="served.question.code_snippet"
          class="mt-4 overflow-x-auto rounded-lg bg-surface px-4 py-3 font-mono text-sm leading-relaxed whitespace-pre-wrap sm:text-base"
        ><code>{{ served.question.code_snippet }}</code></pre>
      </div>

      <p
        role="status"
        class="mb-3 h-7 font-display text-lg font-bold"
        :class="result?.is_correct ? 'text-success' : 'text-danger'"
      >
        {{ verdict }}
      </p>
      <div class="grid gap-3">
        <ChoiceButton
          v-for="choice in served.question.choices"
          :key="choice.id"
          :number="choice.id"
          :text="choice.text"
          :state="stateOf(choice.id)"
          :disabled="locked"
          @choose="choose(choice.id)"
        />
      </div>
    </template>
  </main>
</template>
