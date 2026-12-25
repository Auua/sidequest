// Scripted playthrough of the real day162-matsuda-meeting quest (content/quests/day162/matsuda-meeting.yaml).
// Day 162, 昼 at 大川商事's showroom (Mon 10 May; all profiles): the waiting-list meeting with 松田さん and 井上さん;
// sitting down before being invited is the slip; three people × 三十分 (typed: 九十分／一時間半); reception told on the
// booking-list screen; one order for notebook and mail customers; その他: 森課長 at the demo, the phone number in the mail.
// Targets g-ni-tsuite, g-wo-chuushin-ni, g-soretomo, no variants. No flags.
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
  day: 162,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day162/matsuda-meeting.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const play = (seat: number, reply: number, mins: string, again = 0) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'm_hi', 'room'])
  r.choose(seat)
  if (seat === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['seat_slip'])
    expect(nodeOf(r)).toBe('seat_again')
    r.choose(again)
  }
  walk(r, ['m_sit', 'p_open', 'm_center', 'i_thanks'])
  expect(nodeOf(r)).toBe('mins_q')
  for (const no of ['三十分です', '二時間です', '六十分', 'はい']) expect(r.submit(no), no).toEqual({ correct: false })
  expect(r.submit(mins)).toEqual({ correct: true })
  walk(r, ['i_mins', 'm_notice', 'i_screen', 'p_question', 'i_answer', 'f_demo', 'm_demo', 'button', 'i_button', 'm_other', 'm_other2'])
  r.choose(reply)
  walk(r, ['out', 'f_bye', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  for (const g of ['g-ni-tsuite', 'g-wo-chuushin-ni', 'g-soretomo']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
}

describe('day162-matsuda-meeting playthrough', () => {
  for (const k of [0, 1])
    it(`seat ${k}, reply ${k} → the end; all three targets`, () => {
      play(k, k, k ? '一時間半です' : '九十分後です')
    })

  for (const again of [0, 1])
    it(`slip: sitting down first gets a note, then only the two waiting options (again ${again})`, () => {
      const opts = choiceOf(quest, 'seat').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.etiquette).toBeTruthy()
      expect(choiceOf(quest, 'seat_again').options).toHaveLength(2)
      for (const o of choiceOf(quest, 'seat_again').options) expect(o.etiquette).toBeFalsy()
      play(2, 0, '90分', again)
    })

  it('targets on nodes every profile sees, no variants; canon in the text', async () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...ALL_PROFILES])
    for (const [id, n] of Object.entries(src.nodes)) expect('variants' in n && n.variants, id).toBeFalsy()
    const at: [string, string, string][] = [
      ['p_open', 'g-ni-tsuite', 'キャンセル待ちについて'],
      ['m_other', 'g-ni-tsuite', 'デモについて'],
      ['m_center', 'g-wo-chuushin-ni', '当日のキャンセルを中心に'],
      ['i_answer', 'g-wo-chuushin-ni', 'ご年配の方を中心に'],
      ['m_notice', 'g-soretomo', 'それとも受付の画面に出すか'],
      ['f_demo', 'g-soretomo', 'それとも、メールの方だけで'],
    ]
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const [id, g, phrase] of at) {
        expect(lineOf(q, id).teachIds, `${p} ${id}`).toContain(`grammar:${g}`)
        expect(lineOf(q, id).text.raw, `${p} ${id}`).toContain(phrase)
      }
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    expect(lineOf(quest, 'open').text.raw).toContain('一時十五分に会社を出て')
    expect(lineOf(quest, 'i_screen').text.raw).toContain('赤い字')
    expect(lineOf(quest, 'm_other').text.raw).toContain('課長の森')
    expect(lineOf(quest, 'm_other2').text.raw).toContain('電話番号')
  }, 120000)

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day162.yaml: the meeting at the showroom 昼 first', () => {
    const day = parseDayYaml(readFileSync('content/days/day162.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day162-matsuda-meeting', location: 'station', away: 'showroom', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
