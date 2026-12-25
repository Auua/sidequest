// Scripted playthrough of the real day161-mama-flowers quest (content/quests/day161/mama-flowers.yaml).
// Day 161, 昼 at home (Sun 9 May, 母の日; all profiles): 母's call after the red carnations arrive (day 159); おばあちゃん's
// 嫁入り道具 vase; white carnations in the old days; 父's news (田植え, 陽太くん's match in June); 母's 肩たたき券;
// 「来年は何もいらない」 taken literally is the slip. Targets g-to-iu-to, g-to-no-koto, g-to-iu-no-wa on nodes every
// profile sees. Reads mama_bouquet (large → c_large; small / unset → c_small). Sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml, type Profile } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 161,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

const SRC = readFileSync('content/quests/day161/mama-flowers.yaml', 'utf8')
const quests = {} as Record<Profile, CompiledQuest>

beforeAll(async () => {
  for (const p of ALL_PROFILES) quests[p] = await compileFixture(SRC, p)
}, 120000)

const play = (p: Profile, flags: Record<string, string>, close: string, k: number, next = k, again = 0) => {
  const r = new QuestRunner(quests[p], fresh(flags))
  walk(r, ['open', 'mama_hi'])
  r.choose(k)
  walk(r, ['mama_red', 'mama_card', 'mama_vase'])
  r.choose(k)
  walk(r, ['mama_yome', 'obaa', 'obaa_white'])
  r.choose(k)
  walk(r, ['chichi', 'chichi_yota', 'mama_child', 'mama_next'])
  r.choose(next)
  if (next === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip'])
    expect(nodeOf(r)).toBe('again')
    r.choose(again)
  }
  walk(r, ['mama_news', 'mama_bye', close])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual(flags)
  for (const g of ['g-to-iu-to', 'g-to-no-koto', 'g-to-iu-no-wa']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
}

describe('day161-mama-flowers playthrough', () => {
  const cases: [Record<string, string>, string][] = [
    [{ mama_bouquet: 'large' }, 'c_large'],
    [{ mama_bouquet: 'small' }, 'c_small'],
    [{}, 'c_small'],
  ]
  for (const p of ALL_PROFILES)
    for (const [flags, close] of cases)
      it(`${p}: mama_bouquet ${flags.mama_bouquet ?? 'unset'} → ${close}; every fine choice; all three targets`, () => {
        play(p, flags, close, p === 'f-m' ? 0 : 1)
      })

  for (const again of [0, 1])
    it(`slip: taking 「何もいらない」 literally gets a note and 母's answer, then two warm replies (again ${again})`, () => {
      const opts = choiceOf(quests['f-m'], 'next_c').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('来年はやめておく')
      expect(choiceOf(quests['f-m'], 'again').options).toHaveLength(2)
      play('m-f', {}, 'c_small', 0, 2, again)
    })

  it('targets on nodes every profile sees: base text, and chichi_yota’s f-m variant teaches the same point', () => {
    const src = parseQuestYaml(SRC)
    const at: [string, string, string][] = [
      ['obaa', 'g-to-iu-to', 'カーネーションと言うと'],
      ['chichi', 'g-to-iu-to', '五月と言うと'],
      ['mama_child', 'g-to-iu-to', '母の日と言うと'],
      ['open', 'g-to-no-koto', '届けたとのことだ'],
      ['chichi_yota', 'g-to-no-koto', '六月の初めだとのことです'],
      ['mama_yome', 'g-to-iu-no-wa', '嫁入り道具というのは'],
      ['obaa_white', 'g-to-iu-no-wa', '白いカーネーションというのは'],
    ]
    for (const [id, g, phrase] of at) {
      const n = src.nodes[id]
      if (id !== 'chichi_yota') expect(n && 'variants' in n && n.variants, id).toBeFalsy()
      for (const p of ALL_PROFILES) {
        const l = lineOf(quests[p], id)
        expect(l.teachIds, `${p} ${id}`).toContain(`grammar:${g}`)
        expect(l.text.raw, `${p} ${id}`).toContain(phrase)
      }
    }
    expect(lineOf(quests['f-m'], 'chichi_yota').text.raw).toContain('ハルトさん')
    for (const p of ['f-f', 'm-f', 'm-m'] as const)
      for (const n of Object.values(quests[p].nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
  })

  it('canon: red carnations, the old vase, 父 polite', () => {
    const q = quests['f-f']
    expect(lineOf(q, 'mama_red').text.raw).toContain('赤いカーネーション')
    expect(lineOf(q, 'mama_vase').text.raw).toContain('嫁入り道具')
    expect(lineOf(q, 'chichi').text.raw).toContain('ありがとうございます')
  })

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quests['f-m'].nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it("day161.yaml: 母's call at home 昼 first; review last", () => {
    const day = parseDayYaml(readFileSync('content/days/day161.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day161-mama-flowers', location: 'home', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
