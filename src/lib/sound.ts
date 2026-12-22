import { ref } from 'vue'
import { local, readJson, writeJson } from './storage'

const KEY = 'rapidquiz.sound'

/** Off unless the player turns it on (docs §10). */
export const soundOn = ref(readJson<boolean>(local, KEY) === true)

let context: AudioContext | null = null

function tone(frequency: number, startIn: number, duration: number) {
  if (!context) return
  const at = context.currentTime + startIn
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = 'square'
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0.05, at)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  oscillator.connect(gain).connect(context.destination)
  oscillator.start(at)
  oscillator.stop(at + duration)
}

const SOUNDS = {
  tick: () => tone(440, 0, 0.08),
  correct: () => {
    tone(660, 0, 0.1)
    tone(990, 0.09, 0.16)
  },
  wrong: () => tone(150, 0, 0.25),
}

export function play(name: keyof typeof SOUNDS) {
  if (!soundOn.value) return
  try {
    context ??= new AudioContext()
    void context.resume()
    SOUNDS[name]()
  } catch {
    // No audio support: the game works without sound.
  }
}

export function toggleSound() {
  soundOn.value = !soundOn.value
  writeJson(local, KEY, soundOn.value)
  play('correct')
}
