// Scripted playthrough of the real day183-kickoff2 quest (content/quests/day183/kickoff2.yaml) with QuestRunner.
// Day 183, 昼 二時 (Mon 31 May; all profiles): the phase 2 kickoff video call with 松田さん and 井上さん; the player types
// when 大川商事 reviews the design (三日と四日; one day alone → b_one); a customer peeked into 井上さん's notebook; saying a
// quick look is fine is the slip. Targets g-you-to-omotte-iru and g-ukemi-mochinushi on all-profile nodes, every path.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day183/kickoff2.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 183,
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

const play = (q: CompiledQuest, open: 0 | 1, answer: string, one: boolean, privacy: 0 | 2 | 'slip', again: 0 | 1, close: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'matsuda_hi', 'inoue_hi'])
  expect(nodeOf(r)).toBe('c_open')
  r.choose(open)
  walk(r, ['plan', 'p_send'])
  expect(nodeOf(r)).toBe('type_check')
  for (const no of ['はい', '水曜日です', '二日です', '七日です', '二十五日です']) expect(r.submit(no), no).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  if (one) walk(r, ['b_one'])
  walk(r, ['matsuda_ok', 'matsuda_more', 'inoue_peek', 'inoue_seen'])
  expect(nodeOf(r)).toBe('c_privacy')
  if (privacy === 'slip') {
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_privacy_again')
    r.choose(again)
  } else r.choose(privacy)
  walk(r, ['matsuda_why', 't_mine', 'inoue_plan', 'f_old', 'inoue_old', 'inoue_leave', 'matsuda_last'])
  expect(nodeOf(r)).toBe('c_close')
  r.choose(close)
  walk(r, ['matsuda_bye', 't_after', 'f_note', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day183-kickoff2 playthrough', () => {
  it.each([
    [0, '三日と四日です', false, 0, 0, 0],
    [1, '木曜日と金曜日です', false, 2, 0, 1],
    [0, '四日までにお願いします', false, 'slip', 0, 1],
    [1, '六月三日から四日までです', false, 'slip', 1, 0],
    [0, '三日です', true, 0, 0, 0],
    [1, '金曜日です', true, 2, 0, 1],
  ] as const)('open %s, typed %s, privacy %s/%s: both targets taught on every profile, no flags', (open, answer, one, privacy, again, close) => {
    for (const q of all) {
      const r = play(q, open, answer, one, privacy, again, close)
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-you-to-omotte-iru')
      expect(r.state.taughtToday).toContain('grammar:g-ukemi-mochinushi')
    }
  })

  it('the targets sit on nodes every profile sees, and the quest has no variants or profiles', () => {
    for (const q of all) {
      for (const id of ['p_send', 'inoue_plan', 'inoue_old', 'matsuda_last']) expect(teachIds(q, id), id).toContain('grammar:g-you-to-omotte-iru')
      for (const id of ['inoue_peek', 't_mine']) expect(teachIds(q, id), id).toContain('grammar:g-ukemi-mochinushi')
    }
    expect(SRC).not.toContain('variants:')
    expect(SRC).not.toContain('profiles:')
  })

  it('slip: "a quick look is fine" gets a note, then only the two careful replies', () => {
    const opts = choiceOf(all[0]!, 'c_privacy').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[1]?.etiquette).toBeDefined()
    const again = choiceOf(all[0]!, 'c_privacy_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('the schedule agrees with canon day 177', () => {
    const raw = (id: string) => {
      const n = all[0]?.nodes[id]
      return n && 'text' in n && n.text ? n.text.raw : ''
    }
    expect(raw('plan')).toContain('六月二日（水）まで　設計')
    expect(raw('plan')).toContain('三日（木）〜四日（金）')
    expect(raw('plan')).toContain('二十三日（水）')
    expect(raw('plan')).toContain('二十五日（金）')
    expect(raw('inoue_plan')).toContain('二十五日から')
  })
})
