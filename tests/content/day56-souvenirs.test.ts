// Scripted playthrough of the real day56-souvenirs quest (content/quests/day56/souvenirs.yaml) with QuestRunner.
// Day 56, 夕方 at 雪野温泉の土産物屋 (Sun 24 Jan, no-walk, all profiles): 温泉まんじゅう for the office, そば茶 for 佐藤さん;
// か何か (typed in ask_q), 雪野は温泉とおそばで有名; the four-piece box is the slip; sato_helped picks sato_yes／sato_no;
// f-m: ハルト is there.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day56/souvenirs.yaml', 'utf8')
let quest: CompiledQuest
let alone: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 56,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  alone = await compileFixture(SRC, 'm-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day56-souvenirs playthrough', () => {
  it('main path: か何か typed, twelve-piece box, sato_helped → the goldfish, the tea, separate bags', () => {
    const r = new QuestRunner(quest, fresh({ sato_helped: true }))
    walk(r, ['arrive', 'staff_hi', 'think'])
    expect(nodeOf(r)).toBe('ask_q')
    expect(r.submit('すみません')).toEqual({ correct: false })
    expect(r.submit('会社で配るお菓子か何かありますか')).toEqual({ correct: true })
    walk(r, ['staff_yuumei', 'manju', 'taste'])
    r.choose(0)
    walk(r, ['sato_yes', 'sato_think'])
    r.choose(1)
    walk(r, ['tea_ok'])
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('別々にお願いします')).toEqual({ correct: true })
    walk(r, ['bag_split', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ sato_helped: true })
    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(16)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(words.some((t) => t.includes('金魚'))).toBe(true)
    expect(r.state.taughtToday).toEqual(
      expect.arrayContaining(['grammar:g-de-yuumei', 'grammar:g-ka-nanika', 'grammar:g-yasui-nikui', 'grammar:g-tame-ni']),
    )
  })

  it('sato_helped unset or false → sato_no (the wrist, no goldfish); the jam path warns, then bag_q', () => {
    for (const flags of [{}, { sato_helped: false }] as StoryState['flags'][]) {
      const r = start('sato_branch', flags)
      expect(nodeOf(r)).toBe('sato_no')
      expect(lineOf(quest, 'sato_no').text.raw).toContain('手首')
      expect(lineOf(quest, 'sato_no').text.raw).not.toContain('金魚')
    }
    const j = start('sato_pick')
    j.choose(0)
    expect(nodeOf(j)).toBe('jam_hard')
    expect(lineOf(quest, 'jam_hard').text.raw).toContain('開けにくい')
    j.advance()
    expect(nodeOf(j)).toBe('bag_q')
  })

  it('a plain お土産を探しています → ask_plain, where the staff says か何か; 一緒で大丈夫です → bag_one', () => {
    const r = start('ask_q')
    expect(r.submit('お土産を探しています')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('ask_plain')
    expect(lineOf(quest, 'ask_plain').text.raw).toContain('か何か')
    r.advance()
    expect(nodeOf(r)).toBe('staff_yuumei')
    const b = start('bag_q')
    expect(b.submit('一緒で大丈夫です')).toEqual({ correct: true })
    walk(b, ['bag_one', 'close'])
    expect(b.view().kind).toBe('end')
  })

  it('slip: the four-piece box gets a note, then only the two bigger boxes', () => {
    const r = start('box')
    expect(choiceOf('box').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('box_again')
    const again = choiceOf('box_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('四個'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('sato_no')
  })

  it('the targets: 雪野は温泉とおそばで有名, か何か; f-m: ハルト suggests the tea, alone the player thinks it', () => {
    expect(lineOf(quest, 'staff_yuumei').text.raw).toContain('温泉とおそばで有名')
    expect(lineOf(quest, 'close').text.raw).toContain('で有名な町')
    expect(lineOf(quest, 'sato_think').speaker).toBe('partner')
    expect(lineOf(alone, 'sato_think').speaker).toBeUndefined()
    expect(lineOf(alone, 'sato_think').text.raw).not.toContain('ハルト')
    for (const id of ['think', 'close', 'arrive']) {
      expect(lineOf(alone, id).text.raw, id).not.toContain('ハルト')
      expect(lineOf(quest, id).text.raw, id).toContain('ハルト')
    }
    expect(lineOf(alone, 'sato_think').text.raw).toContain('お茶か何か')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['ask_q', 'staff_yuumei'],
      ['bag_q', 'bag_split'],
    ] as const) {
      for (const a of inputOf(id).accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['ask_q', '職場で配るお菓子か何かありませんか', 'staff_yuumei'],
    ['ask_q', 'お菓子かなにかありますか', 'staff_yuumei'],
    ['ask_q', 'おすすめはありますか', 'ask_plain'],
    ['bag_q', 'はい、お願いします', 'bag_split'],
    ['bag_q', '分けてもらえますか', 'bag_split'],
    ['bag_q', '分けなくていいです', 'bag_one'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['ask_q', 'これください'],
    ['ask_q', 'お茶か何かありますか'],
    ['bag_q', '大丈夫です'],
    ['bag_q', 'いいです'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day56-souvenirs')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day56.yaml: souvenirs is the second slot, a no-walk slot at the shops', () => {
    const day = parseDayYaml(readFileSync('content/days/day56.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day56-souvenirs', location: 'away', away: 'yukino-shops', time: '夕方' })
  })
})
