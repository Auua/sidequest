import { describe, expect, it } from 'vitest'
import { suggestGrammar } from '../../scripts/lib/suggest'
import type { VaultGrammar, VaultIndex } from '../../scripts/lib/vault'

const g = (id: string, status: VaultGrammar['status'], jlpt: string, confidence?: number): VaultGrammar => ({ id, path: `p/${id}.md`, ja: `ja-${id}`, status, jlpt, confidence })
const index = (...gs: VaultGrammar[]): VaultIndex => ({ grammar: new Map(gs.map((x) => [x.id, x])), words: new Map(), aliases: [] })
const opts = { jlpt: ['N5', 'N4'], limit: 20 }

describe('suggestGrammar', () => {
  const v = index(
    g('new5', 'new', 'N5'),
    g('learn-hi', 'learning', 'N5', 0.8),
    g('learn-lo', 'learning', 'N4', 0.2),
    g('shaky', 'shaky', 'N4', 0.5),
    g('known', 'known', 'N5', 1),
    g('n3', 'shaky', 'N3', 0.1),
  )

  it('orders shaky, then learning by confidence ascending, then new at the requested levels; drops known and other levels; respects limit', () => {
    expect(suggestGrammar(v, new Map(), opts).map((r) => r.id)).toEqual(['shaky', 'learn-lo', 'learn-hi', 'new5'])
    expect(suggestGrammar(v, new Map(), { ...opts, limit: 2 }).map((r) => r.id)).toEqual(['shaky', 'learn-lo'])
    expect(suggestGrammar(v, new Map(), { jlpt: ['N3'], limit: 5 }).map((r) => r.id)).toEqual(['n3'])
  })

  it('marks linked and counts quests', () => {
    const rows = suggestGrammar(v, new Map([['shaky', 2], ['new5', 0]]), opts)
    const by = Object.fromEntries(rows.map((r) => [r.id, r]))
    expect(by.shaky).toMatchObject({ linked: true, quests: 2 })
    expect(by.new5).toMatchObject({ linked: true, quests: 0 })
    expect(by['learn-lo']).toMatchObject({ linked: false, quests: 0 })
  })
})
