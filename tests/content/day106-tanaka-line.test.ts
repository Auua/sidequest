// Scripted playthrough of the real day106-tanaka-line quest (content/quests/day106/tanaka-line.yaml) with QuestRunner.
// Day 106, 夜 at home (Mon 15 Mar, all profiles; phone): 田中先輩 LINEs from 横浜 (有給 until 1 Apr); she knows 高橋さん
// from a training (typed: 知ってるんですか; どんな人 branches); 普通形の？; そうです（伝聞）; the slip "いなくても大丈夫".
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day106/tanaka-line.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 106,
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

const play = (reply: number, heard: string, know: string, detour: string[], react: number, plan: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['home', 't_hello', 'photo'])
  r.choose(reply)
  walk(r, ['t_rest'])
  expect(r.submit(heard)).toEqual({ correct: true })
  walk(r, ['t_today', 'think'])
  expect(r.submit(know)).toEqual({ correct: true })
  walk(r, [...detour, 't_know', 't_heard'])
  r.choose(react)
  walk(r, ['t_split', 't_plans'])
  r.choose(plan)
  walk(r, [plan === 0 ? 't_wedding' : 't_trip', 't_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day106-tanaka-line playthrough', () => {
  it('the view, 知ってるんですか, the wedding outfit: tanaka +1; の？ and そうです taught; no flags', () => {
    const r = play(0, 'はい、今朝の朝会で聞きました', '高橋さんのこと、知ってるんですか？', [], 0, 0)
    expect(r.state.relationships).toEqual({ tanaka: 1 })
    expect(r.state.flags).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-no-question')
    expect(r.state.taughtToday).toContain('grammar:g-sou-desu-denbun')
  })

  it('どんな人ですか takes the kind_first detour; the day trip', () => {
    const r = play(1, '部長から聞きました', '高橋さんはどんな人ですか', ['kind_first'], 1, 1)
    expect(r.state.relationships).toEqual({ tanaka: 1 })
  })

  it('slip: "fine without you" gets a note, then only the two kind replies', () => {
    expect(choiceOf('react').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('react')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['t_slip'])
    const again = choiceOf('react_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('いなくても'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('react_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('t_split')
    }
  })

  it('every accepted answer goes to its target', () => {
    for (const id of ['heard_q', 'know_q']) {
      const n = inputOf(id)
      const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
      for (const [answers, target] of groups) {
        for (const a of answers) {
          for (const typed of [a.raw, a.readingNorm]) {
            const r = start(id)
            expect(r.submit(typed), typed).toEqual({ correct: true })
            expect(nodeOf(r), typed).toBe(target)
          }
        }
      }
    }
  })

  it.each(['はい', 'いいえ', '聞いたよ'])('heard_q rejects %s', (a) => {
    expect(start('heard_q').submit(a)).toEqual({ correct: false })
  })

  it.each(['はい', '高橋さんです', '知ってるの？', '高橋さんのこと知ってる？'])('know_q rejects %s (casual to a senior, or no question)', (a) => {
    expect(start('know_q').submit(a)).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(lineOf('t_rest').text.raw).toContain('四月一日までは有給')
    expect(lineOf('t_rest').text.raw).toContain('もう聞いたの？')
    expect(lineOf('t_know').text.raw).toContain('研修で同じグループ')
    expect(lineOf('t_heard').text.raw).toContain('頼りになる人だそうよ')
    expect(lineOf('t_plans').text.raw).toContain('予定あるの？')
    expect(lineOf('t_split').text.raw).toContain('予約システムと大川商事は{player}さん')
    expect(quest.presentation).toBe('phone')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day106-tanaka-line')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
