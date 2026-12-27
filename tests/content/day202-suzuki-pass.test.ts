// Scripted playthrough of the real day202-suzuki-pass quest (content/quests/day202/suzuki-pass.yaml) with QuestRunner.
// Day 202, 夕方 (Sat 19 June; all profiles; phone): 鈴木さん's LINE to the team group 「開発部」: he passed (八十四点, pass
// mark 七十点). 中村さん asks the score (typed); 高橋さん, 藤井さん and 部長 react; the player's message (slip: joking she
// thought he'd fail). Targets g-kiri (s_kiri) and g-teki (taka2) on nodes with no variant.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day202/suzuki-pass.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 202,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mm = await compileFixture(SRC, 'm-m')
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
const speakerOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'speaker' in n ? n.speaker : undefined
}

const play = (q: CompiledQuest, score: string, reply: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'group', 's_pass', 's_photo', 'taka', 'fujii'])
  expect(nodeOf(r)).toBe('naka_ask')
  expect(r.submit('七十点です')).toEqual({ correct: false })
  expect(r.submit(score)).toEqual({ correct: true })
  walk(r, ['s_score', 's_kiri', 'taka2', 'buchou'])
  r.choose(reply)
  if (reply === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['reply_slip', 'reply_naka'])
    expect(nodeOf(r)).toBe('reply_again')
    r.choose(0)
  }
  walk(r, ['s_thanks', 'fujii2', 'naka2', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day202-suzuki-pass playthrough', () => {
  it.each([
    ['八十四点です', 0],
    ['84点だって', 1],
    ['鈴木さんは八十四点だって', 2],
  ])('score %s, reply %i: g-kiri and g-teki taught; no flags', (score, reply) => {
    for (const q of [fm, mm]) {
      const r = play(q, score, reply)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-kiri', 'g-teki']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the slip: joking that he would fail; reply_again offers two apologetic congratulations', () => {
    const opts = choiceOf(mm, 'reply').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('落ちると思ってた')
    expect(choiceOf(mm, 'reply_again').options).toHaveLength(2)
    for (const o of choiceOf(mm, 'reply_again').options) expect(o.text.raw).toContain('ごめん')
  })

  it('typed: the score on the sheet; the pass mark, the mock score and a bare 合格 are wrong', () => {
    const at = () => new QuestRunner({ ...mm, start: 'naka_ask' }, fresh())
    for (const ok of ['八十四点', '84点', 'はちじゅうよんてん', '八十四点でした', '得点は八十四点です', '八十四点で合格だって']) expect(at().submit(ok), ok).toEqual({ correct: true })
    for (const bad of ['七十点', '七十二点', '合格です', '八十点', 'はい']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('voices: the team speaks in the group; no ハルト anywhere (all profiles)', () => {
    expect(speakerOf(mm, 's_pass')).toBe('suzuki')
    expect(speakerOf(mm, 'taka')).toBe('takahashi')
    expect(speakerOf(mm, 'buchou')).toBe('yamamoto')
    expect(speakerOf(mm, 'naka_ask')).toBe('nakamura')
    for (const n of Object.values(fm.nodes)) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.text?.raw ?? '').not.toContain('ハルト')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    for (const [g, id] of [['g-kiri', 's_kiri'], ['g-teki', 'taka2']] as const) {
      const n = raw[id]
      if (!n || !('hints' in n)) throw new Error(id)
      expect(n.variants, id).toBeUndefined()
      expect(n.teach?.grammar, id).toContain(g)
    }
  })

  it('is a phone quest for all profiles and meets the authoring minimums', () => {
    const q = parseQuestYaml(SRC)
    expect(q.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(q.presentation).toBe('phone')
    const nodes = Object.values(mm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day202.yaml: the LINE is the second slot, at home at 夕方', () => {
    const day = parseDayYaml(readFileSync('content/days/day202.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day202-suzuki-pass', location: 'home', time: '夕方' })
  })
})
