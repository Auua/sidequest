// Scripted playthrough of the real day150-haruto-call quest (content/quests/day150/haruto-call.yaml) with QuestRunner.
// Day 150, 夜 at home (Wed 28 Apr, f-m only): ハルト rehearses his greeting and asks about おばあちゃん, 父's drinking, the 客間
// and towels; brushing off his practice is the slip; partner +1 for the kind replies. Reads gw_temiyage (sake → 川霧;
// sweets or unset → 最中). No target, no flags set.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day150/haruto-call.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 150,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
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
const choose = (r: QuestRunner, id: string, i: number) => {
  expect(nodeOf(r)).toBe(id)
  r.choose(i)
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}

const play = (flags: Record<string, string>, react: 0 | 1 | 'slip', pick: 0 | 1) => {
  const r = new QuestRunner(quest, fresh(flags))
  walk(r, ['open', 'h_hi', 'h_rehearse'])
  if (react === 'slip') {
    choose(r, 'react', 2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['react_slip'])
    choose(r, 'react_again', pick)
  } else choose(r, 'react', react)
  walk(r, ['h_ok', 'h_obaa'])
  choose(r, 'obaa', pick)
  walk(r, ['h_obaa_ok', flags.gw_temiyage === 'sake' ? 'h_sake_gift' : 'h_sweets_gift', 'h_sake'])
  choose(r, 'sake', pick)
  walk(r, ['h_room'])
  choose(r, 'room', pick)
  walk(r, ['h_towel'])
  choose(r, 'towel', pick)
  walk(r, ['h_calm'])
  choose(r, 'bye', pick)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day150-haruto-call playthrough', () => {
  it.each([
    [{ gw_temiyage: 'sake' }, 0, 0],
    [{ gw_temiyage: 'sweets' }, 1, 1],
    [{}, 'slip', 0],
    [{ gw_temiyage: 'sake' }, 'slip', 1],
  ] as const)('flags %o, react %s, picks %s: partner +1 once, flags unchanged, no grammar', (flags, react, pick) => {
    const r = play({ ...flags }, react, pick)
    expect(r.state.relationships).toEqual({ partner: 1 })
    expect(r.state.flags).toEqual({ ...flags })
    expect(r.state.taughtToday.some((t) => t.startsWith('grammar:'))).toBe(false)
  })

  it('the gift line follows gw_temiyage: 川霧 for sake, the 最中 otherwise', () => {
    expect(lineOf('h_sake_gift').text.raw).toContain('川霧')
    expect(lineOf('h_sweets_gift').text.raw).toContain('最中')
  })

  it('slip: brushing off his practice gets a note, then only the two kind replies', () => {
    const opts = choiceOf('react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('適当でいい')
    const again = choiceOf('react_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('適当')
  })

  it('keeps the canon: his day-140 greeting, 六時半 at いつもの改札, towels at the 実家', () => {
    expect(lineOf('h_rehearse').text.raw).toContain('ハルトと申します')
    expect(lineOf('h_rehearse').text.raw).toContain('お付き合いさせていただいております')
    expect(lineOf('h_calm').text.raw).toContain('六時半に、いつもの改札')
    expect(choiceOf('towel').text?.raw).toContain('タオルとドライヤーは、うちにある')
  })

  it('f-m only, meets the authoring minimums; slot in day150 after the office', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day150.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day150-haruto-call', location: 'home', time: '夜' })
  })
})
