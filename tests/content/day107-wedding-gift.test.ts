// Scripted playthrough of the real day107-wedding-gift quest (content/quests/day107/wedding-gift.yaml) with QuestRunner.
// Day 107, 夕方 at 駅前のデパート (Tue 16 Mar, all profiles): the ご祝儀袋 (slip: the 蝶結び), the typed amount (三万円),
// 母's call (割り切れる, 新札, といけないから／てはいけないから), the 中袋 instructions (typed: と書いてある), the ふくさ.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day107/wedding-gift.yaml', 'utf8')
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

const play = (pick: number, amount: string, read: string, fukusa: number, buy: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'shelf'])
  r.choose(pick)
  walk(r, ['staff_musubi', 'decided'])
  expect(r.submit(amount)).toEqual({ correct: true })
  walk(r, ['staff_kin', 'mama_call', 'mama_why', 'mama_shinsatsu', 'mama_write', 'howto'])
  expect(r.submit(read)).toEqual({ correct: true })
  walk(r, ['mama_ok', 'mama_fukusa'])
  r.choose(fukusa)
  walk(r, [...(fukusa === 1 ? ['fukusa_what'] : []), 'mama_bye', 'omote', 'staff_fukusa'])
  r.choose(buy)
  walk(r, ['staff_wrap', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day107-wedding-gift playthrough', () => {
  it('結び切り found, 三万円, と書いてある, the purple ふくさ; the targets taught; no flags', () => {
    const r = play(0, '三万円です', '表に金額、裏に住所と名前って書いてある', 0, 0)
    expect(r.state.flags).toEqual({})
    for (const g of ['g-te-wa-ikenai-kara', 'g-you-ni-kuyou', 'g-to-kaite-aru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('asking the staff, "what is a fukusa?", the red one', () => {
    play(1, '3万円の予定です', '金額と住所と名前を書くって書いてある', 1, 1)
  })

  it('slip: the 蝶結び gets a note, then only the two good ways', () => {
    expect(choiceOf('pick').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('pick')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['staff_cho'])
    const again = choiceOf('pick_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('リボン'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('pick_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('staff_musubi')
    }
  })

  it('every accepted answer goes to its target', () => {
    for (const id of ['amount_q', 'read_q']) {
      const n = inputOf(id)
      expect(n.branches ?? []).toHaveLength(0)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(n.next)
        }
      }
    }
  })

  it.each(['一万円です', '二万円です', '五万円です', 'はい', '三千円です'])('amount_q rejects %s', (a) => {
    expect(start('amount_q').submit(a)).toEqual({ correct: false })
  })

  it.each(['はい', 'うん', '金額と名前', '表に名前、裏に金額って書いてある'])('read_q rejects %s', (a) => {
    expect(start('read_q').submit(a)).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(lineOf('staff_musubi').text.raw).toContain('結び切り')
    expect(lineOf('decided').text.raw).toContain('いとこなら、三万円')
    expect(lineOf('mama_why').text.raw).toContain('割り切れる')
    expect(lineOf('mama_shinsatsu').text.raw).toContain('新札')
    expect(lineOf('mama_write').text.raw).toContain('あわてるといけないから')
    expect(lineOf('mama_write').text.raw).toContain('書き間違えてはいけないから')
    expect(lineOf('mama_fukusa').text.raw).toContain('汚れたりするといけないから')
    expect(lineOf('howto').text.raw).toContain('金参萬円')
    expect(lineOf('omote').text.raw).toContain('「寿」と書いてある')
    expect(lineOf('mama_ok').text.raw).toContain('書いてあるように')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day107-wedding-gift')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
