// Scripted playthrough of the real day37-gym quest (content/quests/day37/gym.yaml) with QuestRunner.
// Day 37, ジム: signing up at 駅前のジム, the rules sheet; Vてもかまいません, V辞書形／ないこと. Sets gym_member.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day37/gym.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 37,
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
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day37-gym playthrough', () => {
  it('good path: plans, rules, a trial, wiping, the quiz, joining (gym_member = true)', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'staff_hello'])
    expect(nodeOf(r)).toBe('first')
    r.choose(0)
    walk(r, ['plans', 'staff_plans', 'rules', 'staff_rules'])
    expect(nodeOf(r)).toBe('ask_today')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('今日、少し使ってもかまいませんか')).toEqual({ correct: true })
    walk(r, ['staff_today', 'trial'])
    expect(nodeOf(r)).toBe('wipe')
    r.choose(0)
    walk(r, ['wiped'])
    expect(nodeOf(r)).toBe('quiz')
    expect(r.submit('水です')).toEqual({ correct: false })
    expect(r.submit('タオルと室内用のシューズです')).toEqual({ correct: true })
    walk(r, ['staff_ok'])
    expect(nodeOf(r)).toBe('decide')
    r.choose(0)
    walk(r, ['join_yes', 'close_yes'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ gym_member: true })

    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(16)
    expect(words.length).toBeLessThanOrEqual(22)
    expect(taught).toEqual(
      expect.arrayContaining(['word:入会', 'word:見学', 'word:料金', 'word:拭く', 'word:大声', 'word:体験', 'word:譲る', 'word:申込書',
        'grammar:g-temo-kamawanai', 'grammar:g-koto-meirei']),
    )
    expect(taught).not.toContain('word:案内')
    expect(taught).not.toContain('word:検討')
  })

  it('look round first, half answer, think it over: tour, quiz_more, gym_member = false', () => {
    const r = start('first')
    r.choose(1)
    walk(r, ['tour', 'plans'])
    const q = start('quiz')
    expect(q.submit('タオルです')).toEqual({ correct: true })
    expect(nodeOf(q)).toBe('quiz_more')
    q.advance()
    expect(nodeOf(q)).toBe('decide')
    q.choose(2)
    walk(q, ['join_no', 'close_no'])
    expect(q.view().kind).toBe('end')
    expect(q.state.flags).toEqual({ gym_member: false })
    expect(q.state.taughtToday).toEqual(expect.arrayContaining(['word:検討', 'grammar:g-koto-meirei']))
  })

  it('decide: both memberships set gym_member true, thinking it over sets false', () => {
    expect(choiceOf('decide').options.map((o) => [o.next, o.effects?.flags?.gym_member, o.etiquette])).toEqual([
      ['join_yes', true, undefined],
      ['join_yes', true, undefined],
      ['join_no', false, undefined],
    ])
  })

  it('slip: only leaving the bike unwiped gets a note, then only the two wiping options', () => {
    const wipe = choiceOf('wipe')
    const slip = wipe.options.findIndex((o) => o.etiquette)
    expect(wipe.options[slip]?.text.raw).toContain('そのまま')
    expect(wipe.options.filter((o) => o.etiquette).length).toBe(1)
    for (const o of wipe.options) if (!o.etiquette) expect(o.next).toBe('wiped')
    const r = start('wipe')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('wipe_again')
    const again = choiceOf('wipe_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('wiped')
      expect(o.text.raw).toContain('拭')
    }
  })

  it('the rules sheet and the price plans are documents; the grammar lines show てもかまいません and こと', () => {
    for (const id of ['plans', 'rules']) {
      const n = quest.nodes[id]
      if (n?.type !== 'line') throw new Error(`${id} is not a line`)
      expect(n.style).toBe('document')
    }
    for (const s of ['シューズをはくこと', 'タオルを持ってくること', 'タオルで拭くこと', '使わないこと', '大声を出さないこと', '返すこと']) expect(lineText('rules')).toContain(s)
    for (const s of ['七千七百円', '五千五百円', '三千三百円', '一月三十一日']) expect(lineText('plans')).toContain(s)
    expect(lineText('staff_hello')).toContain('見学だけでもかまいません')
    expect(lineText('staff_rules')).toContain('聞いてもかまいません')
    expect(lineText('staff_today')).toContain('体験していただいてもかまいません')
    expect(lineText('quiz_more')).toContain('持ってくることを')
  })

  it('both first replies are fine', () => {
    expect(choiceOf('first').options.map((o) => [o.etiquette, o.next])).toEqual([
      [undefined, 'plans'],
      [undefined, 'tour'],
    ])
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    const lists = [
      ['ask_today', inputOf('ask_today').accept, 'staff_today'],
      ['quiz', inputOf('quiz').accept, 'staff_ok'],
      ['quiz', inputOf('quiz').branches?.[0]?.accept ?? [], 'quiz_more'],
    ] as const
    for (const [id, list, next] of lists) {
      expect(list.length).toBeGreaterThan(0)
      for (const a of list) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['ask_today', '使ってもいいですか'],
    ['ask_today', '体験できますか'],
    ['quiz', 'シューズとタオルを持ってきます'],
    ['quiz', 'タオルとシューズを持ってくること'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['ask_today', 'はい'],
    ['ask_today', '使ってください'],
    ['quiz', 'はい'],
    ['quiz', '会員証です'],
    ['quiz', 'タオルと水です'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its station slot (away: gym) after goals on day 37, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day37-gym')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day37.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day37-gym')).toBe(ids.indexOf('day37-goals') + 1)
    expect(ids.indexOf('day37-gym')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day37-gym')).toMatchObject({ location: 'station', away: 'gym', time: '夜' })
  })
})
