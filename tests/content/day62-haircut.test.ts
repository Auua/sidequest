// Scripted playthrough of the real day62-haircut quest (content/quests/day62/haircut.yaml) with QuestRunner.
// Day 62, 昼 at 駅前の美容院 (Sat 30 Jan, all profiles; male variants): typed length, water, itch and wax (R15 branch);
// blaming the last salon is the slip; flag haircut_wax.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day62/haircut.yaml', 'utf8')
let quest: CompiledQuest
let male: CompiledQuest
const fresh = (): StoryState => ({
  day: 62,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  male = await compileFixture(SRC, 'm-f')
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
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

describe('day62-haircut playthrough', () => {
  it('main path: 三センチ, the fringe, water fine, nothing itchy, wax, happy', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'welcome'])
    expect(r.submit('切ってください')).toEqual({ correct: false })
    expect(r.submit('三センチぐらい切ってください')).toEqual({ correct: true })
    walk(r, ['length_ok'])
    r.choose(0)
    walk(r, ['fringe_ok'])
    expect(r.submit('ちょうどいいです')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('itch_q')
    expect(r.submit('大丈夫です')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('talk')
    r.choose(0)
    walk(r, ['talk_tourist', 'cut', 'dry'])
    expect(r.submit('いいです')).toEqual({ correct: false })
    expect(r.submit('お願いします')).toEqual({ correct: true })
    walk(r, ['wax'])
    r.choose(0)
    walk(r, ['pay', 'after'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ haircut_wax: 'yes' })
    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(15)
  })

  it('other paths: hot water, an itchy spot, the trip and plans talk, no wax, a little more off', () => {
    const w = start('water_q')
    expect(w.submit('少し熱いです')).toEqual({ correct: true })
    walk(w, ['water_hot'])
    expect(nodeOf(w)).toBe('itch_q')
    expect(w.submit('耳の後ろがかゆいです')).toEqual({ correct: true })
    walk(w, ['itch_yes'])
    expect(nodeOf(w)).toBe('talk')
    for (const [i, id] of [[1, 'talk_trip'], [2, 'talk_plan']] as const) {
      const t = start('talk')
      t.choose(i)
      walk(t, [id])
      expect(nodeOf(t)).toBe('cut')
    }
    const x = start('wax_q')
    expect(x.submit('結構です')).toEqual({ correct: true })
    walk(x, ['no_wax'])
    expect(x.state.flags).toEqual({ haircut_wax: 'no' })
    x.choose(1)
    walk(x, ['mirror_fix', 'pay', 'after'])
    expect(x.view().kind).toBe('end')
  })

  it('slip: blaming the last salon gets a note, then only the two good options', () => {
    for (const q of [quest, male]) {
      const r = new QuestRunner({ ...q, start: 'fringe' }, fresh())
      expect(choiceIn(q, 'fringe').options.filter((o) => o.etiquette).length).toBe(1)
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('fringe_again')
      const again = choiceIn(q, 'fringe_again').options.map((o) => o.text.raw)
      expect(again).toHaveLength(2)
      expect(again.some((t) => t.includes('下手'))).toBe(false)
      r.choose(0)
      expect(nodeOf(r)).toBe('fringe_ok')
    }
  })

  it('male players: ears and sides instead of shoulders, no 前髪 in the options', () => {
    expect(lineIn(quest, 'arrive').text.raw).toContain('肩')
    expect(lineIn(male, 'arrive').text.raw).toContain('耳')
    expect(lineIn(male, 'length_ok').text.raw).toContain('横と後ろ')
    expect(choiceIn(male, 'fringe').options.map((o) => o.text.raw).join()).not.toContain('前髪は、眉の上')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['length_q', 'length_ok'],
      ['water_q', 'itch_q'],
      ['itch_q', 'talk'],
      ['wax_q', 'wax'],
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
    ['length_q', '3センチくらいお願いします', 'length_ok'],
    ['length_q', '毛先をそろえてください', 'length_ok'],
    ['water_q', 'もう少しぬるくしてください', 'water_hot'],
    ['itch_q', '特にないです', 'talk'],
    ['wax_q', 'なしで大丈夫です', 'no_wax'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['length_q', 'はい'],
    ['water_q', 'はい'],
    ['itch_q', 'かゆいです'],
    ['wax_q', 'いいです'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day62-haircut')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)
})
