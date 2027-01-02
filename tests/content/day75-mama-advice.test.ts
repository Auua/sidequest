// Scripted playthrough of the real day75-mama-advice quest (content/quests/day75/mama-advice.yaml) with QuestRunner.
// Day 75, 夜 at home (Fri 12 Feb, all profiles, family LINE): f-m tells 母 about ハルト and tomorrow's visit (父:
// よかったな); other profiles get 母's and 父's advice for the client visit on the 24th. ことはない on both paths;
// といい review; one etiquette slip per path.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day75/mama-advice.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 75,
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

describe('day75-mama-advice playthrough', () => {
  for (const [name, get] of [['f-f', () => ff], ['m-m', () => mm]] as const) {
    it(`${name}: the client visit, ことはない and といい`, () => {
      const q = get()
      const r = new QuestRunner(q, fresh())
      walk(r, ['home', 'mama_hi'])
      r.choose(0)
      walk(r, ['mama_work'])
      expect(r.submit('忙しい')).toEqual({ correct: false })
      expect(r.submit('二十四日に部長と取引先に行くんだ')).toEqual({ correct: true })
      walk(r, ['mama_advice'])
      r.choose(1)
      walk(r, ['papa_advice'])
      r.choose(0)
      walk(r, ['papa_card_ok', 'mama_luck', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-koto-wa-nai', 'grammar:g-to-ii-tara-ii']))
    })
  }

  it('f-m: telling 母 about ハルト, ことはない and といい, 父 よかったな', () => {
    const r = new QuestRunner(fm, fresh())
    walk(r, ['home', 'mama_hi'])
    r.choose(1)
    walk(r, ['mama_what'])
    expect(r.submit('友だち')).toEqual({ correct: false })
    expect(r.submit('うん、実は、お付き合いしている人がいるの')).toEqual({ correct: true })
    walk(r, ['mama_yatta'])
    r.choose(0)
    walk(r, ['visit', 'mama_wow', 'mama_rush'])
    r.choose(0)
    walk(r, ['mama_greet_ok', 'papa_silent', 'papa_yokatta', 'mama_laugh'])
    r.choose(1)
    walk(r, ['close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-koto-wa-nai', 'grammar:g-to-ii-tara-ii']))
  })

  it('reply routes by profile; the other options lead on the same way', () => {
    for (const [q, next] of [[fm, 'mama_what'], [ff, 'mama_work'], [mm, 'mama_work']] as const) {
      for (const i of [0, 1]) {
        const r = start(q, 'reply')
        r.choose(i)
        expect(nodeOf(r)).toBe(next)
      }
    }
    for (const [id, i, next] of [['nervous', 0, 'papa_advice'], ['card', 1, 'papa_card_ok'], ['about_him', 1, 'visit'], ['greet', 1, 'mama_greet_ok'], ['papa_reply', 0, 'close']] as const) {
      const r = start(fm, id)
      r.choose(i)
      expect(nodeOf(r)).toBe(next)
    }
  })

  for (const [q, id, again, ok, word] of [
    [() => ff, 'card', 'card_again', 'papa_card_ok', 'すべらせて'],
    [() => fm, 'greet', 'greet_again', 'mama_greet_ok', '彼女です'],
  ] as const) {
    it(`slip at ${id} → ${again} with the two remaining`, () => {
      const c = node(q(), id)
      if (c.type !== 'choice') throw new Error(id)
      expect(c.options.filter((o) => o.etiquette).length).toBe(1)
      const r = start(q(), id)
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe(again)
      const a = node(q(), again)
      if (a.type !== 'choice') throw new Error(again)
      expect(a.options).toHaveLength(2)
      expect(a.options.some((o) => o.text.raw.includes(word))).toBe(false)
      r.choose(0)
      expect(nodeOf(r)).toBe(ok)
    })
  }

  it('ことはない on both paths; 父 says よかったな in f-m; no ハルト outside f-m', () => {
    expect(text(ff, 'mama_advice')).toContain('心配することはない')
    expect(text(ff, 'papa_advice')).toContain('急ぐことはありません')
    expect(text(ff, 'papa_advice')).toContain('話すといい')
    expect(text(fm, 'mama_wow')).toContain('心配することはない')
    expect(text(fm, 'mama_rush')).toContain('急ぐことはない')
    expect(text(fm, 'mama_greet_ok')).toContain('うまくいくといいね')
    expect(text(fm, 'papa_yokatta')).toBe('よかったな。')
    expect(text(fm, 'home')).toContain('生チョコ')
    expect(text(ff, 'home')).toContain('暗証番号')
    for (const id of ['home', 'reply', 'close']) expect(JSON.stringify(node(ff, id))).not.toContain('ハルト')
  })

  it('every accepted answer goes on (work_q, tell_q)', () => {
    for (const [q, id, next] of [[ff, 'work_q', 'mama_advice'], [fm, 'tell_q', 'mama_yatta']] as const) {
      const n = node(q, id)
      if (n.type !== 'input') throw new Error(id)
      for (const a of n.accept) {
        const r = start(q, id)
        expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
        expect(nodeOf(r), a.raw).toBe(next)
      }
    }
  })

  it.each(['友だち', '違うよ', 'うん', '彼氏がいない'])('tell_q rejects %s', (a) => {
    expect(start(fm, 'tell_q').submit(a)).toEqual({ correct: false })
  })

  it.each(['忙しい', 'うん', '二十五日に取引先に行く'])('work_q rejects %s', (a) => {
    expect(start(ff, 'work_q').submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles, a phone scene, and meets the authoring minimums', () => {
    const parsed = parseQuestYaml(SRC)
    expect(parsed.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(parsed.presentation).toBe('phone')
    for (const q of [ff, fm]) {
      const nodes = Object.values(q.nodes)
      expect(nodes.length).toBeGreaterThanOrEqual(12)
      expect(nodes.length).toBeLessThanOrEqual(30)
      for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    }
  })
})
