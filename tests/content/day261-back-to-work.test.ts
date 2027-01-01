// Scripted playthrough of the real day261-back-to-work quest (content/quests/day261/back-to-work.yaml) with QuestRunner.
// Day 261, 朝→昼 at the office (Tue 17 August; all profiles): rule 3, the report to 部長 (typed; thanks alone → 部長
// nudges), opening the mail first is the slip; 部長 lifted his laptop lid once (ぎりぎりセーフ); 高橋さん's mail to 松田さん
// about the two-line deadline; 鈴木さん off till tomorrow; 藤井さん and the player not yet used to work. Targets
// g-chau-toku-teru, g-ni-nareru on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day261/back-to-work.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 261,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = [
    await compileFixture(SRC, 'f-m'),
    await compileFixture(SRC, 'f-f'),
    await compileFixture(SRC, 'm-f'),
    await compileFixture(SRC, 'm-m'),
  ]
}, 60000)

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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, slip: boolean, answer: string, nudge: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'board', 'desks'])
  expect(nodeOf(r)).toBe('c_first')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['first_slip'])
    expect(nodeOf(r)).toBe('first_again')
  }
  r.choose(a)
  expect(nodeOf(r)).toBe('report_q')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  if (nudge) walk(r, ['bucho_nudge', 'nudge_say'])
  walk(r, ['bucho_reply', 'takahashi_rule', 'bucho_confess', 'nakamura_laugh', 'mail', 'nakamura_tip', 'takahashi_matsuda', 'mail_doc'])
  expect(nodeOf(r)).toBe('c_mail')
  r.choose(a)
  walk(r, ['takahashi_sent', 'souvenirs', 'lunch', 'fujii_quiet', 'pace'])
  expect(nodeOf(r)).toBe('c_lunch')
  r.choose(a)
  walk(r, ['nakamura_tease', 'bucho_rule', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day261-back-to-work playthrough', () => {
  it.each([
    [0, false, '元気に帰ってきました', false],
    [1, true, '部長、おはようございます。元気に帰ってきました', false],
    [0, true, 'ただいま戻りました', false],
    [1, false, 'お休み、ありがとうございました', true],
    [0, false, '無事に帰ってまいりました', false],
  ] as const)('choice %s, slip %s, typed %s: both targets taught, no flags set', (a, slip, answer, nudge) => {
    for (const q of all) {
      const r = play(q, a, slip, answer, nudge)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-chau-toku-teru')
      expect(r.state.taughtToday).toContain('grammar:g-ni-nareru')
    }
  })

  it('targets sit on nodes every profile sees, with the same text', () => {
    const fm = all[0] as CompiledQuest
    for (const q of all) {
      for (const id of ['bucho_confess', 'nakamura_tip', 'takahashi_matsuda', 'souvenirs', 'fujii_quiet', 'nakamura_tease']) {
        expect(teachIds(q, id)).toContain('grammar:g-chau-toku-teru')
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
      for (const id of ['fujii_quiet', 'pace', 'bucho_rule']) {
        expect(teachIds(q, id)).toContain('grammar:g-ni-nareru')
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
    }
    expect(textOf(fm, 'bucho_confess')).toContain('開けちゃった')
    expect(textOf(fm, 'nakamura_tip')).toContain('見とく')
    expect(textOf(fm, 'takahashi_matsuda')).toContain('しときます')
    expect(textOf(fm, 'souvenirs')).toContain('入れといた')
    expect(textOf(fm, 'nakamura_tease')).toContain('あくびしてる')
    expect(textOf(fm, 'fujii_quiet')).toContain('にぎやかなのに慣れちゃって')
    expect(textOf(fm, 'pace')).toContain('ペースに慣れる')
    expect(textOf(fm, 'bucho_rule')).toContain('仕事に慣れていない')
  })

  it('canon: 鈴木さん off till tomorrow, rule 3, 「山本も守る」, the two-line mail in full written forms, no money', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'desks')).toContain('鈴木さんは、明日から')
    expect(textOf(fm, 'board')).toContain('三、帰ったら、一番に報告すること')
    expect(textOf(fm, 'open')).toContain('山本も守る')
    expect(textOf(fm, 'mail_doc')).toContain('午後二時十一分')
    expect(textOf(fm, 'mail_doc')).toContain('分かれてしまう')
    expect(textOf(fm, 'mail_doc')).not.toMatch(/ちゃう|円|費/)
    expect(textOf(fm, 'souvenirs')).toContain('明日')
    for (const q of all) for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toMatch(/ハルト|六十六点/)
  })

  it('typed: a bare greeting or casual forms are wrong; thanks alone gets 部長\'s nudge', () => {
    const q = all[0] as CompiledQuest
    for (const bad of ['おはようございます', 'はい', '元気です', '元気に帰ってきた']) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['open', 'board', 'desks'])
      r.choose(0)
      expect(r.submit(bad), bad).toEqual({ correct: false })
    }
  })

  it('slip: the mail before the report gets a note, then only the two good options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_first').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('メールを開く')
    expect(choiceOf(fm, 'first_again').options.map((o) => o.next)).toEqual(['report_q', 'report_q'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day261.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day261.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day261-back-to-work', location: 'office', time: '昼' })
  })
})
