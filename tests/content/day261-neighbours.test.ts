// Scripted playthrough of the real day261-neighbours quest (content/quests/day261/neighbours.yaml) with QuestRunner. Day
// 261, 夕方 at グリーンハイツ (Tue 17 August; all profiles): the plants back from 佐藤さん's ３０６ (basil tips pinched),
// the おせんべい and 父's 二キロ of rice (offering money is the slip); 中島さん and 蓮くん (３０４): their box, 蓮くん not
// yet used to early mornings again, his tomato still green. Targets g-chau-toku-teru, g-ni-nareru on nodes every
// profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day261/neighbours.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 261,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = [
    await compileFixture(SRC, 'f-m'),
    await compileFixture(SRC, 'f-f'),
    await compileFixture(SRC, 'm-f'),
    await compileFixture(SRC, 'm-m'),
  ]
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, slip: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'sato_door', 'sato_plants', 'balcony'])
  expect(nodeOf(r)).toBe('c_thanks')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['money_slip'])
    expect(nodeOf(r)).toBe('thanks_again')
  }
  r.choose(a)
  walk(r, ['sato_senbei', 'rice_give', 'sato_rice', 'sato_joke', 'carry', 'corridor', 'nakajima_hi'])
  expect(nodeOf(r)).toBe('c_jikka')
  r.choose(a)
  walk(r, ['ren_sleepy', 'nakajima_sleepy', 'ren_mumble'])
  expect(nodeOf(r)).toBe('c_gift')
  r.choose(a)
  walk(r, ['nakajima_gift', 'ren_thanks', 'ren_tomato', 'ren_promise', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day261-neighbours playthrough', () => {
  it.each([
    [0, false],
    [1, false],
    [0, true],
    [1, true],
  ] as const)('choice %s, slip %s: both targets taught, sato +1, nakajima +1, no flags', (a, slip) => {
    for (const q of all) {
      const r = play(q, a, slip)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1, nakajima: 1 })
      expect(r.state.taughtToday).toContain('grammar:g-chau-toku-teru')
      expect(r.state.taughtToday).toContain('grammar:g-ni-nareru')
    }
  })

  it('targets sit on nodes every profile sees, with the same text', () => {
    const fm = all[0] as CompiledQuest
    for (const q of all) {
      for (const id of ['sato_plants', 'sato_joke', 'nakajima_sleepy', 'nakajima_gift', 'ren_tomato']) {
        expect(teachIds(q, id)).toContain('grammar:g-chau-toku-teru')
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
      for (const id of ['sato_joke', 'nakajima_sleepy']) {
        expect(teachIds(q, id)).toContain('grammar:g-ni-nareru')
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
    }
    expect(textOf(fm, 'sato_plants')).toContain('摘んどいた')
    expect(textOf(fm, 'sato_plants')).toContain('出てきてる')
    expect(textOf(fm, 'sato_joke')).toContain('ベランダに、すっかり慣れちゃって')
    expect(textOf(fm, 'nakajima_sleepy')).toContain('早起きに慣れなくて')
    expect(textOf(fm, 'nakajima_sleepy')).toContain('朝寝坊してた')
    expect(textOf(fm, 'nakajima_gift')).toContain('もらっちゃった')
    expect(textOf(fm, 'ren_tomato')).toContain('水やってた')
  })

  it("canon: ３０６ and ３０４, the basil tips, 父's 二キロ, the tomato still green (red on Thu 19), the promise", () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'open')).toContain('３０６')
    expect(textOf(fm, 'corridor')).toContain('３０４')
    expect(textOf(fm, 'sato_rice')).toContain('二キロ')
    expect(textOf(fm, 'ren_tomato')).toContain('まだ緑')
    for (const q of all) for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toMatch(/赤くなったよ|ハルト/)
  })

  it('蓮くん says お姉ちゃん to a female player and お兄ちゃん to a male one', () => {
    const [fm, ff, mf, mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    for (const q of [fm, ff]) for (const id of ['ren_thanks', 'ren_promise']) expect(textOf(q, id)).toContain('お姉ちゃん')
    for (const q of [mf, mm]) for (const id of ['ren_thanks', 'ren_promise']) expect(textOf(q, id)).toContain('お兄ちゃん')
  })

  it('slip: offering money gets a note, then only the two good options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_thanks').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('お金')
    expect(choiceOf(fm, 'thanks_again').options.map((o) => o.next)).toEqual(['sato_senbei', 'sato_senbei'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day261.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day261.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day261-neighbours', location: 'home', time: '夕方' })
  })
})
