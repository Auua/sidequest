// Scripted playthrough of the real day203-grandma quest (content/quests/day203/grandma.yaml) with QuestRunner.
// Day 203, 夜 (Sun 20 June, 父の日; all profiles): おばあちゃん's tablet video call. Her blood pressure is down; morning walks
// with 母 to 「かえる橋」 and the 「てくてく」 app; the heat (slip: もう年なんだから); 無理して歩いたりしない, 梅干し one a day;
// 麦茶か何か, 温かいお茶か何か; she lays the tablet flat again. Targets g-ka-nanika and g-tari-shinai, repeat g-to-iu.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day203/grandma.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 203,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mm = await compileFixture(SRC, 'm-m')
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

const play = (q: CompiledQuest, papa: number, bp: number, heat: number, tea: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'oba_hello', 'oba_papa'])
  r.choose(papa)
  walk(r, ['oba_bp'])
  r.choose(bp)
  walk(r, ['oba_walk', 'oba_app'])
  r.choose(heat)
  if (heat === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['heat_slip'])
    expect(nodeOf(r)).toBe('heat_again')
    r.choose(0)
  }
  walk(r, ['oba_tari', 'oba_ume', 'oba_tea'])
  r.choose(tea)
  walk(r, ['oba_tea2', 'oba_bye', 'ceiling', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day203-grandma playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 1, 2, 0],
  ])('papa %i, bp %i, heat %i, tea %i: targets taught; no flags', (papa, bp, heat, tea) => {
    for (const q of [fm, mm]) {
      const r = play(q, papa, bp, heat, tea)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-ka-nanika', 'g-tari-shinai', 'g-to-iu']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the slip: もう年なんだから; heat_again offers the two concrete tips', () => {
    const opts = choiceOf(mm, 'c_heat').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('もう年なんだから')
    expect(choiceOf(mm, 'heat_again').options).toHaveLength(2)
  })

  it('the present is not named (agents C/E decide it); no ハルト', () => {
    const papa = mm.nodes.oba_papa
    expect(papa && 'text' in papa ? papa.text?.raw : '').toContain('プレゼント')
    for (const w of ['扇子', '麦わら帽子', '甚平']) for (const n of Object.values(mm.nodes)) if ('text' in n) expect(n.text?.raw ?? '').not.toContain(w)
    for (const n of Object.values(fm.nodes)) if ('text' in n) expect(n.text?.raw ?? '').not.toContain('ハルト')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const targets: Record<string, string[]> = {
      'g-ka-nanika': ['oba_tea', 'oba_tea2', 'close'],
      'g-tari-shinai': ['oba_tari', 'oba_ume'],
      'g-to-iu': ['oba_walk', 'oba_app'],
    }
    for (const [g, ids] of Object.entries(targets)) for (const id of ids) {
      const n = raw[id]
      if (!n || !('hints' in n)) throw new Error(id)
      expect(n.variants, id).toBeUndefined()
      expect(n.teach?.grammar, id).toContain(g)
    }
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(mm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day203.yaml: the grandma call is the last quest slot, at home at 夜, after the cooking', () => {
    const day = parseDayYaml(readFileSync('content/days/day203.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day203-grandma')).toBeGreaterThan(ids.indexOf('day203-cooking'))
    expect(day.slots).toContainEqual({ quest: 'day203-grandma', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
