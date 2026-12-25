// Scripted playthrough of the real day130-haruto-line quest (content/quests/day130/haruto-line.yaml) with QuestRunner.
// Day 130, 夜 at home (Thu 8 Apr, f-m only, LINE): the speech is done; photos of 美咲ちゃん (posting on SNS is the slip);
// Sunday evening stays a secret (partner +1); no target.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day130/haruto-line.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 130,
  completedToday: [],
  taughtToday: [],
  flags: {},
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (send: number, train: number, photo: number, sunday: number, end: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open'])
  r.choose(send)
  walk(r, ['h_done', 'h_train'])
  r.choose(train)
  walk(r, ['h_photo'])
  r.choose(photo)
  if (photo === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['photo_slip'])
    r.choose(0)
  }
  walk(r, ['h_ok', 'h_sunday'])
  r.choose(sunday)
  walk(r, ['h_secret', 'h_speech'])
  r.choose(end)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day130-haruto-line playthrough', () => {
  it('every path reaches the end with partner +1; no flags, no grammar', () => {
    const paths: [number, number, number, number, number][] = [
      [0, 0, 0, 0, 0],
      [1, 1, 1, 1, 1],
      [0, 1, 2, 1, 0],
    ]
    for (const [a, b, c, d, e] of paths) {
      const r = play(a, b, c, d, e)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ partner: 1 })
      expect(r.state.taughtToday.some((t) => t.startsWith('grammar:'))).toBe(false)
    }
  })

  it('slip: posting on SNS gets a note, then only the two good replies', () => {
    expect(choiceOf(quest, 'photo').options.filter((o) => o.etiquette).length).toBe(1)
    const again = choiceOf(quest, 'photo_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('SNS'))).toBe(false)
  })

  it('the surprise stays secret: no option names ルーチェ or the present', () => {
    for (const n of Object.values(quest.nodes)) {
      if (n.type !== 'choice') continue
      for (const o of n.options) expect(o.text.raw).not.toMatch(/ルーチェ|プレゼント|誕生日|十九時/)
    }
    expect(lineOf('h_sunday').text.raw).toContain('空けてある')
  })

  it('is f-m only, LINE, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(src.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })
})
