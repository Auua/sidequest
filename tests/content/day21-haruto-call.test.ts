// Scripted playthrough of the real day21-haruto-call quest (content/quests/day21/haruto-call.yaml) with QuestRunner.
// Day 21 at night: ハルト's phone call about Christmas (f-m only). 〜（よ）うと思っている for the 大掃除 day and leaving work
// on Christmas Eve, Saturday lunch, a dinner for two on イブ (the party slip), and the present kept secret.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day21/haruto-call.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 21,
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
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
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

describe('day21-haruto-call playthrough', () => {
  it('the call: the 大掃除 day, Saturday lunch, dinner on イブ, leaving on time, the secret, the calendar', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['ring'])
    expect(nodeOf(r)).toBe('hello')
    r.choose(0)
    expect(nodeOf(r)).toBe('today')
    r.choose(1)
    walk(r, ['haruto_osoji'])
    expect(nodeOf(r)).toBe('osoji_when')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('土曜日にやろうと思ってる')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('osoji_reply')
    r.choose(0)
    walk(r, ['lunch_reply', 'christmas_line'])
    expect(nodeOf(r)).toBe('what_do')
    r.choose(0)
    expect(r.state.relationships.partner).toBe(1)
    walk(r, ['haruto_dinner'])
    expect(nodeOf(r)).toBe('work_end')
    expect(r.submit('定時で帰ろうと思ってる')).toEqual({ correct: true })
    walk(r, ['plan_later'])
    expect(nodeOf(r)).toBe('present_tease')
    expect(r.submit('手袋だよ')).toEqual({ correct: false })
    expect(r.submit('イブまで秘密！')).toEqual({ correct: true })
    walk(r, ['tease_reply', 'year_end'])
    expect(nodeOf(r)).toBe('bye')
    r.choose(1)
    walk(r, ['calendar'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    for (const w of ['鳴る', '約束', 'ほこり', '休憩', '決まり', '本題', 'イブ', '平日', '予約', '定時', '待ち合わせ', '秘密', 'ケチ', '実家', '切る', '丸']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    expect(taught.some((t) => t.includes('g-you-to-omotte-iru'))).toBe(true)
  })

  it.each(['土曜日', '26日', '土曜日にやる', '土曜日にやるつもり', 'うん、土曜日にやることにした', '土曜日にしようかな', '土曜日にする', 'もう決めた、土曜日'])(
    'a plain answer (%s) branches to osoji_plain, which models 〜ようと思ってる, then rejoins',
    (answer) => {
      const r = start('osoji_when')
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, ['osoji_plain'])
      expect(nodeOf(r)).toBe('osoji_reply')
    },
  )

  it.each(['定時', '六時に終わる', '6時ごろかな', '定時で帰れると思う', '定時で帰るつもり', '残業しない', '18時ごろかな'])(
    'a plain answer (%s) branches to work_plain, which models 〜ようと思ってる, then rejoins',
    (answer) => {
      const r = start('work_end')
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, ['work_plain'])
      expect(nodeOf(r)).toBe('plan_later')
    },
  )

  it.each([
    ['work_end', '18時に帰ろうと思ってる'],
    ['work_end', 'イブは絶対定時で帰ろうと思ってる'],
    ['osoji_when', '次の土曜日にやろうと思ってる'],
    ['present_tease', '教えてあげない'],
    ['present_tease', 'イブに渡すね'],
  ])('%s accepts %s (fix round 1)', (id, answer) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(inputOf(id).next)
  })

  it('slip: a big party gets a note, then only the two good options, no partner point', () => {
    const r = start('what_do')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('what_again')
    const again = quest.nodes.what_again
    if (again?.type !== 'choice') throw new Error('what_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.every((o) => !o.etiquette)).toBe(true)
    r.choose(1)
    expect(nodeOf(r)).toBe('haruto_dinner')
    expect(r.state.relationships.partner).toBeUndefined()
  })

  it('models the target and keeps canon: the 9時 call, the secret present, Christmas left undecided in detail', () => {
    expect(textOf('haruto_dinner')).toContain('予約しようと思ってる')
    expect(textOf('haruto_dinner')).toContain('まだ空いてる')
    expect(textOf('plan_later')).toContain('店の名前') // the meeting time is left to day24-plan
    expect(textOf('plan_later')).toContain('相談')
    expect(textOf('osoji_plain')).toContain('しようと思ってる')
    expect(textOf('work_plain')).toContain('帰ろうと思ってる')
    expect(textOf('ring')).toContain('九時')
    expect(inputOf('osoji_when').hints.ja.raw).toContain('やろうと思ってる')
    expect(inputOf('work_end').hints.ja.raw).toContain('帰ろうと思ってる')
    for (const id of Object.keys(quest.nodes)) {
      const n = quest.nodes[id]
      if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') continue
      expect(n.text?.raw ?? '', id).not.toContain('手袋')
      if (n.type === 'choice') for (const o of n.options) expect(o.text.raw, id).not.toContain('手袋')
    }
  })

  it('every accepted answer and branch answer, in kanji and in kana, goes where it should', () => {
    for (const id of ['osoji_when', 'work_end', 'present_tease']) {
      const n = inputOf(id)
      expect(n.accept.length, id).toBeLessThan(8000)
      const step = Math.max(1, Math.floor(n.accept.length / 300))
      for (let i = 0; i < n.accept.length; i += step) {
        const a = n.accept[i]!
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(n.next)
        }
      }
      for (const b of n.branches ?? []) {
        const bstep = Math.max(1, Math.floor(b.accept.length / 150))
        for (let i = 0; i < b.accept.length; i += bstep) {
          const r = start(id)
          expect(r.submit(b.accept[i]!.raw), b.accept[i]!.raw).toEqual({ correct: true })
          expect(nodeOf(r), b.accept[i]!.raw).toBe(b.next)
        }
      }
    }
  })

  it.each([
    ['osoji_when', 'うん'],
    ['osoji_when', 'やろうと思ってる'],
    ['osoji_when', '日曜日にやろうと思ってる'],
    ['work_end', 'うん'],
    ['work_end', 'わからない'],
    ['work_end', '21時に帰ろうと思ってる'],
    ['present_tease', 'うん'],
    ['present_tease', '手袋'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only, meets the authoring minimums and has its home 夜 slot before the review on day 21', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day21-haruto-call')
    expect(quest.profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    const day = parseDayYaml(readFileSync('content/days/day21.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day21-haruto-call')).toBeGreaterThan(ids.indexOf('day21-supermarket'))
    expect(ids.indexOf('day21-haruto-call')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day21-haruto-call')).toMatchObject({ location: 'home', time: '夜' })
  }, 120000)
})
