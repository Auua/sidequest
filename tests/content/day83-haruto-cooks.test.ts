// Scripted playthrough of the real day83-haruto-cooks quest (content/quests/day83/haruto-cooks.yaml) with QuestRunner.
// Day 83, 夕方 at home (Sat 20 Feb, f-m only): ハルト cooks his mother's 肉じゃが (牛肉, 糸こんにゃく); まるで and だけでなく;
// leaving the washing-up to him is the slip; typed: how it tastes (甘い branches to h_sweet); ハルト gives his mother her
// LINE contact (for day83-recipe-line).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day83/haruto-cooks.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 83,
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day83-haruto-cooks playthrough', () => {
  for (const [help, helpNode, answer, reply] of [
    [0, 'h_help', 'おいしい！ まるでお店の味みたい', 'h_proud'],
    [1, 'h_watch', 'ちょっと甘い', 'h_sweet'],
  ] as const) {
    it(`path via ${helpNode} and ${reply}: partner +1, まるで and だけでなく taught, no flags`, () => {
      const r = new QuestRunner(quest, fresh())
      walk(r, ['arrive', 'h_menu', 'h_beef'])
      r.choose(help)
      walk(r, [helpNode, 'cook', 'h_secret', 'simmer', 'h_done', 'taste'])
      expect(nodeOf(r)).toBe('h_how')
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, [reply, 'eat'])
      r.choose(0)
      walk(r, ['h_wash', 'wash_note', 'h_line'])
      r.choose(help)
      walk(r, ['h_line_ok', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ partner: 1 })
      expect(r.state.taughtToday).toContain('grammar:g-maru-de')
      expect(r.state.taughtToday).toContain('grammar:g-dake-de-naku')
    })
  }

  it('the second wash option leads on the same way', () => {
    const r = start('wash')
    r.choose(1)
    expect(nodeOf(r)).toBe('h_wash')
  })

  it('slip: leaving the washing-up to him gets a note, then only the two offers to help', () => {
    expect(choiceOf('wash').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('wash')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('wash_again')
    expect(choiceOf('wash_again').options).toHaveLength(2)
    for (const i of [0, 1]) {
      const s = start('wash_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('h_wash')
    }
  })

  it.each([
    'おいしい', 'すごくおいしい', 'うん、おいしい', 'まるでお店の味みたい', 'お店の味みたい', 'おみせのあじみたい', 'うまい', '最高',
    '本当においしい', '味がしみてる', 'ちゃんと出てる', 'お母さんの味がする', 'おいしいよ', 'プロみたい', '上手だね',
  ])('h_how accepts %s', (answer) => {
    const r = start('h_how')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('h_proud')
  })

  it.each(['甘い', 'ちょっと甘い', 'おいしいけど、少し甘め', '甘くておいしい'])('h_how branches %s to h_sweet', (answer) => {
    const r = start('h_how')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('h_sweet')
  })

  it.each(['まずい', 'しょっぱい', '辛い', 'いただきます', 'はい', 'ごちそうさま'])('h_how rejects %s', (answer) => {
    expect(start('h_how').submit(answer)).toEqual({ correct: false })
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    const n = inputOf('h_how')
    for (const [list, next] of [[n.accept, 'h_proud'], ...(n.branches ?? []).map((b) => [b.accept, b.next] as const)] as const) {
      for (const a of list) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start('h_how')
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it('the target lines and the set-up for tonight', () => {
    expect(lineOf('simmer').text.raw).toContain('まるで')
    expect(lineOf('taste').text.raw).toContain('まるでお店の味みたいだ')
    expect(lineOf('taste').text.raw).toContain('甘め')
    expect(lineOf('h_wash').text.raw).toContain('料理だけでなく、片付けまでが料理')
    expect(lineOf('wash_note').text.raw).toContain('料理だけでなく、洗い物も')
    expect(lineOf('h_beef').text.raw).toContain('牛肉')
    expect(lineOf('h_line').text.raw).toContain('LINE')
  })

  it('is f-m only and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day83.yaml: ハルト cooks in the evening slot at home', () => {
    const day = parseDayYaml(readFileSync('content/days/day83.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day83-haruto-cooks', location: 'home', time: '夕方' })
  })
})
