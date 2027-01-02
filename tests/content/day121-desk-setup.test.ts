// Scripted playthrough of the real day121-desk-setup quest (content/quests/day121/desk-setup.yaml) with QuestRunner.
// Day 121, 昼 at the office (Tue 30 Mar, all profiles): 藤井さん's desk with 鈴木さん (てほしい／ないでほしい, てある, ておく),
// the typed print-or-data question (branch), the welcome card; homework on the card is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day121/desk-setup.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 121,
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

const play = (reply: number, answer: string, data: boolean, card: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'buchou_name', 'buchou_mood'])
  r.choose(reply)
  walk(r, ['suzuki_last', 'desk', 'suzuki_pc', 'checklist'])
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, [...(data ? ['data_too'] : []), 'printed', 'nameplate'])
  r.choose(card)
  if (card === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['card_slip'])
    r.choose(1)
  }
  walk(r, ['card_done', 'nakamura_done', 'nakamura_hope', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day121-desk-setup playthrough', () => {
  it('print it; the target and reviews taught; no flags', () => {
    const r = play(0, '印刷しておいてください', false, 0)
    expect(r.state.flags).toEqual({})
    for (const g of ['g-te-hoshii', 'g-te-aru', 'g-te-oku']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('data or both go through data_too; the slip path reaches the end', () => {
    play(1, 'データで渡そう', true, 1)
    play(0, '両方お願いします', true, 2)
    play(1, '印刷しといて', false, 2)
  })

  it('slip: homework on the card gets a note, then only the two welcome messages', () => {
    expect(choiceOf('card').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('card')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('card_slip')
    r.advance()
    expect(nodeOf(r)).toBe('card_again')
    const again = choiceOf('card_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('読んでおいて'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('card_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('card_done')
    }
  })

  it('every accepted answer goes to its target', () => {
    const n = inputOf('print_q')
    expect(n.branches).toHaveLength(1)
    const cases: [typeof n.accept, string][] = [[n.accept, 'printed'], [n.branches?.[0]?.accept ?? [], 'data_too']]
    for (const [list, next] of cases) {
      expect(list.length).toBeGreaterThan(0)
      for (const a of list) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start('print_q')
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each(['お願いします', 'はい', 'うん', 'いいえ', 'わかりません', 'どちらでもいいです', 'メールで送ってください'])('print_q rejects %s', (a) => {
    expect(start('print_q').submit(a)).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(lineOf('buchou_name').text.raw).toContain('藤井葵さん')
    expect(lineOf('buchou_name').text.raw).toContain('横についてあげてほしい')
    expect(lineOf('buchou_mood').text.raw).toContain('作ってほしい')
    expect(lineOf('suzuki_last').text.raw).toContain('一人で悩まないでほしいんです')
    expect(lineOf('nakamura_hope').text.raw).toContain('させないでほしい')
    expect(lineOf('desk').text.raw).toContain('窓側の、鈴木さんの隣')
    expect(lineOf('suzuki_pc').text.raw).toContain('設定してあります')
    expect(lineOf('nameplate').text.raw).toContain('名札が置いてある')
    expect(lineOf('nakamura_done').text.raw).toContain('田中さんの席だった所')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day121-desk-setup')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
