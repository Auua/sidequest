// Scripted playthrough of the real day220-ren-tanabata quest (content/quests/day220/ren-tanabata.yaml) with QuestRunner.
// Day 220, 夕方 outside ３０４ (Wed 7 July, 七夕; all profiles): 中島さん hangs the 保育園's small 笹 on the door (the
// corridor rule); 蓮くん's 短冊 「しんかんせんの うんてんしに なれますように　れん」; telling him it's hard is the slip;
// typed: his quiz, 一年に一回; the cloudy sky and たとえ曇っていても. Both targets on all-profile nodes without variants.
// nakajima +1; no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day220/ren-tanabata.yaml', 'utf8')
const TARGETS = ['g-datte-mon', 'g-tatoe-temo']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 220,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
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
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n ? JSON.stringify(n.text) : ''
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, reply: 0 | 1 | 'slip', typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'ren_hi', 'nakajima_hi', 'nakajima_rule', 'n_tanzaku'])
  r.choose(a)
  walk(r, ['nakajima_before', 'ren_datte'])
  expect(nodeOf(r)).toBe('c_reply')
  if (reply === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_ren', 'nakajima_smooth'])
    expect(nodeOf(r)).toBe('c_reply_again')
    r.choose(a)
  } else r.choose(reply)
  walk(r, ['ren_ride', 'n_hang'])
  expect(nodeOf(r)).toBe('q_quiz')
  for (const wrong of ['二回', '毎日', '一回も']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['ren_pinpon', 'ren_cloud', 'nakajima_tatoe', 'ren_relief', 'nakajima_bath', 'ren_bath', 'nakajima_thanks'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day220-ren-tanabata playthrough', () => {
  it.each([
    [0, 0, '一回'],
    [1, 1, '一年に一回だけ'],
    [0, 'slip', '年に一度'],
    [1, 'slip', '七夕の日だけ'],
  ] as const)('choices %s, reply %s, typed %s: both targets, nakajima +1, no flags', (a, reply, typed) => {
    for (const q of quests) {
      const r = play(q, a, reply, typed)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ nakajima: 1 })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
      expect(r.state.taughtToday).toContain('grammar:g-tewa-ikenai')
    }
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums', () => {
    const p = parseQuestYaml(SRC)
    expect(p.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(p.review)
    const n = Object.keys(quests[0]!.nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
  })

  it('targets sit on all-profile nodes without variants', () => {
    const where: Record<string, string[]> = {
      'g-datte-mon': ['ren_datte', 'ren_relief', 'ren_bath'],
      'g-tatoe-temo': ['nakajima_tatoe', 'close'],
      'g-tewa-ikenai': ['nakajima_rule'],
    }
    const raw = parseQuestYaml(SRC)
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = raw.nodes[id]
        expect(n && 'variants' in n ? n.variants : undefined, id).toBeUndefined()
        for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect(new Set(quests.map((q) => textOf(q, id))).size, id).toBe(1)
      }
  })

  it('the 短冊 is the controller ruling verbatim', () => {
    expect(textOf(quests[0]!, 'n_tanzaku')).toContain('しんかんせんの うんてんしに なれますように　れん')
  })

  it('蓮くん says お兄ちゃん to male players only', () => {
    quests.forEach((q, i) => {
      for (const id of ['ren_hi', 'ren_ride']) {
        expect(textOf(q, id).includes('兄'), `${PROFILES[i]} ${id}`).toBe(PROFILES[i]!.startsWith('m'))
        expect(textOf(q, id).includes('姉'), `${PROFILES[i]} ${id}`).toBe(PROFILES[i]!.startsWith('f'))
      }
    })
  })

  it('slip: "it is hard" gets a note, then only the two cheering replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_reply').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_reply_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('day220.yaml: ren-tanabata is the home 夕方 slot after koshi, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day220.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day220-ren-tanabata', location: 'home', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
