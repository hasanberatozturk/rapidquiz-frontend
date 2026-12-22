<script setup lang="ts">
defineProps<{ title: string; message?: string }>()
</script>

<template>
  <section role="alert" class="my-auto py-10">
    <h1 class="text-3xl font-bold">{{ title }}</h1>
    <p v-if="message" class="mt-3 text-lg text-muted">{{ message }}</p>
    <div class="mt-8 flex flex-col gap-3 sm:flex-row"><slot /></div>
  </section>
</template>
