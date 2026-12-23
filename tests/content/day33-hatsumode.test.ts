// Scripted playthrough of the real day33-hatsumode quest (content/quests/day33/hatsumode.yaml) with QuestRunner.
// Day 33 (元日) after lunch at the 近所の神社: the 参道, 手水 (drinking from the ladle is the slip), お賽銭 and
// 二礼二拍手一礼, then おみくじ: reading 大吉 for 陽太くん (〜と読みます), explaining how 大 is written (〜と書きます),
// her own 吉 (待ち人); tying or keeping it sets omikuji_kept.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day33/hatsumode.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 33,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text.raw
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day33-hatsumode playthrough', () => {
  it('main path: 手水, お参り, 大吉と読みます, 大きいの大と書きます, she keeps her 吉', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'sando', 'temizu_intro'])
    expect(nodeOf(r)).toBe('temizu')
    r.choose(0)
    walk(r, ['temizu_done', 'saisen', 'sanpai'])
    expect(nodeOf(r)).toBe('wish')
    r.choose(0)
    walk(r, ['omikuji_intro', 'yota_slip'])
    expect(nodeOf(r)).toBe('kichi_q')
    expect(r.submit('きちと読みます')).toEqual({ correct: false })
    expect(r.submit('だいきちって読むんだよ')).toEqual({ correct: true })
    walk(r, ['kichi_done', 'my_slip'])
    expect(nodeOf(r)).toBe('kaku_q')
    expect(r.submit('大と書きます')).toEqual({ correct: false })
    expect(r.submit('大きいの大と書きます')).toEqual({ correct: true })
    walk(r, ['kaku_done', 'machibito', 'mama_tease'])
    expect(nodeOf(r)).toBe('tie')
    r.choose(0)
    walk(r, ['keep_done', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ omikuji_kept: true })

    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(18)
    expect(words.length).toBeLessThanOrEqual(25)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-to-yomimasu', 'grammar:g-to-kaite-aru', 'grammar:g-chan-kun', 'grammar:g-mo']))
  })

  it('tying the おみくじ sets omikuji_kept = false', () => {
    const r = start('tie')
    r.choose(1)
    walk(r, ['tie_done', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ omikuji_kept: false })
  })

  it('slip: drinking from the 柄杓 gets a note, then only the two good options', () => {
    const r = start('temizu')
    expect(choiceOf(quest, 'temizu').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('temizu_again')
    const again = choiceOf(quest, 'temizu_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('飲'))).toBe(false)
    r.choose(1)
    walk(r, ['temizu_done'])
    expect(nodeOf(r)).toBe('saisen')
  })

  it('branches: a bare 大吉 → kichi_plain, a bare 大きいの大 → kaku_plain; both rejoin', () => {
    const k = start('kichi_q')
    expect(k.submit('大吉だよ')).toEqual({ correct: true })
    walk(k, ['kichi_plain', 'kichi_done'])
    expect(nodeOf(k)).toBe('my_slip')
    const w = start('kaku_q')
    expect(w.submit('大きいの大だよ')).toEqual({ correct: true })
    walk(w, ['kaku_plain'])
    expect(nodeOf(w)).toBe('kaku_done')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['kichi_q', 'kichi_done'],
      ['kaku_q', 'kaku_done'],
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
    ['kichi_q', '大吉と読みます', 'kichi_done'],
    ['kichi_q', 'これは大吉と読むんだよ', 'kichi_done'],
    ['kichi_q', 'だいきち', 'kichi_plain'],
    ['kaku_q', '大人の大って書くんだよ', 'kaku_done'],
    ['kaku_q', 'だいは、大きいの大と書くんだよ', 'kaku_done'],
    ['kaku_q', '大きいの大', 'kaku_plain'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['kichi_q', 'はい'],
    ['kichi_q', '小吉と読みます'],
    ['kaku_q', '小さいの小と書きます'],
    ['kaku_q', '大吉と読みます'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('profiles: 陽太くん says {player}くん to male players; only f-m has the wish about ハルト', async () => {
    expect(textOf(quest, 'omikuji_intro')).toContain('{player}ちゃん')
    expect(choiceOf(quest, 'wish').options.some((o) => o.text.raw.includes('ハルト'))).toBe(true)
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      const q = await compileFixture(SRC, p)
      expect(choiceOf(q, 'wish').options.some((o) => o.text.raw.includes('ハルト')), p).toBe(false)
      const suffix = p.startsWith('m') ? '{player}くん' : '{player}ちゃん'
      for (const id of ['omikuji_intro', 'kaku_q', 'kaku_done']) expect(textOf(q, id), `${p} ${id}`).toContain(suffix)
    }
  }, 120000)

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day33-hatsumode')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day33.yaml has the quest away at the shrine at 昼, after day33-osechi', () => {
    const day = parseDayYaml(readFileSync('content/days/day33.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day33-hatsumode', location: 'away', away: 'shrine', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'away', time: '夜' })
  })
})
