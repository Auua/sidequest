// Scripted playthrough of the real day26-thanks quest (content/quests/day26/thanks.yaml) with QuestRunner.
// Day 26 at night: LINE with ハルト after the イブ dinner (f-m only). The thank-you (etiquette), the gloves
// (手が冷たくならないように), Saturday lunch at 十二時 at 駅前のファミレス, and the typed Vように answer
// (昼に間に合うように、朝早く始める; a plain start time → start_plain).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day26/thanks.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 26,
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
const textOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day26-thanks playthrough', () => {
  it('main path: thanks, the gloves, lunch at twelve, the ように answer', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['home'])
    r.choose(0)
    expect(r.state.relationships.partner).toBe(1)
    walk(r, ['haruto_reply', 'gloves'])
    r.choose(0)
    walk(r, ['haruto_glad', 'tomorrow'])
    r.choose(0)
    expect(nodeOf(r)).toBe('start_q')
    expect(r.submit('昼に間に合うように、朝早く始める')).toEqual({ correct: true })
    walk(r, ['start_ok'])
    r.choose(0)
    walk(r, ['haruto_bye', 'sticker'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    for (const w of ['定時', '思い出す', 'お礼', '手袋', '冷たい', 'さっそく', '喜ぶ', '荒れる', '選ぶ', '迷う', '約束', '休憩', 'ファミレス', '遅れる', '目覚まし', 'スタンプ', '早起き']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-you-ni-mokuteki', 'g-no-ni-youto', 'g-toori-ni']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('side path: the slip, then a plain start time', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['home'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('first_again')
    r.choose(1)
    expect(r.state.relationships.partner ?? 0).toBe(0)
    walk(r, ['haruto_reply', 'gloves'])
    r.choose(1)
    walk(r, ['haruto_glad', 'tomorrow'])
    r.choose(1)
    expect(r.submit('八時から始める')).toEqual({ correct: true })
    walk(r, ['start_plain', 'start_ok'])
    r.choose(1)
    walk(r, ['haruto_bye', 'sticker'])
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday.some((t) => t.includes('間に合う'))).toBe(true)
  })

  it('the slip: one etiquette option, then only the two thank-yous', () => {
    const first = quest.nodes.first
    if (first?.type !== 'choice') throw new Error('first')
    expect(first.options.filter((o) => o.etiquette)).toHaveLength(1)
    const again = quest.nodes.first_again
    if (again?.type !== 'choice') throw new Error('first_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(first.options.slice(0, 2).map((o) => o.text.raw))
  })

  it('keeps canon: ルーチェ, the gloves, his hand cream, twelve at the ファミレス', () => {
    expect(textOf('haruto_reply')).toContain('ルーチェ')
    expect(textOf('gloves')).toContain('手が冷たくならないように')
    expect(textOf('haruto_glad')).toContain('手が荒れないように')
    const present = quest.nodes.present_reply
    if (present?.type !== 'choice') throw new Error('present_reply')
    expect(present.options.every((o) => o.text.raw.includes('ハンドクリーム'))).toBe(true)
    expect(textOf('tomorrow')).toContain('駅前のファミレス')
    expect(textOf('tomorrow')).toContain('十二時')
    expect(textOf('haruto_bye')).toContain('十二時')
    const all = Object.keys(quest.nodes).map((id) => (quest.nodes[id]?.type === 'end' || quest.nodes[id]?.type === 'branch' ? '' : textOf(id))).join('')
    expect(all).not.toMatch(/gift_item|革|毛糸/)
  })

  it.each([
    ['お昼に間に合うように、朝早く始めるよ', 'start_ok'],
    ['12時に間に合うように、8時から始める', 'start_ok'],
    ['遅れないように早起きする', 'start_ok'],
    ['ひるにまにあうようにあさはやくはじめる', 'start_ok'],
    ['休憩できるように、朝早く始める', 'start_ok'],
    ['8時から', 'start_plain'],
    ['朝早く始める', 'start_plain'],
    ['うん、七時から始める', 'start_plain'],
  ])('start_q: %s goes to %s', (answer, next) => {
    const r = start('start_q')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    const n = quest.nodes.start_q
    if (n?.type !== 'input') throw new Error('start_q')
    const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
    for (const [answers, next] of groups) {
      for (const a of answers) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start('start_q')
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each(['うん', '昼に間に合うように', '十二時', '大丈夫', '夜から始める'])('start_q rejects %s', (answer) => {
    expect(start('start_q').submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only, a phone scene, meets the minimums and has its home 夜 slot before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day26-thanks')
    expect(quest.profiles).toEqual(['f-m'])
    expect(quest.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day26.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day26-thanks')).toBeGreaterThan(ids.indexOf('day26-bug'))
    expect(ids.indexOf('day26-thanks')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day26-thanks')).toMatchObject({ location: 'home', time: '夜' })
  }, 120000)
})
