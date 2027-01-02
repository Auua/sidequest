// Scripted playthrough of the real day150-before-holiday quest (content/quests/day150/before-holiday.yaml) with QuestRunner.
// Day 150, 夕方 at the office (Wed 28 Apr, the eve of 昭和の日, all profiles): tidying, 部長's PCs-and-windows request, the
// out-of-office reply (a private reason is the slip), 仙台 and 大阪 food, the round after the study group. Targets g-mama,
// g-yo-ne and g-wa-mochiron on all-profile lines with no variants, on every path. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day150/before-holiday.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 150,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}

const play = (q: CompiledQuest, holiday: 0 | 1, last: 0 | 1, mail: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_check'])
  expect(nodeOf(r)).toBe('reply_holiday')
  r.choose(holiday)
  walk(r, ['nakamura_fri', 'desk', 'bucho_call', 'bucho_mama', 'suzuki_guilty'])
  expect(nodeOf(r)).toBe('last')
  r.choose(last)
  walk(r, ['bucho_thanks', 'mail_intro', 'fujii_ask'])
  expect(nodeOf(r)).toBe('mail')
  if (mail === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['mail_slip'])
    expect(nodeOf(r)).toBe('mail_again')
    r.choose(1)
  } else r.choose(mail)
  walk(r, ['fujii_note', 'nakamura_sendai', 'fujii_sendai', 'takahashi_osaka', 'fujii_laugh', 'friday', 'study', 'suzuki_study', 'round_pc', 'round_window', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

const TARGETS = ['g-mama', 'g-yo-ne', 'g-wa-mochiron']

describe('day150-before-holiday playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [0, 1, 'slip'],
    [1, 0, 'slip'],
  ] as const)('holiday %s, last %s, mail %s: every target taught, no flags', (holiday, last, mail) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, holiday, last, mail)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees, outside variants', () => {
    const where: Record<string, [string, string][]> = {
      'g-mama': [['desk', '出したまま'], ['bucho_mama', 'つけたまま帰る'], ['suzuki_guilty', 'つけたまま帰った'], ['round_pc', 'ついたままだ'], ['round_window', '開いたままになっていた']],
      'g-yo-ne': [['fujii_check', '休みですよね'], ['nakamura_fri', '感じよね'], ['fujii_laugh', 'なりますよね'], ['suzuki_study', '十問ですよね']],
      'g-wa-mochiron': [['fujii_sendai', '牛タンはもちろん、ずんだ餅も'], ['takahashi_osaka', 'たこ焼きはもちろん、お好み焼きも'], ['friday', '藤井さんの分はもちろん、私の分も']],
    }
    const src = parseQuestYaml(SRC)
    for (const [g, list] of Object.entries(where)) {
      for (const [id, phrase] of list) {
        for (const q of [fm, ff, mm]) {
          expect(lineOf(q, id).text.raw, id).toContain(phrase)
          expect(lineOf(q, id).teachIds, id).toContain(`grammar:${g}`)
        }
        const node = src.nodes[id]
        expect(node && 'variants' in node ? node.variants : undefined, id).toBeUndefined()
      }
    }
  })

  it('slip: a private reason in the client mail gets a note, then only the two plain notices', () => {
    const opts = choiceOf(fm, 'mail').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('実家に帰ります')
    const again = choiceOf(fm, 'mail_again').options
    expect(again).toHaveLength(2)
    for (const o of again) {
      expect(o.text.raw).not.toContain('実家')
      expect(o.text.raw).toContain('五月一日から五日まで不在にしております')
    }
  })

  it('meets the authoring minimums; the day slot sits before the review', () => {
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day150.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day150-before-holiday', location: 'office', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
