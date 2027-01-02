// Scripted playthrough of the real day34-cousin quest (content/quests/day34/cousin.yaml) with QuestRunner.
// Day 34, 実家 昼: the cousin 理沙ちゃん asks about job hunting (V辞書形＋必要がある／必要はない, Vてみる).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day34/cousin.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 34,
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
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day34-cousin playthrough', () => {
  it('good path: greeting, 文系, no need to study first, the internship, 資格, work talk, the 初売り', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'risa_hello'])
    expect(nodeOf(r)).toBe('greet')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('あけましておめでとう。今年もよろしく')).toEqual({ correct: true })
    walk(r, ['risa_ask', 'risa_bunkei'])
    expect(nodeOf(r)).toBe('reassure')
    r.choose(0)
    walk(r, ['risa_prog'])
    expect(nodeOf(r)).toBe('no_need')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('入る前に勉強する必要はない')).toEqual({ correct: true })
    walk(r, ['kenshuu', 'risa_try', 'intern_info'])
    expect(nodeOf(r)).toBe('suggest')
    expect(r.submit('行きます')).toEqual({ correct: false })
    expect(r.submit('行ってみたら')).toEqual({ correct: true })
    walk(r, ['risa_decide', 'risa_shikaku', 'shikaku_ans', 'risa_work'])
    expect(nodeOf(r)).toBe('work_talk')
    r.choose(0)
    walk(r, ['risa_thanks', 'risa_shop'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(18)
    expect(words.length).toBeLessThanOrEqual(22)
    expect(taught).toEqual(
      expect.arrayContaining(['word:就職活動', 'word:文系', 'word:研修', 'word:インターン', 'word:応募', 'word:締め切り', 'word:資格', 'word:向く',
        'grammar:g-ru-hitsuyou', 'grammar:g-te-miru', 'grammar:g-kankeisetsu', 'grammar:g-ba-hodo', 'grammar:g-ta-hou-ga-ii']),
    )
    expect(r.state.flags).toEqual({})
  })

  it('the grammar lines show 必要がある／必要はない and Vてみる', () => {
    expect(lineText('risa_prog')).toContain('できる必要がある')
    expect(lineText('risa_prog')).toContain('勉強する必要がある')
    expect(lineText('bit_study')).toContain('できる必要はない')
    expect(lineText('risa_try')).toContain('やってみたい')
    expect(lineText('risa_decide')).toContain('行ってみる')
    expect(lineText('risa_decide')).toContain('応募してみる')
    expect(lineText('shikaku_ans')).toContain('始めれば始めるほど')
    expect(lineText('risa_shop')).toContain('初売り')
  })

  it('理沙ちゃん calls a female player ちゃん and a male player くん', async () => {
    expect(lineText('risa_ask')).toContain('{player}ちゃん')
    const m = await compileFixture(SRC, 'm-f')
    const ask = m.nodes.risa_ask
    const thanks = m.nodes.risa_thanks
    if (ask?.type !== 'line' || thanks?.type !== 'line') throw new Error('not lines')
    expect(ask.text.raw).toContain('{player}くん')
    expect(thanks.text.raw).toContain('{player}くん')
  })

  it('both reassurances go on to risa_prog', () => {
    for (const o of choiceOf('reassure').options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('risa_prog')
    }
  })

  it('slip on work talk: only the outage details get a note, then only the two safe replies', () => {
    const r = start('work_talk')
    const talk = choiceOf('work_talk')
    const slip = talk.options.findIndex((o) => o.etiquette)
    expect(talk.options[slip]?.text.raw).toContain('本番のデータ')
    expect(talk.options.filter((o) => o.etiquette).length).toBe(1)
    for (const o of talk.options) if (!o.etiquette) expect(o.next).toBe('risa_thanks')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('work_again')
    const again = choiceOf('work_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('risa_thanks')
      expect(o.text.raw).not.toContain('本番のデータ')
    }
  })

  it.each([
    ['少し勉強したほうがいい'],
    ['ちょっとやっておいたほうがいいかも'],
    ['簡単なものをやってみるといい'],
  ])('no_need: %s branches to bit_study, then rejoins at kenshuu', (answer) => {
    const r = start('no_need')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('bit_study')
    r.advance()
    expect(nodeOf(r)).toBe('kenshuu')
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-ru-hitsuyou', 'grammar:g-ta-hou-ga-ii']))
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['greet', 'risa_ask'],
      ['no_need', 'kenshuu'],
      ['suggest', 'risa_decide'],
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
    ['greet', 'あけおめ'],
    ['greet', 'いいよ、今年もよろしく'],
    ['no_need', '勉強しなくてもいい'],
    ['no_need', '研修があるから大丈夫'],
    ['no_need', '大丈夫、入る前に勉強する必要はない'],
    ['suggest', 'せっかくだから行ってみたら'],
    ['suggest', '応募してみなよ'],
    ['suggest', '行ったほうがいい'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['greet', 'はい'],
    ['greet', 'よいお年を'],
    ['no_need', 'はい'],
    ['no_need', '必要です'],
    ['no_need', '勉強しなさい'],
    ['suggest', 'はい'],
    ['suggest', '行かないほうがいい'],
    ['suggest', '行ってきます'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its no-walk slot before the review on day 34', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day34-cousin')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day34.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day34-cousin')).toBeGreaterThanOrEqual(0)
    expect(ids.indexOf('day34-cousin')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day34-cousin')).toMatchObject({ location: 'away', away: 'jikka', time: '昼' })
  })
})
