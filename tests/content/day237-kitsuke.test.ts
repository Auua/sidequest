// Scripted playthrough of the real day237-kitsuke quest (content/quests/day237/kitsuke.yaml) with QuestRunner. Day 237,
// 夕方 at ３０６ (Sat 24 July; all profiles): 佐藤さん dresses the player at 五時 (美和さん too in f-f, m-f, m-m; male
// players dress themselves and she ties the 帯). Typed: the fourth thing to bring (ハンカチ; 忘れました branches to her
// lending one). Reads yukata_pattern for her praise at the mirror. Flatly denying it suits you is the slip.
// Targets g-de-ga-arimasu, g-yori-hou-ga, g-gimonshi-mo-nai on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day237/kitsuke.yaml', 'utf8')
const TARGETS = ['g-de-ga-arimasu', 'g-yori-hou-ga', 'g-gimonshi-mo-nai']
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 237,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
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

const PRAISE: Record<string, string> = { nadeshiko: 'p_nade', hanabi: 'p_hanabi', shima: 'p_shima', muji: 'p_muji' }

const play = (q: CompiledQuest, typed: string, lend: boolean, pattern: string | undefined, reply: 0 | 1 | 'slip', memory: 0 | 1, bye: 0 | 1) => {
  const r = new QuestRunner(q, fresh(pattern ? { yukata_pattern: pattern } : {}))
  walk(r, ['open', 'sato_hi', 'sato_news'])
  expect(nodeOf(r)).toBe('q_bring')
  expect(r.submit('タオルです')).toEqual({ correct: false })
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, [lend ? 'sato_lend' : 'sato_hankachi', 'dress', 'sato_obi', 'sato_back', pattern ? (PRAISE[pattern] as string) : 'p_plain'])
  expect(nodeOf(r)).toBe('c_reply')
  if (reply === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_reply_again')
    r.choose(memory)
  } else r.choose(reply)
  walk(r, ['sato_memory'])
  expect(nodeOf(r)).toBe('c_memory')
  r.choose(memory)
  walk(r, ['sato_geta'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(bye)
  walk(r, ['sato_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day237-kitsuke playthrough', () => {
  it.each([
    ['ハンカチです', false, 0, 0, 0],
    ['汗をふくハンカチも持ってきました', false, 1, 1, 1],
    ['すみません、ハンカチを忘れました', true, 'slip', 0, 1],
    ['忘れてしまいました', true, 'slip', 1, 0],
  ] as const)('typed %s (lend %s), reply %s: targets taught, sato +1, no flags set', (typed, lend, reply, memory, bye) => {
    const [fm, ff, mf, mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    for (const [q, pats] of [
      [fm, ['nadeshiko', 'hanabi', undefined]],
      [ff, ['nadeshiko', 'hanabi']],
      [mf, ['shima', 'muji', undefined]],
      [mm, ['shima', 'muji']],
    ] as const)
      for (const p of pats) {
        const r = play(q, typed, lend, p, reply, memory, bye)
        expect(r.state.flags).toEqual(p ? { yukata_pattern: p } : {})
        expect(r.state.relationships).toEqual({ sato: 1 })
        for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
      }
  })

  it('targets sit on nodes every profile sees', () => {
    const where: Record<string, string[]> = {
      'g-de-ga-arimasu': ['sato_news'],
      'g-yori-hou-ga': ['sato_obi'],
      'g-gimonshi-mo-nai': ['sato_back', 'sato_memory'],
    }
    const [fm, , mf] = all as [CompiledQuest, CompiledQuest, CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          if (id !== 'sato_obi') expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'sato_news')).toContain('河川敷で花火大会がある')
    expect(textOf(fm, 'sato_obi')).toContain('締めるより')
    expect(textOf(mf, 'sato_obi')).toContain('締めるほうが')
    expect(textOf(fm, 'sato_back')).toContain('どこも曲がっていない')
    expect(textOf(fm, 'sato_memory')).toContain('何も知らない')
  })

  it('美和さん is there in f-f, m-f, m-m only; male players dress themselves; f-m ends on ハルト', () => {
    const [fm, ff, mf, mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    for (const id of ['sato_hi', 'dress', 'c_reply', 'c_memory', 'close']) {
      expect(textOf(fm, id)).not.toContain('美和')
      for (const q of [ff, mf, mm]) expect(textOf(q, id)).toContain('美和')
    }
    expect(textOf(mf, 'dress')).toContain('自分で浴衣を着た')
    expect(textOf(mm, 'sato_obi')).toContain('男の人の帯')
    expect(textOf(fm, 'close')).toContain('ハルト')
    expect(textOf(ff, 'close')).toContain('藤井さん')
    for (const q of all) expect(textOf(q, 'close')).toContain('六時半に、駅の東口')
  })

  it('slip: a flat denial gets a note, then only thanks', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_reply').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('似合っていません')
    expect(choiceOf(fm, 'c_reply_again').options).toHaveLength(2)
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day237.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day237.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day237-kitsuke', location: 'home', time: '夕方' })
  })
})
