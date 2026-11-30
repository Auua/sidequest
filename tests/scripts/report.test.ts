import { describe, expect, it } from 'vitest'
import { carryOver, vaultCoverage } from '../../scripts/lib/report'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import type { VaultGrammar, VaultIndex } from '../../scripts/lib/vault'

const rich = (...bases: string[]) => ({ raw: bases.join(''), tokens: bases.map((b) => ({ surface: b, reading: b, base: b, pos: '名詞', posDetail: '', content: true, ruby: [] })) })
const none = rich()
const line = (teachIds: string[], ...bases: string[]) => ({ type: 'line', speaker: 's', text: rich(...bases), hints: { ja: none, note: none, en: '' }, teachIds, next: 'z' })
const quest = (id: string, ...nodes: ReturnType<typeof line>[]) => ({
  src: { id },
  file: `${id}.yaml`,
  byProfile: new Map([['f-m', { quest: { id, nodes: Object.fromEntries(nodes.map((n, i) => [`n${i}`, n])) } }]]),
})
const day = (n: number, ...ids: string[]) => ({ day: n, title: `d${n}`, slots: ids.map((q) => ({ quest: q, location: 'x', time: '朝', profiles: ['f-m'] })) })
const build = (quests: unknown[], days: unknown[], vaultLinks: Record<string, string> = {}) => ({ quests, days, vaultLinks }) as unknown as ContentBuild

describe('carryOver', () => {
  const b = build(
    [quest('a', line(['word:水', 'grammar:g-tai'], '水', '犬')), quest('b', line(['word:水', 'word:犬', 'word:猫', 'grammar:g-tai'], '水'))],
    [day(1, 'a'), day(2, 'b')],
  )

  it('day 2 word taught on day 1 counts as carried; ratio is carried/teach', () => {
    const d2 = carryOver(b)[1]!
    expect(d2.teach).toEqual(['word:水', 'word:犬', 'word:猫', 'grammar:g-tai'])
    expect(d2.carried).toEqual(['word:水', 'word:犬', 'grammar:g-tai'])
    expect(d2.ratio).toBe(0.75)
  })

  it('day 1 ratio is 1 by definition (no earlier day)', () => {
    const d1 = carryOver(b)[0]!
    expect(d1.carried).toEqual([])
    expect(d1.ratio).toBe(1)
  })

  it('a word only seen in an earlier text, not taught, counts as carried', () => {
    const d2 = carryOver(b)[1]!
    expect(d2.carried).toContain('word:犬')
  })
})

describe('carryOver, more days', () => {
  it('a third day is carried against days 1 and 2', () => {
    const b = build(
      [quest('a', line(['word:水'], '水')), quest('b', line(['word:犬'], '犬')), quest('c', line(['word:水', 'word:犬', 'word:猫'], '猫'))],
      [day(1, 'a'), day(2, 'b'), day(3, 'c')],
    )
    const d3 = carryOver(b)[2]!
    expect(d3.carried).toEqual(['word:水', 'word:犬'])
    expect(d3.ratio).toBeCloseTo(2 / 3)
  })

  it('a day with no teach ids has ratio 1', () => {
    const b = build([quest('a', line(['word:水'], '水')), quest('b', line([], '犬'))], [day(1, 'a'), day(2, 'b')])
    expect(carryOver(b)[1]).toMatchObject({ teach: [], ratio: 1 })
  })
})

describe('vaultCoverage', () => {
  const g = (id: string, status: VaultGrammar['status']): VaultGrammar => ({ id, path: `p/${id}.md`, ja: `ja-${id}`, status })
  const vault: VaultIndex = { grammar: new Map([g('used', 'shaky'), g('weak', 'learning'), g('shaky2', 'shaky'), g('ok', 'known'), g('fresh', 'new')].map((x) => [x.id, x])), words: new Map(), aliases: [] }
  const b = build([quest('a', line(['grammar:g-x'])), quest('b', line(['grammar:g-x']))], [day(1, 'a', 'b')], { 'grammar:g-x': 'used' })

  it('lists linked vault grammar with its quests', () => {
    expect(vaultCoverage(b, vault).linked).toEqual([{ vaultId: 'used', ja: 'ja-used', quests: ['a', 'b'] }])
  })

  it('uncoveredWeak lists shaky/learning vault grammar no quest links', () => {
    expect(vaultCoverage(b, vault).uncoveredWeak).toEqual([
      { ja: 'ja-shaky2', status: 'shaky' },
      { ja: 'ja-weak', status: 'learning' },
    ])
  })
})
