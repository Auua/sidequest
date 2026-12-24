// Scripted playthrough of the real day101-post-office quest (content/quests/day101/post-office.yaml) with QuestRunner.
// Day 101, 夕方 at 駅前の郵便局 (Wed 10 Mar, all profiles): her letter to おばあちゃん, the address (「おばあちゃんへ」 only
// is the slip), typed: what she wants, the reply card (hand it over, or post it herself → post_self), the contents;
// the clerk's ご〜いただく. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day101/post-office.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 101,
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day101-post-office playthrough', () => {
  it.each([
    ['一緒にお願いします', [], 0],
    ['自分でポストに入れます', ['post_self'], 1],
  ])('card: %s; no flags; ご〜いただく taught', (card, via, pick) => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'letter', 'desk'])
    r.choose(pick)
    walk(r, ['atena_done'])
    expect(nodeOf(r)).toBe('window_q')
    expect(r.submit('こんにちは')).toEqual({ correct: false })
    expect(r.submit('この封筒を送りたいんですが')).toEqual({ correct: true })
    walk(r, ['clerk_hagaki'])
    expect(nodeOf(r)).toBe('hagaki_q')
    expect(r.submit('大丈夫です')).toEqual({ correct: false })
    expect(r.submit(card)).toEqual({ correct: true })
    walk(r, via)
    expect(nodeOf(r)).toBe('clerk_contents')
    expect(r.submit('手紙です')).toEqual({ correct: false })
    expect(r.submit('写真と手紙です')).toEqual({ correct: true })
    walk(r, ['weigh', 'zaichu', 'check', 'pay', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-go-itadaku')
  })

  it('slip: 「おばあちゃんへ」 only gets a note, then only the two full-name options', () => {
    const opts = choiceOf('atena').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('おばあちゃんへ')
    const r = start('atena')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('atena_again')
    expect(choiceOf('atena_again').options).toHaveLength(2)
    for (const i of [0, 1]) {
      const s = start('atena_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('atena_done')
    }
  })

  it('canon: the stamped card, 三十八グラム for 百十円, arrives Fri 12th, 写真在中, the clerk asks to check', () => {
    expect(lineOf('arrive').text.raw).toContain('請求書は、お昼にちゃんと送れた')
    expect(lineOf('clerk_hagaki').text.raw).toContain('ご投函いただいても')
    expect(lineOf('weigh').text.raw).toContain('三十八グラム')
    expect(lineOf('weigh').text.raw).toContain('百十円')
    expect(lineOf('weigh').text.raw).toContain('十二日の金曜日')
    expect(lineOf('zaichu').text.raw).toContain('ご記入いただいて')
    expect(lineOf('check').text.raw).toContain('ご確認いただけますか')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day101-post-office')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
