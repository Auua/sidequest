// Scripted playthrough of the real day14-sato-snow quest (content/quests/day14/sato-snow.yaml) with QuestRunner.
// Carry-over from earlier days: 容器 (day12-sato-soup), 日陰 (day14-clothes), 凍る (day13-recovered, day14-water-heater),
// 駅伝 (day14-water-heater), 病み上がり (day13-recovered) are taught again here; g-te-ageru is carried from day10-pair.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day14/sato-snow.yaml', 'utf8')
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

/** One full run: `aq` sets day14_aquarium (day13-recovered), `shop` sets sato_shopping (day12-sato-soup), `idea` picks the help option. */
const playthrough = (aq: boolean, shop: boolean, idea = 0) => {
  const flags: Record<string, boolean> = {}
  if (aq) flags.day14_aquarium = true
  if (shop) flags.sato_shopping = true
  const r = new QuestRunner(quest, fresh(flags))
  const step = (expected: string, act: () => void) => {
    expect(nodeOf(r)).toBe(expected)
    act()
  }
  step('sound', () => r.advance())
  step('sato_hi', () => r.advance())
  step('yama_hi', () => r.advance())
  step('health', () => r.choose(0))
  step('container', () => r.advance())
  if (shop) step('shop_thanks', () => r.advance())
  step('ice', () => r.advance())
  step('idea', () => r.choose(idea))
  step('help_ok', () => r.advance())
  step('yama_salt', () => r.advance())
  step('work', () => r.advance())
  step('ekiden_sato', () => r.advance())
  step('ekiden_yama', () => r.advance())
  step('ekiden_ask', () => {
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('見ました')).toEqual({ correct: false }) // she was at home with the repairer
    expect(r.submit('いいえ、修理で見られませんでした')).toEqual({ correct: true })
  })
  step('ekiden_reply', () => r.advance())
  if (aq) {
    step('aq_where', () => r.choose(0))
    step('aq_how', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('クラゲがきれいで楽しかったです')).toEqual({ correct: true })
    })
    step('aq_reply', () => r.advance())
  } else {
    step('coat_ask', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('軽くて暖かいです')).toEqual({ correct: true })
    })
    step('coat_reply', () => r.advance())
  }
  step('finish', () => r.advance())
  step('bye', () => {
    expect(r.submit('はい')).toEqual({ correct: false }) // skips the reply
    expect(r.submit('お疲れ様でした')).toEqual({ correct: true })
  })
  step('home_end', () => r.advance())
  expect(r.view().kind).toBe('end')
  return r
}

describe('day14-sato-snow playthrough', () => {
  it('clothes path: くて／で reasons, the new coat (軽くて暖かいです), sato +1', () => {
    const r = playthrough(false, false)
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBe(18) // all but 見かける (aquarium path)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:容器', // carried over from day12-sato-soup
        'word:日陰', // carried over from day14-clothes
        'word:凍る', // carried over from day13-recovered / day14-water-heater
        'word:駅伝', // carried over from day14-water-heater
        'word:病み上がり', // carried over from day13-recovered
        'grammar:g-te-ageru', // carried over from day10-pair / day12-sato-soup
        'grammar:g-kute-de',
      ]),
    )
    expect(taught).not.toContain('word:見かける')
    expect(r.state.relationships.sato).toBe(1)
  })

  it('carrying the ice into the sun is the other good option and goes straight on', () => {
    const r = playthrough(false, false, 1)
    expect(r.state.relationships.sato).toBe(1)
  })

  it('aquarium path (day14_aquarium) with sato_shopping: thanks for the shopping, クラゲがきれいで楽しかったです', () => {
    const r = playthrough(true, true)
    expect(r.state.taughtToday).toContain('word:見かける')
    expect(r.state.relationships.sato).toBe(1)
  })

  it('hot water is the etiquette slip, shown once; idea_again offers only the two good options', () => {
    const r = start('idea')
    r.choose(2)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('idea_again')
    const again = r.view()
    if (again.kind !== 'choice') throw new Error('expected a choice')
    expect(again.options).toHaveLength(2)
    r.choose(1)
    expect(nodeOf(r)).toBe('help_ok')
  })

  it('a bare "no" about the 駅伝 branches to ekiden_why, which wants the reason', () => {
    const r = start('ekiden_ask')
    expect(r.submit('いいえ、見ていません')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('ekiden_why')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('給湯器が壊れたんです')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('ekiden_reply')
  })

  it('a single adjective branches to the くて model line (coat and aquarium)', () => {
    let r = start('coat_ask')
    expect(r.submit('暖かいです')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('coat_model')
    r = start('aq_how', { day14_aquarium: true })
    expect(r.submit('楽しかったです')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('aq_model')
  })

  it('typed variants: natural forms of each answer are accepted', () => {
    const cases: Record<string, string[]> = {
      ekiden_ask: ['修理で見られませんでしたよ', '忙しくて見に行けなかったです', 'いいえ、ちょっと忙しくて', 'いいえ、残念ですが、修理で見られませんでした', '忙しくて見られませんでした', '給湯器の修理で見れませんでした', 'お湯が出なくて見られなかったです', '修理があったので見られませんでした', '見られませんでした。給湯器の修理で', '実は、給湯器が壊れて行けませんでした'],
      ekiden_why: ['給湯器の修理で', 'ちょっと忙しくて', '給湯器が壊れちゃって', '給湯器の修理でした', 'はい、実は、お湯が出なかったんです', '修理の人が来ていました'],
      coat_ask: ['軽くて暖かいですね', 'はい、今日買いました。軽くて暖かいです', '暖かくて軽いです', 'はい、軽くて、とても暖かいです', '軽いし、暖かいです', '軽くてあったかいです'],
      aq_how: ['クラゲがきれいで、とても楽しかったです', 'サメが大きくて、楽しかったです', '楽しくて、また行きたいです', 'きれいで、楽しかったです', '楽しくて、あっという間でした', '人が多くて、少し疲れました'],
      bye: ['お疲れ様でした。ありがとうございました', 'いいえ、こちらこそ。頑張ります', 'とんでもないです。お疲れ様でした', '山口さんも、お疲れ様でした', '頑張ります', 'ありがとうございます。頑張ります', 'こちらこそ、ありがとうございました', '佐藤さんも、お疲れ様でした'],
    }
    for (const [id, answers] of Object.entries(cases)) {
      for (const a of answers) expect(start(id).submit(a), `${id}: ${a}`).toEqual({ correct: true })
    }
    expect(start('aq_how').submit('ペンギンがかわいくて楽しかったです')).toEqual({ correct: false }) // ペンギン: saved for next time
    expect(start('ekiden_why').submit('いいえ')).toEqual({ correct: false })
  })

  it('is the day-14 夕方 slot at home, after day14-clothes and before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day14.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day14-sato-snow')
    expect(day.slots[i]).toMatchObject({ location: 'home', time: '夕方' })
    expect(day.slots[i - 1]).toMatchObject({ quest: 'day14-clothes' })
    expect(day.slots[i + 1]).toMatchObject({ review: true })
  })
})
