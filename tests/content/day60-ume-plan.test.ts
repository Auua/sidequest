// Scripted playthrough of the real day60-ume-plan quest (content/quests/day60/ume-plan.yaml) with QuestRunner.
// Day 60, 夜 (f-m only): LINE with ハルト, Sunday's plum walk at 中央公園's 梅まつり; N1でN2があります.
// Reads and sets no flags; partner +1 on a casual reply.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day60/ume-plan.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 60,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day60-ume-plan playthrough', () => {
  it('good path: free on Sunday, 中央公園で梅まつりがあるんだって, eleven at the usual gates; partner +1', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['home', 'h_hi'])
    expect(nodeOf(r)).toBe('free')
    r.choose(0)
    walk(r, ['h_where'])
    expect(nodeOf(r)).toBe('ume_q')
    expect(r.submit('どこでもいい')).toEqual({ correct: false })
    expect(r.submit('中央公園で梅まつりがあるんだって')).toEqual({ correct: true })
    walk(r, ['h_ume'])
    r.choose(1)
    walk(r, ['h_info', 'h_time'])
    r.choose(0)
    walk(r, ['h_ok', 'bed', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['word:梅', 'word:梅まつり', 'word:満開', 'grammar:g-de-ga-arimasu']))
  })

  it('slip: only the business-mail reply gets a note, then the two casual replies (+1 each)', () => {
    const free = choiceOf('free')
    const slip = free.options.findIndex((o) => o.etiquette)
    expect(free.options[slip]?.text.raw).toContain('のちほどご連絡いたします')
    expect(free.options.filter((o) => o.etiquette).length).toBe(1)
    expect(free.options[slip]?.effects).toBeUndefined()
    const r = start('free')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('free_again')
    expect(choiceOf('free_again').options.map((o) => [o.next, o.etiquette, o.effects?.relationships])).toEqual([
      ['h_where', undefined, { partner: 1 }],
      ['h_where', undefined, { partner: 1 }],
    ])
  })

  it('a plain wish branches to h_ask, where ハルト says it with でがある, then h_ume', () => {
    const r = start('ume_q')
    expect(r.submit('梅を見に行きたい')).toEqual({ correct: true })
    walk(r, ['h_ask'])
    expect(nodeOf(r)).toBe('h_ume')
    expect(lineText('h_ask')).toContain('中央公園で梅まつりがある')
  })

  it('the other choices are fine and the plan is fixed: Sunday 十一時, いつもの改札', () => {
    for (const id of ['info', 'time']) for (const o of choiceOf(id).options) expect(o.etiquette, id).toBeUndefined()
    expect(choiceOf('time').options.map((o) => o.next)).toEqual(['h_ok', 'h_ok'])
    expect(lineText('h_ok')).toContain('日曜十一時、いつもの改札')
    expect(lineText('home')).toContain('中央公園で梅まつりがある')
    expect(lineText('h_ume')).toContain('中央公園で梅まつりがある')
  })

  it('every accepted answer of ume_q, in kanji and in kana, goes on', () => {
    const n = inputOf('ume_q')
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('ume_q')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('h_ume')
      }
    }
    for (const b of n.branches ?? []) for (const a of b.accept) {
      const r = start('ume_q')
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe(b.next)
    }
  })

  it.each(['うん', 'どこでもいい', '水族館に行きたい', '中央公園に梅まつりがあるんだって'])('ume_q rejects %s', (answer) => {
    expect(start('ume_q').submit(answer)).toEqual({ correct: false })
  })

  it('f-m only, meets the minimums, home 夜 slot before the review', () => {
    expect(quest.profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day60.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day60-ume-plan')).toBe(ids.indexOf('review') - 1)
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day60-ume-plan')).toMatchObject({ location: 'home', time: '夜' })
  })
})
