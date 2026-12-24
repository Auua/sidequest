// Scripted playthrough of the real day66-setsubun-office quest (content/quests/day66/setsubun-office.yaml) with QuestRunner.
// Day 66, 昼: 田中先輩's 福豆 at the office on 節分; と言われている; no 恵方巻 at the office. Sets and reads no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day66/setsubun-office.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 66,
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

describe('day66-setsubun-office playthrough', () => {
  it('good path: thanks, hands 部長 his bag, explains the 恵方巻 rule, tells 先輩 about tonight', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['lunch', 'tanaka_beans'])
    expect(nodeOf(r)).toBe('thanks')
    r.choose(0)
    walk(r, ['suzuki_q', 'tanaka_custom', 'tanaka_plus', 'suzuki_count', 'bucho'])
    expect(nodeOf(r)).toBe('bucho_reply')
    r.choose(0)
    walk(r, ['bucho_ok', 'suzuki_ehomaki', 'tanaka_no', 'suzuki_how'])
    expect(nodeOf(r)).toBe('explain_q')
    expect(r.submit('予約してあります')).toEqual({ correct: false })
    expect(r.submit('恵方を向いて、黙って食べると、願い事が叶うと言われています')).toEqual({ correct: true })
    walk(r, ['suzuki_learn', 'tanaka_tonight'])
    expect(nodeOf(r)).toBe('tonight')
    r.choose(1)
    walk(r, ['tonight_ok', 'after'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
    expect(taught).toEqual(
      expect.arrayContaining(['word:福豆', 'word:豆まき', 'word:年の数', 'word:鬼', 'word:誘う', 'grammar:g-to-iwarete-iru', 'grammar:g-n-wo-shimasu']),
    )
  })

  it.each([
    ['bucho_reply', 'bucho_again', '何個ですか'],
    ['tonight', 'tonight_again', 'ここでも豆をまきましょうか'],
  ])('slip at %s: a note, then only the remaining good options', (id, again, slipText) => {
    const c = choiceOf(id)
    const slip = c.options.findIndex((o) => o.etiquette)
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    expect(c.options[slip]?.text.raw).toContain(slipText)
    const r = start(id)
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe(again)
    expect(choiceOf(again).options.map((o) => [o.text.raw, o.next, o.etiquette])).toEqual(
      c.options.filter((o) => !o.etiquette).map((o) => [o.text.raw, o.next, undefined]),
    )
  })

  it('the thanks choice is all fine', () => {
    for (const o of choiceOf('thanks').options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('suzuki_q')
    }
  })

  it('the grammar lines show と言われている and Nをする; no 恵方巻 is eaten at the office', () => {
    expect(lineText('tanaka_custom')).toContain('一年元気でいられると言われている')
    expect(lineText('tanaka_plus')).toContain('とも言われている')
    expect(lineText('suzuki_learn')).toContain('叶うと言われている')
    expect(lineText('tonight_ok')).toContain('豆まきをする')
    expect(lineText('tonight_ok')).toContain('鬼をする')
    expect(lineText('tanaka_no')).toContain('会社では食べない')
  })

  it('every accepted answer of explain_q, in kanji and in kana, goes on', () => {
    const n = inputOf('explain_q')
    expect(n.branches ?? []).toEqual([])
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('explain_q')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('suzuki_learn')
      }
    }
  })

  it.each(['はい', '北北西です', '予約してあります', '今夜食べます', '恵方巻を食べます', '切って食べるんです'])('explain_q rejects %s', (answer) => {
    expect(start('explain_q').submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot on day 66 at the office 昼, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day66-setsubun-office')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day66.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day66-setsubun-office')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day66-setsubun-office')).toMatchObject({ location: 'office', time: '昼' })
  })
})
