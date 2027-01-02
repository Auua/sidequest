// Scripted playthrough of the real day276-emergency-bag quest (content/quests/day276/emergency-bag.yaml) with QuestRunner.
// Day 276, 夜 at home (Wed 1 Sep, 防災の日; all profiles): checking the 非常持ち出し袋; the old water's 賞味期限 (typed:
// 九月十日); 三日分 = 九リットル; 藤井さん's LINE — the photo with the 保険証 copy is the slip; typed 九リットル (一日三リットル
// branches). Targets g-ru-ni-wa, g-te-wa-ikenai-kara.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day276/emergency-bag.yaml', 'utf8')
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
const TARGETS = ['g-ru-ni-wa', 'g-te-wa-ikenai-kara']

const play = (q: CompiledQuest, date: string, water: 0 | 1, photo: 0 | 1 | 'slip', again: 0 | 1, liters: string,
  perDay: boolean, end: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_floor', 'n_since', 'n_torch', 'n_battery', 'n_water', 'label'])
  expect(nodeOf(r)).toBe('q_date')
  expect(r.submit('九月一日')).toEqual({ correct: false })
  expect(r.submit(date)).toEqual({ correct: true })
  walk(r, ['n_soon'])
  r.choose(water)
  walk(r, ['n_count', 'fujii_line1', 'fujii_line2'])
  expect(nodeOf(r)).toBe('c_photo')
  pickOrSlip(r, photo, ['fujii_slip', 'n_unsend'], 'c_photo_again', again)
  walk(r, ['fujii_thanks'])
  expect(nodeOf(r)).toBe('q_liters')
  expect(r.submit('四リットル')).toEqual({ correct: false })
  expect(r.submit(liters)).toEqual({ correct: true })
  if (perDay) walk(r, ['fujii_per_day'])
  walk(r, ['fujii_nine', 'fujii_sold'])
  r.choose(end)
  walk(r, ['fujii_bye', 'n_pack'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day276-emergency-bag playthrough', () => {
  it.each([
    ['九月十日', 0, 0, 0, '九リットル', false, 0],
    ['来週の金曜日まで', 1, 1, 0, '一日三リットルだから九リットルです', false, 1],
    ['賞味期限は九月十日です', 0, 'slip', 0, '一日三リットル', true, 1],
    ['今月の十日', 1, 'slip', 1, '九リットルぐらい', false, 0],
  ] as const)('date %s, water %s, photo %s/%s, liters %s: both targets taught, no flags',
    (date, water, photo, again, liters, perDay, end) => {
      for (const q of all) {
        const r = play(q, date, water, photo, again, liters, perDay, end)
        expect(r.state.flags).toEqual({})
        expect(r.state.relationships).toEqual({})
        for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
      }
    })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-ru-ni-wa': ['n_count', 'fujii_nine'],
      'g-te-wa-ikenai-kara': ['n_battery', 'fujii_sold'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('keeps the ruling and canon: the bag contents, the typhoon water and batteries, three days is nine litres', () => {
    expect(SRC).toContain('懐中電灯、ラジオ、軍手、マスクとタオル。それから、マイナ保険証のコピー')
    expect(SRC).toContain('台風の前の日に、スーパーで買った単三')
    expect(SRC).toContain('台風の時に買った二リットルの水が二本、まだ開けないで置いてある')
    expect(SRC).toContain('三日分の水をそろえるには、九リットル要る')
    expect(SRC).toContain('賞味期限　２０２７．０９．１０')
  })

  it('typed: the date and the litres; other days and amounts are misses', () => {
    const at = (start: string) => new QuestRunner({ ...all[0]!, start }, fresh())
    for (const ok of ['九月十日', '9月10日', '九月十日まで', '期限は九月十日です', '十日まで']) {
      const r = at('q_date')
      expect(r.submit(ok), ok).toEqual({ correct: true })
      expect(nodeOf(r), ok).toBe('n_soon')
    }
    for (const bad of ['九月一日', '十月十日', '九月十一日', 'はい']) expect(at('q_date').submit(bad), bad).toEqual({ correct: false })
    for (const ok of ['九リットル', '9リットル', '九リットル必要です', '三日で九リットル']) {
      const r = at('q_liters')
      expect(r.submit(ok), ok).toEqual({ correct: true })
      expect(nodeOf(r), ok).toBe('fujii_nine')
    }
    for (const br of ['一日三リットル', '一人一日三リットルです']) {
      const r = at('q_liters')
      expect(r.submit(br), br).toEqual({ correct: true })
      expect(nodeOf(r), br).toBe('fujii_per_day')
    }
    for (const bad of ['三リットル', '四リットル', '六リットル', '十リットル']) expect(at('q_liters').submit(bad), bad).toEqual({ correct: false })
  })

  it('slip: the photo with the 保険証 copy in it gets a note, then only the two other options', () => {
    slipShape(all[0]!, 'c_photo', 'c_photo_again')
    expect(choiceOf(all[0]!, 'c_photo').options[2]?.text.raw).toContain('そのまま撮って送る')
  })
})
