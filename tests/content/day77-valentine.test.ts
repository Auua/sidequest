// Scripted playthrough of the real day77-valentine quest (content/quests/day77/valentine.yaml) with QuestRunner.
// Day 77, 昼 at 中央公園 (Sun 14 Feb, f-m only): she gives ハルト the 本命; his mother's LINE; ながらも; calling it 義理チョコ
// is the slip; reads choco_ribbon (unset → no colour named); typed: when she made it (Friday night / おととい).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day77/valentine.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 77,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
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
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day77-valentine playthrough', () => {
  for (const [flags, box] of [
    [{ choco_ribbon: 'red' }, 'box_red'],
    [{ choco_ribbon: 'brown' }, 'box_brown'],
    [{}, 'box_none'],
  ] as const) {
    it(`main path with ${JSON.stringify(flags)} → ${box}, partner +1, ながらも taught`, () => {
      const r = new QuestRunner(quest, fresh({ ...flags }))
      walk(r, ['arrive', 'bag', 'h_red'])
      r.choose(0)
      walk(r, ['h_mom', 'mom_line'])
      r.choose(0)
      walk(r, ['h_dad', 'chance'])
      r.choose(0)
      walk(r, ['h_open', box])
      expect(nodeOf(r)).toBe('h_when')
      expect(r.submit('金曜日の夜に作ったの')).toEqual({ correct: true })
      walk(r, ['h_when_ok', 'h_eat', 'practice', 'h_white'])
      r.choose(0)
      walk(r, ['h_walk', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual(flags)
      expect(r.state.relationships).toEqual({ partner: 1 })
      expect(r.state.taughtToday).toContain('grammar:g-nagaramo')
    })
  }

  it('the other options of the fine choices lead on the same way', () => {
    for (const [id, i, next] of [
      ['look', 1, 'h_mom'],
      ['react', 1, 'h_dad'],
      ['give', 1, 'h_open'],
      ['wd', 1, 'h_walk'],
    ] as const) {
      const r = start(id)
      r.choose(i)
      expect(nodeOf(r)).toBe(next)
    }
  })

  it('slip: calling it 義理チョコ gets a note, then only the two plain hand-overs', () => {
    expect(choiceOf('give').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('give')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('give_again')
    const again = choiceOf('give_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('義理チョコ'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('give_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('h_open')
    }
  })

  it.each([
    '金曜日の夜', '金曜の夜に作った', 'うん、金曜日に作ったよ', 'おととい', 'おとといの夜に作った', 'おととい作ったの', '金曜日の夜に作りました',
    '十二日の夜', '12日', '二日前に作った', '金曜日の夜、仕事のあとに作った', '金曜日の夜に作っといた', 'きんようびのよる',
  ])('h_when accepts %s', (answer) => {
    const r = start('h_when')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('h_when_ok')
  })

  it.each(['昨日', '昨日の夜', '今朝', '土曜日', '先週', '木曜日', 'はい', '十一日'])('h_when rejects %s', (answer) => {
    expect(start('h_when').submit(answer)).toEqual({ correct: false })
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const a of inputOf('h_when').accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('h_when')
        expect(r.submit(typed), typed).toEqual({ correct: true })
      }
    }
  })

  it('ながらも lines, the ribbon colours, and the setup for tonight', () => {
    expect(lineOf('mom_line').style).toBe('document')
    expect(lineOf('mom_line').text.raw).toContain('緊張しながらも')
    expect(lineOf('mom_line').text.raw).toContain('少ないながらも')
    expect(lineOf('chance').text.raw).toContain('緊張しながらも')
    for (const id of ['box_red', 'box_brown', 'box_none']) expect(lineOf(id).text.raw).toContain('小さいながらも')
    expect(lineOf('box_red').text.raw).toContain('赤いリボン')
    expect(lineOf('box_brown').text.raw).toContain('茶色のリボン')
    expect(lineOf('box_none').text.raw).not.toMatch(/赤い|茶色/)
    expect(lineOf('bag').text.raw).toContain('金曜日の夜')
    expect(lineOf('h_white').text.raw).toContain('ホワイトデー')
    expect(lineOf('close').text.raw).toContain('お礼のメッセージ')
  })

  it('is f-m only and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day77.yaml: the park scene is the first slot, away from the station at 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day77.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day77-valentine', location: 'station', away: 'park', time: '昼' })
  })
})
