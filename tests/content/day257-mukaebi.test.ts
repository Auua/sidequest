// Scripted playthrough of the real day257-mukaebi quest (content/quests/day257/mukaebi.yaml) with QuestRunner. Day 257,
// 夜 at the 実家 (Fri 13 August; all profiles): the 迎え火 at the gate with 父, 母 and おばあちゃん; the 仏壇 with
// 父方のおじいちゃん's photo and the 暑中見舞い the player sent in July; the sweet per obon_sweet (eating it at once is the
// slip: first an offering) and 父's 手ぬぐい per papa_tenugui. Targets g-tagaru, g-ta-noun on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day257/mukaebi.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 257,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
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

type Sweet = 'mizuyokan' | 'kuri_yokan' | undefined
type Tenugui = 'inaho' | 'tonbo' | undefined
const flagsOf = (sweet: Sweet, tenugui: Tenugui): Record<string, string> => ({
  ...(sweet ? { obon_sweet: sweet } : {}),
  ...(tenugui ? { papa_tenugui: tenugui } : {}),
})
const play = (q: CompiledQuest, sweet: Sweet, tenugui: Tenugui, a: 0 | 1, slip: boolean) => {
  const r = new QuestRunner(q, fresh(flagsOf(sweet, tenugui)))
  walk(r, ['open', 'obaachan_ogara', 'memory', 'fire', 'obaachan_memory'])
  expect(nodeOf(r)).toBe('c_memory')
  r.choose(a)
  walk(r, ['chichi_water', 'butsudan', 'card', 'obaachan_card'])
  expect(nodeOf(r)).toBe('c_sweet')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['sweet_slip'])
    expect(nodeOf(r)).toBe('sweet_again')
  }
  r.choose(a)
  walk(r, [sweet === 'mizuyokan' ? 'sweet_mizu' : sweet === 'kuri_yokan' ? 'sweet_kuri' : 'sweet_plain', 'mama_knew', 'tenugui_give', 'chichi_nothing'])
  walk(r, [tenugui === 'inaho' ? 'tenugui_inaho' : tenugui === 'tonbo' ? 'tenugui_tonbo' : 'tenugui_plain'])
  expect(nodeOf(r)).toBe('c_tenugui')
  r.choose(a)
  walk(r, ['chichi_thanks', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day257-mukaebi playthrough', () => {
  it.each([
    ['mizuyokan', 'inaho', 0, false],
    ['kuri_yokan', 'tonbo', 1, true],
    [undefined, undefined, 0, true],
    ['mizuyokan', 'tonbo', 1, false],
    ['kuri_yokan', undefined, 0, false],
    [undefined, 'inaho', 1, true],
  ] as const)('obon_sweet %s, papa_tenugui %s, choice %s, slip %s: both targets taught, flags kept', (sweet, tenugui, a, slip) => {
    for (const q of all) {
      const r = play(q, sweet, tenugui, a, slip)
      expect(r.state.flags).toEqual(flagsOf(sweet, tenugui))
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-tagaru')
      expect(r.state.taughtToday).toContain('grammar:g-ta-noun')
    }
  })

  it('targets sit on nodes every profile sees, with the same text', () => {
    const fm = all[0] as CompiledQuest
    for (const q of all) {
      for (const id of ['obaachan_memory', 'mama_knew']) {
        expect(teachIds(q, id)).toContain('grammar:g-tagaru')
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
      for (const id of ['memory', 'card', 'obaachan_card']) {
        expect(teachIds(q, id)).toContain('grammar:g-ta-noun')
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
    }
    expect(textOf(fm, 'obaachan_memory')).toContain('抱っこしたがって')
    expect(textOf(fm, 'mama_knew')).toContain('知りたがってた')
    expect(textOf(fm, 'memory')).toContain('見た迎え火')
    expect(textOf(fm, 'card')).toContain('私が送った暑中見舞い')
    expect(textOf(fm, 'obaachan_card')).toContain('送ってくれたはがき')
  })

  it('family facts: the お墓 and 仏壇 are 父方のおじいちゃん\'s; おばあちゃん says おじいさん; 父 polite', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'memory')).toContain('父方のおじいちゃん')
    expect(textOf(fm, 'butsudan')).toContain('父方のおじいちゃんの写真')
    for (const id of ['obaachan_ogara', 'obaachan_memory', 'obaachan_card']) expect(textOf(fm, id)).toContain('おじいさん')
    for (const id of ['chichi_water', 'chichi_nothing', 'chichi_thanks']) expect(textOf(fm, id)).toMatch(/ます|です/)
    expect(textOf(fm, 'tenugui_inaho')).toContain('稲穂')
    expect(textOf(fm, 'tenugui_tonbo')).toContain('とんぼ')
  })

  it('slip: eating the sweet at once gets a note, then only the two good options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_sweet').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('さっそく')
    expect(choiceOf(fm, 'sweet_again').options.map((o) => o.next)).toEqual(['b_sweet', 'b_sweet'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day257.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day257.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day257-mukaebi', location: 'away', away: 'jikka', time: '夜' })
  })
})
