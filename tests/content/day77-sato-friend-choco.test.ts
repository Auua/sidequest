// Scripted playthrough of the real day77-sato-friend-choco quest (content/quests/day77/sato-friend-choco.yaml) with QuestRunner.
// Day 77, 夕方 at home (Sun 14 Feb, all profiles): 佐藤さん and her daughter bring 友チョコ and a card; まして and ながらも
// for every profile (ruling 8); answering どういたしまして to いつも母がお世話になっております is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day77/sato-friend-choco.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 77,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day77-sato-friend-choco playthrough', () => {
  for (const profile of ['f-m', 'm-f'] as const) {
    it(`main path (${profile}): sato +1, まして and ながらも taught`, () => {
      const q = profile === 'f-m' ? quest : other
      const r = new QuestRunner(q, fresh())
      walk(r, ['bell', 'sato_intro', 'musume_hi'])
      r.choose(0)
      walk(r, ['musume_choco', 'sato_tomo'])
      r.choose(0)
      walk(r, ['card_intro', 'card1', 'card2', 'card_feel'])
      r.choose(0)
      walk(r, ['sato_truffle', 'musume_ask'])
      r.choose(0)
      walk(r, ['musume_recipe', 'sato_ask'])
      r.choose(0)
      walk(r, ['sato_glad', 'musume_bye'])
      r.choose(0)
      walk(r, ['close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1 })
      expect(r.state.taughtToday).toContain('grammar:g-mashite')
      expect(r.state.taughtToday).toContain('grammar:g-nagaramo')
    })
  }

  it('the other options of the fine choices lead on the same way', () => {
    for (const q of [quest, other]) {
      for (const [id, i, next] of [
        ['reply', 1, 'musume_choco'],
        ['receive', 1, 'card_intro'],
        ['thanks', 1, 'sato_truffle'],
        ['recipe', 1, 'musume_recipe'],
        ['ask_reply', 1, 'sato_glad'],
        ['bye', 1, 'close'],
      ] as const) {
        const r = start(id, q)
        r.choose(i)
        expect(nodeOf(r)).toBe(next)
      }
    }
    const b = start('bye')
    b.choose(1)
    expect(b.state.relationships).toEqual({ sato: 1 })
  })

  it('slip: どういたしまして gets a note, then only the two こちらこそ replies', () => {
    expect(choiceOf('reply').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('reply')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('reply_again')
    const again = choiceOf('reply_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.every((t) => t.includes('こちらこそ'))).toBe(true)
    expect(again.some((t) => t.includes('どういたしまして'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('reply_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('musume_choco')
    }
  })

  it('the card: まして and ながらも, the truffles and the fall, signed 美和', () => {
    for (const q of [quest, other]) {
      expect(lineOf('card1', q).style).toBe('document')
      expect(lineOf('card1', q).text.raw).toContain('いただきまして')
      expect(lineOf('card1', q).text.raw).toContain('助けていただきまして')
      expect(lineOf('card1', q).text.raw).toContain('トリュフ')
      expect(lineOf('card1', q).text.raw).toContain('転んだ')
      expect(lineOf('card2', q).text.raw).toContain('不器用ながらも')
      expect(lineOf('card2', q).text.raw).toContain('美和')
      expect(lineOf('close', q).text.raw).toContain('いびつながらも')
    }
  })

  it('profile variants: f-m meets the daughter for the first time and is asked about the visit; others thank for the strawberries', () => {
    expect(lineOf('musume_hi').text.raw).toContain('はじめまして')
    expect(lineOf('musume_hi', other).text.raw).toContain('梅まつり')
    expect(lineOf('sato_ask').text.raw).toContain('ご両親')
    expect(lineOf('sato_ask', other).text.raw).toContain('苺')
    expect(lineOf('sato_glad').text.raw).toContain('心配することなかった')
    for (const id of Object.keys(other.nodes)) {
      const n = other.nodes[id]
      if (n?.type === 'line') expect(n.text.raw, id).not.toMatch(/ご両親|彼の/)
      if (n?.type === 'choice') for (const o of n.options) expect(o.text.raw, id).not.toMatch(/ご両親|お母様|ご家族/)
    }
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day77-sato-friend-choco')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day77.yaml: 佐藤さん at home 夕方, after the park scene', () => {
    const day = parseDayYaml(readFileSync('content/days/day77.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day77-sato-friend-choco', location: 'home', time: '夕方' })
  })
})
