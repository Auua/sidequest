// Scripted playthrough of the real day141-extra-work quest (content/quests/day141/extra-work.yaml).
// Day 141, 朝 at the office (Mon 19 Apr; all profiles): 部長 at the 朝会: 森課長 ordered the キャンセル待ち feature, demo on
// 五月二十日; she leads it with 藤井さん, 高橋さん advises. Promising "two weeks" before looking is the slip. The three fix a
// time this afternoon (typed: 二時〜三時半). Bring-back: g-nakute-wa-naranai, g-jisho-jikan. No flags; fujii +1.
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
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (): StoryState => ({
  day: 141,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
const text = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const SRC = readFileSync('content/quests/day141/extra-work.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

describe('day141-extra-work playthrough', () => {
  it.each([
    [0, 0, '二時からにしましょう'],
    [1, 1, '3時半から'],
    [2, 0, '二時半でお願いします'],
  ] as const)('answer %i, reassure %i, typed %s → the end; both targets taught, fujii +1', (answer, reassure, time) => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'bucho_call', 'bucho_feature', 'think_figures', 'bucho_deadline', 'bucho_team', 'takahashi_ok'])
    expect(nodeOf(r)).toBe('answer')
    r.choose(answer)
    if (answer === 2) {
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['answer_slip'])
      expect(nodeOf(r)).toBe('answer_again')
      r.choose(reassure)
    }
    walk(r, ['bucho_matsuda', 'after', 'fujii_worry'])
    r.choose(reassure)
    walk(r, ['fujii_tests', 'takahashi_time', 'fujii_yakusoku', 'calendar'])
    expect(nodeOf(r)).toBe('time_q')
    expect(r.submit('一時からにしましょう')).toEqual({ correct: false })
    expect(r.submit('四時から')).toEqual({ correct: false })
    expect(r.submit(time)).toEqual({ correct: true })
    walk(r, ['takahashi_room', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ fujii: 1 })
    for (const g of ['g-nakute-wa-naranai', 'g-jisho-jikan']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: one etiquette option; the retry offers only the two careful answers', () => {
    const answer = quest.nodes.answer
    const again = quest.nodes.answer_again
    if (answer?.type !== 'choice' || again?.type !== 'choice') throw new Error('not choices')
    expect(answer.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(answer.options[2]?.text.raw).toContain('二週間もあれば')
    expect(again.options).toHaveLength(2)
    expect(again.options.every((o) => !o.text.raw.includes('二週間'))).toBe(true)
  })

  it('every profile: the targets sit on shared nodes in natural sentences', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const id of ['bucho_deadline', 'fujii_tests', 'close']) expect(teachIds(q, id), `${p} ${id}`).toContain('grammar:g-nakute-wa-naranai')
      for (const id of ['bucho_matsuda', 'fujii_yakusoku', 'close']) expect(teachIds(q, id), `${p} ${id}`).toContain('grammar:g-jisho-jikan')
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    expect(text(quest, 'bucho_deadline')).toContain('見せなくてはならない')
    expect(text(quest, 'fujii_tests')).toContain('書かなくてはいけない')
    expect(text(quest, 'bucho_matsuda')).toContain('打ち合わせをする時間')
    expect(text(quest, 'fujii_yakusoku')).toContain('テストサーバーを見る約束')
    expect(text(quest, 'bucho_feature')).toContain('キャンセル待ち')
    expect(text(quest, 'bucho_deadline')).toContain('五月二十日')
  }, 60000)

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day141.yaml: office 朝 first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day141.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day141-extra-work', location: 'office', time: '朝' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
