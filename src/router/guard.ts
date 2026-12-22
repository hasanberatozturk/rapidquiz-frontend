import type { NavigationGuardReturn, RouteLocationNormalized } from 'vue-router'
import { isGameGone, useGameStore } from '@/stores/game'

export const GAME_LOST = 'Oyunun süresi doldu ya da oyun bulunamadı. Yeni bir oyun başlatabilirsin.'

/**
 * Keeps the player on the server's current question (docs §9): the back button,
 * typed addresses and skipping ahead all end up at the same place.
 */
export async function gameGuard(
  to: RouteLocationNormalized,
  from: RouteLocationNormalized,
): Promise<NavigationGuardReturn> {
  const store = useGameStore()
  const isGameRoute = to.name === 'question' || to.name === 'result'

  if (!isGameRoute) {
    // No way out of a running question; error screens drop `current` first.
    return from.name === 'question' && store.inProgress && store.current ? false : true
  }

  if (store.game?.gameId !== to.params.gameId) return { name: 'home', replace: true }
  const gameId = store.game.gameId

  if (!store.game.finished && !store.current) {
    try {
      await store.loadCurrent()
    } catch (error) {
      if (isGameGone(error)) {
        store.clear(GAME_LOST)
        return { name: 'home', replace: true }
      }
      // Offline: let the question page show its connection screen.
      return to.name === 'question' ? true : { name: 'home', replace: true }
    }
  }

  if (store.game?.finished) {
    return to.name === 'result' ? true : { name: 'result', params: { gameId }, replace: true }
  }

  const position = String(store.current?.position)
  if (to.name === 'question' && to.params.position === position) return true
  return { name: 'question', params: { gameId, position }, replace: true }
}
