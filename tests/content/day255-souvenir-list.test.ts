// Scripted playthrough of the real day255-souvenir-list quest (content/quests/day255/souvenir-list.yaml) with QuestRunner.
// Day 255, 夜 at home (Wed 11 Aug; all profiles): the by-hand list (羊羹 per obon_sweet, 金魚飴, 手ぬぐい per
// papa_tenugui, 日傘) and 陽太くん's LINE (自由研究 per yota_research; typed arrival 十二時二十二分). Telling him
// おばあちゃん's present is the slip. Targets g-de-yuumei, g-muki on all-profile nodes. Flags read, never set.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day255/souvenir-list.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 255,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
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
const TARGETS = ['g-de-yuumei', 'g-muki']

type Flags = { obon_sweet?: string; papa_tenugui?: string; yota_research?: string }
const SWEET: Record<string, string> = { mizuyokan: 'sweet_mizu', kuri_yokan: 'sweet_kuri', '': 'sweet_plain' }
const TENUGUI: Record<string, string> = { inaho: 'tenugui_inaho', tonbo: 'tenugui_tonbo', '': 'tenugui_plain' }
const YOTA: Record<string, string> = { tanbo: 'yota_tanbo', kawa: 'yota_kawa', '': 'yota_plain' }

const play = (q: CompiledQuest, flags: Flags, typed: string, noon: boolean, famous: 0 | 1, secret: 0 | 1 | 'slip', again: 0 | 1) => {
  const r = new QuestRunner(q, fresh(flags as Record<string, string>))
  walk(r, ['open', 'list'])
  walk(r, [SWEET[flags.obon_sweet ?? '']!, 'n_say', 'n_ame'])
  walk(r, [TENUGUI[flags.papa_tenugui ?? '']!, 'n_tanbo', 'n_line'])
  walk(r, [YOTA[flags.yota_research ?? '']!])
  expect(nodeOf(r)).toBe('i_time')
  expect(r.submit('九時十二分')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  if (noon) walk(r, ['yota_hiru'])
  expect(nodeOf(r)).toBe('yota_famous')
  r.choose(famous)
  walk(r, ['yota_gift'])
  expect(nodeOf(r)).toBe('c_secret')
  if (secret === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['yota_slip'])
    expect(nodeOf(r)).toBe('c_secret_again')
    r.choose(again)
  } else r.choose(secret)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day255-souvenir-list playthrough', () => {
  it.each([
    [{ obon_sweet: 'mizuyokan', papa_tenugui: 'inaho', yota_research: 'tanbo' }, '十二時二十二分に着くよ', false, 0, 0, 0],
    [{ obon_sweet: 'kuri_yokan', papa_tenugui: 'tonbo', yota_research: 'kawa' }, 'お昼ごろ', true, 1, 'slip', 1],
    [{}, '十二時二十二分', false, 1, 1, 0],
    [{ obon_sweet: 'mizuyokan', yota_research: 'kawa' }, '十二時半ごろ', true, 0, 'slip', 0],
  ] as const)('flags %o, typed %s: both targets taught, flags unchanged', (flags, typed, noon, famous, secret, again) => {
    for (const q of all) {
      const r = play(q, flags, typed, noon, famous, secret, again)
      expect(r.state.flags).toEqual(flags)
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-de-yuumei': ['n_say', 'yota_famous'],
      'g-muki': ['n_ame', 'n_tanbo'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).not.toMatch(/effects:/)
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('the list is a document with the four by-hand items; the 焼き菓子 arrive on the 12th', () => {
    const line = SRC.split('\n').find((l) => l.includes('【手で持っていく物】'))
    expect(line).toBeDefined()
    for (const w of ['羊羹', '金魚飴', '手ぬぐい', '日傘', '十二日']) expect(line).toContain(w)
  })

  it('slip: telling him the present gets a note, then only the two secret-keeping replies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_secret').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_secret_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
