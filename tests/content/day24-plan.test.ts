// Scripted playthrough of the real day24-plan quest (content/quests/day24/plan.yaml) with QuestRunner.
// Day 24 at night: LINE with ハルト (f-m only) about イブ: ルーチェ at 七時半, meeting 七時 in front of the station
// (六時に出れば、間に合う: ～ば), 何か食べたいもの, after dinner どこか行く？ (どこか／何か), the presents stay a secret.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day24/plan.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 24,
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

describe('day24-plan playthrough', () => {
  it('main path: a warm reply, 六時に出れば, food, どこか行く？, the secret, おやすみ', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['home'])
    expect(nodeOf(r)).toBe('reply_choice')
    r.choose(0)
    expect(r.state.relationships.partner).toBe(1)
    walk(r, ['haruto_time', 'time_think'])
    expect(nodeOf(r)).toBe('time_answer')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('六時に出れば、間に合うと思う')).toEqual({ correct: true })
    walk(r, ['meet_place'])
    expect(nodeOf(r)).toBe('food_choice')
    r.choose(1)
    walk(r, ['food_reply'])
    expect(nodeOf(r)).toBe('after_ask')
    expect(r.submit('少しだけ、どこか行かない？')).toEqual({ correct: true })
    walk(r, ['after_where'])
    expect(nodeOf(r)).toBe('gift_tease')
    r.choose(0)
    walk(r, ['tease_reply'])
    expect(nodeOf(r)).toBe('goodnight')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('おやすみ。明日、楽しみにしてるね')).toEqual({ correct: true })
    walk(r, ['stamp_out', 'last_look'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    for (const w of ['予約', '待ち合わせ', 'イルミネーション', '定時', '改札', '広場', '頼む', '半分', 'ずつ', 'そういえば', 'スタンプ', '手袋']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-ba', 'g-doko-ka']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it.each(['うん、間に合う', '大丈夫', '六時に出られるよ', '七時でいいよ', '六時に出たら間に合う'])(
    'a plain yes (%s) branches to time_plain, which models 六時に出れば, then rejoins',
    (answer) => {
      const r = start('time_answer')
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, ['time_plain'])
      expect(nodeOf(r)).toBe('meet_place')
    },
  )

  it('after dinner: a named plan goes to after_illum, going home to after_home; both say どこか and rejoin', () => {
    for (const [answer, node] of [
      ['イルミネーションを見に行こう', 'after_illum'],
      ['まっすぐ帰ろう', 'after_home'],
    ] as const) {
      const r = start('after_ask')
      expect(r.submit(answer)).toEqual({ correct: true })
      expect(textOf(node)).toContain('どこかで')
      walk(r, [node])
      expect(nodeOf(r)).toBe('gift_tease')
    }
  })

  it('slip: a bare 了解。 gets a note, then only the two warm replies, no partner point', () => {
    const r = start('reply_choice')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('reply_again')
    const again = quest.nodes.reply_again
    if (again?.type !== 'choice') throw new Error('reply_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.every((o) => !o.etiquette)).toBe(true)
    r.choose(1)
    expect(nodeOf(r)).toBe('haruto_time')
    expect(r.state.relationships.partner).toBeUndefined()
  })

  it('canon: ルーチェ at 七時半, 七時 in front of the station, 定時 六時, the illuminations until 十一時', () => {
    expect(textOf('reply_choice')).toContain('ルーチェ')
    expect(textOf('reply_choice')).toContain('七時半')
    expect(textOf('haruto_time')).toContain('七時に駅前')
    expect(textOf('time_think')).toContain('定時は六時')
    expect(textOf('meet_place')).toContain('何かあれば')
    expect(textOf('after_where')).toContain('十一時')
    expect(textOf('time_plain')).toContain('出れば')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const id of ['time_answer', 'after_ask', 'goodnight']) {
      const n = inputOf(id)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(n.next)
        }
      }
    }
  })

  it.each([
    ['time_answer', '七時は無理かも'],
    ['time_answer', '間に合わない'],
    ['time_answer', '八時に出れば間に合う'],
    ['after_ask', 'うん'],
    ['after_ask', '何もしない'],
    ['after_ask', 'どこに行く？'],
    ['goodnight', 'うん'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only, meets the authoring minimums and has its home slot after the standup, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day24-plan')
    expect(quest.profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    const day = parseDayYaml(readFileSync('content/days/day24.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day24-plan')).toBeGreaterThan(ids.indexOf('day24-standup'))
    expect(ids.indexOf('day24-plan')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day24-plan')).toMatchObject({ location: 'home', time: '夜' })
  }, 120000)
})
