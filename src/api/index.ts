import { request } from './client'
import type {
  AnswerResult,
  Category,
  CurrentState,
  GameResult,
  GameStart,
  Leaderboard,
  SubmitResult,
} from './types'

export { ApiError, NetworkError } from './client'

export const api = {
  categories: () => request<Category[]>('/categories/'),

  /** `fresh` skips the browser's 10 s cache, so a just-saved score shows up. */
  leaderboard: (slug: string, fresh = false) =>
    request<Leaderboard>(`/categories/${encodeURIComponent(slug)}/leaderboard/`, {
      cache: fresh ? 'reload' : 'default',
    }),

  startGame: (category: string, excludeQuestionIds: number[]) =>
    request<GameStart>('/games/', {
      method: 'POST',
      body: { category, client_type: 'web', exclude_question_ids: excludeQuestionIds },
    }),

  current: (gameId: string, token: string) =>
    request<CurrentState>(`/games/${gameId}/current/`, { token }),

  answer: (gameId: string, token: string, position: number, choiceId: number | null) =>
    request<AnswerResult>(`/games/${gameId}/answer/`, {
      method: 'POST',
      token,
      body: { position, choice_id: choiceId },
    }),

  result: (gameId: string, token: string) =>
    request<GameResult>(`/games/${gameId}/result/`, { token }),

  submit: (gameId: string, token: string, nickname: string) =>
    request<SubmitResult>(`/games/${gameId}/submit/`, {
      method: 'POST',
      token,
      body: { nickname },
    }),
}
