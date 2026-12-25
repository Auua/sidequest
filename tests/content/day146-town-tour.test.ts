// Scripted playthrough of the real day146-town-tour quest (content/quests/day146/town-tour.yaml) with QuestRunner.
// Day 146, 昼, 駅前の商店街 and the 自転車屋 (Sat 24 Apr, all profiles): the player shows 藤井さん the street (the 福引き
// tent, the パン屋, the 八百屋 next to it, the post office in front of it); 藤井さん buys a used クリーム色 bike; riding
// through the crowd is the slip; typed: where the post office is (八百屋の前). Targets g-douyatte-dono and g-ichi on
// all-profile nodes on every path. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day146/town-tour.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 146,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mm = await compileFixture(SRC, 'm-m')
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

const toInput = (q: CompiledQuest, advise: 0 | 1 | 2, push: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'f_how', 'p_route', 'poster', 'p_bakery', 'f_smell', 'p_yaoya', 'p_post', 'p_shop', 'st_hi', 'st_which', 'f_light', 'st_used', 'tags'])
  expect(nodeOf(r)).toBe('advise')
  r.choose(advise)
  walk(r, ['f_ride', 'st_ok', 'f_reg', 'st_reg', 'pay'])
  expect(nodeOf(r)).toBe('push')
  if (push === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['push_slip'])
    expect(nodeOf(r)).toBe('push_again')
    r.choose(0)
  } else r.choose(push)
  walk(r, ['f_push'])
  expect(nodeOf(r)).toBe('post_q')
  return r
}

describe('day146-town-tour playthrough', () => {
  it.each([
    [0, 0, '八百屋の前です'],
    [1, 1, '八百屋さんの向かい'],
    [2, 'slip', '八百屋の前にあります'],
  ] as const)('advise %s, push %s, answer %s: targets taught, no flags', (advise, push, answer) => {
    for (const q of [fm, mm]) {
      const r = toInput(q, advise, push)
      expect(r.submit('パン屋の隣です')).toEqual({ correct: false })
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, ['f_letter', 'fukubiki', 'f_bread', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      for (const g of ['g-douyatte-dono', 'g-ichi']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets on lines every profile sees; the scene shows the post office before asking', () => {
    for (const q of [fm, mm]) {
      expect(lineOf(q, 'f_how').text.raw).toContain('どうやって')
      expect(lineOf(q, 'st_which').text.raw).toContain('どの自転車')
      expect(lineOf(q, 'f_reg').text.raw).toContain('どうやって')
      expect(lineOf(q, 'p_yaoya').text.raw).toContain('パン屋の隣')
      expect(lineOf(q, 'p_post').text.raw).toContain('八百屋の前には、郵便局')
      expect(lineOf(q, 'st_reg').text.raw).toContain('サドルの下')
      expect(lineOf(q, 'p_shop').backdrop).toBe('bike-shop')
    }
  })

  it('slip: riding through the crowd gets a note, then only the two push options', () => {
    const opts = choiceOf(fm, 'push').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('乗って帰ったら')
    const again = choiceOf(fm, 'push_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('乗って帰ったら')
  })

  it('male players get the male ending on the route line', () => {
    expect(lineOf(fm, 'p_route').text.raw).toContain('奥にあるの。')
    expect(lineOf(mm, 'p_route').text.raw).toContain('奥にあるんだ。')
  })
})
