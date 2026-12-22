import { createRouter, createWebHistory } from 'vue-router'
import HomePage from '@/pages/HomePage.vue'
import QuestionPage from '@/pages/QuestionPage.vue'
import ReadyPage from '@/pages/ReadyPage.vue'
import { gameGuard } from './guard'

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/', name: 'home', component: HomePage },
    { path: '/play/:category', name: 'ready', component: ReadyPage, meta: { title: 'Hazır ol' } },
    // Not lazy: loading a chunk here would eat into the five seconds.
    {
      path: '/game/:gameId/q/:position',
      name: 'question',
      component: QuestionPage,
      meta: { title: 'Soru' },
    },
    {
      path: '/game/:gameId/result',
      name: 'result',
      component: () => import('@/pages/ResultPage.vue'),
      meta: { title: 'Sonuç' },
    },
    {
      path: '/leaderboard/:category',
      name: 'leaderboard',
      component: () => import('@/pages/LeaderboardPage.vue'),
      meta: { title: 'Skor tablosu' },
    },
    { path: '/:rest(.*)*', redirect: { name: 'home' } },
  ],
})

router.beforeEach(gameGuard)
router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} | Rapid Quiz` : 'Rapid Quiz'
})
