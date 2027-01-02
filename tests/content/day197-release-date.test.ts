// Scripted playthrough of the real day197-release-date quest (content/quests/day197/release-date.yaml) with QuestRunner.
// Day 197, 昼 at the office (Mon 14 June; all profiles): 部長 and the player go over last week's tests (all green),
// the go-live date promised to 大川商事 is typed (二十五日), 部長 fixes it with 森課長 by phone, and the player's notice
// to 松田さん asks 「ご都合の悪い点はありませんか」. Moving the date forward is the slip. Targets g-ni-yoru-to, g-muke,
// g-wa-arimasen-ka on all-profile nodes with no variants. No flags, no relationships.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day197/release-date.yaml', 'utf8')
const TARGETS = ['g-ni-yoru-to', 'g-muke', 'g-wa-arimasen-ka']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 197,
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

const play = (q: CompiledQuest, pick: 0 | 1 | 'slip', again: 0 | 1, date: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'sheet', 'buchou_report', 'n_techo'])
  expect(nodeOf(r)).toBe('date_q')
  expect(r.submit('二十一日です')).toEqual({ correct: false })
  expect(r.submit('今週の金曜日です')).toEqual({ correct: false })
  expect(r.submit(date)).toEqual({ correct: true })
  walk(r, ['buchou_ok'])
  expect(nodeOf(r)).toBe('c_date')
  if (pick === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_date_again')
    r.choose(again)
  } else r.choose(pick)
  walk(r, ['buchou_call', 'n_call', 'call_1', 'call_2', 'n_hangup', 'buchou_relay', 'buchou_relay2', 'buchou_manual'])
  walk(r, ['buchou_notice', 'mail', 'buchou_read', 'n_send', 'matsuda_reply', 'buchou_end', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day197-release-date playthrough', () => {
  it.each([
    [0, 0, '二十五日です'],
    [1, 0, '六月二十五日の金曜日です'],
    ['slip', 0, '来週の金曜日です'],
    ['slip', 1, '25日です'],
  ] as const)('choice %s / %s, typed %s: targets taught, no flags', (pick, again, date) => {
    for (const q of all) {
      const r = play(q, pick, again, date)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, none of them with a variant', () => {
    const where: Record<string, string[]> = {
      'g-ni-yoru-to': ['buchou_report', 'buchou_relay', 'buchou_relay2'],
      'g-muke': ['call_2', 'buchou_relay2', 'buchou_manual', 'matsuda_reply'],
      'g-wa-arimasen-ka': ['mail', 'buchou_read', 'matsuda_reply'],
    }
    const [fm, , , mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of all) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect(textOf(fm, id)).not.toBe('')
        expect(textOf(fm, id)).toBe(textOf(mm, id))
      }
    expect(textOf(fm, 'mail')).toContain('ご都合の悪い点はありませんか')
    expect(textOf(fm, 'buchou_relay')).toContain('森課長によると')
    expect(textOf(fm, 'buchou_manual')).toContain('受付向けの')
  })

  it('slip: moving the date forward gets a note, then only the two real answers', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_date').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_date_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
