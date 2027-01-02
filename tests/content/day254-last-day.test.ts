// Scripted playthrough of the real day254-last-day quest (content/quests/day254/last-day.yaml). Day 254, 夕方 at the
// office (Tue 10 August; all profiles): the 夕立 at six; 鈴木さん came 傘を持たずに; 部長: 外に出ないこと、急がずに;
// everyone's お盆 (高橋さん's wife: 食べすぎないこと; 藤井さん's mother: 食べずに帰ってくること). A stranger's umbrella
// from the stand is the slip. Targets g-zu-ni, g-koto-meirei. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day254/last-day.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 254,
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, umbrella: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'suzuki_umbrella'])
  expect(nodeOf(r)).toBe('c_umbrella')
  if (umbrella === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['nakamura_slip'])
    expect(nodeOf(r)).toBe('c_umbrella_again')
    r.choose(a)
  } else r.choose(umbrella)
  walk(r, ['bucho_wait', 'takahashi_sit', 'nakamura_plans', 'takahashi_osaka', 'fujii_sendai', 'fujii_line', 'fujii_feast', 'suzuki_plan', 'nakamura_own', 'bucho_own'])
  expect(nodeOf(r)).toBe('c_player')
  r.choose(a)
  walk(r, ['fujii_reply', 'rain_stops', 'takahashi_bye', 'fujii_bye'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day254-last-day playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, umbrella %s: both targets taught, no flags', (a, umbrella) => {
    for (const q of quests) {
      const r = play(q, a, umbrella)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-zu-ni', 'g-koto-meirei']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on the same nodes, with the same text, in every profile', () => {
    const where: Record<string, string[]> = {
      'g-zu-ni': ['suzuki_umbrella', 'bucho_wait', 'fujii_line'],
      'g-koto-meirei': ['bucho_wait', 'takahashi_osaka', 'fujii_line'],
    }
    const [fm] = quests as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of quests) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'suzuki_umbrella')).toContain('傘を持たずに来')
    expect(textOf(fm, 'bucho_wait')).toContain('外に出ないこと')
    expect(textOf(fm, 'bucho_wait')).toContain('急がずに')
    expect(textOf(fm, 'takahashi_osaka')).toContain('食べすぎないこと')
    expect(textOf(fm, 'fujii_line')).toContain('食べずに帰ってくること')
  })

  it('the facts: 大阪 and 仙台 on the 12th, 鈴木さん to the 17th, 部長 in on the 12th, the 13th 九時十二分', () => {
    const q = quests[0] as CompiledQuest
    expect(textOf(q, 'takahashi_osaka')).toContain('あさっての朝、家内と、大阪の実家')
    expect(textOf(q, 'fujii_sendai')).toContain('あさって、仙台')
    expect(textOf(q, 'fujii_line')).toContain('十二日は、新幹線')
    expect(textOf(q, 'suzuki_plan')).toContain('十七日も休み')
    expect(textOf(q, 'bucho_own')).toContain('十二日は会社')
    expect(textOf(q, 'bucho_own')).toContain('十三日の朝の新幹線')
    expect(choiceOf(q, 'c_player').options[0]?.text.raw ?? '').toContain('九時十二分')
    expect(textOf(q, 'fujii_bye')).toContain('十七日')
    expect(textOf(q, 'close')).toContain('山本も守る')
  })

  it("slip: a stranger's umbrella gets a note, then the two remaining answers", () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_umbrella').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_umbrella_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles; unreviewed or ai-checked; authoring minimums; day254.yaml slot after day254-rules', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles ?? ['f-m', 'f-f', 'm-f', 'm-m']).toHaveLength(4)
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day254.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day254-last-day', location: 'office', time: '夕方' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
