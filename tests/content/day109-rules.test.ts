// Scripted playthrough of the real day109-rules quest (content/quests/day109/rules.yaml) with QuestRunner.
// Day 109, 夕方 at 中央公園 (Thu 18 Mar; all profiles; away `park`): with 鈴木さん she reads the 花見 rules board
// (ないでください review); a 予約済み sheet left days early — tidying it away themselves is the slip; the park staff:
// ルールに反して／ルールに反するシート; 予想に反して (the cold wind, early years); the forecast; the buds.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day109/rules.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (): StoryState => ({
  day: 109,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mf = await compileFixture(SRC, 'm-f')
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
const node = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (!n) throw new Error(id)
  return n
}
const text = (q: CompiledQuest, id: string): string => {
  const n = node(q, id)
  return 'text' in n && n.text ? n.text.raw : ''
}

function play(q: CompiledQuest, act: number, ask: number, spot: number) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'walk', 'board', 'suzuki_read', 'sheet', 'suzuki_sheet'])
  expect(nodeOf(r)).toBe('act')
  r.choose(act)
  if (act === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('act_again')
    r.choose(0)
  }
  walk(r, ['staff_come', 'staff_hanshite', 'staff_hansuru', 'suzuki_ask', 'staff_ok'])
  expect(nodeOf(r)).toBe('ask')
  r.choose(ask)
  walk(r, [ask === 0 ? 'staff_bins' : 'staff_lights', 'staff_forecast', 'buds', 'suzuki_buds'])
  expect(nodeOf(r)).toBe('spot')
  r.choose(spot)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({})
  return r
}

describe('day109-rules playthrough', () => {
  it('every path reaches the end and teaches に反して', () => {
    for (const q of [fm, mf]) {
      for (const r of [play(q, 0, 0, 0), play(q, 1, 1, 1), play(q, 2, 0, 1), play(q, 2, 1, 0)]) {
        expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-ni-hanshite', 'grammar:g-naide-kudasai', 'grammar:g-shika-nai']))
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(20)
      }
    }
  })

  it('slip: tidying the sheet away themselves gets a note, then only the two remaining options', () => {
    const act = node(fm, 'act')
    if (act.type !== 'choice') throw new Error('act')
    expect(act.options.filter((o) => o.etiquette).length).toBe(1)
    const again = node(fm, 'act_again')
    if (again.type !== 'choice') throw new Error('act_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('片付けちゃい'))).toBe(false)
  })

  it('the board matches the news and the targets are in the text', () => {
    const board = text(fm, 'board')
    for (const rule of ['当日の朝六時から', 'その場を離れないでください', '火気厳禁', 'バーベキュー', '必ず持ち帰ってください', '夜十時まで', '枝を折らないでください']) {
      expect(board).toContain(rule)
    }
    expect(text(fm, 'open')).toContain('予想に反して')
    expect(text(fm, 'staff_hanshite')).toContain('ルールに反して')
    expect(text(fm, 'staff_hansuru')).toContain('ルールに反するシート')
    expect(text(fm, 'staff_forecast')).toContain('開花が二十四日ごろ、満開が一日ごろ')
    expect(text(fm, 'staff_forecast')).toContain('予想に反して')
    expect(text(fm, 'staff_ok')).toContain('離れないでください')
    expect(text(fm, 'suzuki_ask')).toContain('四月二日')
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day109.yaml: the park at 夕方 from the station, after the 花見 plan', () => {
    const day = parseDayYaml(readFileSync('content/days/day109.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day109-rules', location: 'station', away: 'park', time: '夕方' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
