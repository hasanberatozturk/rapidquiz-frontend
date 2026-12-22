<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CategoryIcon from '@/components/CategoryIcon.vue'
import MessagePanel from '@/components/MessagePanel.vue'
import PageShell from '@/components/PageShell.vue'
import { play, soundOn, toggleSound } from '@/lib/sound'
import { useCategoriesStore } from '@/stores/categories'
import { useGameStore } from '@/stores/game'

const STEP_MS = 800

const slug = useRoute().params.category as string
const router = useRouter()
const categories = useCategoriesStore()
const game = useGameStore()

const loaded = ref(false)
const count = ref<number | null>(null)
const error = ref<string | null>(null)
const category = computed(() => categories.find(slug))
let gone = false
let cancelled = false
onBeforeUnmount(() => (gone = true))

async function load() {
  error.value = null
  try {
    await categories.load()
    loaded.value = true
  } catch (e) {
    error.value = (e as Error).message
  }
}
onMounted(load)

async function countDown() {
  for (const n of [3, 2, 1]) {
    if (gone || cancelled) return
    count.value = n
    play('tick')
    await new Promise((resolve) => setTimeout(resolve, STEP_MS))
  }
}

async function begin() {
  if (count.value !== null) return
  error.value = null
  cancelled = false
  count.value = 3
  try {
    // The game is created during the countdown; no question timer runs yet.
    await Promise.all([game.start(slug), countDown()])
    if (gone || !game.game) return
    // The guard asks for the first question, which starts its five seconds.
    await router.replace({
      name: 'question',
      params: { gameId: game.game.gameId, position: 0 },
    })
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    cancelled = true
    count.value = null
  }
}
</script>

<template>
  <PageShell>
    <MessagePanel
      v-if="loaded && !category"
      title="Böyle bir kategori yok"
      message="Adres yanlış ya da kategori kaldırılmış olabilir."
    >
      <RouterLink class="btn btn-primary" :to="{ name: 'home' }">Kategorilere dön</RouterLink>
    </MessagePanel>

    <MessagePanel v-else-if="!loaded && error" title="Kategori yüklenemedi" :message="error">
      <button type="button" class="btn btn-primary" @click="load">Tekrar dene</button>
      <RouterLink class="btn btn-quiet" :to="{ name: 'home' }">Ana sayfa</RouterLink>
    </MessagePanel>

    <div v-else-if="count !== null" class="my-auto text-center" role="status">
      <span :key="count" class="count font-display text-[9rem] leading-none font-bold">{{
        count
      }}</span>
    </div>

    <template v-else-if="category">
      <RouterLink class="link self-start py-2" :to="{ name: 'home' }">Kategoriler</RouterLink>
      <div class="my-auto py-8" :style="{ '--cat': category.color }">
        <CategoryIcon :icon="category.icon" class="-ml-2" />
        <h1 class="mt-2 text-4xl leading-tight font-bold">{{ category.name }}</h1>
        <p class="mt-4 text-lg text-muted">
          20 soru, her biri 5 saniye. Geri dönmek ya da soru atlamak yok; hızlı cevap ek puan
          kazandırır.
        </p>
        <p v-if="error" role="alert" class="mt-6 rounded-lg bg-surface-2 px-4 py-3">{{ error }}</p>
        <button type="button" class="btn btn-primary mt-8 w-full" @click="begin">Başla</button>
        <button
          type="button"
          class="link mt-4 min-h-11"
          :aria-pressed="soundOn"
          @click="toggleSound"
        >
          Ses efektleri: {{ soundOn ? 'açık' : 'kapalı' }}
        </button>
      </div>
      <p class="hidden text-sm text-muted sm:block">
        Klavyede şıkları 1, 2, 3 ve 4 tuşlarıyla seçebilirsin.
      </p>
    </template>
  </PageShell>
</template>

<style scoped>
.count {
  display: inline-block;
  animation: pop 220ms ease-out;
}
</style>
