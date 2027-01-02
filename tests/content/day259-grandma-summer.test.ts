// Scripted playthrough of the real day259-grandma-summer quest (content/quests/day259/grandma-summer.yaml) with
// QuestRunner. Day 259, 夜 on the 縁側 at the 実家 (Sun 15 August, 終戦の日; all profiles): おばあちゃん's few memories of
// 1945 (the cicadas, her mother's hand; 「あの夏ほど、静かな夏はなかったって」), pressing her for more is the slip, the
// family together. Targets g-hodo-wa-nai, g-tate on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day259/grandma-summer.yaml', 'utf8')
const TARGETS = ['g-hodo-wa-nai', 'g-tate']
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 259,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

beforeAll(async () => {
  all = [
    await compileFixture(SRC, 'f-m'),
    await compileFixture(SRC, 'f-f'),
    await compileFixture(SRC, 'm-f'),
    await compileFixture(SRC, 'm-m'),
  ]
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, slip: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mama_tate', 'obaa_noon'])
  expect(nodeOf(r)).toBe('c_ask')
  r.choose(a)
  walk(r, ['obaa_small', 'obaa_remember'])
  expect(nodeOf(r)).toBe('c_listen')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('listen_slip')
  }
  r.choose(a)
  walk(r, ['obaa_mother', 'obaa_hodo', 'obaa_next', 'n_quiet', 'obaa_corn', 'obaa_together'])
  expect(nodeOf(r)).toBe('c_again')
  r.choose(a)
  walk(r, ['obaa_circle', 'chichi_tomorrow', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day259-grandma-summer playthrough', () => {
  it.each([
    [0, false],
    [1, true],
    [0, true],
    [1, false],
  ] as const)('choice %s, slip %s: both targets taught, no flags', (a, slip) => {
    for (const q of all) {
      const r = play(q, a, slip)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, with the same text', () => {
    const where: Record<string, string[]> = {
      'g-hodo-wa-nai': ['obaa_hodo', 'obaa_together'],
      'g-tate': ['mama_tate', 'obaa_corn'],
    }
    const fm = all[0] as CompiledQuest
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'obaa_hodo')).toContain('あの夏ほど、静かな夏はなかったって')
    expect(textOf(fm, 'obaa_together')).toContain('ことほど、ありがたいことはない')
    expect(textOf(fm, 'mama_tate')).toContain('ゆでたて')
    expect(textOf(fm, 'obaa_corn')).toContain('とれたて')
  })

  it('終戦の日 stays personal: no numbers of the dead, no politics words', () => {
    const fm = all[0] as CompiledQuest
    const text = Object.keys(fm.nodes).map((id) => textOf(fm, id)).join('')
    for (const w of ['人が亡くな', '万人', '敵', '政府', '原爆', '天皇', '負け', '勝']) expect(text).not.toContain(w)
    expect(textOf(fm, 'obaa_small')).toContain('三つか四つ')
    expect(textOf(fm, 'obaa_remember')).toContain('母の手')
    expect(textOf(fm, 'chichi_tomorrow')).toContain('十五時二十分')
    expect(textOf(fm, 'chichi_tomorrow')).toContain('送り火')
  })

  it('slip: pressing for more gets a note, then only the two quiet options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_listen').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('怖いこと')
    expect(choiceOf(fm, 'listen_slip').options.map((o) => o.next)).toEqual(['obaa_mother', 'obaa_mother'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day259.yaml slot after the shopping', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day259.yaml', 'utf8'))
    const quests = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(quests).toEqual(['day259-shopping', 'day259-grandma-summer', 'review'])
    expect(day.slots[1]).toEqual({ quest: 'day259-grandma-summer', location: 'away', away: 'jikka', time: '夜' })
  })
})
