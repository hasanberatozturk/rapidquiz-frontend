// Mirrors the backend's OpenAPI contract (/api/schema/).

export interface Category {
  id: number
  slug: string
  name: string
  icon: string
  color: string
  question_count: number
}

export interface GameStart {
  game_id: string
  play_token: string
  total_questions: number
  time_limit_ms: number
  question_ids: number[]
}

export interface Choice {
  /** Display slot in this game (1-4), not a database id. */
  id: number
  text: string
}

export interface Question {
  text: string
  code_snippet: string | null
  choices: Choice[]
}

export type CurrentState =
  | {
      finished: false
      position: number
      total_questions: number
      time_limit_ms: number
      remaining_ms: number
      question: Question
    }
  | {
      finished: true
      position: null
      total_questions: number
      time_limit_ms: number
      remaining_ms: null
      question: null
    }

export interface AnswerResult {
  position: number
  is_correct: boolean
  timed_out: boolean
  correct_choice_id: number
  points: number
  total_score: number
  finished: boolean
}

export interface GameResult {
  category: string
  status: string
  total_score: number
  correct_count: number
  total_questions: number
  total_time_ms: number
  avg_time_ms: number
  can_submit: boolean
  nickname: string | null
  rank: number | null
}

export interface SubmitResult {
  rank: number
  score: number
  nickname: string
}

export interface LeaderboardEntry {
  rank: number
  nickname: string
  points: number
  correct_count: number
}

export interface Leaderboard {
  category: string
  results: LeaderboardEntry[]
}
