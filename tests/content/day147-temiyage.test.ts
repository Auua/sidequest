// Scripted playthrough of the real day147-temiyage quest (content/quests/day147/temiyage.yaml).
// Day 147, 昼 at 駅前のデパート 地下一階 (Sun 25 Apr; all profiles): the Golden Week 手土産. f-m: with ハルト, who buys per
// gw_temiyage (sake → the 地酒; sweets / unset → 最中, setting sweets); other profiles choose themselves (sets gw_temiyage).
// Every profile buys おばあちゃん a 栗羊羹 or a 湯のみ (gw_obaachan_gift). Calling oneself 上手 is the slip. Targets:
// g-niyotte (the two shop cards) and g-ga-suki (staff and narration), on nodes every profile sees.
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
  day: 147,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

const SRC = readFileSync('content/quests/day147/temiyage.yaml', 'utf8')
const profiles: Record<string, CompiledQuest> = {}

beforeAll(async () => {
  for (const p of ALL_PROFILES) profiles[p] = await compileFixture(SRC, p)
}, 120000)

/** From obaa_q to the end: typed answer, pick, then the closing lines. */
const finish = (r: QuestRunner, typed: string, via: 'obaa_sweets' | 'obaa_cup', pick: 0 | 1) => {
  expect(nodeOf(r)).toBe('obaa_q')
  expect(r.submit('お酒が好きです')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, [via])
  expect(nodeOf(r)).toBe('obaa_pick')
  r.choose(pick)
  walk(r, ['pay', 'close'])
  expect(r.view().kind).toBe('end')
}

describe('day147-temiyage playthrough', () => {
  it('other profiles: the 地酒, 甘い物 → 栗羊羹; sets both flags; targets taught', () => {
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      const q = profiles[p]!
      const r = new QuestRunner(q, fresh())
      walk(r, ['arrive', 'corner', 'sign_sake'])
      r.choose(0)
      walk(r, ['staff_rec'])
      expect(nodeOf(r)).toBe('decide')
      r.choose(0)
      walk(r, ['sake_pick'])
      r.choose(0)
      walk(r, ['wrap', 'obaa', 'sign_cup'])
      finish(r, '甘い物が好きです', 'obaa_sweets', 0)
      expect(r.state.flags).toEqual({ gw_temiyage: 'sake', gw_obaachan_gift: 'yokan' })
      expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-niyotte', 'grammar:g-ga-suki']))
    }
  })

  it('other profiles: sweets, お茶 → 湯のみ', () => {
    const r = new QuestRunner(profiles['f-f']!, fresh())
    walk(r, ['arrive', 'corner', 'sign_sake'])
    r.choose(1)
    walk(r, ['staff_rec'])
    r.choose(1)
    walk(r, ['sweets_pick', 'sweets_buy'])
    r.choose(1)
    walk(r, ['wrap', 'obaa', 'sign_cup'])
    finish(r, 'お茶が好きです', 'obaa_cup', 1)
    expect(r.state.flags).toEqual({ gw_temiyage: 'sweets', gw_obaachan_gift: 'yunomi' })
  })

  it('f-m with gw_temiyage = sake: ハルト buys the 地酒, decide is skipped, the flag stays', () => {
    const q = profiles['f-m']!
    const r = new QuestRunner(q, fresh({ gw_temiyage: 'sake' }))
    walk(r, ['arrive', 'corner', 'sign_sake'])
    r.choose(1)
    walk(r, ['staff_rec', 'sake_pick'])
    expect(nodeOf(r)).toBe('noshi')
    r.choose(0)
    walk(r, ['wrap', 'obaa', 'sign_cup'])
    finish(r, '甘いものが大好きです', 'obaa_sweets', 1)
    expect(r.state.flags).toEqual({ gw_temiyage: 'sake', gw_obaachan_gift: 'yunomi' })
    expect(textOf(q, 'sake_pick')).toContain('辛口が好きなんだよな')
    expect(textOf(q, 'wrap')).toContain('外のし')
  })

  it.each([[{}], [{ gw_temiyage: 'sweets' }]] as const)('f-m with %o: ハルト picks sweets (flag set to sweets)', (flags) => {
    const q = profiles['f-m']!
    const r = new QuestRunner(q, fresh(flags))
    walk(r, ['arrive', 'corner', 'sign_sake'])
    r.choose(0)
    walk(r, ['staff_rec'])
    expect(nodeOf(r)).toBe('decide')
    expect(choiceOf(q, 'decide').options.every((o) => o.next === 'sweets_pick')).toBe(true)
    r.choose(1)
    walk(r, ['sweets_pick', 'sweets_buy'])
    r.choose(1)
    walk(r, ['wrap', 'obaa', 'sign_cup'])
    finish(r, '和菓子が好きです', 'obaa_sweets', 0)
    expect(r.state.flags).toEqual({ gw_temiyage: 'sweets', gw_obaachan_gift: 'yokan' })
  })

  it('slip: calling yourself 上手 gets a note, then only the two modest answers', () => {
    for (const p of ALL_PROFILES) {
      const q = profiles[p]!
      const opts = choiceOf(q, 'ask').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('上手')
      const r = new QuestRunner({ ...q, start: 'ask' }, fresh())
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['ask_slip'])
      expect(nodeOf(r)).toBe('ask_again')
      expect(choiceOf(q, 'ask_again').options).toHaveLength(2)
      expect(choiceOf(q, 'ask_again').options.every((o) => o.next === 'staff_rec' && !o.text.raw.includes('上手'))).toBe(true)
    }
  })

  it('typed: the other answers are rejected, both directions accepted', () => {
    const q = profiles['m-f']!
    for (const [a, to] of [['祖母は甘い物が好きです', 'obaa_sweets'], ['お饅頭が好きです', 'obaa_sweets'], ['お茶を飲むのが好きです', 'obaa_cup']] as const) {
      const r = new QuestRunner({ ...q, start: 'obaa_q' }, fresh())
      expect(r.submit(a)).toEqual({ correct: true })
      expect(nodeOf(r)).toBe(to)
    }
    const r = new QuestRunner({ ...q, start: 'obaa_q' }, fresh())
    expect(r.submit('甘い物が上手です')).toEqual({ correct: false })
    expect(r.submit('はい')).toEqual({ correct: false })
  })

  it('targets on nodes every profile sees, with the same text; ハルト only in f-m', () => {
    const targets: [string, string, RegExp][] = [
      ['sign_sake', 'grammar:g-niyotte', /酒蔵によって、昔ながらの方法で造られています/],
      ['sign_cup', 'grammar:g-niyotte', /職人によって作られています/],
      ['ask', 'grammar:g-ga-suki', /日本酒はお好きですか/],
      ['staff_rec', 'grammar:g-ga-suki', /日本酒がお好きなんですね/],
      ['obaa', 'grammar:g-ga-suki', /おばあちゃんは甘い物が大好きで/],
      ['obaa_q', 'grammar:g-ga-suki', /どんなものがお好きでしょうか/],
    ]
    for (const p of ALL_PROFILES) {
      const q = profiles[p]!
      for (const [id, g, re] of targets) {
        expect(teachOf(q, id), `${p} ${id}`).toContain(g)
        expect(textOf(q, id), `${p} ${id}`).toMatch(re)
        expect(textOf(q, id)).toBe(textOf(profiles['f-f']!, id))
      }
      const partner = Object.values(q.nodes).some((n) => JSON.stringify(n).includes('ハルト'))
      expect(partner, p).toBe(p === 'f-m')
    }
  })

  it('meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    minimums(profiles['f-m']!)
    minimums(profiles['m-m']!)
  })

  it('day147.yaml: station away depato 昼, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day147.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day147-temiyage', location: 'station', away: 'depato', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
