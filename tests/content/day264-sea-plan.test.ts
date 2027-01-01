// Scripted playthrough of the real day264-sea-plan quest (content/quests/day264/sea-plan.yaml). Day 264, 夕方 at the
// office (Fri 20 August; all profiles): the day before かもめ浜 (swimming ends Sunday); 藤井さん's fourth past paper
// (六十六点 last time); 中村さん's advice (浜に着いてからだけでなく、行きの電車の中でも; 顔だけでなく、首の後ろや足の甲
// にも); 部長: jellyfish after お盆, inside the flags, 無理をしないこと; 鈴木さん: 旗の外に出ないように言われました.
// Telling 藤井さん she could skip a week is the slip. f-m: with ハルト; others: with 藤井さん and 美和さん.
// Targets g-dake-de-naku, g-you-ni-iu. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day264/sea-plan.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 264,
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
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, fujii: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'nakamura_news'])
  expect(nodeOf(r)).toBe('c_news')
  r.choose(a)
  walk(r, ['nakamura_who', 'fujii_paper'])
  expect(nodeOf(r)).toBe('c_fujii')
  if (fujii === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['fujii_slip'])
    expect(nodeOf(r)).toBe('c_fujii_again')
    r.choose(a)
  } else r.choose(fujii)
  walk(r, ['suzuki_points', 'nakamura_water'])
  expect(nodeOf(r)).toBe('c_bring')
  r.choose(a)
  walk(r, ['nakamura_sun', 'nakamura_evening', 'bucho_come', 'suzuki_father'])
  expect(nodeOf(r)).toBe('c_bucho')
  r.choose(a)
  walk(r, ['bucho_work', 'takahashi_monday', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day264-sea-plan playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, 藤井さん %s: both targets taught, no flags', (a, fujii) => {
    for (const q of quests) {
      const r = play(q, a, fujii)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-dake-de-naku', 'g-you-ni-iu']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on the same nodes, with the same text, in every profile', () => {
    const where: Record<string, string[]> = {
      'g-dake-de-naku': ['nakamura_water', 'nakamura_sun', 'nakamura_evening'],
      'g-you-ni-iu': ['suzuki_father', 'bucho_work', 'close'],
    }
    const [fm] = quests as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of quests) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'nakamura_water')).toContain('浜に着いてからだけでなく、行きの電車の中でも')
    expect(textOf(fm, 'nakamura_sun')).toContain('顔だけでなく、首の後ろや足の甲にも')
    expect(textOf(fm, 'nakamura_evening')).toContain('泳ぐだけでなく')
    expect(textOf(fm, 'suzuki_father')).toContain('旗の外に出ないように言われました')
    expect(textOf(fm, 'bucho_work')).toContain('無理をしないように言っている')
    expect(textOf(fm, 'close')).toContain('無理をしないように言われた')
  })

  it('the facts: swimming till Sunday, 六十六点 and 七十点, jellyfish, 八時半 at the station', () => {
    const q = quests[0] as CompiledQuest
    expect(textOf(q, 'nakamura_news')).toContain('日曜日まで')
    expect(textOf(q, 'suzuki_points')).toContain('六十六点')
    expect(textOf(q, 'suzuki_points')).toContain('あと四点')
    expect(textOf(q, 'bucho_come')).toContain('クラゲ')
    expect(textOf(q, 'bucho_come')).toContain('旗の外では泳がないこと')
    expect(textOf(q, 'close')).toContain('八時半に駅')
  })

  it('f-m goes with ハルト and 藤井さん stays home; the others go with 藤井さん and 美和さん', () => {
    const [fm, ff, mf, mm] = quests as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    expect(textOf(fm, 'open')).toContain('ハルト')
    expect(textOf(fm, 'fujii_paper')).toContain('土曜日に前半、日曜日に後半')
    for (const q of [ff, mf, mm]) {
      expect(textOf(q, 'open')).toContain('藤井さんと美和さんと、三人で')
      expect(textOf(q, 'fujii_paper')).toContain('前半をやってから行きます')
      for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toContain('ハルト')
    }
  })

  it('slip: telling 藤井さん to skip a week gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_fujii').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_fujii_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles; unreviewed or ai-checked; authoring minimums; day264.yaml slot first', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles ?? ['f-m', 'f-f', 'm-f', 'm-m']).toHaveLength(4)
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day264.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day264-sea-plan', location: 'office', time: '夕方' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
