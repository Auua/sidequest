// Scripted playthrough of the real day69-wrapping quest (content/quests/day69/wrapping.yaml) with QuestRunner.
// Day 69, 夕方 at the 雑貨屋 in 駅前の商店街 (ruling 9): boxes and ribbon for the chocolates; Nに／Adjく見える.
// Reads no flags; sets choco_ribbon = red | brown.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day69/wrapping.yaml', 'utf8')
let quest: CompiledQuest
let alone: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 69,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  alone = await compileFixture(SRC, 'f-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const everyAnswer = (id: string, next: string) => {
  const n = inputOf(id)
  for (const a of n.accept) {
    for (const typed of [a.raw, a.readingNorm]) {
      const r = start(id)
      expect(r.submit(typed), typed).toEqual({ correct: true })
      expect(nodeOf(r), typed).toBe(next)
    }
  }
  for (const b of n.branches ?? []) for (const a of b.accept) {
    const r = start(id)
    expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
    expect(nodeOf(r), a.raw).toBe(b.next)
  }
}

describe('day69-wrapping playthrough', () => {
  it('good path: asks first, the window box, お店のチョコに見えます, red ribbon; choco_ribbon = red', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'corner', 'clerk_hi'])
    r.choose(0)
    walk(r, ['clerk_glad'])
    r.choose(0)
    walk(r, ['clerk_sample', 'big', 'clerk_small', 'put'])
    expect(nodeOf(r)).toBe('look_q')
    expect(r.submit('小さく見えます')).toEqual({ correct: false })
    expect(r.submit('お店のチョコに見えます')).toEqual({ correct: true })
    walk(r, ['clerk_agree'])
    r.choose(0)
    walk(r, ['tie', 'boxes', 'pay', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ choco_ribbon: 'red' })
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
    expect(taught).toEqual(expect.arrayContaining(['word:見本', 'word:すき間', 'word:本命', 'grammar:g-ni-mieru']))
  })

  it('the brown ribbon sets choco_ribbon = brown', () => {
    expect(choiceOf('ribbon').options.map((o) => [o.next, o.effects?.flags])).toEqual([
      ['tie', { choco_ribbon: 'red' }],
      ['tie', { choco_ribbon: 'brown' }],
    ])
    const r = start('ribbon')
    r.choose(1)
    expect(r.state.flags).toEqual({ choco_ribbon: 'brown' })
  })

  it('both answers about 母 are fine', () => {
    expect(choiceOf('mama').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['clerk_glad', undefined],
      ['clerk_glad', undefined],
    ])
  })

  it('slip: only opening a box on the shelf gets a note, then only the two good options', () => {
    const size = choiceOf('size')
    const slip = size.options.findIndex((o) => o.etiquette)
    expect(size.options[slip]?.text.raw).toContain('棚の箱を一つ開けて')
    expect(size.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('size')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('size_again')
    expect(choiceOf('size_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['clerk_sample', undefined],
      ['clerk_sample', undefined],
    ])
  })

  it('a plain いいですね branches to look_echo, where the clerk says お店のチョコに見えます', () => {
    const r = start('look_q')
    expect(r.submit('いいですね')).toEqual({ correct: true })
    walk(r, ['look_echo'])
    expect(nodeOf(r)).toBe('ribbon')
  })

  it('the grammar lines show Nに見える, な-adjに見える and Adjく見える', () => {
    expect(lineText('big')).toContain('小さく見える')
    expect(lineText('look_echo')).toContain('お店のチョコに見えます')
    expect(lineText('clerk_agree')).toContain('おいしそうに見えます')
    expect(choiceOf('ribbon').text?.raw).toContain('かわいく見えます')
    expect(choiceOf('ribbon').text?.raw).toContain('大人っぽく見えます')
    expect(lineText('tie')).toContain('きれいに見える')
  })

  it('f-m: a third box for ハルト (八百二十五円); other profiles: two boxes (六百五円), no ハルト', () => {
    expect(lineText('boxes')).toContain('ハルトの本命用')
    expect(lineText('pay')).toContain('八百二十五円')
    expect(lineText('close')).toContain('ハルト')
    for (const id of ['boxes', 'pay', 'close']) expect(lineText(id, alone)).not.toContain('ハルト')
    expect(lineText('pay', alone)).toContain('六百五円')
  })

  it('every accepted answer of look_q, in kanji and in kana, goes on', () => everyAnswer('look_q', 'clerk_agree'))

  it.each(['はい', '見えます', '小さく見えます', 'チョコです'])('look_q rejects %s', (answer) => {
    expect(start('look_q').submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile; day 69 slot: station-shops 夕方', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day69-wrapping')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day69.yaml', 'utf8'))
    expect(day.slots[2]).toMatchObject({ quest: 'day69-wrapping', location: 'station', away: 'station-shops', time: '夕方' })
  })
})
