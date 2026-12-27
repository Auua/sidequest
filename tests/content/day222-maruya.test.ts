// Scripted playthrough of the real day222-maruya quest (content/quests/day222/maruya.yaml) with QuestRunner.
// Day 222, 夜 (Fri 9 July; all profiles; away izakaya): bonus night at まるや with 高橋さん and 鈴木さん, 七時〜十時.
// 鈴木さん's plan: a new helmet and some for his parents; belittling the helmet is the slip. Home at 十時四十分:
// 藤井さん's two pots and her note by the door. Targets g-zo, g-anmari-kara and g-kurai-da on nodes with no variant.
// No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day222/maruya.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 222,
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

const TARGETS = ['grammar:g-zo', 'grammar:g-anmari-kara', 'grammar:g-kurai-da']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, drink: 0 | 1 | 2, ask: 0 | 1, helmet: 0 | 1 | 'slip', own: 0 | 1, water: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'staff_seat', 'takahashi_first'])
  r.choose(drink)
  walk(r, ['suzuki_drink', 'kanpai', 'takahashi_red'])
  r.choose(ask)
  walk(r, ['suzuki_helmet'])
  expect(nodeOf(r)).toBe('c_helmet')
  if (helmet === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['takahashi_slip'])
    expect(nodeOf(r)).toBe('c_helmet_again')
    r.choose(own)
  } else r.choose(helmet)
  walk(r, ['takahashi_helmet', 'suzuki_parents', 'suzuki_zo', 'takahashi_plan'])
  r.choose(own)
  walk(r, ['takahashi_kurai', 'n_bill', 'n_home', 'n_pots', 'note'])
  r.choose(water)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day222-maruya playthrough', () => {
  it.each([
    [0, 0, 0, 0, 0],
    [1, 1, 1, 1, 1],
    [2, 0, 'slip', 0, 1],
    [0, 1, 'slip', 1, 0],
  ] as const)('drink %s, ask %s, helmet %s, own %s, water %s: all targets taught; no flags', (drink, ask, helmet, own, water) => {
    for (const q of quests) {
      const r = play(q, drink, ask, helmet, own, water)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: belittling the helmet; c_helmet_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_helmet').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('大人なんて')
    const again = choiceOf(q, 'c_helmet_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const id of ['c_drink', 'c_ask', 'c_own', 'c_water']) for (const o of choiceOf(q, id).options) expect(o.etiquette, id).toBeUndefined()
  })

  it('controller rulings: three people, 七時〜十時, the first round on 高橋さん, the pots and the note by the door', () => {
    const q = quests[0]!
    expect(textOf(q, 'open')).toContain('夜七時')
    expect(textOf(q, 'staff_seat')).toContain('三名様')
    expect(textOf(q, 'takahashi_first')).toContain('最初の一杯は僕が持ちます')
    expect(textOf(q, 'takahashi_kurai')).toContain('十時')
    expect(textOf(q, 'suzuki_helmet')).toContain('ヘルメット')
    expect(textOf(q, 'suzuki_parents')).toContain('両親に送ろう')
    expect(textOf(q, 'note')).toBe('ミニトマトは朝たっぷり、バジルは土が乾いていたら。よろしくお願いします。藤井')
    expect(textOf(q, 'n_pots')).toContain('ミニトマトとバジル')
    expect(textOf(q, 'close')).toContain('ドアの横')
    for (const id of Object.keys(q.nodes)) expect(textOf(q, id), id).not.toContain('鍵')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-zo': ['takahashi_red', 'suzuki_zo'],
      'g-anmari-kara': ['suzuki_helmet', 'takahashi_plan'],
      'g-kurai-da': ['open', 'takahashi_kurai'],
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
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day222.yaml: the まるや slot is an away slot at 夜, after the office, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day222.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day222-maruya', location: 'station', away: 'izakaya', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
