// Scripted playthrough of the real day83-marathon quest (content/quests/day83/marathon.yaml) with QuestRunner.
// Day 83, 朝 at 中央公園 (Sat 20 Feb, all profiles): the 市民マラソン; 山口さん volunteers at the 給水所; V辞書形な
// (止まるな, 歩くな, 負けるな), まるで and だけでなく (ruling 9); stepping onto the course is the slip; typed: a cheer
// (大丈夫ですか branches to r_ok); sets marathon_next_year = run | volunteer.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day83/marathon.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 83,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-m')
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

describe('day83-marathon playthrough', () => {
  for (const [q, label] of [
    [() => quest, 'f-m'],
    [() => other, 'm-m'],
  ] as const) {
    for (const [i, value] of [
      [0, 'volunteer'],
      [1, 'run'],
    ] as const) {
      it(`${label}: main path, next year = ${value}, all three grammar points taught`, () => {
        const r = new QuestRunner(q(), fresh())
        walk(r, ['arrive', 'festival', 'y_hi'])
        r.choose(0)
        walk(r, ['y_vol', 'y_course', 'start', 'gate', 'coach_intro', 'coach', 'slow'])
        r.choose(0)
        expect(nodeOf(r)).toBe('cheer')
        expect(r.submit('頑張れ！')).toEqual({ correct: true })
        walk(r, ['crowd', 'r_thanks', 'water', 'later', 'y_heard', 'y_next'])
        r.choose(i)
        walk(r, ['close'])
        expect(r.view().kind).toBe('end')
        expect(r.state.flags).toEqual({ marathon_next_year: value })
        expect(r.state.relationships).toEqual({ yamaguchi: 1 })
        for (const g of ['g-na-kinshi', 'g-maru-de', 'g-dake-de-naku']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
      })
    }
  }

  it('the other options of the fine choices lead on the same way', () => {
    for (const [id, i, next] of [
      ['ask', 1, 'y_vol'],
      ['how', 1, 'cheer'],
    ] as const) {
      const r = start(id)
      r.choose(i)
      expect(nodeOf(r)).toBe(next)
    }
  })

  it('slip: stepping onto the course gets a note, then only the two cheers from behind the rope', () => {
    expect(choiceOf('how').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('how')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('how_again')
    const again = choiceOf('how_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('コースに出て'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('how_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('cheer')
    }
  })

  it.each([
    '頑張れ', 'がんばれ', '頑張って', '頑張ってください', 'ファイト', '負けるな', 'まけるな', '止まるな', 'あきらめるな', '諦めないで',
    '行け', 'いけるよ', '頑張れ、負けるな', 'もう少し、頑張って', '給水所はすぐそこです、頑張って', 'あと少しだよ、頑張れ', '頑張れよ', 'その調子',
  ])('cheer accepts %s', (answer) => {
    const r = start('cheer')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('crowd')
  })

  it.each(['大丈夫ですか', '大丈夫？', '無理しないで'])('cheer branches %s to r_ok, which rejoins at water', (answer) => {
    const r = start('cheer')
    expect(r.submit(answer)).toEqual({ correct: true })
    walk(r, ['r_ok'])
    expect(nodeOf(r)).toBe('water')
  })

  it.each(['ありがとう', 'お疲れ様でした', '止まれ', '歩け', 'はい', '休んで'])('cheer rejects %s', (answer) => {
    expect(start('cheer').submit(answer)).toEqual({ correct: false })
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    const n = inputOf('cheer')
    for (const [list, next] of [[n.accept, 'crowd'], ...(n.branches ?? []).map((b) => [b.accept, b.next] as const)] as const) {
      for (const a of list) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start('cheer')
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it('the target lines: 辞書形＋な, まるで, だけでなく', () => {
    expect(lineOf('coach').text.raw).toContain('止まるな')
    expect(lineOf('coach').text.raw).toContain('歩くな')
    expect(lineOf('crowd').text.raw).toBe('負けるな！ あと少しだ！')
    expect(lineOf('festival').text.raw).toContain('まるでお祭りのようだ')
    expect(lineOf('y_course').text.raw).toContain('走る人だけでなく、応援する人も')
    expect(lineOf('close').text.raw).toMatch(/だけでなく.*まるで/)
  })

  it('is for every profile and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day83.yaml: the marathon is the first slot, away at the park in the morning', () => {
    const day = parseDayYaml(readFileSync('content/days/day83.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day83-marathon', location: 'station', away: 'park', time: '朝' })
  })
})
