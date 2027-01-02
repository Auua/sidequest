// Scripted playthrough of the real day153-jikka-evening quest (content/quests/day153/jikka-evening.yaml).
// Day 153, 夜 at the 実家 (Sat 1 May; all profiles): the first evening home. Dinner; the family gift per gw_temiyage
// (sake → 父 opens 川霧; sweets / unset → 最中 after dinner); おばあちゃん's question (slip: 「別に。ふつうだよ」; f-m:
// answering for ハルト); 父 asks the train back (typed: 十九時; the arrival time branches); おばあちゃん's gift per
// gw_obaachan_gift (yunomi → 湯のみ; yokan / unset → 栗羊羹). f-m: ハルト's greeting, his お父さん slip and fix.
// Target g-te-iru-keireki on father_work, obaa_house and train_ok (no variants).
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'input' && n?.type !== 'choice') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const teachOf = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const minimums = (q: CompiledQuest) => {
  const nodes = Object.values(q.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 153,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

const SRC = readFileSync('content/quests/day153/jikka-evening.yaml', 'utf8')
const profiles: Record<string, CompiledQuest> = {}

beforeAll(async () => {
  for (const p of ALL_PROFILES) profiles[p] = await compileFixture(SRC, p)
}, 120000)

/** From the toast to the end: the shared dinner talk, the question, the typed train, the gift. */
const fromToast = (r: QuestRunner, toast: 'toast_sake' | 'toast_sweets', answer: 0 | 1, typed: string, via: string[], gift: 'gift_cup' | 'gift_yokan') => {
  walk(r, [toast, 'father_work', 'obaa_house'])
  expect(nodeOf(r)).toBe('obaa_q')
  r.choose(answer)
  walk(r, ['obaa_reply', 'warm'])
  expect(nodeOf(r)).toBe('train_q')
  expect(r.submit('十時十分')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, [...via, 'train_ok', 'gift_give', gift, 'close'])
  expect(r.view().kind).toBe('end')
}

describe('day153-jikka-evening playthrough', () => {
  it('other profiles: sake → 川霧 at dinner; yunomi → the 湯のみ; no flags set; target taught', () => {
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      const r = new QuestRunner(profiles[p]!, fresh({ gw_temiyage: 'sake', gw_obaachan_gift: 'yunomi' }))
      walk(r, ['open', 'kitchen'])
      expect(nodeOf(r)).toBe('cue')
      expect(choiceOf(profiles[p]!, 'cue').options.every((o) => o.next === 'dinner')).toBe(true)
      r.choose(0)
      walk(r, ['dinner'])
      fromToast(r, 'toast_sake', 0, '十九時です', [], 'gift_cup')
      expect(r.state.flags).toEqual({ gw_temiyage: 'sake', gw_obaachan_gift: 'yunomi' })
      expect(r.state.taughtToday).toContain('grammar:g-te-iru-keireki')
    }
  })

  it.each([[{}], [{ gw_temiyage: 'sweets', gw_obaachan_gift: 'yokan' }]] as const)('other profiles with %o: 最中 after dinner, 栗羊羹', (flags) => {
    const r = new QuestRunner(profiles['m-f']!, fresh(flags))
    walk(r, ['open', 'kitchen'])
    r.choose(1)
    walk(r, ['dinner'])
    fromToast(r, 'toast_sweets', 1, '夜の7時', [], 'gift_yokan')
  })

  it('the arrival time branches to train_arr, then rejoins', () => {
    const r = new QuestRunner(profiles['f-f']!, fresh())
    walk(r, ['open', 'kitchen'])
    r.choose(0)
    walk(r, ['dinner'])
    fromToast(r, 'toast_sweets', 0, '22時10分に着く', ['train_arr'], 'gift_yokan')
  })

  it('f-m: ハルト greets, slips and fixes it, 父 answers; his gift is opened; he answers おばあちゃん', () => {
    const q = profiles['f-m']!
    const r = new QuestRunner(q, fresh({ gw_temiyage: 'sake', gw_obaachan_gift: 'yokan' }))
    walk(r, ['open', 'kitchen'])
    expect(choiceOf(q, 'cue').options.every((o) => o.next === 'h_greet')).toBe(true)
    r.choose(1)
    walk(r, ['h_greet', 'h_fix', 'chichi_reply', 'mama_warm', 'dinner'])
    expect(textOf(q, 'h_greet')).toContain('ハルトと申します。{player}さんと、お付き合いさせていただいております')
    expect(textOf(q, 'h_fix')).toContain('お父様')
    expect(textOf(q, 'toast_sake')).toContain('ハルトさんにいただいた')
    fromToast(r, 'toast_sake', 0, '十九時', [], 'gift_yokan')
    expect(textOf(q, 'obaa_q')).toContain('どこに住んでいるの')
    expect(teachOf(q, 'obaa_reply')).toContain('grammar:g-te-iru-keireki')
  })

  it('slip: base 「別に。ふつうだよ」, f-m answering for ハルト; then only the two remaining answers', () => {
    for (const p of ALL_PROFILES) {
      const q = profiles[p]!
      const opts = choiceOf(q, 'obaa_q').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain(p === 'f-m' ? 'ハルトは、私と同じ町' : '別に')
      const r = new QuestRunner({ ...q, start: 'obaa_q' }, fresh())
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['obaa_slip'])
      expect(nodeOf(r)).toBe('obaa_again')
      const again = choiceOf(q, 'obaa_again').options
      expect(again).toHaveLength(2)
      expect(again.every((o) => o.next === 'obaa_reply' && !o.etiquette && !o.text.raw.includes('別に'))).toBe(true)
    }
  })

  it('typed: wrong times are rejected', () => {
    for (const a of ['六時', '十時十分', 'はい', '十八時']) {
      const r = new QuestRunner({ ...profiles['m-m']!, start: 'train_q' }, fresh())
      expect(r.submit(a), a).toEqual({ correct: false })
    }
  })

  it('targets on nodes every profile sees, with the same text; ハルト only reachable in f-m', () => {
    const targets: [string, RegExp][] = [
      ['father_work', /印刷会社に、もう三十年勤めています/],
      ['obaa_house', /この家にもう六十年住んでいる/],
      ['train_ok', /三十年、毎日走っています/],
    ]
    for (const p of ALL_PROFILES) {
      const q = profiles[p]!
      for (const [id, re] of targets) {
        expect(teachOf(q, id), `${p} ${id}`).toContain('grammar:g-te-iru-keireki')
        expect(textOf(q, id), `${p} ${id}`).toMatch(re)
        expect(textOf(q, id)).toBe(textOf(profiles['f-f']!, id))
      }
    }
    // Other profiles: every node on their paths is free of ハルト (the f-m-only nodes are unreachable there).
    const fmOnly = new Set(['h_greet', 'h_fix', 'chichi_reply', 'mama_warm'])
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      for (const [id, n] of Object.entries(profiles[p]!.nodes)) if (!fmOnly.has(id)) expect(JSON.stringify(n), `${p} ${id}`).not.toContain('ハルト')
    }
  })

  it('meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    minimums(profiles['f-m']!)
    minimums(profiles['f-f']!)
  })

  it('day153.yaml: away jikka 夜, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day153.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day153-jikka-evening')
    expect(day.slots[i]).toEqual({ quest: 'day153-jikka-evening', location: 'away', away: 'jikka', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
    expect(i).toBe(day.slots.length - 2)
  })
})
