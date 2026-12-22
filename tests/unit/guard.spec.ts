import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { gameGuard } from '@/router/guard'
import { useGameStore } from '@/stores/game'
import { errorReply, finishedReply, mockApi, questionReply, startReply } from './helpers'

const page = { template: '<div />' }
let router: Router

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  setActivePinia(createPinia())
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: page },
      { path: '/game/:gameId/q/:position', name: 'question', component: page },
      { path: '/game/:gameId/result', name: 'result', component: page },
    ],
  })
  router.beforeEach(gameGuard)
})

const path = () => router.currentRoute.value.path

describe('game guard', () => {
  it('sends unknown games home', async () => {
    await router.push('/game/other/q/0')
    expect(path()).toBe('/')
  })

  it.each(['/game/g1/q/0', '/game/g1/q/9', '/game/g1/result'])(
    'redirects %s to the current question',
    async (address) => {
      mockApi(startReply, questionReply(3))
      await useGameStore().start('python')
      await router.push(address)
      expect(path()).toBe('/game/g1/q/3')
    },
  )

  it('does not let the player leave a running question', async () => {
    mockApi(startReply, questionReply(3))
    await useGameStore().start('python')
    await router.push('/game/g1/q/3')
    await router.push('/')
    expect(path()).toBe('/game/g1/q/3')
  })

  it('sends a finished game to its result', async () => {
    mockApi(startReply, finishedReply)
    await useGameStore().start('python')
    await router.push('/game/g1/q/19')
    expect(path()).toBe('/game/g1/result')
  })

  it('drops an expired game and explains it on the home page', async () => {
    mockApi(startReply, errorReply(410, 'game_expired'))
    const store = useGameStore()
    await store.start('python')
    await router.push('/game/g1/q/0')
    expect(path()).toBe('/')
    expect(store.game).toBeNull()
    expect(store.notice).toContain('süresi doldu')
  })

  it('opens the question page offline and keeps the game', async () => {
    mockApi(startReply, 'offline', 'offline')
    const store = useGameStore()
    await store.start('python')
    await router.push('/game/g1/q/2')
    expect(path()).toBe('/game/g1/q/2')
    expect(store.game).not.toBeNull()
  })
})
