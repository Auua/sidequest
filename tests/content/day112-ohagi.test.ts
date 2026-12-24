// Scripted playthrough of the real day112-ohagi quest (content/quests/day112/ohagi.yaml).
// Day 112, 昼 at home (Sun 21 Mar, 春分の日; all profiles): 佐藤さん brings おはぎ she made with 美和 after visiting her
// late husband's grave; remarking that some are misshapen is the slip (they are 美和's); typed "which do you like?"
// (あんこ; branches きなこ, both). ことがある and と思う reviewed on every path. No flags; sato +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day112/ohagi.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 112,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'f-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day112-ohagi playthrough', () => {
  it.each([
    [0, 'あんこが好きです', 'like_anko'],
    [1, 'きなこです', 'like_kinako'],
    [0, 'どっちも好きです', 'like_both'],
  ])('pick %i, %s → %s; sato +1, no flags, ことがある and と思う taught', (pick, like, mid) => {
    for (const q of [quest, other]) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['home', 'sato_hello', 'sato_grave', 'sato_husband'])
      r.choose(pick)
      walk(r, ['sato_miwa'])
      r.choose(pick)
      walk(r, ['sato_tsukimi', 'open_box'])
      r.choose(pick)
      walk(r, ['sato_two'])
      expect(nodeOf(r)).toBe('like_q')
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit(like)).toEqual({ correct: true })
      walk(r, [mid, 'sato_name', 'sato_proverb', 'sato_sakura'])
      r.choose(pick)
      walk(r, ['sato_bye', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1 })
      for (const g of ['g-koto-ga-aru-mo', 'g-to-omou']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: remarking on the misshapen ones gets a note, then only the two thanks', () => {
    for (const q of [quest, other]) {
      const opts = choiceOf(q, 'look').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('形が崩れて')
      const r = start(q, 'look')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['look_slip'])
      expect(nodeOf(r)).toBe('look_again')
      expect(choiceOf(q, 'look_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = start(q, 'look_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('sato_two')
      }
    }
  })

  it('canon: the grave with 美和, her husband seven years ago, ことがある, the Tatoeba proverb', () => {
    expect(lineOf(other, 'sato_grave').text.raw).toContain('主人のお墓参り')
    expect(lineOf(other, 'sato_husband').text.raw).toContain('もう七年')
    expect(lineOf(other, 'sato_husband').text.raw).toContain('作ることがある')
    expect(lineOf(other, 'sato_proverb').text.raw).toBe('暑さ寒さも彼岸まで。')
  })

  it('no partner in any profile (the trip is told without a companion)', async () => {
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) {
        if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ|彼(?!岸)/)
        if (n.type === 'choice') for (const o of n.options) expect(o.text.raw, p).not.toMatch(/ハルト|ユイ|彼と/)
      }
    }
  }, 60000)

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day112.yaml: home 昼 first', () => {
    const day = parseDayYaml(readFileSync('content/days/day112.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day112-ohagi', location: 'home', time: '昼' })
  })
})
