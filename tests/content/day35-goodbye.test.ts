// Scripted playthrough of the real day35-goodbye quest (content/quests/day35/goodbye.yaml) with QuestRunner.
// Day 35 morning at the 実家: 母's おせち leftovers (osechi_dish), 二、三日, the お饅頭 for 佐藤さん (母がよろしく; f-m
// teasing variant), 父's そうですか, the spring visit, the お隣のおばさん's news (typed そうですか; casual branch), and the
// goodbye (お邪魔しました is the slip).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day35/goodbye.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
let male: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 35,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'f-f')
  male = await compileFixture(SRC, 'm-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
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
  if (!n || !('text' in n) || !n.text) throw new Error(`${id} has no text`)
  return n.text.raw
}
const start = (id: string, flags: StoryState['flags'] = {}, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day35-goodbye playthrough', () => {
  it('datemaki: the full polite path through to the car', () => {
    const r = new QuestRunner(quest, fresh({ osechi_dish: 'datemaki' }))
    walk(r, ['intro', 'mama_box', 'box_datemaki'])
    expect(nodeOf(r)).toBe('keep_q')
    expect(r.submit('一週間')).toEqual({ correct: false })
    expect(r.submit('二、三日でしょ')).toEqual({ correct: true })
    walk(r, ['keep_ok'])
    expect(nodeOf(r)).toBe('omiyage_q')
    r.choose(0)
    walk(r, ['omiyage_box'])
    expect(nodeOf(r)).toBe('regards_reply')
    r.choose(1)
    expect(nodeOf(r)).toBe('dad_work')
    expect(r.submit('来週から')).toEqual({ correct: false })
    expect(r.submit('明日からだよ')).toEqual({ correct: true })
    walk(r, ['dad_sou', 'dad_news'])
    expect(nodeOf(r)).toBe('news_reply')
    r.choose(0)
    walk(r, ['obaachan', 'genkan'])
    expect(nodeOf(r)).toBe('neighbor')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('そうですか。気をつけます')).toEqual({ correct: true })
    walk(r, ['neighbor_bye'])
    expect(nodeOf(r)).toBe('bye')
    r.choose(0)
    walk(r, ['mama_last', 'car'])
    expect(r.view().kind).toBe('end')

    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(18)
    expect(words.length).toBeLessThanOrEqual(26)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-sou-desuka', 'grammar:g-te-oku']))
    expect(r.state.flags).toEqual({ osechi_dish: 'datemaki' })
  })

  it('osechi_dish nishime or unset → box_nishime', () => {
    for (const flags of [{ osechi_dish: 'nishime' }, {}] as StoryState['flags'][]) {
      const r = start('osechi', flags)
      expect(nodeOf(r)).toBe('box_nishime')
      r.advance()
      expect(nodeOf(r)).toBe('keep_q')
    }
  })

  it('f-m: 母 also teases about the phone call, with its own replies; other profiles do not', () => {
    expect(textOf(quest, 'omiyage_box')).toContain('電話してた人')
    expect(textOf(other, 'omiyage_box')).not.toContain('電話')
    expect(textOf(male, 'omiyage_box')).not.toContain('電話')
    for (const q of [quest, other, male]) expect(textOf(q, 'omiyage_box')).toContain('佐藤さんに、よろしく伝えてね')
    expect(choiceOf(quest, 'regards_reply').options.map((o) => o.text.raw).join()).toContain('お母さん')
    expect(choiceOf(other, 'regards_reply').options.map((o) => o.text.raw).join()).not.toContain('電話')
    const r = start('regards_reply')
    r.choose(1)
    expect(nodeOf(r)).toBe('dad_work')
  })

  it('the neighbour says ちゃん to female players and くん to male players', () => {
    expect(textOf(quest, 'neighbor')).toContain('{player}ちゃん')
    expect(textOf(male, 'neighbor')).toContain('{player}くん')
  })

  it('casual そうなんだ to the neighbour branches to neighbor_casual and rejoins at bye', () => {
    const r = start('neighbor')
    expect(r.submit('そっか')).toEqual({ correct: true })
    walk(r, ['neighbor_casual'])
    expect(nodeOf(r)).toBe('bye')
  })

  it('slip: お邪魔しました to her own family gets a note, then only the two family goodbyes', () => {
    const r = start('bye')
    expect(choiceOf(quest, 'bye').options.filter((o) => o.etiquette).length).toBe(1)
    expect(choiceOf(quest, 'bye').options[2]?.text.raw).toContain('お邪魔しました')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('bye_again')
    const again = choiceOf(quest, 'bye_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('お邪魔'))).toBe(false)
    r.choose(1)
    walk(r, ['mama_last', 'car'])
    expect(r.view().kind).toBe('end')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['keep_q', 'keep_ok'],
      ['dad_work', 'dad_sou'],
      ['neighbor', 'neighbor_bye'],
    ] as const) {
      for (const a of inputOf(quest, id).accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['keep_q', '二日か三日'],
    ['keep_q', 'うん、二、三日'],
    ['dad_work', '四日からです'],
    ['dad_work', '月曜日から'],
    ['neighbor', 'そうなんですか'],
    ['neighbor', 'そうですか。席は予約してあるので大丈夫です'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['keep_q', 'うん'],
    ['keep_q', '五日ぐらい'],
    ['dad_work', '五日から'],
    ['neighbor', 'わかりました'],
    ['neighbor', 'ありがとうございます'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day35-goodbye')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day35.yaml has the quest first, as a no-walk slot at the 実家 at 朝', () => {
    const day = parseDayYaml(readFileSync('content/days/day35.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day35-goodbye', location: 'away', away: 'jikka', time: '朝' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
