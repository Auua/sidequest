// Scripted playthrough of the real day70-sato-temiyage quest (content/quests/day70/sato-temiyage.yaml) with QuestRunner.
// Day 70, 夕方 at home (Sun 7 Feb, all profiles): 佐藤さん's advice on a 手土産 (f-m: his parents; others: 大川商事);
// かしら, ちゃいけない and それ (ruling 8); handing it over in the paper bag is the slip; sets temiyage.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day70/sato-temiyage.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 70,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day70-sato-temiyage playthrough', () => {
  for (const [pick, value, react] of [
    [0, 'wagashi', 'pick_wagashi'],
    [1, 'fruit', 'pick_fruit'],
    [2, 'local', 'pick_local'],
  ] as const) {
    it(`main path → ${value}: temiyage set, sato +1`, () => {
      const r = new QuestRunner(quest, fresh())
      walk(r, ['bell', 'sato_hi'])
      r.choose(0)
      walk(r, ['choco', 'sato_look'])
      r.choose(0)
      walk(r, ['sato_react', 'sato_kashira'])
      r.choose(0)
      walk(r, ['sato_rules', 'sato_keep'])
      r.choose(0)
      walk(r, ['sato_paper', 'sato_options'])
      r.choose(pick)
      walk(r, [react, 'sato_bye'])
      r.choose(1)
      walk(r, ['close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({ temiyage: value })
      expect(r.state.relationships).toEqual({ sato: 1 })
      expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-kashira', 'grammar:g-cha-ikenai', 'grammar:g-sore-bunmyaku']))
    })
  }

  it('the other options of the fine choices lead on the same way', () => {
    for (const [id, i, next] of [
      ['thanks', 1, 'choco'],
      ['explain', 1, 'sato_react'],
      ['sweet', 1, 'sato_rules'],
      ['give', 1, 'sato_paper'],
      ['bye', 0, 'close'],
    ] as const) {
      const r = start(id)
      r.choose(i)
      expect(nodeOf(r)).toBe(next)
    }
  })

  it('slip: handing it over in the paper bag gets a note, then only the two good options', () => {
    expect(choiceOf('give').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('give')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('give_again')
    const again = choiceOf('give_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('入れたまま'))).toBe(false)
    r.choose(0)
    expect(nodeOf(r)).toBe('sato_paper')
  })

  it('f-m: his parents; other profiles: the client (大川商事 visit), with the same grammar for all', () => {
    expect(lineOf('sato_react').text.raw).toContain('ご両親')
    expect(lineOf('sato_react', other).text.raw).toContain('取引先')
    expect(lineOf('sato_kashira').text.raw).toContain('お好きかしら')
    expect(lineOf('sato_kashira', other).text.raw).toContain('お好きかしら')
    expect(choiceOf('explain').options[0]?.text.raw).toContain('ご両親')
    const otherExplain = other.nodes.explain
    if (otherExplain?.type !== 'choice') throw new Error('explain')
    expect(otherExplain.options[0]?.text.raw).toContain('二十四日')
    for (const q of [quest, other]) {
      expect(lineOf('sato_rules', q).text.raw).toContain('持っていっちゃいけない')
      expect(lineOf('sato_rules', q).text.raw).toContain('それなら')
      expect(lineOf('sato_paper', q).text.raw).toContain('渡しちゃいけない')
      expect(lineOf('sato_options', q).text.raw).toContain('何がいいかしら')
    }
    expect(lineOf('sato_keep', other).text.raw).toContain('個包装')
    const r = new QuestRunner(other, fresh())
    walk(r, ['bell', 'sato_hi'])
    r.choose(0)
    walk(r, ['choco', 'sato_look'])
    r.choose(0)
    walk(r, ['sato_react', 'sato_kashira'])
    r.choose(0)
    walk(r, ['sato_rules', 'sato_keep'])
    r.choose(2)
    r.advance()
    r.choose(1)
    walk(r, ['sato_paper', 'sato_options'])
    r.choose(2)
    walk(r, ['pick_local', 'sato_bye'])
    r.choose(0)
    walk(r, ['close'])
    expect(r.state.flags).toEqual({ temiyage: 'local' })
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-kashira', 'grammar:g-cha-ikenai', 'grammar:g-sore-bunmyaku']))
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    for (const q of [quest, other]) {
      const nodes = Object.values(q.nodes)
      expect(nodes.length).toBeGreaterThanOrEqual(12)
      expect(nodes.length).toBeLessThanOrEqual(30)
      for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    }
  })

  it('day70.yaml: 佐藤さん at home, 夕方, after the visit plan', () => {
    const day = parseDayYaml(readFileSync('content/days/day70.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day70-sato-temiyage', location: 'home', time: '夕方' })
  })
})
