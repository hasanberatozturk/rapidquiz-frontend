import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, ApiError } from '@/api'
import type { AnswerResult, Question, SubmitResult } from '@/api/types'
import { local, readJson, session, writeJson } from '@/lib/storage'

const GAME_KEY = 'rapidquiz.game'
const SUBMISSION_KEY = 'rapidquiz.submission'
const LAST_QUESTIONS_KEY = 'rapidquiz.lastQuestions'

/** What survives a page reload (docs §9: sessionStorage). */
export interface ActiveGame {
  gameId: string
  token: string
  category: string
  totalQuestions: number
  score: number
  streak: number
  finished: boolean
}

export interface ServedQuestion {
  position: number
  question: Question
  timeLimitMs: number
  /** performance.now() value at which the time is up. */
  deadline: number
}

export interface Submission extends SubmitResult {
  category: string
  /** Confetti already shown, so a reload does not repeat it. */
  celebrated: boolean
}

/** The game cannot go on: expired, or the server does not know it. */
export function isGameGone(error: unknown): boolean {
  return error instanceof ApiError && [401, 404, 410].includes(error.status)
}

export const useGameStore = defineStore('game', () => {
  const game = ref<ActiveGame | null>(readJson<ActiveGame>(session, GAME_KEY))
  const submission = ref<Submission | null>(readJson<Submission>(session, SUBMISSION_KEY))
  const current = ref<ServedQuestion | null>(null)
  /** Part of the page key: a bump remounts the question page at the same address. */
  const reloads = ref(0)
  /** One-off message shown on the home page after a game was lost. */
  const notice = ref<string | null>(null)

  const inProgress = computed(() => game.value !== null && !game.value.finished)

  function save(next: ActiveGame | null) {
    game.value = next
    writeJson(session, GAME_KEY, next)
  }

  function requireGame(): ActiveGame {
    if (!game.value) throw new ApiError(404, 'game_not_found', 'Oyun bulunamadı.')
    return game.value
  }

  async function start(category: string) {
    // Only this device knows the last game's questions; there are no accounts.
    const last = readJson<Record<string, number[]>>(local, LAST_QUESTIONS_KEY) ?? {}
    const started = await api.startGame(category, last[category] ?? [])
    writeJson(local, LAST_QUESTIONS_KEY, { ...last, [category]: started.question_ids })
    current.value = null
    notice.value = null
    submission.value = null
    writeJson(session, SUBMISSION_KEY, null)
    save({
      gameId: started.game_id,
      token: started.play_token,
      category,
      totalQuestions: started.total_questions,
      score: 0,
      streak: 0,
      finished: false,
    })
  }

  /** Asks for the current question; the server's timer starts on the first call. */
  async function loadCurrent() {
    const active = requireGame()
    const state = await api.current(active.gameId, active.token)
    if (state.finished) {
      current.value = null
      save({ ...active, finished: true })
      return
    }
    current.value = {
      position: state.position,
      question: state.question,
      timeLimitMs: state.time_limit_ms,
      deadline: performance.now() + state.remaining_ms,
    }
  }

  async function answer(choiceId: number | null): Promise<AnswerResult> {
    const active = requireGame()
    if (!current.value) throw new Error('No question to answer')
    const result = await api.answer(active.gameId, active.token, current.value.position, choiceId)
    save({
      ...active,
      score: result.total_score,
      streak: result.is_correct ? active.streak + 1 : 0,
      finished: result.finished,
    })
    return result
  }

  function loadResult() {
    const active = requireGame()
    return api.result(active.gameId, active.token)
  }

  async function submit(nickname: string) {
    const active = requireGame()
    let saved: SubmitResult
    try {
      saved = await api.submit(active.gameId, active.token, nickname)
    } catch (error) {
      // The first try was saved but its answer got lost: read the rank instead.
      if (!(error instanceof ApiError && error.code === 'already_submitted')) throw error
      const result = await loadResult()
      if (result.rank === null || result.nickname === null) throw error
      saved = { rank: result.rank, score: result.total_score, nickname: result.nickname }
    }
    submission.value = { ...saved, category: active.category, celebrated: false }
    writeJson(session, SUBMISSION_KEY, submission.value)
    save(null)
  }

  function markCelebrated() {
    if (!submission.value) return
    submission.value = { ...submission.value, celebrated: true }
    writeJson(session, SUBMISSION_KEY, submission.value)
  }

  function clear(message: string | null = null) {
    current.value = null
    notice.value = message
    save(null)
  }

  return {
    game,
    submission,
    current,
    reloads,
    notice,
    inProgress,
    start,
    loadCurrent,
    answer,
    loadResult,
    submit,
    markCelebrated,
    clear,
  }
})
