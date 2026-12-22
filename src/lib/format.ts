const integer = new Intl.NumberFormat('tr-TR')
const seconds = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

export const formatPoints = (n: number) => integer.format(n)
export const formatSeconds = (ms: number) => `${seconds.format(ms / 1000)} sn`
export const prefersReducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
