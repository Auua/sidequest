// Scripted playthrough of the real day42-cut-finger quest (content/quests/day42/cut-finger.yaml) with QuestRunner.
// Day 42, 夕方 at home (Sun 10 Jan): she cuts her left index finger cooking (気をつけていたのに), the plaster box is empty
// (かな; のに), 佐藤さん brings the leftover お汁粉, asks what happened (typed; a bare 大丈夫です → sato_insist), the body map
// (left hand), first aid (〜たほうがいい), asking for a plaster (sending her to the drugstore is the slip), sato +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day42/cut-finger.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 42,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const textOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input' && n?.type !== 'point') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day42-cut-finger playthrough', () => {
  it('main path: the cut, the empty box, explains, points to the left hand, asks for a plaster; sato +1', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['cook', 'cut', 'wash', 'search'])
    r.choose(0)
    walk(r, ['empty', 'bell', 'sato_door'])
    expect(r.submit('気をつけていたのに、指を切ってしまいました')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('point')
    expect(r.submitPoint('hand-l')).toEqual({ correct: true })
    walk(r, ['sato_look', 'advice'])
    r.choose(0)
    walk(r, ['sato_plaster', 'sato_back', 'after', 'dinner'])
    expect(r.view().kind).toBe('end')
    expect(r.state.relationships.sato).toBe(1)
    const taught = r.state.taughtToday
    for (const w of ['晩ごはん', '炒め物', 'まな板', '包丁', '滑る', '人差し指', '血', '傷', '押さえる', '止まる', '絆創膏', '貼る', '空っぽ', '最後', '残り', '深い', '心臓', '上げる', 'お互い様', '病院', '続き', 'ずきずき', '甘さ']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-noni', 'g-kana', 'g-ta-hou-ga-ii', 'g-te-shimau', 'g-sa-meishi']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('side path: the downplay, the slip, no sato point (other profile)', () => {
    const r = new QuestRunner(other, fresh())
    walk(r, ['cook', 'cut', 'wash', 'search'])
    r.choose(1)
    walk(r, ['empty', 'bell', 'sato_door'])
    expect(r.submit('大丈夫です')).toEqual({ correct: true })
    walk(r, ['sato_insist'])
    expect(r.submitPoint('hand-r')).toEqual({ correct: false })
    expect(r.submitPoint('hand-l')).toEqual({ correct: true })
    walk(r, ['sato_look', 'advice'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('ask_again')
    r.choose(1)
    walk(r, ['sato_plaster', 'sato_back', 'after', 'dinner'])
    expect(r.view().kind).toBe('end')
    expect(r.state.relationships.sato ?? 0).toBe(0)
  })

  it('the slip: one etiquette option, then only the two good ones', () => {
    const c = quest.nodes.ask
    if (c?.type !== 'choice') throw new Error('ask')
    expect(c.options.filter((o) => o.etiquette)).toHaveLength(1)
    const again = quest.nodes.ask_again
    if (again?.type !== 'choice') throw new Error('ask_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(c.options.slice(0, 2).map((o) => o.text.raw))
    expect(again.options.every((o) => !o.etiquette && o.next === 'sato_plaster')).toBe(true)
  })

  it('teaches のに and かな in its own text (ruling 5: かな for all profiles), and keeps canon (the お汁粉 at 夕方)', () => {
    expect(textOf('cut')).toContain('気をつけていたのに')
    expect(textOf('empty')).toContain('のに')
    for (const id of ['search', 'after']) expect(textOf(id)).toMatch(/かな。$/)
    const where = quest.nodes.where
    if (where?.type !== 'choice') throw new Error('where')
    expect(where.options.every((o) => o.text.raw.endsWith('かな。'))).toBe(true)
    expect(textOf('bell')).toContain('お汁粉')
    expect(textOf('advice')).toContain('ほうがいい')
  })

  it.each([
    ['包丁で指を切ってしまいました', 'point'],
    ['料理をしていて、指を切っちゃいました', 'point'],
    ['ちょっと指を切っただけです', 'point'],
    ['指を切ってしまったんです', 'point'],
    ['何でもないです', 'sato_insist'],
  ])('what_q: %s goes to %s', (answer, next) => {
    const r = start('what_q')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on (two profiles)', () => {
    for (const q of [quest, other]) {
      const n = q.nodes.what_q
      if (n?.type !== 'input') throw new Error('what_q')
      const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
      for (const [answers, next] of groups) {
        for (const a of answers) {
          for (const typed of [a.raw, a.readingNorm]) {
            const r = start('what_q', q)
            expect(r.submit(typed), typed).toEqual({ correct: true })
            expect(nodeOf(r), typed).toBe(next)
          }
        }
      }
    }
  })

  it.each([['はい'], ['すみません'], ['痛いです'], ['血が出ました'], ['足を切ってしまいました']])('what_q rejects %s', (answer) => {
    expect(start('what_q').submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, has one body-map node, meets the minimums, and its home 夕方 slot follows the お汁粉', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day42-cut-finger')
    const nodes = Object.values(quest.nodes)
    expect(nodes.filter((n) => n.type === 'point')).toHaveLength(1)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.speaker ?? '').not.toBe('partner')
    const day = parseDayYaml(readFileSync('content/days/day42.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day42-cut-finger')).toBeGreaterThan(ids.indexOf('day42-oshiruko'))
    expect(ids.indexOf('day42-cut-finger')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day42-cut-finger')).toMatchObject({ location: 'home', time: '夕方' })
  }, 120000)
})
