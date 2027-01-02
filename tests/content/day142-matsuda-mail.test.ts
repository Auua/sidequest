// Scripted playthrough of the real day142-matsuda-mail quest (content/quests/day142/matsuda-mail.yaml).
// Day 142, 昼 at the office (Tue 20 Apr; all profiles): her first business mail to 松田さん (document) and 松田さん's reply
// (document); お疲れ様です to a client is the slip; the meeting is fixed for Tue 27 Apr 二時 at 大川商事's showroom (typed).
// Bring-back: g-yotei, g-tara-ii-desuka. No flags.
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
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (): StoryState => ({
  day: 142,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
const lineText = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const SRC = readFileSync('content/quests/day142/matsuda-mail.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

describe('day142-matsuda-mail playthrough', () => {
  it.each([
    [0, '二時に伺います'],
    [1, '14時'],
    [2, '午後二時からお願いします'],
  ] as const)('greeting %i, typed %s → the end; both targets taught, no flags', (greeting, time) => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'think', 'fujii_q'])
    expect(nodeOf(r)).toBe('greeting')
    r.choose(greeting)
    if (greeting === 2) {
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['greeting_slip'])
      expect(nodeOf(r)).toBe('greeting_again')
      r.choose(0)
    } else walk(r, ['greeting_ok'])
    walk(r, ['draft', 'fujii_date', 'plan_line'])
    r.choose(greeting % 2)
    walk(r, ['reply_arrive', 'reply', 'fujii_newbie', 'showroom'])
    r.choose(greeting % 2)
    expect(nodeOf(r)).toBe('time_q')
    expect(r.submit('三時に伺います')).toEqual({ correct: false })
    expect(r.submit('二十七日')).toEqual({ correct: false })
    expect(r.submit(time)).toEqual({ correct: true })
    walk(r, ['matsuda_ok', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    for (const g of ['g-yotei', 'g-tara-ii-desuka']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: one etiquette option; the retry offers only the two client greetings', () => {
    const g = quest.nodes.greeting
    const again = quest.nodes.greeting_again
    if (g?.type !== 'choice' || again?.type !== 'choice') throw new Error('not choices')
    expect(g.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(g.options[2]?.text.raw).toContain('お疲れ様です')
    expect(again.options).toHaveLength(2)
    for (const o of again.options) expect(o.text.raw).toContain('お世話になっております')
  })

  it('every profile: targets on shared nodes; the meeting is Tue 27 Apr 二時 at the showroom, linked to day 136', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const id of ['draft', 'plan_line', 'matsuda_ok', 'close']) expect(teachIds(q, id), `${p} ${id}`).toContain('grammar:g-yotei')
      for (const id of ['fujii_q', 'reply']) expect(teachIds(q, id), `${p} ${id}`).toContain('grammar:g-tara-ii-desuka')
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    expect(lineText(quest, 'draft')).toContain('デモを行う予定です')
    expect(lineText(quest, 'draft')).toContain('予約を変更する画面の案')
    expect(lineText(quest, 'reply')).toContain('どちらに伺ったらいいでしょうか')
    expect(lineText(quest, 'reply')).toContain('何を準備したらいいでしょうか')
    expect(lineText(quest, 'fujii_q')).toContain('何と書いたらいいですか')
    expect(lineText(quest, 'matsuda_ok')).toMatch(/二十七日（火）の二時に、ショールーム/)
    expect(lineText(quest, 'close')).toContain('四月二十七日（火）二時　大川商事ショールーム')
  }, 60000)

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day142.yaml: office 昼 first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day142.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day142-matsuda-mail', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
