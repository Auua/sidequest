// Scripted playthrough of the real day82-transfer quest (content/quests/day82/transfer.yaml) with QuestRunner.
// Day 82, 昼 at the office (story ruling 6): 部長 announces 田中先輩's transfer to the 横浜支社 from 1 April;
// 普通形という～, Vてもしょうがない, ことになる review. Reads no flags; sets none.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day82/transfer.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
const fresh = (): StoryState => ({
  day: 82,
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
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (id: string, q: CompiledQuest = fm) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (id: string, q: CompiledQuest = fm) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r), id).toBe(id)
    r.advance()
  }
}
const head = ['open', 'bucho_news', 'bucho_tanaka', 'hush', 'tanaka_bow', 'nakamura_rumour', 'frozen', 'suzuki_worry', 'tanaka_shouganai', 'bucho_calm']
const tail = (r: QuestRunner, talk: number, go: number) => {
  walk(r, ['t_thanks', 'nakamura_smile'])
  r.choose(talk)
  walk(r, ['suzuki_ok', 'tanaka_nod', 'mail', 'invite'])
  r.choose(go)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
}

describe('day82-transfer playthrough', () => {
  for (const [name, q] of [['f-m', () => fm], ['f-f', () => ff]] as const) {
    it(`${name}: every good path reaches the end with all targets taught and no flags`, () => {
      for (const react of [0, 1]) {
        const r = new QuestRunner(q(), fresh())
        walk(r, head)
        r.choose(react)
        tail(r, react, 1 - react)
        expect(r.state.flags).toEqual({})
        const taught = r.state.taughtToday
        expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
        expect(taught).toEqual(
          expect.arrayContaining(['word:異動', 'word:引き継ぎ', 'grammar:g-to-iu-naiyou', 'grammar:g-temo-shouganai', 'grammar:g-koto-ni-natte-iru']),
        )
      }
    })
  }

  it('slip: only asking why in front of everyone gets a note, then only the two good options', () => {
    const react = choiceOf('react')
    expect(react.options.filter((o) => o.etiquette).length).toBe(1)
    const slip = react.options.findIndex((o) => o.etiquette)
    expect(react.options[slip]?.text.raw).toContain('どうして横浜')
    const r = new QuestRunner(fm, fresh())
    walk(r, head)
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('react_again')
    expect(choiceOf('react_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['t_thanks', undefined],
      ['t_thanks', undefined],
    ])
    r.choose(0)
    tail(r, 0, 0)
  })

  it('the other choices are both fine', () => {
    for (const id of ['suzuki_talk', 'go']) expect(choiceOf(id).options.every((o) => !o.etiquette)).toBe(true)
    expect(choiceOf('suzuki_talk').options.map((o) => o.next)).toEqual(['suzuki_ok', 'suzuki_ok'])
    expect(choiceOf('go').options.map((o) => o.next)).toEqual(['close', 'close'])
  })

  it('the grammar lines show という, てもしょうがない and ことになった; 田中先輩 goes to 横浜 on 1 April', () => {
    expect(lineText('bucho_tanaka')).toContain('四月一日から横浜支社に異動することになった')
    expect(lineText('nakamura_rumour')).toContain('異動するという話')
    expect(lineText('mail')).toContain('異動するという知らせ')
    expect(lineText('tanaka_shouganai')).toContain('心配してもしょうがない')
    expect(lineText('bucho_calm')).toContain('悩んでもしょうがない')
    expect(lineText('nakamura_smile')).toContain('泣いてもしょうがない')
    expect(lineText('tanaka_bow')).toContain('私から希望を出していた')
    expect(lineText('invite')).toContain('ラーメン')
  })

  it('is compiled for every profile; the day 82 slot is office 昼 before the ramen', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day82-transfer')
    const n = Object.keys(fm.nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    for (const node of Object.values(fm.nodes))
      if (node.type === 'line' || node.type === 'choice' || node.type === 'input') expect(node.hints.ja.raw && node.hints.note.raw && node.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day82.yaml', 'utf8'))
    const slots = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(slots).toEqual(['day82-transfer', 'day82-ramen', 'review'])
    expect(day.slots[0]).toMatchObject({ location: 'office', time: '昼' })
  })
})
