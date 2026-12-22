<script setup lang="ts">
export type ChoiceState = 'idle' | 'pending' | 'correct' | 'wrong' | 'dimmed'

defineProps<{ number: number; text: string; state: ChoiceState; disabled: boolean }>()
defineEmits<{ choose: [] }>()
</script>

<template>
  <button
    type="button"
    class="choice flex min-h-16 w-full items-center gap-4 rounded-xl border-2 px-4 py-3 text-left text-lg leading-snug font-semibold"
    :class="state"
    :disabled="disabled"
    :aria-keyshortcuts="String(number)"
    @click="$emit('choose')"
  >
    <span class="key font-mono text-base font-bold" aria-hidden="true">{{ number }}</span>
    <span class="min-w-0 flex-1 wrap-anywhere">{{ text }}</span>
    <!-- Not by colour alone. -->
    <span v-if="state === 'correct'" class="text-xl font-bold"
      >✓<span class="sr-only"> doğru cevap</span></span
    >
    <span v-else-if="state === 'wrong'" class="text-xl font-bold"
      >✕<span class="sr-only"> yanlış</span></span
    >
  </button>
</template>

<style scoped>
.choice {
  border-color: var(--line);
  background: var(--surface);
  touch-action: manipulation;
}
.key {
  color: var(--muted);
}
@media (hover: hover) {
  .idle:hover:not(:disabled) {
    border-color: var(--primary);
    background: var(--surface-2);
  }
}
.pending {
  border-color: var(--primary);
  background: var(--surface-2);
}
.correct {
  border-color: var(--success);
  background: var(--success);
  color: #16210a;
  box-shadow: 0 0 28px rgb(163 230 53 / 0.4);
}
.wrong {
  border-color: var(--danger);
  background: #4a1636;
  animation: shake 120ms linear 3;
}
.correct .key,
.wrong .key {
  color: inherit;
}
.dimmed {
  opacity: 0.45;
}
</style>
