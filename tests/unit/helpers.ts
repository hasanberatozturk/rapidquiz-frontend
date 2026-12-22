import { vi } from 'vitest'

export type Reply = { status?: number; body: unknown } | 'offline'

/** Queues API replies; returns the fetch mock so tests can inspect the calls. */
export function mockApi(...replies: Reply[]) {
  const mock = vi.fn<typeof fetch>()
  for (const reply of replies) {
    if (reply === 'offline') mock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    else
      mock.mockResolvedValueOnce(
        new Response(JSON.stringify(reply.body), { status: reply.status ?? 200 }),
      )
  }
  mock.mockRejectedValue(new TypeError('Unexpected request'))
  vi.stubGlobal('fetch', mock)
  return mock
}

export const errorReply = (status: number, code: string): Reply => ({
  status,
  body: { error: { code, message: `mesaj: ${code}` } },
})

export const startReply: Reply = {
  status: 201,
  body: {
    game_id: 'g1',
    play_token: 'secret',
    total_questions: 20,
    time_limit_ms: 5000,
    question_ids: [7, 8, 9],
  },
}

export const questionReply = (position: number, remaining = 5000): Reply => ({
  body: {
    finished: false,
    position,
    total_questions: 20,
    time_limit_ms: 5000,
    remaining_ms: remaining,
    question: {
      text: `Soru ${position}`,
      code_snippet: null,
      choices: [1, 2, 3, 4].map((id) => ({ id, text: `Şık ${id}` })),
    },
  },
})

export const finishedReply: Reply = {
  body: {
    finished: true,
    position: null,
    total_questions: 20,
    time_limit_ms: 5000,
    remaining_ms: null,
    question: null,
  },
}

export const answerReply = (over: Record<string, unknown> = {}): Reply => ({
  body: {
    position: 0,
    is_correct: true,
    timed_out: false,
    correct_choice_id: 2,
    points: 140,
    total_score: 140,
    finished: false,
    ...over,
  },
})

export const bodyOf = (mock: ReturnType<typeof mockApi>, call: number) =>
  JSON.parse(String(mock.mock.calls[call]![1]!.body))
