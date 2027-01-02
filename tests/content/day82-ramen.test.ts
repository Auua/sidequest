// Scripted playthrough of the real day82-ramen quest (content/quests/day82/ramen.yaml) with QuestRunner.
// Day 82, 夜 at the ラーメン屋 (story ruling 6): dinner with 田中先輩 after the transfer news; Vつもりはない／
// つもりだった／たつもり, ば〜のに review. Reads tanaka_knows (f-m only; yes → the boyfriend path); sets none.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day82/ramen.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 82,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mm = await compileFixture(SRC, 'm-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (id: string, q: CompiledQuest = fm) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const inputOf = (id: string, q: CompiledQuest = fm) => {
  const n = q.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const lineText = (id: string, q: CompiledQuest = fm) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r), id).toBe(id)
    r.advance()
  }
}
const start = (id: string, q: CompiledQuest = fm) => new QuestRunner({ ...q, start: id }, fresh())

const toWhy = (r: QuestRunner, reply = 0) => {
  walk(r, ['open', 't_order', 't_sorry', 't_cant'])
  r.choose(reply)
  walk(r, ['t_noni', 'ramen_comes'])
}
const fromQuit = (r: QuestRunner, feel: string, feelNode: string, help: string, helpNode: string) => {
  walk(r, ['t_quit'])
  expect(r.submit(feel)).toEqual({ correct: true })
  walk(r, [feelNode, 't_heiki', 't_suzuki'])
  expect(r.submit(help)).toEqual({ correct: true })
  walk(r, [helpNode, 't_yokohama'])
  r.choose(0)
  walk(r, ['t_promise', 'close'])
  expect(r.view().kind).toBe('end')
}

describe('day82-ramen playthrough', () => {
  it('f-m with tanaka_knows = yes: she guesses, 田中先輩 tells her about living together in 横浜', () => {
    for (const opt of [0, 1]) {
      const r = new QuestRunner(fm, fresh({ tanaka_knows: 'yes' }))
      toWhy(r)
      expect(nodeOf(r)).toBe('guess')
      r.choose(opt)
      walk(r, ['t_live', 't_live2'])
      fromQuit(r, '寂しくなります', 't_lonely', '任せてください', 't_trust')
      expect(r.state.flags).toEqual({ tanaka_knows: 'yes' })
      const taught = r.state.taughtToday
      expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
      expect(taught).toEqual(expect.arrayContaining(['word:暮らす', 'grammar:g-tsumori-wa-nai', 'grammar:g-ba-noni', 'grammar:g-koto-ni-natte-iru']))
    }
  })

  it('f-m with tanaka_knows = no or unset: family reasons, no boyfriend line', () => {
    for (const flags of [{ tanaka_knows: 'no' }, {}] as StoryState['flags'][]) {
      const r = new QuestRunner(fm, fresh(flags))
      toWhy(r, 1)
      walk(r, ['t_family'])
      fromQuit(r, 'おめでとうございます', 't_congrats', '自信がないです', 't_doubt')
      expect(r.state.flags).toEqual(flags)
    }
  })

  it('other profiles: family reasons; all targets on the path', () => {
    const r = new QuestRunner(mm, fresh())
    toWhy(r)
    walk(r, ['t_family'])
    fromQuit(r, '寂しいです', 't_lonely', '頑張ります', 't_trust')
    expect(r.state.flags).toEqual({})
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-tsumori-wa-nai', 'grammar:g-ba-noni', 'grammar:g-koto-ni-natte-iru']))
    expect(lineText('t_family', mm)).toContain('家族のこと')
    expect(lineText('t_family', mm)).not.toContain('彼')
  })

  it('slip: only blaming her for not telling first gets a note, then only the two good options', () => {
    const reply = choiceOf('reply')
    expect(reply.options.filter((o) => o.etiquette).length).toBe(1)
    const slip = reply.options.findIndex((o) => o.etiquette)
    expect(reply.options[slip]?.text.raw).toContain('言ってくれなかった')
    const r = start('reply')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('reply_again')
    expect(choiceOf('reply_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['t_noni', undefined],
      ['t_noni', undefined],
    ])
  })

  it('the other choices are both fine', () => {
    for (const id of ['guess', 'last']) expect(choiceOf(id).options.every((o) => !o.etiquette)).toBe(true)
    expect(choiceOf('guess').options.map((o) => o.next)).toEqual(['t_live', 't_live'])
    expect(choiceOf('last').options.map((o) => o.next)).toEqual(['t_promise', 't_promise'])
  })

  it('every accepted answer goes on (feel_q, help_q); wrong answers are rejected', () => {
    for (const [id, want, branchWant] of [
      ['feel_q', 't_lonely', 't_congrats'],
      ['help_q', 't_trust', 't_doubt'],
    ] as const) {
      const n = inputOf(id)
      for (const a of n.accept) {
        const r = start(id)
        expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
        expect(nodeOf(r), a.raw).toBe(want)
      }
      for (const a of n.branches![0]!.accept) {
        const r = start(id)
        expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
        expect(nodeOf(r), a.raw).toBe(branchWant)
      }
    }
    for (const a of ['はい', 'ありがとうございます', '大丈夫です', '悲しいです']) expect(start('feel_q').submit(a), a).toEqual({ correct: false })
    for (const a of ['はい', '大丈夫です', '無理です', '寂しくなります']) expect(start('help_q').submit(a), a).toEqual({ correct: false })
  })

  it('the grammar lines show つもり, ば〜のに and ことになる', () => {
    expect(lineText('t_sorry')).toContain('もっと早く言うつもりだった')
    expect(lineText('ramen_comes')).toContain('聞けたつもりだった')
    expect(lineText('t_quit')).toContain('辞めるつもりはない')
    expect(lineText('t_heiki')).toContain('平気なつもりだった')
    expect(lineText('t_noni')).toContain('早く話せば')
    expect(lineText('t_yokohama')).toContain('近ければ')
    expect(lineText('t_suzuki')).toContain('見てあげることになる')
    expect(lineText('t_live')).toContain('一緒に暮らす')
  })

  it('is compiled for every profile; the day 82 slot is ramen 夜', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day82-ramen')
    const n = Object.keys(fm.nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    for (const node of Object.values(fm.nodes))
      if (node.type === 'line' || node.type === 'choice' || node.type === 'input') expect(node.hints.ja.raw && node.hints.note.raw && node.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day82.yaml', 'utf8'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day82-ramen')).toMatchObject({ location: 'ramen', time: '夜' })
  })
})
