// Scripted playthrough of the real day139-sato quest (content/quests/day139/sato.yaml).
// Day 139, 夜 at home (Sat 17 Apr, all profiles): 佐藤さん brings a rain cover for the bicycle's front basket and talks
// about her late husband's bicycle (よく走ったものよ); typed thanks (a polite "I couldn't" branches to s_insist); her
// advice; returning the favour (paying for it is the slip). Review only. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day139/sato.yaml', 'utf8')
let q: CompiledQuest
const fresh = (): StoryState => ({
  day: 139,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  q = await compileFixture(SRC, 'f-f')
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
const choiceOf = (id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}

describe('day139-sato playthrough', () => {
  it.each([
    ['ありがとうございます。大事に使います', 0, 's_tea'],
    ['そんな、悪いです', 1, 's_vase'],
    ['使わせていただきます', 2, 's_tea'],
    ['いただけません', 2, 's_vase'],
  ])('take %s, back %i → %s → the end; review grammar taught, no flags', (take, back, scene) => {
    const r = new QuestRunner(q, fresh())
    walk(r, ['open', 's_hi', 's_cover', 's_husband'])
    expect(nodeOf(r)).toBe('take')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit(take)).toEqual({ correct: true })
    const declined = take === 'そんな、悪いです' || take === 'いただけません'
    if (declined) walk(r, ['s_insist'])
    walk(r, ['s_glad'])
    r.choose(back)
    if (back === 2) {
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('back_again')
      r.choose(scene === 's_tea' ? 0 : 1)
    }
    walk(r, [scene, 's_bye', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    for (const g of ['g-ta-mono-da', 'g-ta-hou-ga-ii']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    if (declined) expect(r.state.taughtToday).toContain('grammar:g-yori-hou-ga')
  })

  it('slip: offering money gets a note, then only the two kind returns', () => {
    const opts = choiceOf('back').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('お金')
    expect(choiceOf('back_again').options.map((o) => o.next)).toEqual(['s_tea', 's_vase'])
  })

  it('canon: the front-basket rain cover, her husband\'s black bicycle, the river path; the 一輪挿し', () => {
    expect(lineOf('s_cover').text.raw).toContain('前かご')
    expect(lineOf('s_husband').text.raw).toContain('黒い自転車')
    expect(lineOf('s_husband').text.raw).toContain('走ったものよ')
    expect(lineOf('s_vase').text.raw).toContain('青')
  })

  it('all profiles, no new target, within the authoring limits', () => {
    expect(parseQuestYaml(SRC).profiles ?? ALL_PROFILES).toEqual(ALL_PROFILES)
    const nodes = Object.values(q.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day139.yaml: 佐藤さん at home at night, last before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day139.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day139-sato', location: 'home', time: '夜' })
    expect(day.slots[3]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
