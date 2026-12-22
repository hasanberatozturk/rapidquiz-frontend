import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/api'
import type { Category } from '@/api/types'

export const useCategoriesStore = defineStore('categories', () => {
  const list = ref<Category[]>([])

  async function load() {
    if (!list.value.length) list.value = await api.categories()
    return list.value
  }

  const find = (slug: string) => list.value.find((c) => c.slug === slug)

  return { list, load, find }
})
