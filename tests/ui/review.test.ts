// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import type { RichText, Token } from '../../src/content/compiled'
import type { Settings } from '../../src/save/storage'
import { Srs } from '../../src/srs/srs'
import { ReviewScreen } from '../../src/ui/review'

const NOW = new Date('2026-01-01T00:00:00Z')
const tok = (o: Partial<Token>): Token => ({
  surface: '', reading: '', base: '', pos: '名詞', posDetail: '', content: true, ruby: [], ...o,
})
const mizu = tok({ surface: '水', reading: 'みず', base: '水', ruby: [{ text: '水', rt: 'みず' }] })
const nomu = tok({ surface: '飲み', reading: 'のみ', base: '飲む', ruby: [{ text: '飲', rt: 'の' }, { text: 'み' }] })
const text: RichText = { raw: '水を飲み', tokens: [mizu, nomu] }
const settings: Settings = { furigana: 'always', tts: false, profile: null, playerName: 'Anna' }
const key = (k: string) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }))

function setup() {
  const srs = new Srs({}, () => NOW)
  srs.add({ id: 'word:水', kind: 'word', label: '水', reading: 'みず', meaning: 'water', example: { questId: 'q', text, en: 'Drink water.' } })
  const root = document.createElement('div')
  document.body.append(root)
  return { srs, root }
}

describe('ReviewScreen', () => {
  it('due card hides furigana of the target, reveals on Space, grades on 3 (Good)', async () => {
    const { srs, root } = setup()
    const later = new Date(NOW.getTime() + 1000)
    const p = new ReviewScreen(root, srs, settings, { todayIds: [], now: () => later }).open()
    expect(root.querySelectorAll('rt').length).toBe(1)
    expect(root.querySelector('.hl')!.querySelector('rt')).toBeNull()
    expect(root.textContent).not.toContain('Drink water.')
    key(' ')
    expect(root.textContent).toContain('Drink water.')
    expect(root.textContent).toContain('water')
    expect(root.textContent).toContain('みず')
    key('3')
    expect(root.textContent).toContain('おやすみなさい')
    key('Enter')
    expect(await p).toEqual({ reviewed: 1 })
    expect(srs.due(later)).toHaveLength(0)
  })

  it('nothing due shows recap of todayIds and resolves {reviewed: 0}', async () => {
    const { srs, root } = setup()
    const early = new Date(NOW.getTime() - 86400000)
    const p = new ReviewScreen(root, srs, settings, { todayIds: ['word:水', 'word:none'], now: () => early }).open()
    expect(root.textContent).toContain('水')
    expect(root.textContent).toContain('water')
    expect(root.textContent).toContain('おやすみなさい')
    key('Enter')
    expect(await p).toEqual({ reviewed: 0 })
  })

  it('calls onGrade after each grade, before the review closes (I2)', () => {
    const { srs, root } = setup()
    const later = new Date(NOW.getTime() + 1000)
    const graded: string[] = []
    void new ReviewScreen(root, srs, settings, { todayIds: [], now: () => later, onGrade: (id) => graded.push(`${id}:${srs.toJSON()[id]?.card.reps}`) }).open()
    key(' ')
    key('3')
    expect(graded).toEqual(['word:水:1'])
    expect(root.textContent).toContain('おやすみなさい') // still open
    key('Enter')
  })
})
