// Scripted playthrough of the real day167-shrine-fest quest (content/quests/day167/shrine-fest.yaml) with QuestRunner.
// Day 167, 昼 at 駅の近くの神社's 例大祭 (Sat 15 May; all profiles): 金魚すくい with 蓮くん, the typed たこ焼き order,
// the お神輿 at 十一時 (crossing in front of it is the slip). Targets g-tari-tari-henka, g-nanka-nante, g-ue-ni on
// all-profile lines with no variants; 蓮くん's two lines have a male-player variant (お兄ちゃん) and teach nothing.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day167/shrine-fest.yaml', 'utf8')
const TARGETS = ['g-tari-tari-henka', 'g-nanka-nante', 'g-ue-ni']
let fm: CompiledQuest
let ff: CompiledQuest
let mf: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 167,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
  mf = await compileFixture(SRC, 'm-f')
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const play = (q: CompiledQuest, a: 0 | 1, mikoshi: 0 | 1 | 'slip', order: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 's_greet', 'f_first', 's_count', 'ren_run', 'n_tari', 'kingyo', 'k_man', 'f_nante'])
  expect(nodeOf(r)).toBe('k_pick')
  r.choose(a)
  walk(r, ['s_nanka', 'scoop', 'n_nante', 'ren_got', 'tako_menu', 'tako_man'])
  expect(nodeOf(r)).toBe('tako_order')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('焼きそばをください')).toEqual({ correct: false })
  expect(r.submit(order)).toEqual({ correct: true })
  walk(r, ['tako_eat', 'drums'])
  expect(nodeOf(r)).toBe('mikoshi_pick')
  if (mikoshi === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['mikoshi_slip'])
    expect(nodeOf(r)).toBe('mikoshi_again')
    r.choose(a)
  } else r.choose(mikoshi)
  walk(r, ['mikoshi_go', 's_old', 'f_ue', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day167-shrine-fest playthrough', () => {
  it.each([
    [0, 0, '六個入りを一つください'],
    [1, 1, '十個入りで'],
    [0, 'slip', '六個のをください'],
    [1, 'slip', 'たこ焼き十個入りをお願いします'],
  ] as const)('choices %s, mikoshi %s, order %s: all three targets taught on every profile, no flags', (a, mikoshi, order) => {
    for (const q of [fm, ff, mf, mm]) {
      const r = play(q, a, mikoshi, order)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees, with no variants', () => {
    const where: Record<string, string[]> = {
      'g-tari-tari-henka': ['n_tari', 'kingyo', 'mikoshi_go'],
      'g-nanka-nante': ['f_nante', 's_nanka', 'n_nante'],
      'g-ue-ni': ['s_greet', 'tako_man', 'f_ue'],
    }
    const src = SRC.split('\n')
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of [fm, ff, mf, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        const start = src.findIndex((l) => l === `  ${id}:`)
        const block = src.slice(start + 1, src.findIndex((l, i) => i > start && /^ {2}\w+:$/.test(l)))
        expect(block.some((l) => l.includes('variants:')), id).toBe(false)
      }
  })

  it('蓮くん calls a female player お姉ちゃん and a male player お兄ちゃん; those lines teach nothing', () => {
    for (const id of ['ren_run', 'ren_got']) {
      for (const q of [fm, ff]) expect(lineOf(q, id).text.raw).toContain('お姉ちゃん')
      for (const q of [mf, mm]) expect(lineOf(q, id).text.raw).toContain('お兄ちゃん')
      expect(teachIds(fm, id)).toEqual([])
    }
  })

  it('the order can be typed in kana or with a digit, without listed こいり forms', () => {
    for (const order of ['ろっこいりください', 'じゅっこいりください', '6こいりください', '６こいり', '10こいりください']) play(fm, 0, 0, order)
  })

  it('slip: crossing in front of the お神輿 gets a note, then only the two safe options', () => {
    const opts = choiceOf(fm, 'mikoshi_pick').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'mikoshi_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('the お神輿 leaves at 十一時 (news 167)', () => {
    expect(lineOf(fm, 's_count').text.raw).toContain('十一時に神社を出て')
    expect(lineOf(fm, 'drums').text.raw).toContain('十一時')
  })
})
