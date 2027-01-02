// Scripted playthrough of the real day276-bousai quest (content/quests/day276/bousai.yaml) with QuestRunner.
// Day 276, 昼 at the office (Wed 1 Sep, 防災の日; all profiles): the building's 避難訓練 at 十一時; stairs, not the lift
// (閉じ込められるといけないから); 部長 times it (四分十秒); finishing the mail first is the slip. Targets
// g-te-wa-ikenai-kara, g-ru-ni-wa.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day276/bousai.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 276,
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
/** Picks `pick`; a 'slip' picks the etiquette option, checks the feedback and the slip line(s), then picks `again`. */
const pickOrSlip = (r: QuestRunner, pick: 0 | 1 | 'slip', slipNodes: string[], againId: string, again: 0 | 1) => {
  if (pick === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, slipNodes)
    expect(nodeOf(r)).toBe(againId)
    r.choose(again)
  } else r.choose(pick)
}
const slipShape = (q: CompiledQuest, first: string, again: string) => {
  const opts = choiceOf(q, first).options
  expect(opts).toHaveLength(3)
  expect(opts.filter((o) => o.etiquette).length).toBe(1)
  expect(opts[2]?.etiquette).toBeDefined()
  const a = choiceOf(q, again).options
  expect(a).toHaveLength(2)
  for (const o of a) expect(o.etiquette).toBeUndefined()
}
const TARGETS = ['g-te-wa-ikenai-kara', 'g-ru-ni-wa']

const play = (q: CompiledQuest, bell: 0 | 1 | 'slip', again: 0 | 1, home: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'bucho_brief', 'suzuki_elev', 'bucho_elev', 'fujii_okashimo', 'suzuki_ohashimo', 'takahashi_chiho',
    'n_bell', 'announce'])
  expect(nodeOf(r)).toBe('c_bell')
  pickOrSlip(r, bell, ['bucho_slip'], 'c_bell_again', again)
  walk(r, ['n_stairs', 'nakamura_shoes', 'n_carpark', 'bucho_time', 'kanri_talk', 'fujii_sendai', 'bucho_home'])
  expect(nodeOf(r)).toBe('c_home')
  r.choose(home)
  walk(r, ['takahashi_home', 'n_back', 'suzuki_back', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day276-bousai playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 0, 1],
    ['slip', 0, 1],
    ['slip', 1, 0],
  ] as const)('bell %s / %s, home %s: both targets taught, no flags', (bell, again, home) => {
    for (const q of all) {
      const r = play(q, bell, again, home)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-te-wa-ikenai-kara': ['bucho_elev', 'takahashi_home'],
      'g-ru-ni-wa': ['nakamura_shoes', 'kanri_talk', 'suzuki_back'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('keeps the ruling: 十一時, stairs to the 駐車場, no lift, 部長 times it', () => {
    expect(SRC).toContain('十一時から、このビルで、火事と地震の避難訓練がある')
    expect(SRC).toContain('中に閉じ込められるといけないから、使わない')
    expect(SRC).toContain('エレベーターは使わずに、階段で、駐車場へ避難してください')
    expect(SRC).toContain('全員がそろうまでの時間を計る')
    expect(SRC).toContain('家の非常持ち出し袋も、今夜、一度中を見ておくといい')
  })

  it('slip: finishing the mail first gets a note, then only the two other options', () => {
    slipShape(all[0]!, 'c_bell', 'c_bell_again')
    expect(choiceOf(all[0]!, 'c_bell').options[2]?.text.raw).toContain('メールだけ')
  })
})
