// Scripted playthrough of the real day216-kakigori quest (content/quests/day216/kakigori.yaml) with QuestRunner.
// Day 216, 夕方 (Sat 3 July; all profiles; away station-shops): the 商店街's かき氷 stand opens. The girl from the
// morning's 読み聞かせ and her grandmother; typed: the order (each flavour its own reply); eating while walking is
// the slip. Targets g-ga-suki and g-he-de-to (and g-futsuukei) on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day216/kakigori.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 216,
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
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const TARGETS = ['grammar:g-ga-suki', 'grammar:g-he-de-to', 'grammar:g-futsuukei']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, order: string, reply: string, eat: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'board', 'girl_hi', 'granny_hi'])
  r.choose(a)
  walk(r, ['girl_suki', 'granny_suki', 'granny_he'])
  expect(nodeOf(r)).toBe('q_order')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(order)).toEqual({ correct: true })
  walk(r, [reply, 'n_shave', 'staff_hand'])
  expect(nodeOf(r)).toBe('c_eat')
  if (eat === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['staff_slip'])
    expect(nodeOf(r)).toBe('c_eat_again')
    r.choose(a)
  } else r.choose(eat)
  walk(r, ['eat', 'girl_kiin', 'granny_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day216-kakigori playthrough', () => {
  it.each([
    [0, 'いちごをください', 'r_ichigo', 0],
    [1, 'メロンの大盛りでお願いします', 'r_melon', 1],
    [0, 'レモン、練乳がけで', 'r_lemon', 'slip'],
    [1, '宇治金時を一つ', 'r_uji', 'slip'],
    [0, '抹茶の大盛り', 'r_uji', 1],
  ] as const)('choices %s, order %s → %s, eat %s: all targets taught; no flags', (a, order, reply, eat) => {
    for (const q of quests) {
      const r = play(q, a, order, reply, eat)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('every flavour on the board can be ordered, with or without 大盛り／練乳', () => {
    const board = textOf(quests[0]!, 'board')
    for (const f of ['いちご', 'メロン', 'レモン', '宇治金時', '大盛り', '練乳']) expect(board).toContain(f)
    const at = () => new QuestRunner({ ...quests[0]!, start: 'q_order' }, fresh())
    const cases: [string, string][] = [
      ['いちご', 'r_ichigo'], ['イチゴをください', 'r_ichigo'], ['いちごの練乳がけをください', 'r_ichigo'], ['いちごを大盛りでお願いします', 'r_ichigo'],
      ['メロン', 'r_melon'], ['めろんください', 'r_melon'], ['メロンの練乳がけ', 'r_melon'],
      ['レモンにします', 'r_lemon'], ['レモンの大盛り', 'r_lemon'],
      ['宇治金時', 'r_uji'], ['うじきんときをください', 'r_uji'], ['抹茶をください', 'r_uji'], ['宇治金時の大盛りの練乳がけ', 'r_uji'],
    ]
    for (const [typed, next] of cases) {
      const r = at()
      expect(r.submit(typed), typed).toEqual({ correct: true })
      expect(nodeOf(r), typed).toBe(next)
    }
    for (const bad of ['はい', '三百五十円', 'ブルーハワイ', '大盛り', 'かき氷をください']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('the slip: eating while walking; c_eat_again offers the two benches', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_eat').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('歩く')
    expect(choiceOf(q, 'c_eat_again').options).toHaveLength(2)
  })

  it('the girl recognises the reader: お姉さん, or お兄さん for male players', () => {
    PROFILES.forEach((p, i) => expect(textOf(quests[i]!, 'girl_hi'), p).toContain(p.startsWith('m') ? 'お兄さん' : 'お姉さん'))
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-ga-suki': ['girl_suki', 'granny_suki'],
      'g-he-de-to': ['granny_he'],
      'g-futsuukei': ['girl_kiin'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = raw[id]
        if (!n || !('hints' in n)) throw new Error(id)
        expect(n.variants, id).toBeUndefined()
        expect(n.teach?.grammar, id).toContain(g)
        for (const q of quests) {
          const c = q.nodes[id]
          expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain(`grammar:${g}`)
        }
      }
  })

  it('is for all profiles, unreviewed or ai-checked, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...PROFILES])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day216.yaml: the かき氷 slot is the second, an away slot at 夕方', () => {
    const day = parseDayYaml(readFileSync('content/days/day216.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day216-kakigori', location: 'station', away: 'station-shops', time: '夕方' })
  })
})
