<script setup lang="ts">
import { computed } from 'vue'
import type { LeaderboardEntry } from '@/api/types'
import { formatPoints } from '@/lib/format'

const props = defineProps<{
  entries: LeaderboardEntry[]
  mine: { rank: number; nickname: string; score: number } | null
}>()

// Newer scores can shift ranks, so look for the same name and points nearest to our rank.
const mineIndex = computed(() => {
  const mine = props.mine
  if (!mine) return -1
  let best = -1
  props.entries.forEach((entry, i) => {
    if (entry.nickname !== mine.nickname || entry.points !== mine.score) return
    const distance = Math.abs(entry.rank - mine.rank)
    if (best < 0 || distance < Math.abs(props.entries[best]!.rank - mine.rank)) best = i
  })
  return best
})
</script>

<template>
  <table class="w-full border-separate border-spacing-y-1.5 text-left">
    <thead class="text-sm text-muted">
      <tr>
        <th scope="col" class="w-12 px-3 font-medium">Sıra</th>
        <th scope="col" class="px-2 font-medium">Oyuncu</th>
        <th scope="col" class="px-2 text-right font-medium">Doğru</th>
        <th scope="col" class="px-3 text-right font-medium">Puan</th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="(entry, i) in entries"
        :key="entry.rank"
        class="row"
        :class="{ mine: i === mineIndex }"
        :aria-current="i === mineIndex ? 'true' : undefined"
      >
        <td class="font-display text-xl font-bold" :class="{ 'text-warning': entry.rank <= 3 }">
          {{ entry.rank }}
        </td>
        <td class="font-semibold wrap-anywhere">
          {{ entry.nickname }}<span v-if="i === mineIndex" class="ml-2 text-sm">(sen)</span>
        </td>
        <td class="text-right text-muted tabular-nums">{{ entry.correct_count }}/20</td>
        <td class="text-right font-display text-lg font-bold tabular-nums">
          {{ formatPoints(entry.points) }}
        </td>
      </tr>
    </tbody>
  </table>
  <p
    v-if="mine && mineIndex < 0"
    class="mt-4 flex items-baseline justify-between gap-4 rounded-lg bg-primary-strong px-4 py-3 text-white"
    data-test="own-rank"
  >
    <span class="font-semibold">Senin sıran: {{ mine.rank }}</span>
    <span class="font-display text-lg font-bold tabular-nums">{{ formatPoints(mine.score) }}</span>
  </p>
</template>

<style scoped>
.row td {
  height: 48px;
  padding: 4px 8px;
  background: var(--surface);
}
.row td:first-child {
  padding-left: 14px;
  border-radius: 8px 0 0 8px;
}
.row td:last-child {
  padding-right: 14px;
  border-radius: 0 8px 8px 0;
}
.mine td {
  background: var(--primary-strong);
  color: #fff;
}
</style>
