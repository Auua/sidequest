// Scripted playthrough of the real day41-after quest (content/quests/day41/after.yaml) with QuestRunner.
// Day 41, 夜 at home (f-m, LINE): ハルト's thanks after まるや, the one-word slip, typed お兄さんみたいだった about 大輔 (a plain
// description → haruto_plain), 彩 like a big sister, and a warm good-night. Sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day41/after.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 41,
  completedToday: [],
  taughtToday: [],
  flags: {},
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day41-after playthrough', () => {
  it('main path: warm reply, お兄さんみたいだった, the café', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['home', 'haruto_msg'])
    r.choose(0)
    walk(r, ['haruto_daisuke'])
    expect(r.submit('大輔さん、ハルトのお兄さんみたいだった')).toEqual({ correct: true })
    walk(r, ['haruto_yes', 'haruto_aya'])
    r.choose(0)
    expect(nodeOf(r)).toBe('worry')
    r.choose(0)
    walk(r, ['haruto_fine', 'night', 'blanket'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships.partner).toBe(1)
    const taught = r.state.taughtToday
    for (const w of ['鳴る', '無事', '気に入る', '兄貴', '世話を焼く', '楽しみ', '思い出す', '紹介', 'もぐる']) expect(taught.some((t) => t.includes(w)), w).toBe(true)
    for (const g of ['g-mitai', 'g-te-yokatta']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('side path: the slip, a plain description, 彩 like a big sister', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['home', 'haruto_msg'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('first_again')
    r.choose(1)
    walk(r, ['haruto_daisuke'])
    expect(r.submit('うるさかったけど、いい人だった')).toEqual({ correct: true })
    walk(r, ['haruto_plain', 'haruto_aya'])
    r.choose(1)
    walk(r, ['aya_sister'])
    r.choose(1)
    walk(r, ['haruto_fine', 'night', 'blanket'])
    expect(r.view().kind).toBe('end')
    expect(r.state.relationships.partner ?? 0).toBe(0)
    for (const w of ['冷たい', 'お姉さん']) expect(r.state.taughtToday.some((t) => t.includes(w)), w).toBe(true)
  })

  it('the slip: one etiquette option, then only the two warm replies', () => {
    const first = quest.nodes.first
    if (first?.type !== 'choice') throw new Error('first')
    expect(first.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(first.options[2]?.etiquette).toBeTruthy()
    const again = quest.nodes.first_again
    if (again?.type !== 'choice') throw new Error('first_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(first.options.slice(0, 2).map((o) => o.text.raw))
    expect(again.options.every((o) => !o.etiquette && o.next === 'haruto_daisuke')).toBe(true)
  })

  it.each([
    ['お兄さんみたいな人だね', 'haruto_yes'],
    ['本当の兄弟みたいだった', 'haruto_yes'],
    ['はるとのおにいさんみたいだった', 'haruto_yes'],
    ['お兄ちゃんみたいだった', 'haruto_yes'],
    ['優しかった', 'haruto_plain'],
    ['面白い人だったね', 'haruto_plain'],
  ])('ask_daisuke: %s goes to %s', (answer, next) => {
    const r = start('ask_daisuke')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    const n = quest.nodes.ask_daisuke
    if (n?.type !== 'input') throw new Error('ask_daisuke')
    const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
    for (const [answers, next] of groups) {
      for (const a of answers) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start('ask_daisuke')
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each(['うるさかった', 'うん', 'お兄さん', 'お姉さんみたいだった', 'わからない'])('ask_daisuke rejects %s', (answer) => {
    expect(start('ask_daisuke').submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only, a phone quest, meets the minimums and has its home 夜 slot after day41-friends, before the review', () => {
    expect(quest.profiles).toEqual(['f-m'])
    expect(quest.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day41.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids).toEqual(['day41-laundry', 'day41-friends', 'day41-after', 'review'])
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day41-after')).toMatchObject({ location: 'home', time: '夜' })
  })
})
