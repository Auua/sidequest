// Scripted playthrough of the real day136-client-new-year quest (content/quests/day136/client-new-year.yaml).
// Day 136, 昼 at the office (Wed 14 Apr; all profiles): 小林さん brings 松田さん; the March booking figures (typed:
// 三百二十件), より（も）むしろ in her explanation and 小林さん's reply; 「山本部長は…いらっしゃいます」 to the client is
// the slip; 森課長's request passed on (typed). お～になる review. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const minimums = (q: CompiledQuest) => {
  const nodes = Object.values(q.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const fresh = (): StoryState => ({
  day: 136,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day136/client-new-year.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

describe('day136-client-new-year playthrough', () => {
  it.each([
    [0, '三百二十件です', '承知いたしました。山本に申し伝えます'],
    [1, '全部で320件でした', 'かしこまりました'],
  ] as const)('pick %i, typed %s / %s; no flags; むしろ and お～になる taught', (pick, count, reply) => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'reception', 'kobayashi_hello', 'matsuda_intro'])
    r.choose(pick)
    walk(r, ['kobayashi_handover', 'kobayashi_bucho'])
    r.choose(pick)
    walk(r, ['figures', 'explain'])
    expect(nodeOf(r)).toBe('matsuda_q')
    expect(r.submit('六十四件です')).toEqual({ correct: false })
    expect(r.submit(count)).toEqual({ correct: true })
    walk(r, ['matsuda_many', 'mushiro_player', 'rebook', 'matsuda_idea', 'kobayashi_mushiro'])
    r.choose(pick)
    walk(r, ['matsuda_use', 'kobayashi_mori'])
    expect(nodeOf(r)).toBe('mori_q')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit(reply)).toEqual({ correct: true })
    walk(r, ['matsuda_bye', 'see_off', 'fujii'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    for (const g of ['g-yori-mushiro', 'g-o-ni-naru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: 尊敬語 about her own boss to the client gets a note, then only the two humble answers', () => {
    const opts = choiceOf(quest, 'bucho').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('いらっしゃいます')
    const r = new QuestRunner({ ...quest, start: 'bucho' }, fresh())
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['bucho_slip'])
    expect(nodeOf(r)).toBe('bucho_again')
    expect(choiceOf(quest, 'bucho_again').options).toHaveLength(2)
    for (const i of [0, 1]) {
      const s = new QuestRunner({ ...quest, start: 'bucho_again' }, fresh())
      s.choose(i)
      expect(nodeOf(s)).toBe('figures')
    }
  })

  it('targets and canon in the text', () => {
    expect(lineOf(quest, 'mushiro_player').text.raw).toContain('予約の数よりむしろ、キャンセルの多さ')
    expect(lineOf(quest, 'kobayashi_mushiro').text.raw).toContain('増やすよりむしろ')
    expect(lineOf(quest, 'kobayashi_bucho').text.raw).toContain('お戻りになりますか')
    expect(lineOf(quest, 'matsuda_use').text.raw).toContain('お使いになりますか')
    expect(lineOf(quest, 'figures').text.raw).toMatch(/三百二十件.*六十四件.*四十件/)
    expect(lineOf(quest, 'kobayashi_mori').text.raw).toContain('何も決まっていない')
  })

  it('compiles for every profile, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    minimums(quest)
  }, 60000)

  it('day136.yaml: office 昼 after the bike rules, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day136.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day136-client-new-year', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
