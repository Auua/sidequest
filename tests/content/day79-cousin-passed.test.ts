// Scripted playthrough of the real day79-cousin-passed quest (content/quests/day79/cousin-passed.yaml) with QuestRunner.
// Day 79, 夜 at home (Tue 16 Feb, all profiles, family LINE): 陽太くん passed a private 中学 entrance exam; おばあちゃん's
// ますように, the typed congratulations to 陽太くん via 健太さん, his ちゃん／くん per player gender.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day79/cousin-passed.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (): StoryState => ({
  day: 79,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mf = await compileFixture(SRC, 'm-f')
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

describe('day79-cousin-passed playthrough', () => {
  for (const [name, get, call] of [['f-m', () => fm, '{player}ちゃん'], ['m-f', () => mf, '{player}くん']] as const) {
    it(`${name}: the news, おばあちゃん's prayer, the message to 陽太くん`, () => {
      const q = get()
      const r = new QuestRunner(q, fresh())
      walk(r, ['home', 'mama_photo', 'photo', 'obaachan_pray', 'papa'])
      r.choose(0)
      walk(r, ['mama_more', 'memory', 'mama_send'])
      expect(r.submit('すごい')).toEqual({ correct: false })
      expect(r.submit('陽太くん、合格おめでとう！')).toEqual({ correct: true })
      walk(r, ['kenta', 'yota', 'obaachan_spring'])
      r.choose(1)
      walk(r, ['close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-masu-you-ni')
      expect(text(q, 'yota').startsWith(call)).toBe(true)
    })
  }

  it('reply: asking about the first choice goes to reply_again with the two remaining', () => {
    const c = node(fm, 'reply')
    if (c.type !== 'choice') throw new Error('reply')
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(fm, 'reply')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('reply_again')
    const a = node(fm, 'reply_again')
    if (a.type !== 'choice') throw new Error('reply_again')
    expect(a.options).toHaveLength(2)
    expect(a.options.some((o) => o.text.raw.includes('第一志望'))).toBe(false)
    for (const [id, i] of [['reply', 1], ['reply_again', 0], ['reply_again', 1]] as const) {
      const r2 = start(fm, id)
      r2.choose(i)
      expect(nodeOf(r2)).toBe('mama_more')
    }
    for (const q of [fm, mf]) {
      const r3 = start(q, 'reply2')
      r3.choose(0)
      expect(nodeOf(r3)).toBe('close')
    }
  })

  it('ますように／祈る and the canon callbacks', () => {
    expect(text(fm, 'obaachan_pray')).toContain('合格しますようにって')
    expect(text(fm, 'obaachan_spring')).toContain('なれますように')
    expect(text(fm, 'close')).toContain('なりますように')
    expect(text(fm, 'memory')).toContain('大吉')
    expect(text(fm, 'memory')).toContain('学問')
    const r2 = node(mf, 'reply2')
    if (r2.type !== 'choice') throw new Error('reply2')
    expect(r2.options[1]?.text.raw).toContain('俺も')
  })

  it('every accepted answer goes on (msg_q)', () => {
    const n = node(fm, 'msg_q')
    if (n.type !== 'input') throw new Error('msg_q')
    for (const a of n.accept) {
      const r = start(fm, 'msg_q')
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe('kenta')
    }
  })

  it.each(['すごい', 'よかった', '中学でも頑張ってね', '残念だったね'])('msg_q rejects %s', (a) => {
    expect(start(fm, 'msg_q').submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles, a phone scene, and meets the authoring minimums', () => {
    const parsed = parseQuestYaml(SRC)
    expect(parsed.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(parsed.presentation).toBe('phone')
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })
})
