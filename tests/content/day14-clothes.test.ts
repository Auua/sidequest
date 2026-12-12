// Scripted playthrough of the real day14-clothes quest (content/quests/day14/clothes.yaml) with QuestRunner.
// Carry-over from earlier days: 会計 (day1-konbini, day13-cafe) and 病み上がり (day13-recovered) are taught again here; the
// grammar g-mieru-kikoeru is carried from day6-aquarium. 招待券 / 窓口 / 水槽 / クラゲ are day6-aquarium words, but the
// aquarium path needs the day-6 zoo plan, so they are new to this player's deck.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day14/clothes.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, boolean> = {}): StoryState => ({
  day: 14,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 120000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const start = (id: string, flags: Record<string, boolean> = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))

describe('day14-clothes playthrough', () => {
  it('clothes path: 探しています, 試着してもいいですか, 大きすぎます, 〜し〜し、これにします, wearing it out', () => {
    const r = new QuestRunner(quest, fresh())
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('arrive', () => r.advance())
    step('greet', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('暖かいコートを探しています')).toEqual({ correct: true })
    })
    step('try_on', () => {
      expect(r.submit('はい')).toEqual({ correct: false }) // skips the drilled 試着してもいいですか
      expect(r.submit('試着してもいいですか')).toEqual({ correct: true })
    })
    step('fit_room', () => r.choose(0))
    step('in_room', () => r.advance())
    step('size_ask', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('大丈夫です')).toEqual({ correct: false }) // in_room shows it is too big
      expect(r.submit('ちょっと大きすぎます')).toEqual({ correct: true })
    })
    step('size_ok', () => r.advance())
    step('fit_m', () => r.advance())
    step('decide', () => {
      expect(r.submit('ありがとうございます')).toEqual({ correct: false }) // decides nothing
      expect(r.submit('軽いし、暖かいし、これにします')).toEqual({ correct: true })
    })
    step('wear_ask', () => expect(r.submit('はい、このまま着ていきます')).toEqual({ correct: true }))
    step('tag', () => r.advance())
    step('out_wear', () => r.advance())
    step('walk_home', () => r.advance())
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBe(13)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:会計', // carried over from day1-konbini / day13-cafe
        'word:試着',
        'word:試着室',
        'word:袖',
        'word:サイズ',
        'grammar:g-shi',
        'grammar:g-sugiru',
      ]),
    )
  })

  it('aquarium path (day14_aquarium): the first line switches the backdrop; tickets, Nが見える, home early', () => {
    const r = new QuestRunner(quest, fresh({ day14_aquarium: true }))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    const first = r.view()
    if (first.kind !== 'line') throw new Error('expected a line')
    expect(first.backdrop).toBe('aquarium')
    step('a_arrive', () => r.advance())
    step('a_morning', () => r.choose(0))
    step('a_tickets', () => r.advance())
    step('a_ticket', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('招待券で、大人２枚お願いします')).toEqual({ correct: true })
    })
    step('a_ticket_ok', () => r.advance())
    step('a_tank', () => r.advance())
    step('a_see', () => {
      expect(r.submit('見える')).toEqual({ correct: false }) // names nothing
      expect(r.submit('サメが見える')).toEqual({ correct: true })
    })
    step('a_jelly', () => r.advance())
    step('a_tired', () => r.choose(1))
    step('a_home', () => r.advance())
    step('walk_home', () => r.advance())
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday).toEqual(
      expect.arrayContaining(['word:病み上がり', 'word:招待券', 'word:水槽', 'grammar:g-mieru-kikoeru', 'grammar:g-shi']),
    )
    expect(r.state.taughtToday).not.toContain('word:試着')
  })

  it('stepping into the fitting room with shoes on is the etiquette slip; the clerk asks her to take them off', () => {
    const r = start('fit_room')
    r.choose(2)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('shoes')
    r.advance()
    expect(nodeOf(r)).toBe('in_room')
  })

  it('"just looking" and asking for a bag branch, then rejoin', () => {
    const g = start('greet')
    expect(g.submit('ちょっと見てるだけです')).toEqual({ correct: true })
    expect(nodeOf(g)).toBe('just_looking')
    g.advance()
    expect(nodeOf(g)).toBe('try_on')
    expect(start('wear_ask').submit('袋に入れてお願いします')).toEqual({ correct: false }) // ungrammatical; not taught
    const w0 = start('wear_ask')
    expect(w0.submit('いえ、袋で大丈夫です')).toEqual({ correct: true })
    expect(nodeOf(w0)).toBe('bag')
    const w = start('wear_ask')
    expect(w.submit('袋に入れてください')).toEqual({ correct: true })
    expect(nodeOf(w)).toBe('bag')
    w.advance()
    expect(nodeOf(w)).toBe('out_bag')
    w.advance()
    expect(nodeOf(w)).toBe('walk_home')
  })

  it('typed variants: natural forms of each answer are accepted', () => {
    const cases: Record<string, string[]> = {
      greet: ['あったかいコートを探してるんですが', '冬のコートがほしいんですが', 'コートありますか', 'コートを探してるんですけど', '冬物のコートを探しています'],
      try_on: ['これ、試着してもいいですか', '着てみてもいいですか', '試着できますか', 'このコートを試着してもいいですか', '着てもいいですか', '試着したいです'],
      size_ask: [
        '袖が長すぎます',
        'もう少し小さいサイズはありますか',
        'ちょっと大きいので、小さいサイズはありますか',
        '少し大きいです',
        'ちょっと大きかったです',
        '袖がちょっと長いです',
        '大きすぎます。袖も長いです',
        'もう少し小さいのありますか',
      ],
      decide: [
        'ありがとうございます。暖かいし、軽いし、これにします',
        'これにします',
        '軽いし暖かいしこれください',
        'あったかいし、軽いし、これにします',
        '軽いし、暖かいし、色もいいし、これにします', // three reasons
        'ぴったりだし、これにします', // one reason
        'そうですか。軽いし、暖かいし、これにします',
        'あったかいし、サイズもぴったりだし、これにします',
        'これにします。軽いし、暖かいし', // reasons after the decision
        '軽くて暖かいので、これにします',
        '軽いですし、暖かいですし、これにします',
      ],
      wear_ask: [
        'はい',
        'このまま着て帰ります',
        'はい、着て行きます',
        'はい、このまま着ていきます。タグを切ってもらえますか',
        'タグを切ってもらえますか',
        'はい、タグを切ってください',
      ],
      a_ticket: ['大人２枚お願いします', 'これ、引き換えお願いします', '大人２人です'],
      a_see: ['エイが見えるよ', '魚の群れが見える', 'サメ', '魚がいっぱい見える', '魚がたくさん見える'],
    }
    for (const [id, answers] of Object.entries(cases)) {
      for (const a of answers) expect(start(id).submit(a), `${id}: ${a}`).toEqual({ correct: true })
    }
  })

  it('is the station 昼 slot of day 14 at the clothes shop, after the water heater and before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day14.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day14-clothes')
    expect(day.slots[i]).toMatchObject({ location: 'station', time: '昼', away: 'clothes-shop' })
    expect(day.slots.findIndex((s) => 'quest' in s && s.quest === 'day14-water-heater')).toBeLessThan(i)
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
