<script setup lang="ts">
defineProps<{ icon: string }>()
</script>

<template>
  <span
    class="grid size-12 shrink-0 place-items-center font-mono text-xl font-bold text-(--cat)"
    aria-hidden="true"
  >
    <template v-if="icon === 'python'">&gt;_</template>
    <template v-else-if="icon === 'javascript'">{ }</template>
    <svg
      v-else
      viewBox="0 0 24 24"
      class="size-7"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <template v-if="icon === 'database'">
        <ellipse cx="12" cy="5" rx="8" ry="3" />
        <path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
      </template>
      <path
        v-else-if="icon === 'shield'"
        d="M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5zM9 12l2 2 4-4"
      />
      <template v-else-if="icon === 'algorithm'">
        <circle cx="12" cy="4.5" r="2.5" />
        <circle cx="5" cy="19" r="2.5" />
        <circle cx="19" cy="19" r="2.5" />
        <path d="m10.8 6.8-4.6 9.9M13.2 6.8l4.6 9.9" />
      </template>
      <circle v-else cx="12" cy="12" r="8" />
    </svg>
  </span>
</template>
