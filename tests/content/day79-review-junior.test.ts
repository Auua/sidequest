// Scripted playthrough of the real day79-review-junior quest (content/quests/day79/review-junior.yaml) with QuestRunner.
// Day 79, 昼 at the office (Tue 16 Feb, all profiles): her review of 鈴木さん's プルリク: a log left on (出しっぱなし), a
// connection left open (開けっぱなし), the typed rewrite request, 田中先輩's 謝ってばかりいないで, 書き直す／見直す.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day79/review-junior.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 79,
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
const node = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (!n) throw new Error(id)
  return n
}
const text = (q: CompiledQuest, id: string): string => {
  const n = node(q, id)
  return 'text' in n && n.text ? n.text.raw : ''
}
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())

describe('day79-review-junior playthrough', () => {
  for (const [name, get] of [['f-m', () => fm], ['m-m', () => mm]] as const) {
    it(`${name}: the review, the rewrite and the approval`, () => {
      const r = new QuestRunner(get(), fresh())
      walk(r, ['open', 'suzuki_ask', 'pr', 'find1'])
      r.choose(0)
      walk(r, ['find2'])
      expect(r.submit('ログを消してください')).toEqual({ correct: false })
      expect(r.submit('鈴木さん、ここを書き直してもらえますか')).toEqual({ correct: true })
      walk(r, ['suzuki_sorry', 'tanaka_bakari', 'tanaka_story', 'suzuki_rewrite', 'later'])
      r.choose(1)
      walk(r, ['suzuki_thanks', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toEqual(
        expect.arrayContaining(['grammar:g-naosu', 'grammar:g-ppanashi', 'grammar:g-te-bakari-iru']),
      )
    })
  }

  it('comment: the blunt comment goes to comment_again with the two remaining; the others go on', () => {
    const c = node(fm, 'comment')
    if (c.type !== 'choice') throw new Error('comment')
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(fm, 'comment')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('comment_again')
    const a = node(fm, 'comment_again')
    if (a.type !== 'choice') throw new Error('comment_again')
    expect(a.options).toHaveLength(2)
    expect(a.options.some((o) => o.text.raw.includes('なぜ'))).toBe(false)
    for (const [id, i] of [['comment', 1], ['comment_again', 0], ['comment_again', 1]] as const) {
      const r2 = start(fm, id)
      r2.choose(i)
      expect(nodeOf(r2)).toBe('find2')
    }
    const r3 = start(fm, 'approve')
    r3.choose(0)
    expect(nodeOf(r3)).toBe('suzuki_thanks')
  })

  it('teaches 直す, っぱなし and てばかりいる', () => {
    expect(text(fm, 'open')).toContain('見直す')
    expect(text(fm, 'suzuki_ask')).toContain('書き直しました')
    expect(text(fm, 'suzuki_rewrite')).toContain('考え直して、書き直します')
    expect(text(fm, 'find1')).toContain('出しっぱなし')
    expect(text(fm, 'find2')).toContain('開けっぱなし')
    expect(text(fm, 'tanaka_bakari')).toContain('謝ってばかりいないで')
  })

  it('every accepted answer goes on (ask_q)', () => {
    const n = node(fm, 'ask_q')
    if (n.type !== 'input') throw new Error('ask_q')
    for (const a of n.accept) {
      const r = start(fm, 'ask_q')
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe('suzuki_sorry')
    }
  })

  it.each(['すみません', 'ログを消してください', '書き直します', 'なぜですか'])('ask_q rejects %s', (a) => {
    expect(start(fm, 'ask_q').submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', () => {
    const parsed = parseQuestYaml(SRC)
    expect(parsed.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })
})
