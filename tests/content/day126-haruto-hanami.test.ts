// Scripted playthrough of the real day126-haruto-hanami quest (content/quests/day126/haruto-hanami.yaml).
// Day 126, 昼, 中央公園 (Sun 4 Apr, 花吹雪; f-m only): ハルト's 花見 at last; the bento per bento_request (unset → a bit of
// everything); the wedding message; his birthday; leaving the rubbish with someone else's pile is the slip. No target.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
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
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 126,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day126/haruto-hanami.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

describe('day126-haruto-hanami playthrough', () => {
  it.each([
    [{ bento_request: 'tamagoyaki' }, 'bento_tama', 0],
    [{ bento_request: 'karaage' }, 'bento_kara', 1],
    [{ bento_request: 'onigiri' }, 'bento_oni', 0],
    [{}, 'bento_all', 1],
  ] as const)('flags %o → %s; partner +2, flags unchanged', (flags, bento, pick) => {
    const r = new QuestRunner(quest, fresh({ ...flags }))
    walk(r, ['open', 'fubuki', 'h_wow'])
    r.choose(pick)
    walk(r, ['sheet', 'h_bento', bento, 'h_practice'])
    r.choose(pick)
    walk(r, ['h_wedding', 'tell', 'h_speech'])
    r.choose(pick)
    walk(r, ['h_cheer', 'practice', 'h_birthday'])
    r.choose(pick)
    walk(r, ['h_shy'])
    r.choose(pick)
    walk(r, ['close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ ...flags })
    expect(r.state.relationships).toEqual({ partner: 2 })
  })

  it('slip: leaving the rubbish by the entrance gets a note, then only the two good answers', () => {
    const opts = choiceOf(quest, 'pack').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('一緒に置いていく')
    const r = new QuestRunner({ ...quest, start: 'pack' }, fresh())
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['pack_slip'])
    expect(nodeOf(r)).toBe('pack_again')
    expect(choiceOf(quest, 'pack_again').options).toHaveLength(2)
    for (const i of [0, 1]) {
      const s = new QuestRunner({ ...quest, start: 'pack_again' }, fresh())
      s.choose(i)
      expect(nodeOf(s)).toBe('close')
    }
  })

  it('canon: 十一時 at the usual gates, 花吹雪, the first line of the message', () => {
    expect(lineOf(quest, 'open').text.raw).toContain('十一時、いつもの改札')
    expect(lineOf(quest, 'fubuki').text.raw).toContain('花吹雪')
    expect(lineOf(quest, 'practice').text.raw).toContain('美咲ちゃん、拓也さん、ご結婚おめでとうございます')
  })

  it('is f-m only and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    minimums(quest)
  })

  it('day126.yaml: station away park 昼 after the laundry', () => {
    const day = parseDayYaml(readFileSync('content/days/day126.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day126-haruto-hanami', location: 'station', away: 'park', time: '昼' })
  })
})
