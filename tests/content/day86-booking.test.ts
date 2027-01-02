// Scripted playthrough of the real day86-booking quest (content/quests/day86/booking.yaml) with QuestRunner.
// Day 86, 昼 at home (Tue 23 Feb, 天皇誕生日; all profiles): she phones まるや to book the 個室 for thirteen on Fri 5 Mar
// 19:00; お〜する and 場合は review. Hanging up without a word is the slip. Flag maruya_course_call = later | now
// (set and read here: the later path checks with 中村さん on LINE and calls back).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day86/booking.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 86,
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
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (course: string, namePick: number, hangPick: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'menu', 'staff_hello'])
  expect(r.submit('三月五日の金曜日、七時から十三人で、個室を予約したいのですが')).toEqual({ correct: true })
  walk(r, ['staff_check'])
  expect(r.submit(course)).toEqual({ correct: true })
  const via = nodeOf(r)
  walk(r, via === 'course_think' ? ['course_think', 'staff_hold'] : [via!])
  expect(r.submit('人数が変わった場合は、どうすればいいですか')).toEqual({ correct: true })
  walk(r, ['staff_rules'])
  r.choose(namePick)
  walk(r, ['staff_end'])
  r.choose(hangPick)
  if (hangPick === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['hangup_after'])
  }
  if (r.state.flags.maruya_course_call === 'later') {
    walk(r, ['line_nakamura'])
    r.choose(0)
    walk(r, ['staff_back'])
  }
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return { r, via }
}

describe('day86-booking playthrough', () => {
  it('check first: room held, LINE from 中村さん, the call back; お〜する and 場合は taught', () => {
    const { r, via } = play('確認して、またお電話します', 0, 0)
    expect(via).toBe('staff_hold')
    expect(r.state.flags).toEqual({ maruya_course_call: 'later' })
    expect(r.state.taughtToday).toContain('grammar:g-o-suru')
    expect(r.state.taughtToday).toContain('grammar:g-baai-wa')
    expect(r.state.taughtToday).toContain('word:先ほど')
  })

  it('deciding now on the 飲み放題付き course: no LINE, no call back', () => {
    const { r, via } = play('飲み放題付きのコースでお願いします', 1, 1)
    expect(via).toBe('course_now')
    expect(r.state.flags).toEqual({ maruya_course_call: 'now' })
    expect(r.state.taughtToday).not.toContain('word:先ほど')
  })

  it('another course first: she holds back and checks (course_think → staff_hold)', () => {
    const { r, via } = play('特選コースにします', 0, 1)
    expect(via).toBe('course_think')
    expect(r.state.flags).toEqual({ maruya_course_call: 'later' })
  })

  it('slip: hanging up without a word gets a note and her own afterthought', () => {
    expect(choiceOf('hangup').options.filter((o) => o.etiquette).length).toBe(1)
    const { r } = play('確認して、またお電話します', 0, 2)
    expect(r.view().kind).toBe('end')
  })

  it.each([
    ['book_q', 'はい'], ['book_q', '予約したいです'], ['book_q', '三月五日'],
    ['course_q', 'はい'], ['course_q', 'まだです'],
    ['change_q', 'はい'], ['change_q', '大丈夫です'],
  ])('%s rejects %s', (node, a) => {
    expect(start(node).submit(a)).toEqual({ correct: false })
  })

  it('canon facts: the courses, the rules, the money', () => {
    expect(lineOf('menu').style).toBe('document')
    expect(lineOf('menu').text.raw).toContain('四千五百円')
    expect(lineOf('staff_rules').text.raw).toContain('キャンセルの場合は、前日までに')
    expect(lineOf('staff_rules').text.raw).toContain('二日前まで')
    expect(lineOf('line_nakamura').text.raw).toContain('五万八千五百円')
    expect(lineOf('line_nakamura').text.raw).toContain('六万円')
    expect(lineOf('staff_end').text.raw).toContain('お待ちしております')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day86-booking')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day86.yaml: the home slot comes first, 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day86.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day86-booking', location: 'home', time: '昼' })
  })
})
