// Scripted playthrough of the real day278-friday quest (content/quests/day278/friday.yaml) with QuestRunner.
// Day 278, 夕方 at the office (Fri 3 Sep; all profiles): 鈴木さん goes through 藤井さん's wrong answers on past paper 5
// (七十四点) and won't go home (帰ろうとしない); calling out the answer is the slip; 部長: よほど好きだとみえる, sends
// them home (the rest on Monday's train); 藤井さん starts paper 6 tomorrow. Targets g-you-to-shinai, g-to-mieru.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day278/friday.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 278,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = await Promise.all((['f-m', 'f-f', 'm-f', 'm-m'] as const).map((p) => compileFixture(SRC, p)))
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const TARGETS = ['g-you-to-shinai', 'g-to-mieru']

const play = (q: CompiledQuest, answer: 0 | 1 | 'slip', again: 0 | 1, bucho: 0 | 1, bye: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_desk', 'suzuki_teach', 'fujii_late', 'suzuki_one_more', 'n_wont'])
  expect(nodeOf(r)).toBe('c_answer')
  if (answer === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_suzuki'])
    expect(nodeOf(r)).toBe('c_answer_again')
    r.choose(again)
  } else r.choose(answer)
  walk(r, ['fujii_got', 'suzuki_glad', 'n_bucho', 'bucho_mieru'])
  r.choose(bucho)
  walk(r, ['bucho_nod', 'bucho_send', 'suzuki_yes', 'fujii_thanks'])
  r.choose(bye)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day278-friday playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 0, 1, 1],
    ['slip', 0, 0, 1],
    ['slip', 1, 1, 0],
  ] as const)('answer %s / again %s / bucho %s / bye %s: fujii +1, targets taught, no flags', (a, g, b, y) => {
    for (const q of all) {
      const r = play(q, a, g, b, y)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ fujii: 1 })
      for (const t of [...TARGETS, 'g-ba-ii']) expect(r.state.taughtToday).toContain(`grammar:${t}`)
    }
  })

  it('targets sit on nodes with the same text in every profile (no variants)', () => {
    const where: Record<string, string[]> = {
      'g-you-to-shinai': ['n_wont', 'bucho_nod'],
      'g-to-mieru': ['bucho_mieru', 'close'],
      'g-ba-ii': ['suzuki_teach', 'bucho_send'],
    }
    const [fm] = all as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'n_wont')).toContain('帰ろうとしない')
    expect(textOf(fm, 'bucho_nod')).toContain('帰ろうとしないだろう')
    expect(textOf(fm, 'bucho_mieru')).toContain('よほど好きだとみえる')
    expect(textOf(fm, 'close')).toContain('よほど楽しかったとみえる')
    for (const n of Object.values(parseQuestYaml(SRC).nodes)) expect('variants' in n && n.variants).toBeFalsy()
  })

  it('the facts: 七十四 on paper 5, the rest on Monday\'s train, paper 6 from tomorrow, the shower stops', () => {
    const q = all[0] as CompiledQuest
    expect(textOf(q, 'n_desk')).toContain('五回目の過去問')
    expect(textOf(q, 'n_desk')).toContain('「七十四」')
    expect(textOf(q, 'bucho_send')).toContain('月曜日の朝の電車')
    expect(textOf(q, 'fujii_thanks')).toContain('あしたから、六回目の過去問')
    expect(textOf(q, 'open')).toContain('夕立')
    expect(textOf(q, 'close')).toContain('夕立はやんで')
  })

  it('slip: calling out the answer gets a note, then two plain answers', () => {
    const q = all[0] as CompiledQuest
    const opts = choiceOf(q, 'c_answer').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_answer_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles; unreviewed or ai-checked; authoring minimums; day278.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day278.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day278-friday', location: 'office', time: '夕方' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
