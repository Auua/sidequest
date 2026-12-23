// Scripted playthrough of the real day25-christmas quest (content/quests/day25/christmas.yaml) with QuestRunner.
// Day 25, Christmas Eve dinner at ルーチェ (f-m only): 来てよかった (Vてよかった), プレゼント持ってきた and 歩いていこう
// (Vてくる／Vていく, direction), her gloves per gift_item／gift_wrapped (day20-gift), his ゆず hand cream.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day25/christmas.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 25,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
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
const textOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day25-christmas playthrough', () => {
  it('main path (leather, wrapped): seated, ordered, 来てよかった, 持ってきた, gloves, hand cream, 歩いていこう', () => {
    const r = new QuestRunner(quest, fresh({ gift_item: 'leather', gift_wrapped: true }))
    walk(r, ['walk_in', 'staff_seat'])
    expect(nodeOf(r)).toBe('order_drink')
    r.choose(1)
    expect(nodeOf(r)).toBe('order_food')
    r.choose(0)
    walk(r, ['staff_brings'])
    expect(nodeOf(r)).toBe('taste')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('すごくおいしい。来てよかった')).toEqual({ correct: true })
    walk(r, ['haruto_glad'])
    expect(nodeOf(r)).toBe('gift_out')
    expect(r.submit('手袋だよ')).toEqual({ correct: false })
    expect(r.submit('プレゼント、持ってきたよ')).toEqual({ correct: true })
    walk(r, ['unwrap_ribbon', 'gloves_leather', 'haruto_wear', 'his_gift'])
    expect(nodeOf(r)).toBe('open_choice')
    r.choose(0)
    expect(r.state.relationships.partner).toBe(1)
    walk(r, ['hand_cream'])
    expect(nodeOf(r)).toBe('her_thanks')
    r.choose(0)
    expect(nodeOf(r)).toBe('walk_ask')
    expect(r.submit('タクシーで行こう')).toEqual({ correct: false })
    expect(r.submit('イルミネーションを見ながら、歩いていこう')).toEqual({ correct: true })
    walk(r, ['leaving'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    for (const w of ['預かる', '案内', '紙袋', 'リボン', '手袋', '革', '大した', 'ハンドクリーム', '香り', '荒れる', '洗剤', 'さっそく']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-te-kuru-iku', 'g-te-yokatta']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('gift flags: wool → gloves_wool, unset → leather; unwrapped or unset → the bag line', () => {
    const cases: [StoryState['flags'], string, string][] = [
      [{ gift_item: 'wool', gift_wrapped: true }, 'unwrap_ribbon', 'gloves_wool'],
      [{ gift_item: 'wool', gift_wrapped: false }, 'unwrap_bag', 'gloves_wool'],
      [{ gift_item: 'leather', gift_wrapped: false }, 'unwrap_bag', 'gloves_leather'],
      [{}, 'unwrap_bag', 'gloves_leather'],
    ]
    for (const [flags, wrap, item] of cases) {
      const r = start('wrap_check', flags)
      walk(r, [wrap, item])
      expect(nodeOf(r)).toBe('haruto_wear')
    }
    expect(textOf('gloves_leather')).toContain('革')
    expect(textOf('gloves_wool')).toContain('毛糸')
  })

  it.each(['おいしい', 'いい店だね', '最高', 'また来たいね'])('plain praise (%s) branches to taste_plain (予約してよかった), then rejoins', (answer) => {
    const r = start('taste')
    expect(r.submit(answer)).toEqual({ correct: true })
    walk(r, ['taste_plain'])
    expect(nodeOf(r)).toBe('haruto_glad')
  })

  it.each(['はい、プレゼント', 'メリークリスマス', 'ハルトへのプレゼントだよ'])('handing it over (%s) branches to gift_plain (持ってきてくれた), then rejoins', (answer) => {
    const r = start('gift_out')
    expect(r.submit(answer)).toEqual({ correct: true })
    walk(r, ['gift_plain'])
    expect(nodeOf(r)).toBe('unwrap_bag') // wrap_check resolves at once (no flags: the bag line)
  })

  it.each(['歩こう', '歩いて帰ろう', '駅まで歩こう'])('a plain 歩こう (%s) branches to walk_plain (歩いていこう), then rejoins', (answer) => {
    const r = start('walk_ask')
    expect(r.submit(answer)).toEqual({ correct: true })
    walk(r, ['walk_plain'])
    expect(nodeOf(r)).toBe('leaving')
  })

  it('slip: tearing the present open gets a note, then only the two good options, no partner point', () => {
    const r = start('open_choice')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('open_again')
    const again = quest.nodes.open_again
    if (again?.type !== 'choice') throw new Error('open_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.every((o) => !o.etiquette)).toBe(true)
    r.choose(0)
    expect(nodeOf(r)).toBe('hand_cream')
    expect(r.state.relationships.partner).toBeUndefined()
  })

  it('canon and models: 七時半, the illuminations, his gift is hand cream, direction examples only', () => {
    expect(textOf('staff_seat')).toContain('七時半')
    expect(textOf('walk_in')).toContain('歩いてきた')
    expect(textOf('haruto_wear')).toContain('歩いていく')
    expect(textOf('hand_cream')).toContain('ハンドクリーム')
    expect(textOf('hand_cream')).not.toContain('マフラー')
    expect(textOf('leaving')).toContain('歩いていった')
    expect(textOf('leaving')).toContain('よかった')
    for (const n of Object.values(quest.nodes)) if (n.type === 'line') expect(n.text.raw).not.toContain('降ってきた')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const id of ['taste', 'gift_out', 'walk_ask']) {
      const n = inputOf(id)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(n.next === 'wrap_check' ? 'unwrap_bag' : n.next)
        }
      }
    }
  })

  it.each([
    ['taste', 'まずい'],
    ['taste', '来ればよかった'],
    ['gift_out', '手袋を持ってきた'],
    ['gift_out', 'うん'],
    ['walk_ask', 'タクシー'],
    ['walk_ask', 'うん'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only, meets the authoring minimums and has its away slot after leaving work, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day25-christmas')
    expect(quest.profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    const day = parseDayYaml(readFileSync('content/days/day25.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day25-christmas')).toBeGreaterThan(ids.indexOf('day25-leave-on-time'))
    expect(ids.indexOf('day25-christmas')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day25-christmas')).toMatchObject({ location: 'station', time: '夜', away: 'restaurant' })
  }, 120000)
})
