<script setup lang="ts">
import type { Category } from '@/api/types'
import CategoryIcon from './CategoryIcon.vue'

defineProps<{ category: Category }>()
</script>

<template>
  <RouterLink
    :to="{ name: 'ready', params: { category: category.slug } }"
    :style="{ '--cat': category.color }"
    class="flex min-h-18 items-center gap-3 rounded-xl border-2 border-(--cat)/45 bg-surface px-3 py-2 transition-colors hover:border-(--cat) hover:bg-surface-2"
  >
    <CategoryIcon :icon="category.icon" />
    <span class="font-display text-lg leading-tight font-bold">{{ category.name }}</span>
  </RouterLink>
</template>
