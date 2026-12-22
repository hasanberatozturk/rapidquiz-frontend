<script setup lang="ts">
import { onMounted, ref } from 'vue'
import CategoryCard from '@/components/CategoryCard.vue'
import PageShell from '@/components/PageShell.vue'
import { useCategoriesStore } from '@/stores/categories'
import { useGameStore } from '@/stores/game'

const categories = useCategoriesStore()
const game = useGameStore()
const error = ref<string | null>(null)
const notice = ref(game.notice)
game.notice = null

async function load() {
  error.value = null
  try {
    await categories.load()
  } catch (e) {
    error.value = (e as Error).message
  }
}
onMounted(load)
</script>

<template>
  <PageShell>
    <header>
      <h1 class="text-5xl leading-none font-bold tracking-tight sm:text-6xl">Rapid Quiz</h1>
      <!-- The five seconds of every question, in the timer's own colours. -->
      <div class="mt-4 flex gap-1" aria-hidden="true">
        <span class="h-3 flex-1 rounded-sm bg-success" />
        <span class="h-3 flex-1 rounded-sm bg-success" />
        <span class="h-3 flex-1 rounded-sm bg-warning" />
        <span class="h-3 flex-1 rounded-sm bg-danger" />
        <span class="h-3 flex-1 rounded-sm bg-danger" />
      </div>
      <p class="mt-5 text-lg text-muted">
        20 soru, soru başına 5 saniye. Ne kadar hızlı cevaplarsan o kadar çok puan alırsın.
      </p>
    </header>

    <p v-if="notice" role="status" class="mt-6 rounded-lg bg-surface-2 px-4 py-3">{{ notice }}</p>

    <div
      v-if="game.game && !game.notice"
      class="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface-2 px-4 py-3"
    >
      <span>{{
        game.inProgress ? 'Yarım kalan bir oyunun var.' : 'Kaydetmediğin bir skorun var.'
      }}</span>
      <RouterLink
        class="link py-2"
        :to="
          game.inProgress
            ? { name: 'question', params: { gameId: game.game.gameId, position: 0 } }
            : { name: 'result', params: { gameId: game.game.gameId } }
        "
        >{{ game.inProgress ? 'Devam et' : 'Sonuca git' }}</RouterLink
      >
    </div>

    <section class="mt-8" aria-labelledby="pick">
      <h2 id="pick" class="text-xl font-bold">Kategori seç</h2>
      <div v-if="error" role="alert" class="mt-4">
        <p class="text-muted">{{ error }}</p>
        <button type="button" class="btn btn-quiet mt-4" @click="load">Tekrar dene</button>
      </div>
      <ul v-else-if="categories.list.length" class="mt-4 grid gap-3">
        <li v-for="category in categories.list" :key="category.slug">
          <CategoryCard :category="category" />
        </li>
      </ul>
      <div v-else class="mt-4 grid gap-3" role="status" aria-label="Kategoriler yükleniyor">
        <div v-for="n in 5" :key="n" class="h-18 rounded-xl bg-surface" />
      </div>
    </section>

    <p v-if="categories.list[0]" class="mt-8">
      <RouterLink
        class="link inline-block py-2"
        :to="{ name: 'leaderboard', params: { category: categories.list[0].slug } }"
        >Skor tablosuna bak</RouterLink
      >
    </p>
  </PageShell>
</template>
