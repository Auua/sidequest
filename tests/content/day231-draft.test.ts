// Scripted playthrough of the real day231-draft quest (content/quests/day231/draft.yaml) with QuestRunner.
// Day 231, 昼 (Sun 18 July; all profiles): the 提案書 draft in written style from the 打ち合わせ memo; a rough amount and
// a start month is the slip; 佐藤さん on the balcony. Targets g-kedo and g-sou-desune on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day231/draft.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 231,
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

const TARGETS = ['grammar:g-kedo', 'grammar:g-sou-desune']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const toHalf = (q: CompiledQuest) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'memo', 'n_memo'])
  expect(nodeOf(r)).toBe('q_half')
  return r
}

const play = (q: CompiledQuest, rest: 0 | 1 | 'slip', a: 0 | 1, answer = '半分ぐらいです') => {
  const r = toHalf(q)
  expect(r.submit('三割です')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['kadai', 'notes', 'teian', 'n_teian'])
  expect(nodeOf(r)).toBe('c_rest')
  if (rest === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['n_slip'])
    expect(nodeOf(r)).toBe('c_rest_again')
    r.choose(a)
  } else r.choose(rest)
  walk(r, ['rest', 'n_break'])
  r.choose(a)
  walk(r, ['sato_hot', 'sato_work'])
  r.choose(a)
  walk(r, ['sato_care', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day231-draft playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('rest %s, choices %s: all targets taught; no flags', (rest, a) => {
    for (const q of quests) {
      const r = play(q, rest, a)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('typed: about half, in several forms; other amounts miss', () => {
    const q = quests[0]!
    for (const ok of ['半分', '半分ぐらい', '約半分です', '半数', '五割', 'お客様の半分ぐらいです', 'だいたい半分', '半分ぐらいだと言っていた']) {
      const r = toHalf(q)
      expect(r.submit(ok), ok).toEqual({ correct: true })
    }
    for (const bad of ['三割', '全部', 'ほとんど', '七割ぐらい', 'はい', '六十代']) expect(toHalf(q).submit(bad), bad).toEqual({ correct: false })
  })

  it('the draft: the 打ち合わせ results, written style, no dates or prices; costs left for 部長', () => {
    const q = quests[0]!
    const memo = textOf(q, 'memo')
    for (const s of ['七月十四日（水）二時', '電話の予約', '会員登録なし', '字を大きく', '六十代・七十代', '森課長']) expect(memo).toContain(s)
    expect(textOf(q, 'kadai')).toMatch(/^一　今の課題/)
    expect(textOf(q, 'kadai')).toContain('である。')
    expect(textOf(q, 'teian')).toMatch(/^二　ご提案の内容/)
    const rest = textOf(q, 'rest')
    expect(rest).toContain('三　スケジュール')
    expect(rest).toContain('四　費用')
    expect(rest).toContain('部長と相談のうえ')
    for (const id of ['kadai', 'teian', 'rest']) {
      expect(q.nodes[id]?.type === 'line' && q.nodes[id].style).toBe('document')
      expect(textOf(q, id)).not.toMatch(/円|[〇一二三四五六七八九十]+月から/)
    }
  })

  it('the slip: a rough amount and a start month; c_rest_again offers only the two safe options', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_rest').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('金額')
    const again = choiceOf(q, 'c_rest_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('金額')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-kedo': ['notes', 'sato_hot'],
      'g-sou-desune': ['sato_hot'],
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
    expect(textOf(quests[0]!, 'sato_hot')).toMatch(/^そうですね。/)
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

  it('day231.yaml: the draft slot is the first, at home at 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day231.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day231-draft', location: 'home', time: '昼' })
  })
})
