// Scripted playthrough of the real day250-tanaka-line quest (content/quests/day250/tanaka-line.yaml). Day 250, 夜 at
// home (Fri 6 August; profiles f-f, m-f, m-m; phone): the player asks 田中先輩 for her 横浜 address to send a summer
// card; posted tomorrow it arrives Monday, after 立秋 (Sun 8): 残暑見舞いにするしかないね; 立秋の前に届けるためには;
// 晩夏, not 盛夏; her お盆 in 横浜 — calling it もったいない is the slip; the close: 暑中見舞いで出すためには、七月のうち
// に書くしかない. Repeats g-shika-nai, g-tame-ni-wa. tanaka +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day250/tanaka-line.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 250,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

beforeAll(async () => {
  for (const p of ['f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, obon: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open'])
  r.choose(a)
  walk(r, ['t_addr'])
  r.choose(a)
  walk(r, ['t_zansho', 't_saturday'])
  r.choose(a)
  walk(r, ['t_bankas', 't_obon'])
  expect(nodeOf(r)).toBe('c_obon')
  if (obon === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['t_slip'])
    expect(nodeOf(r)).toBe('c_obon_again')
    r.choose(a)
  } else r.choose(obon)
  walk(r, ['t_card'])
  r.choose(a)
  walk(r, ['t_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day250-tanaka-line playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, obon %s: tanaka +1, repeats taught, no flags', (a, obon) => {
    for (const q of quests) {
      const r = play(q, a, obon)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ tanaka: 1 })
      for (const g of ['g-tame-ni-wa', 'g-shika-nai']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('repeats sit on the same nodes, with the same text, in every profile', () => {
    const where: Record<string, string[]> = {
      'g-shika-nai': ['t_zansho', 'close'],
      'g-tame-ni-wa': ['t_saturday', 'close'],
    }
    const [ff] = quests as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of quests) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(ff, id))
        }
    expect(textOf(ff, 't_zansho')).toContain('残暑見舞いにするしかない')
    expect(textOf(ff, 't_saturday')).toContain('届けるためには')
    expect(textOf(ff, 'close')).toContain('出すためには、七月のうちに書くしかない')
  })

  it('the facts: 立秋 on Sunday, no Saturday delivery, 晩夏 not 盛夏, her お盆 in 横浜', () => {
    const q = quests[0] as CompiledQuest
    expect(textOf(q, 'c_question')).toContain('日曜日は、もう立秋')
    expect(textOf(q, 't_saturday')).toContain('土曜日は、ふつうの郵便は配達がない')
    expect(textOf(q, 't_bankas')).toContain('「晩夏」')
    expect(textOf(q, 't_obon')).toContain('横浜')
    expect(textOf(q, 't_obon')).toContain('中華街')
  })

  it('slip: calling her plan a waste gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_obon').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_obon_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('profiles f-f, m-f, m-m; phone; unreviewed or ai-checked; authoring minimums; day250.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-f', 'm-f', 'm-m'])
    expect(src.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day250.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day250-tanaka-line', location: 'home', time: '夜' })
    expect(day.slots[3]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
