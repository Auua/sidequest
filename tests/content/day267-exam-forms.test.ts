// Scripted playthrough of the real day267-exam-forms quest (content/quests/day267/exam-forms.yaml). Day 267, 昼 at the
// office (Mon 23 August; all profiles): 藤井さん's 七十一点 (her first over 七十), the online application with 鈴木さん
// (別に難しくないですよ; the フリガナ in katakana; ひかりテストセンター, Sat 16 Oct 十時; read aloud, then 送信), the
// two-line fix made this morning, 部長's praise, the 台風十一号 alert. 'As good as passed' is the slip.
// Targets g-totemo-nai, g-betsuni-nai. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day267/exam-forms.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 267,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, score: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_hi'])
  expect(nodeOf(r)).toBe('c_score')
  if (score === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_pass', 'suzuki_slip'])
    expect(nodeOf(r)).toBe('c_score_again')
    r.choose(a)
  } else r.choose(score)
  walk(r, ['fujii_sixty', 'suzuki_weekly', 'fujii_form', 'suzuki_easy'])
  r.choose(a)
  walk(r, ['form_name'])
  r.choose(a)
  walk(r, ['fujii_kana', 'form_place', 'fujii_date', 'suzuki_morning'])
  r.choose(a)
  walk(r, ['confirm', 'suzuki_check'])
  r.choose(a)
  walk(r, ['sent', 'fujii_fix'])
  r.choose(a)
  walk(r, ['fujii_modest', 'buchou', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day267-exam-forms playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, score %s: both targets taught, no flags', (a, score) => {
    for (const q of quests) {
      const r = play(q, a, score)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-totemo-nai', 'g-betsuni-nai']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on main-path nodes, with the same text, in every profile', () => {
    const where: Record<string, string[]> = {
      'g-totemo-nai': ['fujii_sixty', 'fujii_form', 'suzuki_slip'],
      'g-betsuni-nai': ['suzuki_easy', 'fujii_kana', 'fujii_modest'],
    }
    const [fm] = quests as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    for (const q of quests) for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).toBe(textOf(fm, id))
    expect(textOf(fm, 'fujii_sixty')).toContain('とても取れない')
    expect(textOf(fm, 'fujii_form')).toContain('一人では、とても書けません')
    expect(textOf(fm, 'suzuki_easy')).toContain('別に難しくないですよ')
    expect(textOf(fm, 'fujii_modest')).toContain('別に、大したことはしていません')
  })

  it('canon: 七十一点, deadline Friday, the centre and date, the fix, the typhoon', () => {
    const q = quests[0] as CompiledQuest
    expect(textOf(q, 'fujii_hi')).toContain('七十一点')
    expect(textOf(q, 'fujii_form')).toContain('今週の金曜日')
    expect(textOf(q, 'confirm')).toContain('ひかりテストセンター')
    expect(textOf(q, 'confirm')).toContain('十月十六日（土）午前十時')
    expect(textOf(q, 'fujii_fix')).toContain('一番大きく')
    expect(textOf(q, 'close')).toContain('台風十一号')
    expect(textOf(q, 'close')).toContain('六十六点')
  })

  it('slip: as good as passed gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_score').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('合格したようなもの')
    const again = choiceOf(q, 'c_score_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles; unreviewed or ai-checked; authoring minimums; day267.yaml slot first', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles ?? ['f-m', 'f-f', 'm-f', 'm-m']).toHaveLength(4)
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day267.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day267-exam-forms', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
