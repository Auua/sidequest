// Scripted playthrough of the real day130-message-card quest (content/quests/day130/message-card.yaml) with QuestRunner.
// Day 130, 夜 at home (Thu 8 Apr, 花まつり, all profiles): her thirty-second message and the message card; のだろうか,
// たとえ～ても (targets), typed 〜ますように (review); reading it fast and いろいろ on the card are the slips.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day130/message-card.yaml', 'utf8')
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

const play = (cut: number, card: number, wish = 'お二人が、いつまでも幸せでありますように') => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'card_info', 'memo', 'resolve', 'draft_end', 'timer'])
  r.choose(cut)
  if (cut === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['cut_slip'])
    r.choose(0)
  }
  walk(r, ['timed', 'leftover', 'card_doc'])
  r.choose(card)
  if (card === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['card_slip'])
    r.choose(1)
  }
  expect(nodeOf(r)).toBe('wish_q')
  expect(r.submit(wish)).toEqual({ correct: true })
  walk(r, ['card_done', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day130-message-card playthrough', () => {
  it('both targets and the ますように review are taught; no flags', () => {
    const r = play(0, 0)
    expect(r.state.flags).toEqual({})
    for (const g of ['g-tatoe-temo', 'g-no-darou-ka', 'g-masu-you-ni']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('the other options and both slips reach the end', () => {
    play(1, 1, '末永くお幸せに')
    play(2, 2, '幸せになりますように')
  })

  it('slips: reading it fast and いろいろ get a note, then only the good options', () => {
    expect(choiceOf(quest, 'cut').options.filter((o) => o.etiquette).length).toBe(1)
    expect(choiceOf(quest, 'card_next').options.filter((o) => o.etiquette).length).toBe(1)
    const cutAgain = choiceOf(quest, 'cut_again').options
    expect(cutAgain).toHaveLength(2)
    expect(cutAgain.some((o) => o.text.raw.includes('早口'))).toBe(false)
    const cardAgain = choiceOf(quest, 'card_again').options
    expect(cardAgain).toHaveLength(2)
    expect(cardAgain.some((o) => o.text.raw.includes('いろいろ'))).toBe(false)
  })

  it('every accepted answer goes to card_done', () => {
    const n = inputOf('wish_q')
    expect(n.branches ?? []).toHaveLength(0)
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('wish_q')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('card_done')
      }
    }
  })

  it.each(['ありがとう', 'おめでとう', 'また会おうね', 'いろいろありがとう', '幸せ', 'はい'])('wish_q rejects %s', (a) => {
    expect(start('wish_q').submit(a)).toEqual({ correct: false })
  })

  it('target lines and canon facts', () => {
    expect(lineOf('memo').text.raw).toContain('三十秒で、気持ちは伝わるのだろうか')
    expect(lineOf('resolve').text.raw).toContain('たとえ短くても、心を込めて話そう')
    expect(lineOf('card_doc').text.raw).toContain('たとえ住む町が違っても、ずっと応援しています')
    expect(lineOf('close').text.raw).toContain('どんな顔で聞くのだろうか')
    expect(lineOf('draft_end').text.raw).toContain('今度、名古屋に遊びに行かせてね')
    expect(lineOf('draft_end').text.raw).toContain('お祝いの言葉とさせていただきます')
    expect(lineOf('open').text.raw).toContain('十九時の新幹線')
    for (const id of ['draft_end', 'card_doc']) expect(lineOf(id).text.raw).not.toMatch(/また|いろいろ|別れ|切れ|離れ|終わ/)
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day130-message-card')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
