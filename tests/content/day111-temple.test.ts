// Scripted playthrough of the real day111-temple quest (content/quests/day111/temple.yaml) with QuestRunner.
// Day 111, 昼 at 月見寺 (Sat 20 Mar; all profiles, f-m with ハルト): the 山門 and the 敷居 (slip), the 手水 (typed: 左手),
// the 常香炉, praying in the 本堂 (clapping is the slip), the 学業 お守り (typed; 向き), the walking paths (向き,
// やすい／にくい). Flag omamori_sakura.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day111/temple.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 111,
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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const slip = (r: QuestRunner, slipNode: string, again: string) => {
  expect(r.view().kind).toBe('feedback')
  r.advance()
  walk(r, [slipNode])
  expect(nodeOf(r)).toBe(again)
  r.choose(1)
}

const play = (q: CompiledQuest, gate: number, hondo: number, pick: number, course: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['arrive', 'sign'])
  r.choose(gate)
  if (gate === 2) slip(r, 'gate_slip', 'gate_again')
  walk(r, ['gate_ok', 'steps'])
  expect(nodeOf(r)).toBe('temizu_q')
  expect(r.submit('右手')).toEqual({ correct: false })
  expect(r.submit('左手から')).toEqual({ correct: true })
  walk(r, ['temizu_done', 'incense', 'lady'])
  r.choose(0)
  r.choose(hondo)
  if (hondo === 2) slip(r, 'hondo_slip', 'hondo_again')
  walk(r, ['pray', 'juyosho'])
  expect(nodeOf(r)).toBe('omamori_q')
  expect(r.submit('お守りをください')).toEqual({ correct: false })
  expect(r.submit('学業のお守りはありますか')).toEqual({ correct: true })
  walk(r, ['staff_muki'])
  r.choose(pick)
  walk(r, ['paid', 'course_sign'])
  r.choose(course)
  walk(r, [course === 0 ? 'course_a' : 'course_b', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day111-temple playthrough', () => {
  it.each([
    [0, 0, 0, 0, false],
    [2, 2, 1, 1, true],
    [1, 1, 1, 0, true],
  ])('gate %i, hondo %i, pick %i, course %i → omamori_sakura %s; 向き and やすい／にくい taught', (gate, hondo, pick, course, sakura) => {
    for (const q of [fm, mm]) {
      const r = play(q, gate, hondo, pick, course)
      expect(r.state.flags).toEqual({ omamori_sakura: sakura })
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-muki', 'g-yasui-nikui']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('two slips (the 敷居, clapping), each followed by only the two good options', () => {
    for (const [c, again, text] of [['gate', 'gate_again', '敷居の上に立つ'], ['hondo', 'hondo_again', '二回手をたたいて']] as const) {
      const opts = choiceOf(mm, c).options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain(text)
      expect(choiceOf(mm, again).options).toHaveLength(2)
    }
  })

  it('typed: the 手水 order and the charm accept natural answers only', () => {
    const at = (id: string) => new QuestRunner({ ...mm, start: id }, fresh())
    for (const ok of ['左手', '左手です', 'まず左手', '左手、右手、口']) expect(at('temizu_q').submit(ok), ok).toEqual({ correct: true })
    for (const bad of ['右手', '口', '両手', 'はい']) expect(at('temizu_q').submit(bad), bad).toEqual({ correct: false })
    for (const ok of ['学業のお守りをください', '学業のお守りを探しています', '学業です']) expect(at('omamori_q').submit(ok), ok).toEqual({ correct: true })
    for (const bad of ['健康のお守りをください', '合格のお守りはありますか', 'はい']) expect(at('omamori_q').submit(bad), bad).toEqual({ correct: false })
  })

  it('canon: 向き on the charm and the path board; f-m with ハルト, others alone', () => {
    expect(lineOf(mm, 'staff_muki').text.raw).toContain('小さいお子さん向き')
    expect(lineOf(mm, 'course_sign').text.raw).toContain('初心者向き')
    expect(lineOf(mm, 'gate_ok').text.raw).toContain('上りにくい')
    expect(lineOf(fm, 'juyosho').text.raw).toContain('縁結びは、もう要らないよな')
    for (const n of Object.values(mm.nodes)) if (n.type === 'line') expect(n.text.raw).not.toContain('ハルト')
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(mm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day111.yaml: the temple is the second slot, away at 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day111.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day111-temple', location: 'station', away: 'temple', time: '昼' })
  })
})
