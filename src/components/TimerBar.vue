<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{
  /** performance.now() value at which the time is up. */
  deadline: number
  limitMs: number
  stopped: boolean
}>()
const emit = defineEmits<{ expire: [] }>()

const left = () => Math.min(props.limitMs, Math.max(0, props.deadline - performance.now()))
const remaining = ref(left())
let frame = 0
let timeout: ReturnType<typeof setTimeout> | undefined

// Green, then yellow, then red for the last two seconds (docs §10).
const stage = computed(() =>
  remaining.value <= 2000 ? 'danger' : remaining.value <= 3500 ? 'warning' : 'success',
)
const seconds = computed(() => Math.ceil(remaining.value / 1000))

function draw() {
  remaining.value = left()
  if (remaining.value > 0) frame = requestAnimationFrame(draw)
}

function stop() {
  cancelAnimationFrame(frame)
  clearTimeout(timeout)
}

onMounted(() => {
  if (props.stopped) return
  draw()
  // Animation frames pause in a background tab, so the end has its own timer.
  timeout = setTimeout(() => {
    stop()
    remaining.value = 0
    emit('expire')
  }, left())
})
watch(
  () => props.stopped,
  (stopped) => stopped && stop(),
)
onBeforeUnmount(stop)
</script>

<template>
  <div
    class="flex items-center gap-3"
    :class="{ jitter: stage === 'danger' && !stopped && remaining > 0 }"
    :style="{ '--stage': `var(--${stage})` }"
    role="timer"
    :aria-label="`${seconds} saniye kaldı`"
  >
    <!-- One cell per second. -->
    <div class="bar relative h-4 flex-1 overflow-hidden rounded-sm bg-surface-2">
      <div
        class="absolute inset-0 origin-left bg-(--stage)"
        data-test="fill"
        :style="{ transform: `scaleX(${remaining / limitMs})` }"
      />
    </div>
    <span
      class="w-5 text-right font-display text-2xl leading-none font-bold text-(--stage) tabular-nums"
      >{{ seconds }}</span
    >
  </div>
</template>

<style scoped>
.bar::after {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    to right,
    transparent 0 calc(20% - 4px),
    var(--bg) calc(20% - 4px) 20%
  );
  content: '';
}
.jitter {
  animation: jitter 140ms linear infinite;
}
</style>
