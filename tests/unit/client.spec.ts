import { describe, expect, it } from 'vitest'
import { api, ApiError, NetworkError } from '@/api'
import { answerReply, bodyOf, errorReply, mockApi } from './helpers'

describe('API client', () => {
  it('sends the game token and body', async () => {
    const fetch = mockApi(answerReply())
    await api.answer('g1', 'secret', 3, null)

    const [url, init] = fetch.mock.calls[0]!
    expect(url).toBe('http://api.test/api/v1/games/g1/answer/')
    expect((init!.headers as Record<string, string>).Authorization).toBe('Game secret')
    expect(bodyOf(fetch, 0)).toEqual({ position: 3, choice_id: null })
  })

  it('turns an error body into ApiError without retrying', async () => {
    const fetch = mockApi(errorReply(410, 'game_expired'))
    const error = await api.current('g1', 't').catch((e) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 410, code: 'game_expired' })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('retries a network failure exactly once', async () => {
    const recovered = mockApi('offline', { body: [] })
    expect(await api.categories()).toEqual([])
    expect(recovered).toHaveBeenCalledTimes(2)

    const down = mockApi('offline', 'offline')
    await expect(api.categories()).rejects.toBeInstanceOf(NetworkError)
    expect(down).toHaveBeenCalledTimes(2)
  })
})
