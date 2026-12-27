// Scripted playthrough of the real day196-photos quest (content/quests/day196/photos.yaml) with QuestRunner.
// Day 196, 昼 at home (Sun 13 June, heavy rain; all profiles): newspaper in the wet trainers, yesterday's 月見寺 photos
// to the family group (父 polite, 母), the SNS post (strangers' faces is the slip), the companion's LINE (藤井さん;
// ハルト in f-m, +1). Target g-dake-de on nodes with no variant.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day196/photos.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 196,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
  mm = await compileFixture(SRC, 'm-m')
}, 60000)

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
const speakerOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'speaker' in n ? n.speaker : undefined
}
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const play = (q: CompiledQuest, shoes: number, pick: number, reply: number, sns: number, line: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'shoes'])
  r.choose(shoes)
  walk(r, ['photos', 'album'])
  r.choose(pick)
  walk(r, ['sent', 'chichi', 'mama'])
  r.choose(reply)
  r.choose(sns)
  if (sns === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['sns_slip'])
    expect(nodeOf(r)).toBe('sns_again')
    r.choose(0)
  }
  walk(r, ['sns_ok', 'comp_line'])
  r.choose(line)
  walk(r, ['comp_line2', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day196-photos playthrough', () => {
  it.each([
    [0, 0, 0, 0, 0],
    [1, 2, 1, 2, 1],
    [0, 1, 1, 1, 0],
  ])('shoes %i, pick %i, reply %i, sns %i, line %i: g-dake-de taught; no flags', (shoes, pick, reply, sns, line) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, shoes, pick, reply, sns, line)
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-dake-de')
    }
  })

  it('f-m: the shy reply to ハルト adds partner +1; other profiles get none', () => {
    expect(play(fm, 0, 0, 0, 0, 0).state.relationships).toEqual({ partner: 1 })
    expect(play(fm, 0, 0, 0, 0, 1).state.relationships).toEqual({})
    for (const q of [ff, mm]) expect(play(q, 0, 0, 0, 0, 0).state.relationships).toEqual({})
  })

  it('the slip: posting strangers’ faces; sns_again offers only the two good options', () => {
    const opts = choiceOf(mm, 'sns').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('このまま載せる')
    expect(choiceOf(mm, 'sns_again').options).toHaveLength(2)
  })

  it('companion: 藤井さん in the base nodes, ハルト in f-m; 父 polite, 母 in the family group', () => {
    for (const id of ['comp_line', 'comp_line2']) {
      expect(speakerOf(ff, id), id).toBe('fujii')
      expect(speakerOf(mm, id), id).toBe('fujii')
      expect(speakerOf(fm, id), id).toBe('partner')
    }
    expect(textOf(fm, 'album')).toContain('二人で撮った一枚')
    expect(textOf(mm, 'album')).toContain('藤井さん')
    expect(speakerOf(mm, 'chichi')).toBe('chichi')
    expect(textOf(mm, 'chichi')).toMatch(/です。$/)
    for (const q of [ff, mm]) for (const n of Object.values(q.nodes)) if (n.type === 'line' || n.type === 'choice') {
      expect(n.text?.raw ?? '').not.toContain('ハルト')
      if (n.type === 'choice') for (const o of n.options) expect(o.effects?.relationships).toBeUndefined()
    }
  })

  it('g-dake-de sits on nodes with no variant (every profile sees the same sentence)', () => {
    const raw = parseQuestYaml(SRC).nodes
    for (const id of ['shoes', 'photos', 'mama', 'close']) {
      const n = raw[id]
      if (!n || !('hints' in n)) throw new Error(id)
      expect(n.variants, id).toBeUndefined()
      expect(n.teach?.grammar, id).toContain('g-dake-de')
      expect(textOf(mm, id), id).toContain('だけで')
      for (const q of [fm, ff, mm]) {
        const c = q.nodes[id]
        expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain('grammar:g-dake-de')
      }
    }
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(mm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day196.yaml: the photos are the first slot, at home at 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day196.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day196-photos', location: 'home', time: '昼' })
  })
})
