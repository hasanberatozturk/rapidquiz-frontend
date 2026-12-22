import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useGameStore } from '@/stores/game'
import {
  answerReply,
  bodyOf,
  errorReply,
  finishedReply,
  mockApi,
  questionReply,
  startReply,
} from './helpers'

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('game store', () => {
  it('excludes the previous game of the same category only', async () => {
    const fetch = mockApi(startReply, startReply, startReply)
    const store = useGameStore()
    await store.start('python')
    await store.start('python')
    await store.start('algoritma')

    expect(bodyOf(fetch, 0).exclude_question_ids).toEqual([])
    expect(bodyOf(fetch, 1).exclude_question_ids).toEqual([7, 8, 9])
    expect(bodyOf(fetch, 2).exclude_question_ids).toEqual([])
  })

  it('survives a reload', async () => {
    mockApi(startReply, questionReply(0), answerReply())
    const store = useGameStore()
    await store.start('python')
    await store.loadCurrent()
    await store.answer(2)

    setActivePinia(createPinia())
    expect(useGameStore().game).toMatchObject({ gameId: 'g1', token: 'secret', score: 140 })
  })

  it('starts the countdown from the server remaining time', async () => {
    mockApi(startReply, questionReply(4, 3200))
    const store = useGameStore()
    await store.start('python')
    const before = performance.now()
    await store.loadCurrent()

    expect(store.current!.position).toBe(4)
    expect(store.current!.deadline - before).toBeGreaterThanOrEqual(3200)
    expect(store.current!.deadline - before).toBeLessThan(3400)
  })

  it('counts the streak and resets it on a miss', async () => {
    mockApi(
      startReply,
      questionReply(0),
      answerReply(),
      answerReply(),
      answerReply({ is_correct: false, points: 0 }),
    )
    const store = useGameStore()
    await store.start('python')
    await store.loadCurrent()
    await store.answer(2)
    await store.answer(2)
    expect(store.game!.streak).toBe(2)
    await store.answer(1)
    expect(store.game!.streak).toBe(0)
  })

  it('marks the game finished', async () => {
    mockApi(startReply, finishedReply)
    const store = useGameStore()
    await store.start('python')
    await store.loadCurrent()
    expect(store.inProgress).toBe(false)
    expect(store.current).toBeNull()
  })

  it('keeps the rank after submit, even if the first reply was lost', async () => {
    mockApi(startReply, 'offline', errorReply(409, 'already_submitted'), {
      body: { rank: 12, total_score: 900, nickname: 'Ayşe' },
    })
    const store = useGameStore()
    await store.start('python')
    await store.submit('Ayşe')

    expect(store.submission).toMatchObject({ rank: 12, score: 900, category: 'python' })
    expect(store.game).toBeNull()
  })
})
