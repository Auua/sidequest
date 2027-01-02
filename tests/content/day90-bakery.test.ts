// Scripted playthrough of the real day90-bakery quest (content/quests/day90/bakery.yaml) with QuestRunner.
// Day 90, 昼 at 駅前のパン屋 (Sat 27 Feb, all profiles): after the morning storm; ほど〜ない／ほどではない and
// 普通形（ている）＋うちに; typed: the weather (先週ほど寒くない; still a bit cold → baker_cold) and the order (one of
// each); eating while walking is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day90/bakery.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 90,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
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
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
/** Every accepted answer of an input, as written and in kana, reaches its target (`via`: where a branch node leads with no flags). */
const allAccepted = (id: string, via: Record<string, string> = {}) => {
  const n = inputOf(id)
  for (const [list, next] of [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as const)] as const) {
    for (const a of list) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start(id)
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe(via[next] ?? next)
      }
    }
  }
}

const play = (weather: string, mid: string, eatPick: number, place: string) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['arrive', 'queue', 'case', 'baker_hello', 'baker_storm'])
  expect(r.submit(weather)).toEqual({ correct: true })
  walk(r, [mid, 'order_think'])
  expect(r.submit('りんごパンといちごパンを一つずつください')).toEqual({ correct: true })
  walk(r, ['baker_ichigo', 'baker_season', 'baker_hand', 'remember', 'outside'])
  r.choose(eatPick)
  walk(r, [place, 'taste', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day90-bakery playthrough', () => {
  it('not cold, the bench: ほど〜ない and うちに taught, no flags', () => {
    const r = play('先週ほど寒くないです', 'baker_warm', 0, 'bench')
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-hodo-nai')
    expect(r.state.taughtToday).toContain('grammar:g-uchi-ni')
  })

  it('still a bit cold, home: the branch rejoins', () => {
    const r = play('まだ少し寒いです', 'baker_cold', 1, 'home')
    expect(r.state.taughtToday).toContain('grammar:g-uchi-ni')
  })

  it('slip: eating while walking gets a note, then only the bench or home', () => {
    expect(choiceOf('eat').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('eat')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('eat_again')
    const again = choiceOf('eat_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('歩きながら'))).toBe(false)
    for (const [i, next] of [[0, 'bench'], [1, 'home']] as const) {
      const s = start('eat_again')
      s.choose(i)
      expect(nodeOf(s)).toBe(next)
    }
  })

  it('every accepted answer goes on (weather_q, order)', () => {
    allAccepted('weather_q')
    allAccepted('order')
  })

  it.each(['はい', 'いいえ', '先週ほど寒いです', '暑いです'])('weather_q rejects %s', (a) => {
    expect(start('weather_q').submit(a)).toEqual({ correct: false })
  })

  it.each(['りんごパンを一つください', 'いちごパンを一つください', 'りんごパンを二つください', 'お願いします'])('order rejects %s', (a) => {
    expect(start('order').submit(a)).toEqual({ correct: false })
  })

  it('the target lines', () => {
    expect(lineOf('arrive').text.raw).toContain('朝ほど強くない')
    expect(lineOf('arrive').text.raw).toContain('先週ほど冷たくない')
    expect(lineOf('queue').text.raw).toContain('あの時ほどではない')
    expect(lineOf('baker_storm').text.raw).toContain('朝ほどではありません')
    expect(lineOf('baker_ichigo').text.raw).toContain('りんごパンほど甘くない')
    expect(lineOf('baker_season').text.raw).toContain('とれているうちに')
    expect(lineOf('baker_hand').text.raw).toContain('温かいうちに')
    expect(lineOf('outside').text.raw).toContain('湯気が出ているうちに')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day90-bakery')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day90.yaml: the bakery slot is second, 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day90.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day90-bakery', location: 'station', away: 'bakery', time: '昼' })
  })
})
