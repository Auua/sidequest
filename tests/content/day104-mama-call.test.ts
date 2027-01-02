// Scripted playthrough of the real day104-mama-call quest (content/quests/day104/mama-call.yaml) with QuestRunner.
// Day 104, 夜 at home (Sat 13 Mar, all profiles): 母 phones about 美咲ちゃん's wedding (Sat 10 Apr, ホテルさくら坂, 挙式
// 十一時, 披露宴 十二時); っけ (出したんだっけ, 何時からだったっけ, 何て名前だったっけ); ば〜ほど and とても〜ない review;
// a white dress (female) or a black tie (male) is the slip; f-m: 美咲ちゃん heard about ハルト.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day104/mama-call.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mf: CompiledQuest
const fresh = (): StoryState => ({
  day: 104,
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
  mf = await compileFixture(SRC, 'm-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceIn = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineIn = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (q: CompiledQuest, pick: number, time: string, timeNodes: string[]) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['ring'])
  r.choose(pick)
  walk(r, ['mama_card'])
  r.choose(pick)
  walk(r, ['mama_glad', 'mama_time', 'invitation'])
  expect(nodeOf(r)).toBe('time_q')
  expect(r.submit('十時から')).toEqual({ correct: false })
  expect(r.submit(time)).toEqual({ correct: true })
  walk(r, [...timeNodes, 'mama_eve'])
  r.choose(pick)
  walk(r, ['mama_station', 'mama_hotel'])
  expect(nodeOf(r)).toBe('hotel_q')
  expect(r.submit('ホテル')).toEqual({ correct: false })
  expect(r.submit('ホテルさくら坂')).toEqual({ correct: true })
  walk(r, ['mama_hotel_ok'])
  r.choose(pick)
  walk(r, ['mama_buy'])
  r.choose(pick)
  walk(r, ['mama_color'])
  r.choose(pick)
  walk(r, ['mama_ok', 'misaki', 'bye', 'after'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day104-mama-call playthrough', () => {
  it('f-m main path: っけ, ば〜ほど and とても〜ない taught; no flags', () => {
    const r = play(fm, 0, '十一時から', [])
    expect(r.state.flags).toEqual({})
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-kke', 'grammar:g-ba-hodo', 'grammar:g-totemo-nai']))
    expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
  })

  it('a bare 十二時 (the reception) branches to 母 correcting it, then rejoins', () => {
    play(ff, 1, '十二時から', ['time_noon', 'time_noon_fix'])
    play(mf, 1, '十一時から', [])
  })

  it('slip (female): a white dress gets a note, then only navy or pale pink', () => {
    for (const q of [fm, ff]) {
      expect(choiceIn(q, 'color').options.filter((o) => o.etiquette).length).toBe(1)
      expect(choiceIn(q, 'color').options[2]!.text.raw).toContain('白いワンピース')
      const r = start(q, 'color')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('color_again')
      expect(lineOrChoiceText(q, 'color_again')).toContain('花嫁')
      const again = choiceIn(q, 'color_again').options
      expect(again).toHaveLength(2)
      expect(again.some((o) => o.text.raw.includes('白'))).toBe(false)
      r.choose(1)
      expect(nodeOf(r)).toBe('mama_ok')
    }
  })

  it('slip (male): a black tie gets a note, then only the white or bright tie', () => {
    expect(choiceIn(mf, 'color').options[2]!.text.raw).toContain('黒いネクタイ')
    const r = start(mf, 'color')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(lineOrChoiceText(mf, 'color_again')).toContain('お葬式')
    const again = choiceIn(mf, 'color_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('黒'))).toBe(false)
    expect(lineIn(mf, 'mama_hotel_ok').text.raw).toContain('スーツ')
    expect(lineIn(ff, 'mama_hotel_ok').text.raw).toContain('ワンピース')
  })

  it('f-m: 美咲ちゃん heard about ハルト; other profiles never see ハルト', () => {
    expect(lineIn(fm, 'misaki').text.raw).toContain('ハルトさん')
    for (const q of [ff, mf]) {
      expect(lineIn(q, 'misaki').text.raw).toContain('米寿')
      for (const n of Object.values(q.nodes)) {
        if (n.type === 'line' || n.type === 'input') expect(n.text.raw).not.toContain('ハルト')
        if (n.type === 'choice') for (const o of n.options) expect(o.text.raw).not.toContain('ハルト')
      }
    }
  })

  it('canon: the wedding facts on the invitation and the っけ lines', () => {
    const inv = lineIn(fm, 'invitation').text.raw
    for (const s of ['午前十一時', '正午', 'ホテルさくら坂']) expect(inv).toContain(s)
    expect(lineIn(fm, 'mama_card').text.raw).toContain('出したんだっけ')
    expect(lineIn(fm, 'mama_time').text.raw).toContain('何時からだったっけ')
    expect(lineIn(fm, 'mama_hotel').text.raw).toContain('何て名前だったっけ')
    expect(lineIn(fm, 'mama_buy').text.raw).toContain('早ければ早いほど')
    expect(choiceIn(fm, 'weekday').text?.raw).toContain('とても買いに行けない')
    expect(lineIn(fm, 'after').text.raw).toContain('四週間')
  })

  it('compiles for every profile, has its 夜 slot and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day104-mama-call')
    const day = parseDayYaml(readFileSync('content/days/day104.yaml', 'utf8'))
    expect(day.slots).toContainEqual(expect.objectContaining({ quest: 'day104-mama-call', location: 'home', time: '夜' }))
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)
})

function lineOrChoiceText(q: CompiledQuest, id: string): string {
  const n = q.nodes[id]
  if (n?.type === 'line') return n.text.raw
  if (n?.type === 'choice') return n.text?.raw ?? ''
  throw new Error(id)
}
