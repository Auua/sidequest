// Scripted playthrough of the real day81-tanaka-quiet quest (content/quests/day81/tanaka-quiet.yaml) with QuestRunner.
// Day 81, 夕方 at the office (Thu 18 Feb; all profiles): 田中先輩 is quiet the day before the announcement; 中村さん asks
// (ような気がしませんか; typed reply, doubting branches to naka_doubt); the player doesn't push (the slip is asking
// about the transfer outright); 田中先輩 will tell her tomorrow.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day81/tanaka-quiet.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 81,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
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
const node = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (!n) throw new Error(id)
  return n
}
const text = (q: CompiledQuest, id: string): string => {
  const n = node(q, id)
  return 'text' in n && n.text ? n.text.raw : ''
}
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())

function play(q: CompiledQuest, reply: string, mid: string, pick: number, flags: StoryState['flags'] = {}) {
  const r = new QuestRunner(q, fresh(flags))
  walk(r, ['open', 'look', 'naka_ask'])
  expect(r.submit('元気です')).toEqual({ correct: false })
  expect(r.submit(reply)).toEqual({ correct: true })
  walk(r, [mid, 'think'])
  r.choose(pick)
  walk(r, ['tanaka_thanks', 'tanaka_suzuki'])
  r.choose(pick)
  walk(r, ['tanaka_time', 'tanaka_tomorrow'])
  r.choose(pick)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual(flags)
  return r
}

describe('day81-tanaka-quiet playthrough', () => {
  it('agreeing and doubting both reach the end and teach ような気がする', () => {
    for (const q of [fm, mm]) {
      for (const r of [play(q, '私もそんな気がします', 'naka_agree', 0), play(q, '気のせいじゃないですか', 'naka_doubt', 1)]) {
        expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-you-na-ki-ga-suru']))
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(14)
      }
    }
  })

  it('reads no flags: tanaka_knows makes no difference', () => {
    play(fm, 'そうですね', 'naka_agree', 0, { tanaka_knows: 'yes' })
    play(fm, 'そうですか', 'naka_doubt', 1, { tanaka_knows: 'no' })
  })

  it('slip: asking about the transfer outright gets a note, then only the two remaining options', () => {
    const a = node(fm, 'approach')
    if (a.type !== 'choice') throw new Error('approach')
    expect(a.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(fm, 'approach')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('approach_again')
    const again = node(fm, 'approach_again')
    if (again.type !== 'choice') throw new Error('approach_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('異動'))).toBe(false)
    r.choose(0)
    expect(nodeOf(r)).toBe('tanaka_thanks')
  })

  it('ような気がする is in the text; 田中先輩 keeps the news for tomorrow', () => {
    expect(text(fm, 'open')).toContain('静かなような気がする')
    expect(text(fm, 'naka_ask')).toContain('ような気がしませんか')
    expect(text(fm, 'tanaka_time')).toContain('この間のような気がする')
    expect(text(fm, 'close')).toContain('変わるような気がした')
    expect(text(fm, 'tanaka_tomorrow')).toContain('明日')
    for (const id of Object.keys(fm.nodes)) expect(text(fm, id)).not.toContain('横浜')
  })

  it('every accepted and branch answer goes where it should', () => {
    const n = node(fm, 'reply_q')
    if (n.type !== 'input') throw new Error('reply_q')
    for (const a of n.accept) {
      const r = start(fm, 'reply_q')
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe('naka_agree')
    }
    for (const a of n.branches?.[0]?.accept ?? []) {
      const r = start(fm, 'reply_q')
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe('naka_doubt')
    }
  })

  it.each(['いいえ', '元気です', '異動ですか'])('reply_q rejects %s', (a) => {
    expect(start(fm, 'reply_q').submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day81.yaml: the office 夕方 slot comes second', () => {
    const day = parseDayYaml(readFileSync('content/days/day81.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day81-tanaka-quiet', location: 'office', time: '夕方' })
  })
})
