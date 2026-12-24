// Scripted playthrough of the real day107-detour quest (content/quests/day107/detour.yaml) with QuestRunner.
// Day 107, 朝 at the town station (Tue 16 Mar, all profiles): the road closure notice and the 迂回路 map, the slip
// (through the gap in the fence), the 警備員's flag, 鈴木さん's typed "open tomorrow?"; からでないと.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day107/detour.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 107,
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
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (way: number, answer: string) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'notice', 'map', 'think'])
  r.choose(way)
  walk(r, ['guard_way', 'truck', 'suzuki'])
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['suzuki_ok', 'river', 'suzuki_sakura', 'arrive', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day107-detour playthrough', () => {
  it('the detour by the map; からでないと taught; no flags', () => {
    const r = play(0, 'いいえ、工事が終わってからでないと通れません')
    expect(r.state.flags).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-te-kara-de-nai-to')
  })

  it('asking the guard; a date answer', () => {
    play(1, '三十一日までは通れません')
  })

  it('slip: through the gap gets a note and the guard, then only the two safe ways', () => {
    expect(choiceOf('way').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('way')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['guard_stop'])
    const again = choiceOf('way_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('すき間'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('way_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('guard_way')
    }
  })

  it('every accepted answer goes on to suzuki_ok', () => {
    const n = inputOf('tomorrow_q')
    expect(n.branches ?? []).toHaveLength(0)
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('tomorrow_q')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('suzuki_ok')
      }
    }
  })

  it.each(['工事が終わってからじゃないと通れません', '31日まで通れません', '今月いっぱい通れません'])('tomorrow_q takes %s', (a) => {
    expect(start('tomorrow_q').submit(a)).toEqual({ correct: true })
  })

  it.each(['いいえ', 'はい', '通れます', '明日から通れます', '十六日まで通れません'])('tomorrow_q rejects %s', (a) => {
    expect(start('tomorrow_q').submit(a)).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(lineOf('notice').text.raw).toContain('三月十六日（火）〜三月三十一日（水）')
    expect(lineOf('notice').text.raw).toContain('通行止め')
    expect(lineOf('map').text.raw).toContain('約五分')
    expect(lineOf('guard_stop').text.raw).toContain('工事が終わってからでないと、通れません')
    expect(lineOf('guard_way').text.raw).toContain('合図してからでないと、渡れません')
    expect(lineOf('arrive').text.raw).toContain('八時五十分')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day107-detour')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
