// Scripted playthrough of the real day60-gift-mama quest (content/quests/day60/gift-mama.yaml) with QuestRunner.
// Day 60, 夕方 at 駅前の商店街 (story ruling 5): 母's birthday scarf, sent by 宅配便 for 2 Feb; Nじゃありません, 疑問詞＋か.
// Reads no flags; sets mama_gift_color = pink | navy.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day60/gift-mama.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 60,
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
const lineText = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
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

describe('day60-gift-mama playthrough', () => {
  it('good path: the plum scarf (pink), price tag off, sent to the 実家 for 2 Feb; mama_gift_color = pink', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'shop'])
    expect(nodeOf(r)).toBe('clerk_hi')
    expect(r.submit('スカーフをください')).toEqual({ correct: false })
    expect(r.submit('母の誕生日プレゼントを探しているんですが')).toEqual({ correct: true })
    walk(r, ['clerk_ask'])
    r.choose(0)
    walk(r, ['clerk_suggest', 'small', 'clerk_not'])
    r.choose(0)
    walk(r, ['wish'])
    r.choose(0)
    walk(r, ['delivery'])
    expect(nodeOf(r)).toBe('addr')
    expect(r.submit('私の住所です')).toEqual({ correct: false })
    expect(r.submit('いいえ、私の住所じゃありません。実家です')).toEqual({ correct: true })
    walk(r, ['denpyou'])
    expect(nodeOf(r)).toBe('when_q')
    expect(r.submit('届きますか')).toEqual({ correct: false })
    expect(r.submit('いつ届くか分かりますか')).toEqual({ correct: true })
    walk(r, ['when_ans'])
    expect(nodeOf(r)).toBe('date_q')
    expect(r.submit('三日にお願いします')).toEqual({ correct: false })
    expect(r.submit('二月二日にお願いします')).toEqual({ correct: true })
    walk(r, ['accepted', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ mama_gift_color: 'pink' })

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
    expect(taught).toEqual(
      expect.arrayContaining(['word:宅配便', 'word:値札', 'word:柄', 'grammar:g-ja-arimasen', 'grammar:g-gimonshi-ka', 'grammar:g-de-ga-arimasu', 'grammar:g-to-ii-tara-ii', 'grammar:g-ageru-morau']),
    )
  })

  it('the navy choice sets mama_gift_color = navy', () => {
    expect(choiceOf('color').options.map((o) => [o.next, o.effects?.flags])).toEqual([
      ['wish', { mama_gift_color: 'pink' }],
      ['wish', { mama_gift_color: 'navy' }],
    ])
    const r = start('color')
    r.choose(1)
    expect(r.state.flags).toEqual({ mama_gift_color: 'navy' })
  })

  it('slip: only leaving the price tag on gets a note, then only the two good options', () => {
    const tag = choiceOf('tag')
    const slip = tag.options.findIndex((o) => o.etiquette)
    expect(tag.options[slip]?.text.raw).toContain('付けたまま')
    expect(tag.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('tag')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('tag_again')
    expect(choiceOf('tag_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['delivery', undefined],
      ['delivery', undefined],
    ])
  })

  it('likes options are both fine', () => {
    expect(choiceOf('likes').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['clerk_suggest', undefined],
      ['clerk_suggest', undefined],
    ])
  })

  it.each([
    ['clerk_hi', '見ているだけです', 'just_looking', 'clerk_ask'],
    ['addr', 'いいえ、実家です', 'addr_plain', 'denpyou'],
    ['when_q', 'いつ届きますか', 'when_plain', 'when_ans'],
  ])('%s: a plain %s branches to %s, then %s', (id, answer, branch, after) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    walk(r, [branch])
    expect(nodeOf(r)).toBe(after)
  })

  it('the grammar lines show じゃありません, 疑問詞＋か and でがあります (ruling 7)', () => {
    expect(lineText('clerk_not')).toContain('これはハンカチじゃありません')
    expect(lineText('addr_plain')).toContain('ご住所ではありません')
    expect(lineText('arrive')).toContain('何が欲しいか')
    expect(lineText('clerk_ask')).toContain('どんなものがお好きか')
    expect(lineText('when_plain')).toContain('いつ届くか')
    expect(lineText('close')).toContain('何て言うか')
    expect(lineText('clerk_suggest')).toContain('中央公園で梅まつりがあります')
    expect(lineText('wish')).toContain('喜んでくれるといいな')
    expect(lineText('wish')).toContain('母にもらった')
    expect(lineText('accepted')).toContain('二月二日、火曜日の午前中')
  })

  it.each([
    ['clerk_hi', 'clerk_ask'],
    ['addr', 'denpyou'],
    ['when_q', 'when_ans'],
    ['date_q', 'accepted'],
  ])('every accepted answer of %s, in kanji and in kana, goes on', (id, next) => {
    const n = inputOf(id)
    expect(n.accept.length).toBeGreaterThan(0)
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start(id)
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe(next)
      }
    }
    for (const b of n.branches ?? []) for (const a of b.accept) {
      const r = start(id)
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe(b.next)
    }
  })

  it.each([
    ['clerk_hi', 'はい'],
    ['clerk_hi', 'スカーフをください'],
    ['addr', 'はい'],
    ['addr', '私の住所です'],
    ['when_q', '届きますか'],
    ['when_q', '二月二日です'],
    ['date_q', '二月一日にお願いします'],
    ['date_q', '明後日にお願いします'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile; day 60 slots: gift-mama 夕方, ume-plan 夜, review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day60-gift-mama')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day60.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids).toEqual(['day60-gift-mama', 'day60-ume-plan', 'review'])
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day60-gift-mama')).toMatchObject({ location: 'station', away: 'station-shops', time: '夕方' })
  })
})
