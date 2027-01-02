// Scripted playthrough of the real day154-match quest (content/quests/day154/match.yaml).
// Day 154, 昼 at 陽太くん's junior-high ground (Sun 2 May; all profiles): his first match, 一対一. Standing at the front
// of the stand is the slip; the typed request asks an older man to take the family photo. Targets g-o-kudasai and
// g-go-kango (the sign, the teacher) and g-te-kudasaimasen-ka (squeeze, ojii_ask) on nodes every profile sees.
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
  day: 154,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

const SRC = readFileSync('content/quests/day154/match.yaml', 'utf8')
const profiles: Record<string, CompiledQuest> = {}

beforeAll(async () => {
  for (const p of ALL_PROFILES) profiles[p] = await compileFixture(SRC, p)
}, 120000)

const play = (r: QuestRunner, slip: boolean, typed: string) => {
  walk(r, ['arrive', 'sign', 'kenta', 'teacher', 'squeeze'])
  r.choose(1)
  walk(r, ['kickoff'])
  expect(nodeOf(r)).toBe('watch')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['watch_slip'])
    expect(nodeOf(r)).toBe('watch_again')
    r.choose(0)
  } else r.choose(1)
  walk(r, ['yota_on', 'result', 'ojii_ask'])
  r.choose(0)
  walk(r, ['ojii_thanks', 'yota_run'])
  r.choose(0)
  walk(r, ['yota_after'])
  expect(nodeOf(r)).toBe('photo_q')
  expect(r.submit('写真を撮りましょうか')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['photo_ok', 'close'])
  expect(r.view().kind).toBe('end')
}

describe('day154-match playthrough', () => {
  it('every profile: the whole match, targets taught, no flags', () => {
    for (const p of ALL_PROFILES) {
      const r = new QuestRunner(profiles[p]!, fresh())
      play(r, false, '写真を撮ってくださいませんか')
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-o-kudasai', 'grammar:g-go-kango', 'grammar:g-te-kudasaimasen-ka']))
    }
  })

  it('slip: standing at the front of the stand; then only the two seated options', () => {
    for (const p of ALL_PROFILES) {
      const q = profiles[p]!
      const opts = choiceOf(q, 'watch').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('立って見る')
      const again = choiceOf(q, 'watch_again').options
      expect(again).toHaveLength(2)
      expect(again.every((o) => o.next === 'yota_on' && !o.etiquette && o.text.raw.includes('席から'))).toBe(true)
      play(new QuestRunner(q, fresh()), true, 'すみません、写真をお願いできますか')
    }
  })

  it('typed: polite requests accepted, offers and bare words rejected', () => {
    for (const a of ['家族の写真を撮っていただけませんか', '撮ってもらえますか', 'シャッターを押してくださいませんか', '写真をお願いします']) {
      const r = new QuestRunner({ ...profiles['m-f']!, start: 'photo_q' }, fresh())
      expect(r.submit(a), a).toEqual({ correct: true })
    }
    for (const a of ['写真を撮ります', 'はい', '写真', 'お願いします']) {
      const r = new QuestRunner({ ...profiles['m-f']!, start: 'photo_q' }, fresh())
      expect(r.submit(a), a).toEqual({ correct: false })
    }
  })

  it('陽太くん calls a male player くん; ハルト only in f-m', () => {
    expect(textOf(profiles['m-f']!, 'yota_run')).toContain('{player}くん')
    expect(textOf(profiles['m-m']!, 'yota_run')).toContain('{player}くん')
    expect(textOf(profiles['f-f']!, 'yota_run')).toContain('{player}ちゃん')
    expect(textOf(profiles['f-m']!, 'yota_run')).toContain('{player}ちゃん')
    expect(textOf(profiles['f-m']!, 'yota_after')).toContain('ハルトさん')
    for (const p of ALL_PROFILES) {
      const partner = Object.values(profiles[p]!.nodes).some((n) => JSON.stringify(n).includes('ハルト'))
      expect(partner, p).toBe(p === 'f-m')
    }
  })

  it('targets on nodes every profile sees, with the same text', () => {
    const targets: [string, string, RegExp][] = [
      ['sign', 'grammar:g-o-kudasai', /ご注意ください。\nゴミは、お持ち帰りください/],
      ['sign', 'grammar:g-go-kango', /ご家族の皆様へ/],
      ['teacher', 'grammar:g-o-kudasai', /こまめにおとりください.*お座りください/],
      ['teacher', 'grammar:g-go-kango', /ご来場/],
      ['squeeze', 'grammar:g-te-kudasaimasen-ka', /少しつめてくださいませんか/],
      ['ojii_ask', 'grammar:g-te-kudasaimasen-ka', /撮ってくださいませんか/],
    ]
    for (const p of ALL_PROFILES) {
      const q = profiles[p]!
      for (const [id, g, re] of targets) {
        expect(teachOf(q, id), `${p} ${id}`).toContain(g)
        expect(textOf(q, id), `${p} ${id}`).toMatch(re)
        expect(textOf(q, id)).toBe(textOf(profiles['f-f']!, id))
      }
    }
  })

  it('meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    minimums(profiles['f-m']!)
    minimums(profiles['m-m']!)
  })

  it('day154.yaml: away school-field 昼, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day154.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day154-match', location: 'away', away: 'school-field', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
