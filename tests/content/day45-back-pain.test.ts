// Scripted playthrough of the real day45-back-pain quest (content/quests/day45/back-pain.yaml) with QuestRunner.
// Day 45, 昼 at 駅前のクリニック (Wed 13 Jan, all profiles): the orthopaedics afternoon. Targets やすい／にくい, づらい
// and 気味 (typed in doc_hard, chair_q and doc_busy); the phone call in the waiting room is the etiquette slip; gym_member
// picks the doctor's exercise advice (unset → gym_no).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day45/back-pain.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 45,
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
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const INPUTS = ['reception', 'form_when', 'doc_hard', 'doc_busy', 'chair_q'] as const

describe('day45-back-pain playthrough', () => {
  it('main path: reception, the form, stepping outside for the call, the body map, the targets typed, gym member', () => {
    const r = new QuestRunner(quest, fresh({ gym_member: true }))
    walk(r, ['arrive'])
    expect(r.submit('こんにちは')).toEqual({ correct: false })
    expect(r.submit('腰が痛くて')).toEqual({ correct: true })
    walk(r, ['monshin', 'form'])
    expect(r.submit('昨日から')).toEqual({ correct: false })
    expect(r.submit('先週から')).toEqual({ correct: true })
    walk(r, ['waiting'])
    expect(nodeOf(r)).toBe('phone')
    r.choose(0)
    walk(r, ['phone_out', 'called'])
    expect(nodeOf(r)).toBe('doc_where')
    expect(r.submitPoint('chest')).toEqual({ correct: false })
    expect(r.submitPoint('lower-back')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('doc_hard')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('朝、靴下がはきにくいです')).toEqual({ correct: true })
    walk(r, ['doc_hard_reply', 'exam', 'diag'])
    expect(r.submit('最近、ちょっと疲れ気味です')).toEqual({ correct: true })
    walk(r, ['busy_reply', 'gym_yes'])
    expect(r.submit('はい、座りやすいです')).toEqual({ correct: false })
    expect(r.submit('いいえ、ちょっと座りにくいです')).toEqual({ correct: true })
    walk(r, ['advice', 'rx', 'leave'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ gym_member: true })
    const taught = r.state.taughtToday
    for (const w of ['半休', '整形外科', '腰', '靴下', '硬い', '診察券', '問診票', '痛む', '座り仕事', '待合室', 'はやる', '震える', '診察室', '曲げる', '押す', '骨', '姿勢', '筋肉', '運動不足', '治る', 'ストレッチ', '動画', '湿布', '貼る']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-yasui-nikui', 'g-zurai', 'g-gimi', 'g-toki', 'g-nagara']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('the slip: answering in the waiting room, then only the two good options; the message path; gym unset → gym_no', () => {
    const r = start('phone')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('phone_again')
    r.choose(1)
    walk(r, ['phone_msg', 'called'])
    const c = quest.nodes.phone
    if (c?.type !== 'choice') throw new Error('phone')
    expect(c.options.map((o) => Boolean(o.etiquette))).toEqual([false, false, true])
    const again = quest.nodes.phone_again
    if (again?.type !== 'choice') throw new Error('phone_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(c.options.slice(0, 2).map((o) => o.text.raw))
    expect(again.options.some((o) => o.etiquette)).toBe(false)
    for (const flags of [{}, { gym_member: false }] as StoryState['flags'][]) {
      const g = start('busy_reply', flags)
      walk(g, ['busy_reply', 'gym_no'])
      expect(nodeOf(g)).toBe('chair_q')
    }
  })

  it.each([
    ['doc_hard', '夜も寝づらいです'],
    ['doc_hard', '長く座りづらいです'],
    ['doc_hard', '椅子から立ち上がりにくいです'],
    ['doc_busy', 'はい、忙しいです'],
    ['doc_busy', '新しいプロジェクトが始まって、疲れ気味です'],
    ['chair_q', 'あまり座りやすくないです'],
    ['chair_q', '古くて、座りづらいです'],
    ['form_when', '一週間ぐらい前から'],
    ['reception', '整形外科をお願いします'],
  ])('%s accepts %s', (node, answer) => {
    expect(start(node).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['reception', '熱があって'],
    ['form_when', '今日から'],
    ['doc_hard', '腰です'],
    ['doc_busy', '暇です'],
    ['doc_busy', 'はい'],
    ['chair_q', 'いいえ'],
  ])('%s rejects %s', (node, answer) => {
    expect(start(node).submit(answer)).toEqual({ correct: false })
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const id of INPUTS) {
      const n = quest.nodes[id]
      if (n?.type !== 'input') throw new Error(id)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(n.next)
        }
      }
    }
  })

  it('is for all profiles, meets the minimums and has its station away clinic 昼 slot before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day45-back-pain')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.filter((n) => n.type === 'point')).toHaveLength(1)
    const day = parseDayYaml(readFileSync('content/days/day45.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day45-back-pain')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day45-back-pain')).toMatchObject({ location: 'station', time: '昼', away: 'clinic' })
  }, 120000)
})
