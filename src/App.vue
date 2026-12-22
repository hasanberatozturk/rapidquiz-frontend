<script setup lang="ts">
import { useRoute } from 'vue-router'
import { useGameStore } from '@/stores/game'

const route = useRoute()
const store = useGameStore()
</script>

<template>
  <!-- Keyed by path: every question gets a fresh page with its own timer and state. -->
  <RouterView v-slot="{ Component }">
    <Transition :name="route.name === 'question' ? 'slide' : undefined" mode="out-in">
      <component :is="Component" :key="`${route.path}#${store.reloads}`" />
    </Transition>
  </RouterView>
</template>
