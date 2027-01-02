// Scripted playthrough of the real day209-haruto-hanabi quest (content/quests/day209/haruto-hanabi.yaml). Day 209, 夜 at
// home (Sat 26 June; f-m only, phone): ハルト invites her to the 花火大会 on Sat 24 July at the 河川敷, pretending it is
// nothing; 「行けたら行くね」 is the slip; 七時半, the top of the 土手; 浴衣 (flag hanabi_yukata = yes | no); partner +1.
// Repeats g-furi-wo-suru, g-koto-wa-ga and g-gimonshi-temo.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day209/haruto-hanabi.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 209,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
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
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const play = (day: 0 | 1, ans: 0 | 1 | 'slip', yukata: 0 | 1, bye: 0 | 1) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'h_hi'])
  r.choose(day)
  walk(r, ['h_day', 'h_casual', 'n_furi'])
  expect(nodeOf(r)).toBe('c_ans')
  if (ans === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_slip'])
    expect(nodeOf(r)).toBe('c_ans_again')
    r.choose(day)
  } else r.choose(ans)
  walk(r, ['h_relief', 'h_place', 'h_view', 'h_yukata'])
  r.choose(yukata)
  walk(r, [yukata === 0 ? 'h_yes' : 'h_no'])
  r.choose(bye)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day209-haruto-hanabi playthrough', () => {
  it.each([
    [0, 0, 0, 0, 'yes'],
    [1, 1, 1, 1, 'no'],
    [0, 'slip', 1, 0, 'no'],
    [1, 'slip', 0, 1, 'yes'],
  ] as const)('day %s, answer %s, yukata %s, bye %s: hanabi_yukata = %s; partner +1; targets repeated', (day, ans, yukata, bye, flag) => {
    const r = play(day, ans, yukata, bye)
    expect(r.state.flags).toEqual({ hanabi_yukata: flag })
    expect(r.state.relationships).toEqual({ partner: 1 })
    for (const g of ['g-furi-wo-suru', 'g-koto-wa-ga', 'g-gimonshi-temo']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('the slip: 行けたら行くね; c_ans_again offers two clear yeses', () => {
    const opts = choiceOf(quest, 'c_ans').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toBe('行けたら行くね。')
    expect(choiceOf(quest, 'c_ans_again').options).toHaveLength(2)
  })

  it('canon: Sat 24 July, the 河川敷 and the 土手, from 七時半', () => {
    expect(textOf(quest, 'h_casual')).toContain('来月の二十四日、土曜日、河川敷で花火大会')
    expect(textOf(quest, 'h_place')).toContain('七時半')
    expect(textOf(quest, 'h_place')).toContain('土手')
    expect(textOf(quest, 'close')).toContain('七月二十四日')
  })

  it('is f-m only, on the phone, and meets the authoring minimums', () => {
    const p = parseQuestYaml(SRC)
    expect(p.profiles).toEqual(['f-m'])
    expect(p.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day209.yaml: the slot is at home at 夜, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day209.yaml', 'utf8'))
    expect(day.slots).toContainEqual({ quest: 'day209-haruto-hanabi', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
