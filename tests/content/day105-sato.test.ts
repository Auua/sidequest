// Scripted playthrough of the real day105-sato quest (content/quests/day105/sato.yaml) with QuestRunner.
// Day 105, 夕方 at home (Sun 14 Mar, White Day; all profiles): 佐藤さん brings the りんごのケーキ she baked with 美和
// (typed thanks; a polite "you shouldn't have" branches), her wrist is better (mentioning her age is the slip), typed
// "are you well?" ("a bit tired" branches). さえ〜ば taught on every path (ruling 9). No flags; sato +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day105/sato.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 105,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-m')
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

const play = (q: CompiledQuest, thanks: string, enryo: boolean, health: string, middle: string, pick: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['home', 'sato_hello', 'sato_cake', 'sato_sae', 'sato_wd'])
  expect(nodeOf(r)).toBe('thanks')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(thanks)).toEqual({ correct: true })
  walk(r, enryo ? ['sato_enryo', 'look'] : ['look'])
  r.choose(pick)
  walk(r, ['sato_walk', 'sato_doctor', 'sato_genki'])
  expect(nodeOf(r)).toBe('sato_ask')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(health)).toEqual({ correct: true })
  walk(r, [middle, 'sato_miwa'])
  r.choose(pick)
  walk(r, ['sato_wink', 'plate'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day105-sato playthrough', () => {
  it.each([
    ['ありがとうございます。いただきます', false, '元気です', 'sato_good', 0],
    ['そんな、気を使わないでください', true, 'おかげさまで、元気です', 'sato_good', 1],
    ['わざわざすみません', false, 'ちょっと疲れています', 'sato_tired', 1],
  ])('thanks %s, health → %s; sato +1, no flags, さえ〜ば taught', (thanks, enryo, health, middle, pick) => {
    for (const q of [quest, other]) {
      const r = play(q, thanks, enryo, health, middle, pick)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1 })
      for (const g of ['g-sae-ba', 'g-tara']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: mentioning her age gets a note, then only the two kind questions', () => {
    for (const q of [quest, other]) {
      const opts = choiceOf(q, 'ask').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('お年')
      const r = start(q, 'ask')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('ask_again')
      expect(choiceOf(q, 'ask_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = start(q, 'ask_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('sato_walk')
      }
    }
  })

  it('さえ〜ば: both verb forms and the noun form are on the main path', () => {
    expect(lineOf(other, 'sato_doctor').text.raw).toContain('歩いてさえいれば')
    expect(lineOf(other, 'sato_genki').text.raw).toContain('体さえ元気なら')
    expect(lineOf(other, 'sato_miwa').text.raw).toContain('美和さえ近くにいてくれれば')
    expect(lineOf(other, 'sato_tired').text.raw).toContain('寝さえすれば')
  })

  it('f-m: 佐藤さん guesses about White Day; other profiles: no partner', async () => {
    expect(lineOf(quest, 'sato_wink').text.raw).toContain('彼から')
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ|彼から/)
    }
  }, 60000)

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day105-sato')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day105.yaml: home 夕方 after the park', () => {
    const day = parseDayYaml(readFileSync('content/days/day105.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day105-sato', location: 'home', time: '夕方' })
  })
})
