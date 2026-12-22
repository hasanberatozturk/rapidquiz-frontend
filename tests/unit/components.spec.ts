import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import LeaderboardTable from '@/components/LeaderboardTable.vue'
import TimerBar from '@/components/TimerBar.vue'
import { nicknameError } from '@/lib/nickname'

const entries = Array.from({ length: 10 }, (_, i) => ({
  rank: i + 1,
  nickname: `oyuncu${i + 1}`,
  points: 2800 - i * 100,
  correct_count: 20,
}))

describe('LeaderboardTable', () => {
  it('highlights the player inside the top 10', () => {
    const w = mount(LeaderboardTable, {
      props: { entries, mine: { rank: 3, nickname: 'oyuncu3', score: 2600 } },
    })
    expect(w.findAll('tr.mine')).toHaveLength(1)
    expect(w.find('tr.mine').text()).toContain('oyuncu3')
    expect(w.find('[data-test=own-rank]').exists()).toBe(false)
  })

  it('shows a rank outside the top 10 in its own row', () => {
    const w = mount(LeaderboardTable, {
      props: { entries, mine: { rank: 37, nickname: 'Ali', score: 900 } },
    })
    expect(w.find('tr.mine').exists()).toBe(false)
    expect(w.find('[data-test=own-rank]').text()).toContain('Senin sıran: 37')
  })

  it('renders nicknames as text', () => {
    const w = mount(LeaderboardTable, {
      props: { entries: [{ ...entries[0]!, nickname: '<b>x</b>' }], mine: null },
    })
    expect(w.find('tbody b').exists()).toBe(false)
  })
})

describe('TimerBar', () => {
  it.each([
    [5000, 'success', '5'],
    [3000, 'warning', '3'],
    [1500, 'danger', '2'],
  ])('at %i ms uses the %s colour', (left, stage, seconds) => {
    const w = mount(TimerBar, {
      props: { deadline: performance.now() + left, limitMs: 5000, stopped: true },
    })
    expect(w.attributes('style')).toContain(`--${stage}`)
    expect(w.text()).toBe(seconds)
  })
})

describe('nicknameError', () => {
  it.each(['Ayşe', 'ab', 'Gökçe_99', '  Ali   Veli ', 'x'.repeat(15)])('accepts %s', (name) =>
    expect(nicknameError(name)).toBeNull(),
  )
  it.each(['', ' a ', 'x'.repeat(16), '<b>ali</b>', 'ali😀'])('rejects %s', (name) =>
    expect(nicknameError(name)).not.toBeNull(),
  )
})
