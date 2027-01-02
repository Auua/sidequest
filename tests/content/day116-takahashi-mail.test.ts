// Scripted playthrough of the real day116-takahashi-mail quest (content/quests/day116/takahashi-mail.yaml) with QuestRunner.
// Day 116, 昼 at the office (Thu 25 Mar, all profiles): 高橋さん's self-introduction mail, the typed message to 中村さん,
// the reply for the team, the slip (a chummy greeting); 普通形ということを; たところに review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day116/takahashi-mail.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 116,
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

const play = (answer: string, greeting: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'mail_1', 'mail_2', 'think', 'buchou_reply', 'buchou_nakamura'])
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['nakamura_ok'])
  r.choose(greeting)
  walk(r, ['reply', 'buchou_check', 'send', 'takahashi_reply', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day116-takahashi-mail playthrough', () => {
  it('the hint answer and the first greeting; both grammar points taught; no flags', () => {
    const r = play('高橋さんが四月一日の朝九時に来るそうです', 0)
    expect(r.state.flags).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-to-iu-koto-wo')
    expect(r.state.taughtToday).toContain('grammar:g-ta-tokoro-ni')
  })

  it('ということです and the second greeting', () => {
    play('高橋さんは四月一日の朝九時に来るということです', 1)
  })

  it('slip: the chummy greeting gets a note and a reread, then only the two polite openings', () => {
    expect(choiceOf('greeting').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('greeting')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['greeting_slip'])
    const again = choiceOf('greeting_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('よろしくね'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('greeting_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('reply')
    }
  })

  it('every accepted answer goes on to nakamura_ok', () => {
    const n = inputOf('chat_q')
    expect(n.branches ?? []).toHaveLength(0)
    for (const a of n.accept) {
      const r = start('chat_q')
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe('nakamura_ok')
    }
  })

  it.each(['高橋さんは一日の九時に来るって', '中村さん、高橋さんが四月一日の朝九時に来るそうです', '高橋さんは四月一日の朝九時にいらっしゃるそうです'])('chat_q takes %s', (a) => {
    expect(start('chat_q').submit(a)).toEqual({ correct: true })
  })

  it.each(['高橋さんが四月一日に来ます', '高橋さんが来ます', '高橋さんが四月一日の朝十時に来ます', '高橋さんが四月二日の朝九時に来ます', 'はい'])('chat_q rejects %s', (a) => {
    expect(start('chat_q').submit(a)).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(lineOf('mail_1').text.raw).toContain('八年間、サーバーの管理を担当してまいりました')
    expect(lineOf('mail_2').text.raw).toContain('二か月で作ったということを伺って')
    expect(lineOf('mail_2').text.raw).toContain('朝九時に伺います')
    expect(lineOf('buchou_nakamura').text.raw).toContain('高橋さんが四月一日の朝九時に来るということを、中村さんにも伝えておいて')
    expect(lineOf('reply').text.raw).toContain('エレベーターを降りたところで')
    expect(lineOf('reply').text.raw).toContain('二月二十六日に納品')
    expect(lineOf('close').text.raw).toContain('九時：高橋さん（エレベーターの前で）')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day116-takahashi-mail')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
