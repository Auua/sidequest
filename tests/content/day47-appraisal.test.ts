// Scripted playthrough of the real day47-appraisal quest (content/quests/day47/appraisal.yaml) with QuestRunner.
// Day 47, 評価の面談: the appraisal meeting with 部長; ように言う／注意する／伝える／頼む, として, N1はN2に受身形.
// Reads work_goal (day37-goals; unset falls back to the tests line). Sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day47/appraisal.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 47,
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
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day47-appraisal playthrough', () => {
  it('good path (work_goal = tests): praise, ように言っています, the relay; no flags set', () => {
    const r = new QuestRunner(quest, fresh({ work_goal: 'tests' }))
    walk(r, ['open', 'buchou_open', 'buchou_release', 'buchou_mori'])
    expect(nodeOf(r)).toBe('praise')
    r.choose(0)
    walk(r, ['buchou_suzuki'])
    expect(nodeOf(r)).toBe('teach_q')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('分からないことがあったら、すぐ聞くように言っています')).toEqual({ correct: true })
    walk(r, ['buchou_young'])
    r.choose(0)
    walk(r, ['goal_tests', 'buchou_project', 'buchou_ask'])
    r.choose(0)
    walk(r, ['buchou_close', 'desk'])
    expect(nodeOf(r)).toBe('relay')
    expect(r.submit('部長が、月曜日の朝会までに、テストの項目を考えておくように言っていました')).toEqual({ correct: true })
    walk(r, ['suzuki_ok'])
    r.choose(0)
    walk(r, ['suzuki_smile', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ work_goal: 'tests' })

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:評価', 'word:担当', 'word:感謝', 'word:指導係', 'word:上司', 'word:一員', 'word:項目', 'word:自動化',
        'grammar:g-you-ni-iu', 'grammar:g-to-shite', 'grammar:g-ukemi-direct',
      ]),
    )
    expect(taught).not.toContain('word:検索')
  })

  it.each([
    [{ work_goal: 'tests' }, 'goal_tests'],
    [{ work_goal: 'speed' }, 'goal_speed'],
    [{ work_goal: 'mentoring' }, 'goal_mentor'],
    [{}, 'goal_tests'],
  ] as const)('work_goal %o goes to %s, then buchou_project', (flags, line) => {
    const r = start('laugh', { ...flags })
    r.choose(1)
    expect(nodeOf(r)).toBe(line)
    r.advance()
    expect(nodeOf(r)).toBe('buchou_project')
    expect(r.state.flags).toEqual(flags)
  })

  it('slip: only 自分でもよくできたと思います gets a note, then only the two good replies', () => {
    const praise = choiceOf('praise')
    const slip = praise.options.findIndex((o) => o.etiquette)
    expect(praise.options[slip]?.text.raw).toContain('よくできたと思います')
    expect(praise.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('praise')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('praise_again')
    const again = choiceOf('praise_again')
    expect(again.options.map((o) => [o.text.raw, o.next, o.etiquette])).toEqual(
      praise.options.filter((o) => !o.etiquette).map((o) => [o.text.raw, 'buchou_suzuki', undefined]),
    )
  })

  it('the direct quote branches to teach_plain, which echoes it with ように', () => {
    for (const a of ['すぐ聞いてくださいと言っています', '分からないことがあったら、すぐ聞いてくださいって言いました']) {
      const r = start('teach_q')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('teach_plain')
      r.advance()
      expect(nodeOf(r)).toBe('buchou_young')
    }
    expect(lineText('teach_plain')).toContain('すぐ聞くように言っている')
  })

  it('a bare request without 部長 branches to relay_plain, then plain_yes, then suzuki_ok', () => {
    const r = start('relay')
    expect(r.submit('月曜日までにテストの項目を考えておいてください')).toEqual({ correct: true })
    walk(r, ['relay_plain', 'plain_yes'])
    expect(nodeOf(r)).toBe('suzuki_ok')
    expect(lineText('plain_yes')).toContain('部長に頼まれました')
  })

  it('the grammar lines show ように言う／注意する／伝える／頼む, として and the direct passive', () => {
    expect(lineText('buchou_young')).toContain('短くするように注意された')
    expect(lineText('buchou_project')).toContain('手伝うように頼んである')
    expect(lineText('buchou_ask')).toContain('考えておくように伝えて')
    expect(lineText('buchou_ask')).toContain('無理はしないように')
    expect(lineText('buchou_release')).toContain('担当として')
    expect(lineText('buchou_suzuki')).toContain('指導係として')
    expect(lineText('buchou_project')).toContain('一員として')
    expect(lineText('buchou_mori')).toContain('さんは森課長に感謝されていた')
    expect(lineText('buchou_suzuki')).toContain('さんにたくさん助けられた')
    expect(lineText('close')).toContain('部長にほめられた')
  })

  it('the other choices are all fine', () => {
    for (const id of ['laugh', 'reply', 'add']) for (const o of choiceOf(id).options) expect(o.etiquette, id).toBeUndefined()
    expect(choiceOf('laugh').options.map((o) => o.next)).toEqual(['goal1', 'goal1'])
    expect(choiceOf('reply').options.map((o) => o.next)).toEqual(['buchou_close', 'buchou_close'])
    expect(choiceOf('add').options.map((o) => o.next)).toEqual(['suzuki_smile', 'suzuki_smile'])
  })

  it.each([
    ['teach_q', 'buchou_young', 'teach_plain'],
    ['relay', 'suzuki_ok', 'relay_plain'],
  ])('every accepted answer of %s, in kanji and in kana, goes on', (id, next, branch) => {
    const n = inputOf(id)
    for (const [list, to] of [[n.accept, next], [n.branches?.[0]?.accept ?? [], branch]] as const) {
      expect(list.length).toBeGreaterThan(0)
      for (const a of list) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(to)
        }
      }
    }
  })

  it.each(['はい', 'すぐ聞きます', 'すぐ聞くようにしています', 'すぐ聞くように言われました', '分かりません'])('teach_q rejects %s', (answer) => {
    expect(start('teach_q').submit(answer)).toEqual({ correct: false })
  })

  it.each(['はい', '面談は終わりました', 'テストの項目を考えます', '部長に言ってください', '部長が、テストの項目を考えておくように言っていました'])(
    'relay rejects %s',
    (answer) => {
      expect(start('relay').submit(answer)).toEqual({ correct: false })
    },
  )

  it('is compiled for every profile and has its slot on day 47, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day47-appraisal')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day47.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day47-appraisal')).toBe(0)
    expect(ids.indexOf('day47-appraisal')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day47-appraisal')).toMatchObject({ location: 'office', time: '昼' })
  })
})
