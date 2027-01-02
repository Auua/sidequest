// Scripted playthrough of the real day260-okuribi quest (content/quests/day260/okuribi.yaml) with QuestRunner. Day 260,
// 朝 at the 実家 (Mon 16 August; all profiles): the 送り火 at the gate (父 lights the おがら; おばあちゃん: 「おじいさん、
// また来年ね」), packing, おばあちゃん's jar of きゅうりのしょうゆ漬け (turning it down as extra luggage is the slip), goodbye
// at the gate just after noon. Targets g-fukugou-doushi, g-nagara-gyakusetsu on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day260/okuribi.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 260,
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
  walk(r, ['open', 'obaachan_horse', 'fire', 'obaachan_bye', 'talking', 'obaachan_lonely'])
  expect(nodeOf(r)).toBe('c_lonely')
  r.choose(a)
  walk(r, ['chichi_out', 'mama_pack', 'packing', 'room', 'obaachan_jar'])
  expect(nodeOf(r)).toBe('c_jar')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['jar_slip'])
    expect(nodeOf(r)).toBe('jar_again')
  }
  r.choose(a)
  walk(r, ['obaachan_glad', 'mama_ice', 'gate', 'obaachan_gate'])
  expect(nodeOf(r)).toBe('c_gate')
  r.choose(a)
  walk(r, ['obaachan_last', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day260-okuribi playthrough', () => {
  it.each([
    [0, false],
    [1, false],
    [0, true],
    [1, true],
  ] as const)('choice %s, slip %s: both targets taught, no flags set', (a, slip) => {
    for (const q of all) {
      const r = play(q, a, slip)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-fukugou-doushi')
      expect(r.state.taughtToday).toContain('grammar:g-nagara-gyakusetsu')
    }
  })

  it('targets sit on nodes every profile sees, with the same text', () => {
    const fm = all[0] as CompiledQuest
    for (const q of all) {
      for (const id of ['fire', 'talking', 'packing', 'close']) {
        expect(teachIds(q, id)).toContain('grammar:g-fukugou-doushi')
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
      for (const id of ['obaachan_lonely', 'room']) {
        expect(teachIds(q, id)).toContain('grammar:g-nagara-gyakusetsu')
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
    }
    expect(textOf(fm, 'fire')).toContain('流れ始めた')
    expect(textOf(fm, 'talking')).toContain('話し続けている')
    expect(textOf(fm, 'packing')).toContain('詰め終わる')
    expect(textOf(fm, 'close')).toContain('振り続けていた')
    expect(textOf(fm, 'obaachan_lonely')).toContain('知っていながら')
    expect(textOf(fm, 'room')).toContain('狭いながらも')
  })

  it('canon: the 送り火 at the gate, おじいさん, 父 polite, the 十五時二十分 train, goodbye at the gate', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'open')).toContain('門の前で送り火')
    expect(textOf(fm, 'obaachan_bye')).toContain('おじいさん、また来年ね')
    expect(textOf(fm, 'chichi_out')).toMatch(/ます。$/)
    expect(textOf(fm, 'mama_pack')).toContain('十五時二十分')
    expect(textOf(fm, 'obaachan_gate')).toContain('駅までは、行かない')
    expect(textOf(fm, 'obaachan_jar')).toContain('しょうゆ漬け')
    for (const q of all) for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toMatch(/ハルト|巾着|梅干し/)
  })

  it('slip: turning down the jar gets a note, then only the two good options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_jar').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('荷物になる')
    expect(choiceOf(fm, 'jar_again').options.map((o) => o.next)).toEqual(['obaachan_glad', 'obaachan_glad'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day260.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day260.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day260-okuribi', location: 'away', away: 'jikka', time: '朝' })
  })
})
