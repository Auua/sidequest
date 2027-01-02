// Scripted playthrough of the real day175-summer-clothes quest (content/quests/day175/summer-clothes.yaml). Day 175,
// 昼 at home (Sun 23 May; all profiles; story ruling 8; D): the 衣替え (news 175: uniforms change on 1 June); the
// closet too full (入り切れない); last summer's white shirt yellowed at the collar; the 防虫剤 box (document); washing it
// before the rain; 佐藤さん's 新じゃが (offering to pay is the slip); her tip on the damp 押し入れ; 美和さん's first lesson.
// Targets g-kirenai and g-gachi on nodes every profile sees, three each. sato +1. Sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml, type Profile } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day175/summer-clothes.yaml', 'utf8')
const quests = {} as Record<Profile, CompiledQuest>

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const fresh = (): StoryState => ({
  day: 175,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ALL_PROFILES) quests[p] = await compileFixture(SRC, p)
}, 120000)

/** k: the both-fine choices; gift: c_gift option (2 = the slip); again: c_gift_again option. */
const play = (q: CompiledQuest, k: 0 | 1, gift: 0 | 1 | 2, again: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'news', 'closet'])
  r.choose(k)
  walk(r, ['oshiire', 'shirt', 'stain', 'box'])
  r.choose(k)
  walk(r, ['rain', 'chime', 'sato'])
  r.choose(gift)
  if (gift === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip'])
    expect(nodeOf(r)).toBe('c_gift_again')
    r.choose(again)
  }
  walk(r, ['sato_tip', 'sato_miwa'])
  r.choose(k)
  walk(r, ['finish', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({ sato: 1 })
  for (const g of ['g-kirenai', 'g-gachi']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
}

describe('day175-summer-clothes playthrough', () => {
  for (const p of ALL_PROFILES)
    for (const [k, gift, again] of [
      [0, 0, 0],
      [1, 1, 0],
      [0, 2, 0],
      [1, 2, 1],
    ] as const)
      it(`${p}: choices ${k}, gift ${gift}${gift === 2 ? ` (again ${again})` : ''}: sato +1, both targets, no flags`, () => {
        play(quests[p], k, gift, again)
      })

  it('the slip: only offering to pay has an etiquette note; the retry offers two', () => {
    const opts = choiceOf(quests['f-m'], 'c_gift').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('お金を払います')
    expect(choiceOf(quests['f-m'], 'c_gift_again').options).toHaveLength(2)
  })

  it('targets on base lines with no variants, in every profile', () => {
    const src = parseQuestYaml(SRC)
    const at: [string, string, string][] = [
      ['closet', 'g-kirenai', '入り切れない'],
      ['sato', 'g-kirenai', '食べ切れない'],
      ['sato_miwa', 'g-kirenai', '教え切れない'],
      ['stain', 'g-gachi', '黄色くなりがち'],
      ['rain', 'g-gachi', '部屋干しになりがち'],
      ['sato_tip', 'g-gachi', 'こもりがち'],
    ]
    for (const [id, g, phrase] of at) {
      const n = src.nodes[id]
      expect(n && 'variants' in n && n.variants, id).toBeFalsy()
      for (const p of ALL_PROFILES) {
        expect(lineOf(quests[p], id).teachIds, `${p} ${id}`).toContain(`grammar:${g}`)
        expect(lineOf(quests[p], id).text.raw, `${p} ${id}`).toContain(phrase)
      }
    }
  })

  it('news 175 and canon: 1 June, rain late at night, the 防虫剤 box, the 資源ゴミ day, the 風鈴 inside the window', () => {
    const q = quests['m-m']
    expect(lineOf(q, 'news').text.raw).toContain('六月一日')
    expect(lineOf(q, 'rain').text.raw).toContain('夜遅く')
    expect(q.nodes.box).toMatchObject({ style: 'document' })
    expect(lineOf(q, 'finish').text.raw).toContain('第一水曜日の資源ゴミ')
    expect(lineOf(q, 'close').text.raw).toContain('窓の内側で、風鈴')
    for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw).not.toMatch(/ハルト|ユイ/)
  })

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quests['f-m'].nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day175.yaml: the 衣替え at home 昼, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day175.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day175-summer-clothes', location: 'home', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
