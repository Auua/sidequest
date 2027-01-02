// Scripted playthrough of the real day210-mama-call quest (content/quests/day210/mama-call.yaml) with QuestRunner.
// Day 210, 夜 at home (Sun 27 June; all profiles): 母's call; typed: home for お盆 from the 13th (Fri 13 – Mon 16 Aug);
// the 新幹線 is booked a month ahead (13 July; Month 7); 父 wears the 麦わら帽子 every day; 陽太くん laughed, then wanted
// one; giving 父's hat to 陽太くん is the slip; 陽太くん's 期末テスト; おばあちゃん's walk; 父 will meet her at the
// station. Targets g-kuse-ni and g-to-iu-koto-da on all-profile nodes without variants; the only variant is the f-m
// ハルト line in mama_who. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day210/mama-call.yaml', 'utf8')
const TARGETS = ['g-kuse-ni', 'g-to-iu-koto-da']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 210,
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && typeof n.text === 'string' ? n.text : JSON.stringify(n)
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const play = (q: CompiledQuest, a: 0 | 1, yota: 0 | 1 | 'slip', typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mama_hi', 'n_techo'])
  expect(nodeOf(r)).toBe('q_obon')
  for (const wrong of ['十二日から', '十四日', '土曜日から']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['mama_toiu', 'mama_shinkansen'])
  r.choose(a)
  walk(r, ['mama_who', 'mama_hat'])
  r.choose(a)
  walk(r, ['mama_yota', 'mama_yota_kuse'])
  expect(nodeOf(r)).toBe('c_yota')
  if (yota === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['mama_slip'])
    expect(nodeOf(r)).toBe('c_yota_again')
    r.choose(a)
  } else r.choose(yota)
  walk(r, ['mama_kimatsu', 'mama_obaachan', 'chichi'])
  r.choose(a)
  walk(r, ['chichi_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day210-mama-call playthrough', () => {
  it.each([
    [0, 0, '十三日から'],
    [1, 1, '八月十三日の金曜日から'],
    [0, 'slip', '13日から16日まで'],
    [1, 'slip', '金曜日から'],
  ] as const)('choices %s, yota %s, typed %s: both targets taught, no flags', (a, yota, typed) => {
    for (const q of quests) {
      const r = play(q, a, yota, typed)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes without variants', () => {
    const where: Record<string, string[]> = {
      'g-kuse-ni': ['mama_hat', 'mama_yota_kuse', 'mama_kimatsu'],
      'g-to-iu-koto-da': ['mama_toiu', 'mama_kimatsu', 'chichi'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect(new Set(quests.map((q) => textOf(q, id))).size, id).toBe(1)
      }
  })

  it('ハルト appears only in f-m (mama_who)', () => {
    quests.forEach((q, i) => {
      const all = Object.keys(q.nodes).map((id) => textOf(q, id)).join('\n')
      expect(all.includes('ハルト'), PROFILES[i]).toBe(PROFILES[i] === 'f-m')
    })
  })

  it('records the お盆 dates and leaves the booking for 13 July', () => {
    const body = SRC.split('\n').filter((l) => !l.trimStart().startsWith('#')).join('\n')
    expect(body).toContain('八月十三日（金）〜十六日（月）')
    expect(body).toContain('「新幹線の予約」')
  })

  it('slip: giving 父 hat away gets a note, then only the two kind replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_yota').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_yota_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('day210.yaml: mama-call is the second slot, home 夜, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day210.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day210-mama-call', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
