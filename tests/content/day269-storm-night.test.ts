// Scripted playthrough of the real day269-storm-night quest (content/quests/day269/storm-night.yaml) with QuestRunner.
// Day 269, 夜 at home (Wed 25 August; all profiles): 台風十一号 at its closest. 母's LINE (ベランダには、決して出ないでね),
// 藤井さん's LINE from 206, f-m: ハルト's LINE in a variant, 佐藤さん at the door with the おせんべい to share (a quick
// goodnight is the slip), tea and her late husband's rule (決して窓のそばで寝ちゃいけない), 心細かったのだ, and 北へ抜けていったのだ.
// Targets g-kesshite-nai, g-no-da on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day269/storm-night.yaml', 'utf8')
const TARGETS = ['g-kesshite-nai', 'g-no-da']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 269,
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
const speakerOf = (q: CompiledQuest, id: string): string | undefined => {
  const n = q.nodes[id]
  return n && 'speaker' in n ? (n.speaker as string | undefined) : undefined
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, slip: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_news', 'mama_line'])
  expect(nodeOf(r)).toBe('c_mama')
  r.choose(a)
  walk(r, ['mama_reply', 'fujii_line'])
  expect(nodeOf(r)).toBe('c_fujii')
  r.choose(a)
  walk(r, ['fujii_thanks', 'n_phone', 'n_bell', 'sato_door'])
  expect(nodeOf(r)).toBe('c_door')
  if (slip) {
    r.choose(0)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['door_slip'])
    expect(nodeOf(r)).toBe('c_door_again')
    r.choose(a)
  } else r.choose(a + 1)
  walk(r, ['n_tea', 'sato_tea', 'sato_rule'])
  expect(nodeOf(r)).toBe('c_sato')
  r.choose(a)
  walk(r, ['n_realize', 'sato_bye'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(a)
  walk(r, ['n_quiet', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day269-storm-night playthrough', () => {
  it.each([
    [0, false],
    [1, false],
    [0, true],
    [1, true],
  ] as const)('choice %s, slip %s: both targets, sato +1, no flags', (a, slip) => {
    for (const q of all) {
      const r = play(q, a, slip)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1 })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on common nodes every profile sees, with the same text', () => {
    const fm = all[0] as CompiledQuest
    const where: Record<string, string[]> = {
      'g-kesshite-nai': ['mama_line', 'sato_rule'],
      'g-no-da': ['n_realize', 'n_quiet'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'mama_line')).toContain('決して出ないで')
    expect(textOf(fm, 'sato_rule')).toContain('決して窓のそばで寝ちゃいけない')
    expect(textOf(fm, 'n_realize')).toContain('心細かったのだ')
    expect(textOf(fm, 'n_quiet')).toContain('抜けていったのだ')
  })

  it('ハルト only in f-m (n_phone variant); others get narration', () => {
    const [fm, ff, mf, mm] = all as CompiledQuest[]
    expect(speakerOf(fm as CompiledQuest, 'n_phone')).toBe('partner')
    expect(textOf(fm as CompiledQuest, 'n_phone')).toContain('窓から離れてろよ')
    for (const q of [ff, mf, mm] as CompiledQuest[]) {
      expect(speakerOf(q, 'n_phone')).toBeUndefined()
      expect(textOf(q, 'n_phone')).toContain('進路')
      for (const id of Object.keys(q.nodes)) expect(speakerOf(q, id)).not.toBe('partner')
    }
  })

  it('nobody hurt and no power cut: 佐藤さん brings the おせんべい; 佐藤さん leaves at 十一時半; the windows rattle all night, quiet towards dawn', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'sato_door')).toContain('おせんべい')
    expect(textOf(fm, 'open')).toContain('窓のそば')
    expect(textOf(fm, 'sato_bye')).toContain('十一時半')
    expect(textOf(fm, 'n_quiet')).toContain('一晩中がたがた')
    expect(textOf(fm, 'n_quiet')).toContain('明け方')
    for (const id of Object.keys(fm.nodes)) expect(textOf(fm, id)).not.toMatch(/けが|停電/)
  })

  it('slip: a quick goodnight gets a note, then only the remaining options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_door').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[0]?.text.raw).toContain('おやすみなさい')
    expect(choiceOf(fm, 'c_door_again').options).toHaveLength(2)
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day269.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day269.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day269-storm-night', location: 'home', time: '夜' })
  })
})
