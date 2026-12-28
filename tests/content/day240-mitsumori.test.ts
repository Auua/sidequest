// Scripted playthrough of the real day240-mitsumori quest (content/quests/day240/mitsumori.yaml) with QuestRunner.
// Day 240, 昼 (Tue 27 July; all profiles; office): the player writes the 見積書 (document, written style, only the
// ruling's numbers), 部長 approves it at 五時 and she mails 提案書 and 見積書 (PDF) to 松田さん. Sending before 部長 has
// seen it is the slip. Targets g-go-kango, g-gozaimasu, g-o-kudasai on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day240/mitsumori.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 240,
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

const TARGETS = ['grammar:g-go-kango', 'grammar:g-gozaimasu', 'grammar:g-o-kudasai']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, explain: 0 | 1, send: 0 | 1 | 'slip0' | 'slip1', check: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_written', 'mitsumori', 'fujii_look'])
  expect(nodeOf(r)).toBe('c_explain')
  r.choose(explain)
  walk(r, ['fujii_ok', 'n_four'])
  expect(nodeOf(r)).toBe('c_send')
  if (send === 'slip0' || send === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['takahashi_slip'])
    expect(nodeOf(r)).toBe('c_send_again')
    r.choose(send === 'slip0' ? 0 : 1)
  } else r.choose(send)
  walk(r, ['n_draft', 'n_five', 'buchou_ok', 'buchou_send'])
  expect(nodeOf(r)).toBe('c_check')
  r.choose(check)
  walk(r, ['mail', 'n_sent', 'buchou_wait', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day240-mitsumori playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [0, 'slip0', 1],
    [1, 'slip1', 0],
  ] as const)('explain %s, send %s, check %s: all targets taught; no flags', (explain, send, check) => {
    for (const q of quests) {
      const r = play(q, explain, send, check)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: sending before 部長 has seen it; c_send_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_send').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('先に送ってしまおう')
    const again = choiceOf(q, 'c_send_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const id of ['c_explain', 'c_check']) for (const o of choiceOf(q, id).options) expect(o.etiquette, id).toBeUndefined()
  })

  it('the 見積書 has the ruling figures and no other numbers; 部長 approves at 五時; sent at 五時半, three days early', () => {
    const q = quests[0]!
    const doc = textOf(q, 'mitsumori')
    expect(doc).toContain('開発費　二百八十万円（税別）')
    expect(doc).toContain('保守　月三万円（税別）')
    for (const s of ['九月　設計', '十月〜十一月　開発', '十二月　公開', '（予定）']) expect(doc).toContain(s)
    const allowed = new Set(['七', '二十七', '二百八十万', '三万', '九', '十', '十一', '十二'])
    for (const m of doc.match(/[一二三四五六七八九十百千万]+/g) ?? []) expect(allowed, m).toContain(m)
    expect(doc).not.toMatch(/[0-9０-９]/)
    expect(textOf(q, 'n_five')).toContain('五時')
    expect(textOf(q, 'n_sent')).toContain('五時半')
    expect(textOf(q, 'n_sent')).toContain('三日早い')
    const mail = textOf(q, 'mail')
    for (const s of ['松田様', '提案書と見積書', 'ご確認ください', 'ございましたら', '森課長']) expect(mail).toContain(s)
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-go-kango': ['mitsumori', 'fujii_ok', 'mail'],
      'g-gozaimasu': ['mitsumori', 'fujii_look', 'mail'],
      'g-o-kudasai': ['mitsumori', 'fujii_ok', 'mail'],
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

  it('day240.yaml: the office slot is at 昼, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day240.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day240-mitsumori', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
