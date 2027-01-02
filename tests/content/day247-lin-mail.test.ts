// Scripted playthrough of the real day247-lin-mail quest (content/quests/day247/lin-mail.yaml) with QuestRunner.
// Day 247, 夕方 (Tue 3 Aug; all profiles; office): 林さん's thank-you mail from 台中 (her natural slips are never
// corrected); she asks the player to fix one sentence of her university report; correcting the rest of her mail too is
// the slip; the reply. Targets g-te-hoshii, g-naosu on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day247/lin-mail.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 247,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const TARGETS = ['grammar:g-te-hoshii', 'grammar:g-naosu']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, read: 0 | 1, fix: 0 | 1, more: 0 | 1 | 'slip0' | 'slip1') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mail_1', 'mail_2', 'fujii_peek'])
  expect(nodeOf(r)).toBe('c_read')
  r.choose(read)
  walk(r, ['n_want'])
  expect(nodeOf(r)).toBe('c_fix')
  r.choose(fix)
  walk(r, ['n_reason'])
  expect(nodeOf(r)).toBe('c_more')
  if (more === 'slip0' || more === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['fujii_slip'])
    expect(nodeOf(r)).toBe('c_more_again')
    r.choose(more === 'slip0' ? 0 : 1)
  } else r.choose(more)
  walk(r, ['reply', 'fujii_jiayou', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day247-lin-mail playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [0, 1, 'slip0'],
    [1, 0, 'slip1'],
  ] as const)('read %s, fix %s, more %s: all targets taught; no flags', (read, fix, more) => {
    for (const q of quests) {
      const r = play(q, read, fix, more)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: correcting her whole mail; c_more_again keeps to the one sentence with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_more').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('全部直して')
    const again = choiceOf(q, 'c_more_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const id of ['c_read', 'c_fix']) for (const o of choiceOf(q, id).options) expect(o.etiquette, id).toBeUndefined()
  })

  it('story facts: 林さん in 台中, her slips kept and never corrected, the report sentence and its fix', () => {
    const q = quests[0]!
    const src = parseQuestYaml(SRC)
    expect(src.nodes.mail_1 && 'style' in src.nodes.mail_1 ? src.nodes.mail_1.style : undefined).toBe('document')
    expect(src.nodes.reply && 'style' in src.nodes.reply ? src.nodes.reply.style : undefined).toBe('document')
    expect(textOf(q, 'mail_1')).toContain('台中に帰りました')
    expect(textOf(q, 'mail_1')).toContain('九月の終わりに、また日本の大学が始めます')
    expect(textOf(q, 'mail_1')).toContain('優しいの人たち')
    expect(textOf(q, 'mail_2')).toContain('報連相の大切さが、とても勉強になりました')
    expect(textOf(q, 'reply')).toContain('報連相の大切さを学びました')
    for (const id of Object.keys(q.nodes)) {
      if (id === 'mail_1') continue
      expect(textOf(q, id), id).not.toMatch(/優しい人|大学が始まります/)
    }
    expect(src.readings?.['林さん']).toBe('りんさん')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-te-hoshii': ['n_want', 'reply'],
      'g-naosu': ['mail_2', 'reply'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = raw[id]
        if (!n || !('hints' in n)) throw new Error(id)
        expect(n.variants, id).toBeUndefined()
        expect(n.teach?.grammar, id).toContain(g)
        for (const q of quests) {
          const c = q.nodes[id]
          expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain(`grammar:${g}`)
        }
      }
  })

  it('is for all profiles, unreviewed or ai-checked, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day247.yaml: the office slot is at 夕方, after the 昼 slot, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day247.yaml', 'utf8'))
    expect(day.slots[0]).toMatchObject({ quest: 'day247-manual-fix' })
    expect(day.slots[1]).toEqual({ quest: 'day247-lin-mail', location: 'office', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
