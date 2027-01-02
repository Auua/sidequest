// Scripted playthrough of the real day131-leave-early quest (content/quests/day131/leave-early.yaml) with QuestRunner.
// Day 131, 夕方 at the office (Fri 9 Apr, all profiles): she asks 部長 to leave at 五時半 for the 十九時 新幹線
// (させていただけないでしょうか review); only announcing the time is the slip; まで review; no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day131/leave-early.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 131,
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
const node = (id: string) => {
  const n = quest.nodes[id]
  if (!n) throw new Error(id)
  return n
}
const text = (id: string): string => {
  const n = node(id)
  return 'text' in n && n.text ? n.text.raw : ''
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

function play(how: number, ask: string, reason: number, handover: number, reply: number) {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'plan', 'wait'])
  r.choose(how)
  if (how === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['how_slip'])
    r.choose(0)
  }
  walk(r, ['bucho_turn'])
  expect(r.submit(ask)).toEqual({ correct: true })
  if (nodeOf(r) === 'ask_when') walk(r, ['ask_when', 'when_half'])
  walk(r, ['bucho_ok'])
  r.choose(reason)
  walk(r, ['bucho_reason'])
  r.choose(handover)
  walk(r, ['bucho_fine', 'suzuki', 'fujii'])
  r.choose(reply)
  walk(r, ['takahashi', 'half_five'])
  expect(r.submit('お先に失礼します')).toEqual({ correct: true })
  walk(r, ['all_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day131-leave-early playthrough', () => {
  it('the polite request with a time; both review points taught; no flags', () => {
    const r = play(0, '今日は五時半に帰らせていただけないでしょうか', 0, 0, 0)
    expect(r.state.flags).toEqual({})
    for (const g of ['g-sasete-moraemasen-ka', 'g-made-madeni']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('the other options, the slip and the no-time branch all reach the end', () => {
    play(1, '五時半に帰らせてもらえませんか', 1, 1, 1)
    play(2, '早めに帰らせていただけないでしょうか', 0, 1, 0)
  })

  it('slip: only announcing the time gets a note, then the two good openings', () => {
    const c = node('how_ask')
    if (c.type !== 'choice') throw new Error('how_ask')
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    const a = node('how_again')
    if (a.type !== 'choice') throw new Error('how_again')
    expect(a.options).toHaveLength(2)
    expect(a.options.some((o) => o.text.raw.includes('帰ります'))).toBe(false)
  })

  it('the request: a time goes to bucho_ok, no time asks when, a plain statement is rejected', () => {
    for (const a of ['五時半に帰らせていただけないでしょうか', '今日は五時半に帰ってもよろしいでしょうか', '申し訳ないんですが、今日は五時半に帰らせていただけないでしょうか']) {
      const r = start('ask')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('bucho_ok')
    }
    for (const a of ['早退させていただけないでしょうか', '少し早く帰らせてもらえませんか']) {
      const r = start('ask')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('ask_when')
    }
    for (const a of ['五時半に帰ります', '六時に帰らせていただけないでしょうか', 'はい', '帰らせてください']) expect(start('ask').submit(a), a).toEqual({ correct: false })
  })

  it('every accepted answer of both inputs is correct as written and in kana', () => {
    for (const id of ['ask', 'bye']) {
      const n = node(id)
      if (n.type !== 'input') throw new Error(id)
      for (const a of [...n.accept, ...(n.branches ?? []).flatMap((b) => b.accept)]) {
        for (const typed of [a.raw, a.readingNorm]) expect(start(id).submit(typed), typed).toEqual({ correct: true })
      }
    }
  })

  it('canon facts on the lines', () => {
    expect(text('plan')).toContain('新幹線は十九時')
    expect(text('plan')).toContain('五時半に帰らせていただけないでしょうか')
    expect(text('plan')).toContain('定時の六時')
    expect(text('wait')).toContain('終わるまで')
    expect(text('bucho_ok')).toContain('二月にも')
    expect(text('suzuki')).toContain('戻ってくるまで')
    expect(text('close')).toContain('新幹線が出るまで')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day131-leave-early')
    expect((await compileFixture(SRC, 'm-f')).nodes.plan).toMatchObject({ text: { raw: expect.stringContaining('スーツケースとスーツ') } })
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
