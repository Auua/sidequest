// Scripted playthrough of the real day198-miwa quest (content/quests/day198/miwa.yaml) with QuestRunner.
// Day 198, 夜 in the corridor (Tue 15 June; f-f, m-f, m-m): 美和さん, leaving 佐藤さん's with bottles for the 梅シロップ,
// talks about 父の日 for her late father: 肉じゃが before the 仏壇 on Sunday (私に作らせてください), her mother nearly
// cried (母を泣かせる), 焦がしてる場合じゃない. Saying ご愁傷様です is the slip. Repeats the day's three targets.
// No flags, no relationships.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day198/miwa.yaml', 'utf8')
const TARGETS = ['g-sasete-kudasai', 'g-jidoushi-shieki', 'g-baai-ja-nai']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 198,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = [await compileFixture(SRC, 'f-f'), await compileFixture(SRC, 'm-f'), await compileFixture(SRC, 'm-m')]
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
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

const play = (q: CompiledQuest, tell: 0 | 1, react: 0 | 1 | 'slip', idea: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_miwa', 'miwa_hi', 'miwa_bottles', 'miwa_ask'])
  r.choose(tell)
  walk(r, ['miwa_hat', 'miwa_father'])
  expect(nodeOf(r)).toBe('c_react')
  if (react === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_react_again')
    r.choose(tell)
  } else r.choose(react)
  walk(r, ['miwa_plan', 'miwa_sasete', 'miwa_mother'])
  r.choose(idea)
  walk(r, [idea === 0 ? 'miwa_star' : 'miwa_niku', 'miwa_baai', 'miwa_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day198-miwa playthrough', () => {
  it('is for the three profiles without ハルト', () => {
    expect(SRC).toMatch(/^profiles: \[f-f, m-f, m-m\]$/m)
  })

  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [0, 'slip', 1],
    [1, 'slip', 0],
  ] as const)('tell %s, react %s, idea %s: the three targets repeated, no flags', (tell, react, idea) => {
    for (const q of all) {
      const r = play(q, tell, react, idea)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on base nodes with the same text in every profile', () => {
    const [ff, , mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest]
    expect(textOf(ff, 'miwa_sasete')).toContain('私に作らせてください')
    expect(textOf(ff, 'miwa_mother')).toContain('母を泣かせる')
    expect(textOf(ff, 'miwa_baai')).toContain('場合じゃない')
    for (const id of ['miwa_sasete', 'miwa_mother', 'miwa_baai']) expect(textOf(ff, id)).toBe(textOf(mm, id))
  })

  it('slip: ご愁傷様です gets a note, then only the two real answers', () => {
    const ff = all[0] as CompiledQuest
    const opts = choiceOf(ff, 'c_react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(ff, 'c_react_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
