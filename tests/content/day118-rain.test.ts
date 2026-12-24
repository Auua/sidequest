// Scripted playthrough of the real day118-rain quest (content/quests/day118/rain.yaml) with QuestRunner.
// Day 118, 昼 at home (Sat 27 Mar, all profiles): the rainy-day 衣替え, the cleaners' leaflet (typed date), the old
// clothes (taking them down now is the slip; 山口さん), the rubbish notice (typed reason); ため（原因） (target),
// てくる／ていく review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day118/rain.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 118,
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
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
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

const play = (gomi: number, pick: number, until: string, why: string) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'news', 'plan', 'coat', 'pocket', 'leaflet'])
  expect(r.submit(until)).toEqual({ correct: true })
  walk(r, ['down', 'sweaters'])
  r.choose(gomi)
  if (gomi === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['gomi_slip'])
    expect(nodeOf(r)).toBe('gomi_again')
    r.choose(pick)
  }
  walk(r, ['calendar'])
  expect(r.submit(why)).toEqual({ correct: true })
  walk(r, ['why_ok', 'wind', 'petals', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day118-rain playthrough', () => {
  it.each([
    [0, 0, '三月三十一日まで', '雨にぬれるとリサイクルできなくなるためです'],
    [1, 0, '31日まで', '雨のためです'],
    [2, 0, '今月いっぱい', '今日は資源ゴミの日じゃないから'],
    [2, 1, '水曜日まで', '雨が降っているから'],
  ])('gomi %i: ため taught, てくる／ていく reviewed, no flags', (gomi, pick, until, why) => {
    const r = play(gomi, pick, until, why)
    expect(r.state.flags).toEqual({})
    for (const g of ['g-tame-genin', 'g-te-kuru-iku-henka', 'g-te-kuru-iku']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: taking the old clothes down now gets a note and 山口さん, then only the two others', () => {
    const opts = choiceOf('gomi').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('今すぐ')
    expect(choiceOf('gomi_again').options).toHaveLength(2)
  })

  it('every accepted answer goes on', () => {
    for (const [id, next] of [['until_q', 'down'], ['why_q', 'why_ok']] as const) {
      const n = inputOf(id)
      expect(n.branches ?? []).toHaveLength(0)
      for (const a of n.accept) {
        const r = start(id)
        expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
        expect(nodeOf(r), a.raw).toBe(next)
      }
    }
  })

  it.each(['来週', '三十日まで', '日曜日まで', '二十パーセント'])('until_q rejects %s', (a) => {
    expect(start('until_q').submit(a)).toEqual({ correct: false })
  })

  it.each(['雨', 'だめだから', '晴れているから', '土曜日だから'])('why_q rejects %s', (a) => {
    expect(start('why_q').submit(a)).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(lineOf('news').text.raw).toContain('雨と風のため')
    expect(lineOf('leaflet').text.raw).toContain('三月三十一日（水）まで')
    expect(lineOf('leaflet').text.raw).toContain('特別な方法で洗うため')
    expect(lineOf('calendar').text.raw).toContain('リサイクルできなくなるため')
    expect(lineOf('calendar').text.raw).toContain('資源ゴミ（古紙・古着）　第１・第３水曜日')
    expect(lineOf('why_ok').text.raw).toContain('四月七日の水曜日')
    expect(lineOf('petals').text.raw).toContain('満開は来週')
    expect(lineOf('down').text.raw).toContain('四月四日')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day118-rain')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day118.yaml: rain 昼, cafe 夕方 (away), grandma 夜, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day118.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day118-rain', location: 'home', time: '昼' })
    expect(day.slots[1]).toEqual({ quest: 'day118-cafe', location: 'station', away: 'cafe', time: '夕方' })
    expect(day.slots[2]).toEqual({ quest: 'day118-grandma', location: 'home', time: '夜' })
    expect(day.slots[3]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
