// Scripted playthrough of the real day173-bucho-praise quest (content/quests/day173/bucho-praise.yaml) with QuestRunner.
// Day 173, 夕方 at the office (Fri 21 May; all profiles): 部長 reads 松田さん's thank-you mail for the demo (written on
// behalf of 森課長, away on business), praises the team, and asks the player to reply in his place; naming him
// 山本部長 in the client mail is the slip. Targets g-ni-kawatte, g-zu-ni, g-mon-dakara on all-profile nodes with no
// variants, on every path. No flags, no typed answers.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day173/bucho-praise.yaml', 'utf8')
const TARGETS = ['g-ni-kawatte', 'g-zu-ni', 'g-mon-dakara']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 173,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = await Promise.all((['f-m', 'f-f', 'm-f', 'm-m'] as const).map((p) => compileFixture(SRC, p)))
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

const play = (q: CompiledQuest, reply: 0 | 1 | 'slip', a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'b_call', 'mail1', 'mail2', 'b_praise'])
  expect(nodeOf(r)).toBe('thanks')
  r.choose(a)
  walk(r, ['b_taka', 't_reply', 'b_fujii', 'f_mon', 'b_zuni', 'b_meeting'])
  expect(nodeOf(r)).toBe('ok')
  r.choose(a)
  walk(r, ['b_go', 'draft'])
  expect(nodeOf(r)).toBe('reply')
  if (reply === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['reply_slip'])
    expect(nodeOf(r)).toBe('reply_again')
    r.choose(a)
  } else r.choose(reply)
  walk(r, ['reply_line', 'reply_doc', 'sent', 'f_confess'])
  expect(nodeOf(r)).toBe('f_react')
  r.choose(a)
  walk(r, ['f_shop'])
  expect(nodeOf(r)).toBe('shop')
  r.choose(a)
  walk(r, ['f_time', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day173-bucho-praise playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('reply %s, choices %s: all three targets taught on every profile, no flags', (reply, a) => {
    for (const q of all) {
      const r = play(q, reply, a)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, and the quest has no variants or profiles', () => {
    const where: Record<string, string[]> = {
      'g-ni-kawatte': ['mail1', 'b_meeting', 'reply_line'],
      'g-zu-ni': ['mail2', 'b_zuni', 'f_confess'],
      'g-mon-dakara': ['f_mon', 'f_confess'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).not.toContain('profiles:')
  })

  it('the mail: 松田さん writes for 森課長; the demo facts match canon', () => {
    const text = (id: string) => {
      const n = all[0]?.nodes[id]
      if (n?.type !== 'line') throw new Error(`${id} is not a line`)
      return n.text.raw
    }
    expect(text('mail1')).toContain('森に代わりまして')
    expect(text('mail2')).toContain('三十分')
    expect(text('mail2')).toContain('赤い字')
    expect(text('f_time')).toContain('十一時')
  })

  it('slip: 山本部長 in the client mail gets a note, then only the two correct first lines', () => {
    const opts = choiceOf(all[0]!, 'reply').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(all[0]!, 'reply_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
