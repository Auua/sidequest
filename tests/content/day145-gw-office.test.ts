// Scripted playthrough of the real day145-gw-office quest (content/quests/day145/gw-office.yaml) with QuestRunner.
// Day 145, 夕方 at the office (Fri 23 Apr, payday, all profiles): the team's Golden Week, 部長 on 五月病, 藤井さん's
// sleepless nights; brushing it off is the slip; 高橋さん's ramen invitation. Targets g-yoku-amari and g-totemo-amari on
// all-profile lines on every path; f-m variant for the player's GW line; male variants in the support choices. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day145/gw-office.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 145,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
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

const play = (q: CompiledQuest, gw: 0 | 1, support: 0 | 1 | 'slip', go: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'nakamura_gw', 'takahashi_gw', 'suzuki_gw', 'fujii_gw', 'nakamura_ask'])
  expect(nodeOf(r)).toBe('player_gw')
  r.choose(gw)
  walk(r, ['nakamura_reply', 'bucho_call', 'bucho_gogatsu', 'nakamura_yoku', 'bucho_advice', 'fujii_fine', 'bucho_talk'])
  expect(nodeOf(r)).toBe('support')
  if (support === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['support_slip'])
    expect(nodeOf(r)).toBe('support_again')
    r.choose(1)
  } else r.choose(support)
  walk(r, ['fujii_thanks', 'takahashi_ramen', 'suzuki_decline', 'nakamura_decline'])
  expect(nodeOf(r)).toBe('go')
  r.choose(go)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day145-gw-office playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [0, 'slip', 1],
    [1, 'slip', 0],
  ] as const)('gw %s, support %s, go %s: targets taught, no flags', (gw, support, go) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, gw, support, go)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-yoku-amari', 'g-totemo-amari']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees, outside variants', () => {
    for (const q of [fm, ff, mm]) {
      expect(lineOf(q, 'takahashi_gw').text.raw).toContain('だいたい')
      expect(lineOf(q, 'nakamura_yoku').text.raw).toContain('よく聞きます')
      expect(lineOf(q, 'bucho_advice').text.raw).toContain('よく寝て、よく食べる')
      expect(lineOf(q, 'bucho_advice').text.raw).toContain('あまり無理をしない')
      expect(lineOf(q, 'fujii_fine').text.raw).toContain('全然感じていません')
      expect(lineOf(q, 'fujii_gw').text.raw).toContain('とても楽しみ')
      expect(lineOf(q, 'suzuki_gw').text.raw).toContain('あまり遊べません')
    }
    const src = SRC.split('\n')
    for (const id of ['takahashi_gw', 'nakamura_yoku', 'bucho_advice', 'fujii_fine', 'fujii_gw', 'suzuki_gw', 'bucho_gogatsu']) {
      const start = src.findIndex((l) => l === `  ${id}:`)
      const block = src.slice(start + 1, src.findIndex((l, i) => i > start && /^ {2}\w+:$/.test(l)))
      expect(block.some((l) => l.includes('variants:')), id).toBe(false)
    }
  })

  it('slip: brushing it off gets a note, then only the two kind options', () => {
    const opts = choiceOf(fm, 'support').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('みんなそうだから')
    const again = choiceOf(fm, 'support_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('みんなそうだから')
  })

  it('f-m: the boyfriend comes home too; others not; male players say 僕', () => {
    expect(choiceOf(fm, 'player_gw').options[0]?.text.raw).toContain('彼も一緒に')
    expect(lineOf(fm, 'nakamura_reply').text.raw).toContain('紹介')
    for (const q of [ff, mm]) {
      expect(choiceOf(q, 'player_gw').options.map((o) => o.text.raw).join()).not.toContain('彼')
      expect(lineOf(q, 'nakamura_reply').text.raw).not.toContain('紹介')
    }
    expect(choiceOf(fm, 'support').options[1]?.text.raw).toContain('私')
    expect(choiceOf(mm, 'support').options[1]?.text.raw).toContain('僕')
    expect(choiceOf(mm, 'support_again').options[1]?.text.raw).toContain('僕')
  })
})
