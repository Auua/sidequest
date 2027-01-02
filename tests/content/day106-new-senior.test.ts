// Scripted playthrough of the real day106-new-senior quest (content/quests/day106/new-senior.yaml) with QuestRunner.
// Day 106, 朝 at the office (Mon 15 Mar, all profiles): 部長 announces 高橋さん from the 大阪支社 on 1 April (によると／
// によれば; ことになる), the question to 部長 (slip: a hometown stereotype), 中村さん's typed "when does he start", 鈴木さん.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day106/new-senior.yaml', 'utf8')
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

const play = (ask: number, answer: string, reply: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'asakai', 'bucho_news', 'stir', 'bucho_who', 'bucho_why', 'bucho_role', 'worry'])
  r.choose(ask)
  walk(r, ['bucho_answer', 'bucho_end', 'after'])
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['nakamura_react', 'suzuki'])
  r.choose(reply)
  walk(r, ['suzuki_glad', 'nakamura_tanaka', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day106-new-senior playthrough', () => {
  it('asking about the booking system; によると and ことになる taught; no flags', () => {
    const r = play(0, '人事のメールによると、四月一日からだそうです', 0)
    expect(r.state.flags).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-ni-yoru-to')
    expect(r.state.taughtToday).toContain('grammar:g-koto-ni-natte-iru')
  })

  it('asking when they meet him; a plain date answer', () => {
    play(1, '四月一日からです', 1)
  })

  it('slip: the hometown stereotype gets a note, then only the two work questions', () => {
    expect(choiceOf('ask').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('ask')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['ask_slip'])
    const again = choiceOf('ask_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('大阪'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('ask_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('bucho_answer')
    }
  })

  it('every accepted answer goes on to nakamura_react', () => {
    const n = inputOf('nakamura_q')
    expect(n.branches ?? []).toHaveLength(0)
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('nakamura_q')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('nakamura_react')
      }
    }
  })

  it.each(['4月1日から', 'しがつついたちからです', '部長の話によれば、四月一日からだそうです'])('nakamura_q takes %s', (a) => {
    expect(start('nakamura_q').submit(a)).toEqual({ correct: true })
  })

  it.each(['はい', '来週から', '三月一日から', '大阪から', '四月二日から'])('nakamura_q rejects %s', (a) => {
    expect(start('nakamura_q').submit(a)).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(lineOf('bucho_news').text.raw).toContain('人事からのメールによると')
    expect(lineOf('bucho_news').text.raw).toContain('大阪支社の高橋さん')
    expect(lineOf('bucho_news').text.raw).toContain('四月一日')
    expect(lineOf('bucho_who').text.raw).toContain('田中さんの話によれば')
    expect(lineOf('bucho_why').text.raw).toContain('本人の希望')
    expect(lineOf('bucho_role').text.raw).toContain('サーバーの管理')
    expect(lineOf('bucho_answer').text.raw).toContain('{player}さんが中心')
    expect(lineOf('bucho_answer').text.raw).toContain('会うことになる')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day106-new-senior')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
