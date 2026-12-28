// Scripted playthrough of the real day233-intern quest (content/quests/day233/intern.yaml) with QuestRunner. Day 233,
// 朝 at the office (Tue 20 July; all profiles): 林さん's first day. Calling her 「はやしさん」 is the slip. 部長 introduces
// her at the 朝会; 藤井さん knows 台中 and bubble tea; typed: a "stand-up meeting" in Japanese — 朝会 (朝礼／ミーティング
// → b_chourei); the printer; 報連相 (知りません); 加油. Targets g-wa-go-de-nan, g-shitte-iru, g-te-kudasaimasen-ka on
// nodes every profile sees. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day233/intern.yaml', 'utf8')
const TARGETS: Record<string, string[]> = {
  'g-wa-go-de-nan': ['lin_q', 'fujii_kayou'],
  'g-shitte-iru': ['fujii_hello', 'lin_know', 'lin_hourensou'],
  'g-te-kudasaimasen-ka': ['lin_printer', 'lin_slow'],
}
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 233,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

const play = (q: CompiledQuest, greet: 0 | 1 | 'slip', again: 0 | 1, typed: string, chourei: boolean, hrs: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open'])
  expect(nodeOf(r)).toBe('c_greet')
  if (greet === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_name'])
    expect(nodeOf(r)).toBe('c_greet_again')
    r.choose(again)
  } else r.choose(greet)
  walk(r, ['lin_name', 'n_mentor', 'asakai_buchou', 'lin_intro', 'n_desk', 'fujii_hello', 'lin_know', 'lin_q'])
  expect(nodeOf(r)).toBe('q_word')
  for (const wrong of ['はい', '会議です', 'わかりません']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  if (chourei) walk(r, ['b_chourei'])
  walk(r, ['lin_memo', 'n_tour', 'lin_printer'])
  expect(nodeOf(r)).toBe('c_hourensou')
  r.choose(hrs)
  walk(r, ['lin_hourensou', 'n_explain', 'lin_slow', 'n_slow', 'fujii_kayou', 'lin_kayou', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day233-intern playthrough', () => {
  it.each([
    [0, 0, '朝会です', false, 0],
    [1, 0, '朝会と言います', false, 1],
    ['slip', 0, 'この会社では朝会と言います', false, 0],
    ['slip', 1, '朝礼です', true, 1],
    [0, 0, '朝のミーティングです', true, 0],
  ] as const)('greet %s (again %s), typed %s: every target taught, no flags', (greet, again, typed, chourei, hrs) => {
    for (const q of quests) {
      const r = play(q, greet, again, typed, chourei, hrs)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of Object.keys(TARGETS)) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, with the same text', () => {
    const fm = quests[0] as CompiledQuest
    for (const [g, ids] of Object.entries(TARGETS))
      for (const id of ids)
        for (const q of quests) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'lin_q')).toContain('は、日本語で何ですか')
    expect(textOf(fm, 'fujii_kayou')).toContain('は、中国語で何ですか')
    expect(textOf(fm, 'fujii_hello')).toContain('知っていますか')
    expect(textOf(fm, 'lin_know')).toContain('知っています')
    expect(textOf(fm, 'lin_hourensou')).toContain('いいえ、知りません')
    expect(textOf(fm, 'lin_printer')).toContain('教えてくださいませんか')
    expect(textOf(fm, 'lin_slow')).toContain('言ってくださいませんか')
  })

  it('林さん: from 台中, 台湾; read りん; mentor and seat as ruled; the draft in the afternoon', () => {
    const fm = quests[0] as CompiledQuest
    expect(textOf(fm, 'asakai_buchou')).toContain('台湾の台中出身')
    expect(textOf(fm, 'asakai_buchou')).toContain('指導係は{player}さん')
    expect(textOf(fm, 'asakai_buchou')).toContain('藤井さんの隣')
    expect(textOf(fm, 'lin_name')).toContain('「りん」と読みます')
    expect(textOf(fm, 'close')).toContain('提案書の下書き')
    const n = fm.nodes.lin_memo
    expect(n?.type === 'line' && n.text.tokens.some((t) => t.surface === '朝会')).toBe(true)
  })

  it('slip: the Japanese reading of her name gets a note, then only polite greetings', () => {
    const fm = quests[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_greet').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('はやしさん')
    const again = choiceOf(fm, 'c_greet_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('はやし')
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day233.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day233.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day233-intern', location: 'office', time: '朝' })
  })
})
