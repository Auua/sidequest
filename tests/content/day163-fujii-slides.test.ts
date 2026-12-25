// Scripted playthrough of the real day163-fujii-slides quest (content/quests/day163/fujii-slides.yaml).
// Day 163, 昼 at the office (Tue 11 May; all profiles): 藤井さん's draft slides for Thursday's 研修 presentation; "it's
// all no good" is the slip; how many slides (typed: about 五枚). Targets g-tsumori-de, g-zurai, g-toka-toka, no
// variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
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
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (): StoryState => ({
  day: 163,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day163/fujii-slides.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-f')
}, 60000)

const play = (fb: number, react: number, count: string, again = 0) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'f_ask', 'slide_doc', 'f_explain'])
  r.choose(fb)
  if (fb === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['fb_slip'])
    expect(nodeOf(r)).toBe('fb_again')
    r.choose(again)
  }
  walk(r, ['f_ok', 'p_color', 'f_color', 'tip'])
  expect(nodeOf(r)).toBe('count_q')
  for (const no of ['十二枚', '十枚', '二枚', 'はい']) expect(r.submit(no), no).toEqual({ correct: false })
  expect(r.submit(count)).toEqual({ correct: true })
  walk(r, ['f_cut', 'f_tsumori', 'p_tsumori', 'p_honban', 'f_practice'])
  r.choose(react)
  walk(r, ['f_thanks', 't_pass', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  for (const g of ['g-tsumori-de', 'g-zurai', 'g-toka-toka']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
}

describe('day163-fujii-slides playthrough', () => {
  for (const k of [0, 1])
    it(`feedback ${k}, react ${k} → the end; all three targets`, () => {
      play(k, k, k ? '六枚くらいかな' : '五枚くらいです')
    })

  for (const again of [0, 1])
    it(`slip: "redo it all" gets a note, then only the two kind versions (again ${again})`, () => {
      expect(choiceOf(quest, 'feedback').options.filter((o) => o.etiquette).length).toBe(1)
      expect(choiceOf(quest, 'fb_again').options).toHaveLength(2)
      for (const o of choiceOf(quest, 'fb_again').options) expect(o.etiquette).toBeFalsy()
      play(2, 0, '5枚', again)
    })

  it('targets on nodes every profile sees, no variants; canon in the text', async () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...ALL_PROFILES])
    for (const [id, n] of Object.entries(src.nodes)) expect('variants' in n && n.variants, id).toBeFalsy()
    const at: [string, string, string][] = [
      ['f_tsumori', 'g-tsumori-de', '全部覚えるつもりで'],
      ['p_tsumori', 'g-tsumori-de', '話しかけるつもりで'],
      ['p_honban', 'g-tsumori-de', '本番のつもりで'],
      ['f_ask', 'g-zurai', '頼みづらくて'],
      ['p_color', 'g-zurai', '読みづらい'],
      ['f_explain', 'g-toka-toka', 'テストとか、メールの書き方とか'],
      ['f_cut', 'g-toka-toka', '口で話すとか、質問の時に答えるとか'],
    ]
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const [id, g, phrase] of at) {
        expect(lineOf(q, id).teachIds, `${p} ${id}`).toContain(`grammar:${g}`)
        expect(lineOf(q, id).text.raw, `${p} ${id}`).toContain(phrase)
      }
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    expect(lineOf(quest, 'open').text.raw).toContain('新入社員は四人')
    expect(lineOf(quest, 'close').text.raw).toContain('木曜日の三時から、大会議室')
  }, 120000)

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day163.yaml: the slides at the office 昼 first', () => {
    const day = parseDayYaml(readFileSync('content/days/day163.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day163-fujii-slides', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
