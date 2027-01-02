// Scripted playthrough of the real day125-gift-shop quest (content/quests/day125/gift-shop.yaml).
// Day 125, 昼, the depato (Sat 3 Apr, the storm; f-m only): ハルト's 花見 moved to Sunday; she buys the present chosen on
// day 121 (reads haruto_gift; unset → the bento box, set here); typed: プレゼントを探しています (見ているだけです branches);
// leaving the price tag on is the slip. No grammar target.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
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
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 125,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day125/gift-shop.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const toNeed = (r: QuestRunner) => walk(r, ['open', 'postpone', 'think', 'advice', 'floor', 'staff_hi'])

describe('day125-gift-shop playthrough', () => {
  it.each([
    [{ haruto_gift: 'knife' }, 'want_knife', 'staff_knife', 'knife', 0],
    [{ haruto_gift: 'apron' }, 'want_apron', 'staff_apron', 'apron', 1],
    [{ haruto_gift: 'bento_box' }, 'want_box', 'staff_box', 'bento_box', 0],
    [{}, 'want_box', 'staff_box', 'bento_box', 1],
  ] as const)('flags %o → %s; haruto_gift ends %s', (flags, want, staff, gift, pick) => {
    const r = new QuestRunner(quest, fresh({ ...flags }))
    toNeed(r)
    expect(nodeOf(r)).toBe('need')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('彼の誕生日プレゼントを探しています')).toEqual({ correct: true })
    walk(r, [want, staff])
    r.choose(pick)
    walk(r, ['staff_ribbon', 'photo', 'h_where'])
    r.choose(pick)
    walk(r, ['h_secret', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ haruto_gift: gift })
    expect(r.state.relationships).toEqual({})
  })

  it('見ているだけです branches to browse, then she asks after all', () => {
    const r = new QuestRunner(quest, fresh({ haruto_gift: 'apron' }))
    toNeed(r)
    expect(r.submit('ちょっと見ているだけです')).toEqual({ correct: true })
    walk(r, ['browse', 'browse_back', 'want_apron', 'staff_apron'])
    expect(nodeOf(r)).toBe('wrap')
  })

  it('slip: leaving the price tag on gets a note, then only the two good answers', () => {
    const opts = choiceOf(quest, 'wrap').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('値札')
    const r = new QuestRunner({ ...quest, start: 'wrap' }, fresh())
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['wrap_slip'])
    expect(nodeOf(r)).toBe('wrap_again')
    expect(choiceOf(quest, 'wrap_again').options).toHaveLength(2)
    for (const i of [0, 1]) {
      const s = new QuestRunner({ ...quest, start: 'wrap_again' }, fresh())
      s.choose(i)
      expect(nodeOf(s)).toBe('staff_ribbon')
    }
  })

  it('canon: 花見 tomorrow at 十一時; the items and prices; the 五円玉 custom', () => {
    expect(lineOf(quest, 'postpone').text.raw).toContain('明日の日曜日に延期')
    expect(lineOf(quest, 'h_secret').text.raw).toContain('明日は十一時に、いつもの改札')
    expect(lineOf(quest, 'want_knife').text.raw).toContain('三徳包丁。一万二千円')
    expect(lineOf(quest, 'want_apron').text.raw).toContain('紺のデニムのエプロン。四千八百円')
    expect(lineOf(quest, 'want_box').text.raw).toContain('曲げわっぱの弁当箱。六千五百円')
    expect(lineOf(quest, 'staff_knife').text.raw).toContain('五円玉')
  })

  it('is f-m only and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    minimums(quest)
  })

  it('day125.yaml: station away depato 昼, first slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day125.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day125-gift-shop', location: 'station', away: 'depato', time: '昼' })
  })
})
