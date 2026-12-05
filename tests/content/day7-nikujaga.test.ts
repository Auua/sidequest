// Scripted playthrough of the real day7-nikujaga quest (content/quests/day7/nikujaga.yaml) with QuestRunner.
// Sunday 夕方 at home: the 肉じゃが from a recipe (document), cooking step by step (〜ながら, 〜とおりに). With
// promised_to_cook (day1-line) ハルト comes over, helps or watches, and they eat; with nikujaga_salty (day1-cooking)
// she is careful with the soy sauce and he jokes about it. Without the promise she cooks for herself and invites
// him on LINE.
// Carry-over from earlier days: レシピ, 調味料, 弱火, 味見 (salty path) and ほくほく (day1-cooking), 約束 (day1-line) and the
// grammar g-mae-ni (day2) are taught again here.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day7/nikujaga.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, boolean | string> = {}): StoryState => ({
  day: 7,
  completedToday: [],
  taughtToday: [],
  flags,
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
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
// Where an input's next lands with COOK (no nikujaga_salty): branch nodes resolve at once.
const landing = (id: string): string => {
  const n = quest.nodes[id]
  if (n?.type !== 'branch') return id
  return landing(n.else)
}
const COOK = { promised_to_cook: true, bought_tableware: true }
const start = (id: string, flags: Record<string, boolean | string> = COOK) => new QuestRunner({ ...quest, start: id }, fresh(flags))

describe('day7-nikujaga playthrough', () => {
  it('promised_to_cook: the recipe, ハルト arrives and helps, they eat, the walk past the illuminations', () => {
    const r = new QuestRunner(quest, fresh(COOK))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('back', () => r.advance())
    step('plan_cook', () => r.advance())
    step('recipe', () => r.advance())
    step('peel', () => r.advance())
    step('soy', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('レシピのとおりに大さじ３')).toEqual({ correct: true })
    })
    step('simmer', () => r.advance())
    step('doorbell', () => r.advance())
    step('welcome', () => {
      expect(r.submit('いらっしゃい')).toEqual({ correct: false })
      expect(r.submit('いらっしゃい、どうぞ上がって')).toEqual({ correct: true })
    })
    step('ojama', () => r.advance())
    step('help', () => r.choose(0))
    step('help_yes', () => r.advance())
    step('ready', () => r.advance())
    step('itadaki', () => expect(r.submit('いただきます')).toEqual({ correct: true }))
    step('eat_good', () => r.choose(0))
    step('share', () => r.choose(0))
    step('gochiso', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('お粗末さまでした')).toEqual({ correct: true })
    })
    step('walk', () => r.advance())
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:レシピ', // carried over from day1-cooking
        'word:調味料', // carried over from day1-cooking
        'word:弱火', // carried over from day1-cooking
        'word:落とし蓋', // from day7-100yen
        'word:手伝う',
        'grammar:g-nagara',
        'grammar:g-toori-ni',
        'grammar:g-mae-ni', // carried over from day 2
      ]),
    )
    expect(lineOf('recipe').style).toBe('document')
    expect(lineOf('peel').text.raw).toContain('見ながら')
    expect(lineOf('peel').text.raw).toContain('レシピのとおりに')
    expect(lineOf('help_yes').text.raw).toContain('言われたとおりに')
    expect(lineOf('walk').text.raw).toContain('イルミネーション')
  })

  it('nikujaga_salty: she is careful with the soy sauce, he watches, and he jokes about the salt', () => {
    const r = new QuestRunner(quest, fresh({ ...COOK, nikujaga_salty: true }))
    for (let i = 0; i < 4; i++) r.advance() // back, plan_cook, recipe, peel
    expect(r.submit('大さじ３')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('careful')
    expect(lineOf('careful').text.raw).toContain('味を見ながら')
    r.advance()
    expect(nodeOf(r)).toBe('simmer')
    r.advance() // simmer
    r.advance() // doorbell
    expect(r.submit('どうぞ上がって')).toEqual({ correct: true })
    r.advance() // ojama
    r.choose(1)
    expect(nodeOf(r)).toBe('help_watch')
    r.advance()
    r.advance() // ready
    r.submit('じゃあ、いただきます')
    expect(nodeOf(r)).toBe('eat_salty')
    r.choose(1)
    expect(nodeOf(r)).toBe('share')
    r.choose(1) // passing it chopsticks to chopsticks: the etiquette slip
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('gochiso')
    expect(r.submit('よかった、また作るね')).toEqual({ correct: true })
    r.advance() // walk
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['word:しょっぱい', 'grammar:g-nagara']))
  })

  it('without the promise she cooks for herself and invites ハルト on LINE', () => {
    const r = new QuestRunner(quest, fresh({ bought_tableware: true }))
    r.advance() // back
    expect(nodeOf(r)).toBe('plan_solo')
    r.advance()
    r.advance() // recipe
    r.advance() // peel
    expect(r.submit('しょうゆは大さじ３と書いてある')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('simmer')
    r.advance()
    expect(nodeOf(r)).toBe('solo_eat')
    expect(lineOf('solo_eat').text.raw).toContain('レシピのとおりに')
    r.advance()
    r.choose(1)
    expect(nodeOf(r)).toBe('solo_reply')
    r.advance()
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['word:約束', 'grammar:g-toori-ni']))
    expect(r.state.taughtToday).not.toContain('word:手伝う')
  })

  it('the share choice has exactly one etiquette option, which does not show in its en', () => {
    const c = quest.nodes['share']
    if (c?.type !== 'choice') throw new Error('share is not a choice')
    expect(c.options.map((o) => Boolean(o.etiquette))).toEqual([false, true])
    expect(c.options[1]?.en).not.toMatch(/bad|wrong|rude|manners/i)
  })

  for (const id of ['soy', 'welcome', 'itadaki', 'gochiso']) {
    it(`${id}: every answer, in kanji and in kana, goes to next`, () => {
      const n = inputOf(id)
      expect(n.accept.length).toBeGreaterThanOrEqual(5)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
          expect(nodeOf(r), `${id}: ${typed}`).toBe(landing(n.next))
        }
      }
    })
  }

  it.each([
    ['soy', '大さじ３杯'],
    ['soy', 'しょうゆは大さじ３'],
    ['soy', 'レシピどおり大さじ３'],
    ['soy', 'レシピ通りに大さじ３入れる'],
    ['soy', '書いてあるとおり、大さじ３'],
    ['soy', '大さじ３って書いてあった'],
    ['soy', 'おおさじさん'],
    ['welcome', 'どうぞ、上がって'],
    ['welcome', '寒かったでしょ、早く入って'],
    ['welcome', 'いらっしゃい！上がって上がって'],
    ['welcome', 'どうぞお上がりください'],
    ['itadaki', 'いただきまーす'],
    ['itadaki', 'それじゃ、いただきます'],
    ['gochiso', 'お粗末さま'],
    ['gochiso', 'おそまつさまでした'],
    ['gochiso', 'よかった'],
    ['gochiso', 'うん、また作るね'],
    ['gochiso', 'お口に合ってよかった'],
    ['gochiso', 'ごちそうさまでした'],
    ['gochiso', 'うん、私もごちそうさま'],
    ['gochiso', 'ごちそうさまでした、また作るね'],
    ['gochiso', 'うん、また作るよ'],
    ['gochiso', 'どういたしまして'],
    ['gochiso', 'もちろん'],
    ['welcome', '寒かったね、上がってください'],
    ['welcome', 'お疲れさま、どうぞ中へ'],
    ['soy', '大さじ３杯です'],
    ['soy', 'しょうゆは大さじ３だって'],
    ['soy', 'しょうゆを大さじ３入れる'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['soy', 'はい'],
    ['soy', '大さじ２'],
    ['soy', '小さじ１'],
    ['welcome', 'いらっしゃい'],
    ['welcome', 'こんばんは'],
    ['itadaki', 'はい'],
    ['gochiso', 'はい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day7-nikujaga')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day7.yaml has the 肉じゃが at home in the 夕方 after the 百円ショップ and before the 夜 LINE with 母', () => {
    const day = parseDayYaml(readFileSync('content/days/day7.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day7-nikujaga')
    expect(day.slots[i]).toEqual({ quest: 'day7-nikujaga', location: 'home', time: '夕方' })
    expect(day.slots[i - 1]).toMatchObject({ quest: 'day7-100yen' })
    expect(day.slots[day.slots.length - 1]).toMatchObject({ review: true })
    expect(day.slots[i + 1]).toMatchObject({ quest: 'day7-mama-line' }) // the 夜 LINE with 母 comes next, then the review
  })
})
