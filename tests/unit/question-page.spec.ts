import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App.vue'
import { router } from '@/router'
import { useGameStore } from '@/stores/game'
import { answerReply, bodyOf, errorReply, mockApi, questionReply, startReply } from './helpers'

let wrapper: ReturnType<typeof mount>

async function open(...replies: Parameters<typeof mockApi>) {
  const fetch = mockApi(startReply, ...replies)
  const pinia = createPinia()
  setActivePinia(pinia)
  await useGameStore().start('python')
  await router.replace('/game/g1/q/0')
  wrapper = mount(App, { global: { plugins: [pinia, router] }, attachTo: document.body })
  await flushPromises()
  return fetch
}
const choices = () => wrapper.findAll('button.choice')
const advance = async (ms: number) => {
  await vi.advanceTimersByTimeAsync(ms)
  await flushPromises()
}

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  vi.stubGlobal('scrollTo', vi.fn())
  vi.useFakeTimers()
})
afterEach(async () => {
  wrapper.unmount()
  useGameStore().clear()
  await router.replace('/')
  vi.useRealTimers()
})

describe('question page', () => {
  it('locks after one answer, shows the right choice and moves on', async () => {
    const fetch = await open(
      questionReply(0),
      answerReply({ is_correct: false, points: 0, total_score: 0 }),
      questionReply(1),
    )
    await choices()[0]!.trigger('click')
    await choices()[2]!.trigger('click')
    await flushPromises()

    expect(fetch).toHaveBeenCalledTimes(3)
    expect(bodyOf(fetch, 2)).toEqual({ position: 0, choice_id: 1 })
    expect(choices()[0]!.classes()).toContain('wrong')
    expect(choices()[1]!.classes()).toContain('correct')
    expect(wrapper.text()).toContain('Yanlış')

    await advance(1200)
    expect(router.currentRoute.value.path).toBe('/game/g1/q/1')
    expect(wrapper.text()).toContain('Soru 1')
  })

  it('answers with the number keys', async () => {
    const fetch = await open(questionReply(0), answerReply())
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '7' }))
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '2' }))
    await flushPromises()
    expect(bodyOf(fetch, 2).choice_id).toBe(2)
    expect(wrapper.text()).toContain('Doğru, +140')
  })

  it('sends an empty answer when the time is up', async () => {
    const fetch = await open(
      questionReply(0, 1500),
      answerReply({ is_correct: false, points: 0, total_score: 0 }),
    )
    await advance(1400)
    expect(fetch).toHaveBeenCalledTimes(2)
    await advance(150)
    expect(bodyOf(fetch, 2)).toEqual({ position: 0, choice_id: null })
    expect(wrapper.text()).toContain('Süre doldu')
  })

  it('follows the server when the question was already closed', async () => {
    await open(questionReply(0), errorReply(409, 'already_answered'), questionReply(1))
    await choices()[0]!.trigger('click')
    await advance(500)
    expect(router.currentRoute.value.path).toBe('/game/g1/q/1')
  })

  it('shows the connection screen and recovers at the same question', async () => {
    await open(questionReply(0), 'offline', 'offline', questionReply(0, 2000))
    await choices()[0]!.trigger('click')
    await advance(500)
    expect(wrapper.text()).toContain('Bağlantı sorunu')

    await wrapper.find('button.btn').trigger('click')
    await advance(500)
    expect(wrapper.text()).toContain('Soru 0')
    expect(choices()).toHaveLength(4)
  })
})
