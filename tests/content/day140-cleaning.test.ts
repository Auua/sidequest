// Scripted playthrough of the real day140-cleaning quest (content/quests/day140/cleaning.yaml) with QuestRunner.
// Day 140, 昼 at home (Sun 18 Apr, all profiles): 衣替え: the down coat's cleaner tag (typed: …ことがある), sweaters with
// 防虫剤, the エアコン filter, the windows (磨き上げる), the rug (shaking it over the rail is the slip; 佐藤さん), 佐藤さん's
// question (typed: done, or not yet → sato_wip), her knitted coasters (編み上げる; sato +1), the close (仕上げる).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day140/cleaning.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 140,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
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
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())

const play = (rug: number, pick: number, cover: string, done: string, after: 'sato_ok' | 'sato_wip', thanks: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'sorosoro', 'plan', 'coat', 'tag'])
  expect(r.submit(cover)).toEqual({ correct: true })
  walk(r, ['cover_ok', 'sweaters', 'case', 'aircon', 'aircon2', 'window', 'balcony', 'sato_hi'])
  r.choose(rug)
  if (rug === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['rug_slip'])
    expect(nodeOf(r)).toBe('rug_again')
    r.choose(pick)
  }
  walk(r, ['rug_ok'])
  expect(r.submit(done)).toEqual({ correct: true })
  walk(r, [after, 'sato_knit', 'sato_gift'])
  r.choose(thanks)
  walk(r, ['sato_tip', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day140-cleaning playthrough', () => {
  it.each([
    [0, 0, 'カビの原因になることがあります', 'はい、窓も磨き上げました', 'sato_ok', 0],
    [1, 0, '湿気がこもることがあります', '終わりました', 'sato_ok', 1],
    [2, 0, 'カビが生えることがある', 'まだです', 'sato_wip', 0],
    [2, 1, '色が変わることがあります', 'もう少しです', 'sato_wip', 1],
  ] as const)('rug %i/%i: 上げる taught, ことがある／ておく reviewed, sato +1, no flags', (rug, pick, cover, done, after, thanks) => {
    const r = play(rug, pick, cover, done, after, thanks)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ sato: 1 })
    for (const g of ['g-ageru-kansei', 'g-koto-ga-aru-mo', 'g-te-oku']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    for (const w of ['磨き上げる', '編み上げる', '仕上げる']) expect(r.state.taughtToday).toContain(`word:${w}`)
  })

  it('slip: shaking the rug over the rail gets a note and 佐藤さん, then only the two others', () => {
    const opts = choiceOf('rug').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('手すり')
    expect(lineOf('rug_slip').text.raw).toContain('山口さん')
    expect(choiceOf('rug_again').options).toHaveLength(2)
    expect(choiceOf('rug_again').options.every((o) => !o.etiquette)).toBe(true)
  })

  it('every accepted answer goes on; branch answers go to sato_wip', () => {
    for (const [id, next] of [['cover_q', 'cover_ok'], ['sato_q', 'sato_ok']] as const) {
      for (const a of inputOf(id).accept) {
        const r = start(id)
        expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
        expect(nodeOf(r), a.raw).toBe(next)
      }
    }
    expect(inputOf('cover_q').branches ?? []).toHaveLength(0)
    const branches = inputOf('sato_q').branches ?? []
    expect(branches).toHaveLength(1)
    for (const a of branches[0]?.accept ?? []) {
      const r = start('sato_q')
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe('sato_wip')
    }
  })

  it.each(['カビ', '汚れる', '破れる', '虫に食われる', 'わかりません'])('cover_q rejects %s', (a) => {
    expect(start('cover_q').submit(a)).toEqual({ correct: false })
  })

  it.each(['はい', 'はい、おかげさまで', 'いいえ'])('sato_q rejects %s', (a) => {
    expect(start('sato_q').submit(a)).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(lineOf('coat').text.raw).toContain('四月四日')
    expect(lineOf('tag').text.raw).toContain('原因になることがあります')
    expect(lineOf('sweaters').text.raw).toContain('虫に食われることがある')
    expect(lineOf('sweaters').text.raw).toContain('防虫剤を入れておきなさい')
    expect(lineOf('case').text.raw).toContain('押し入れの上の段')
    expect(lineOf('window').text.raw).toContain('磨き上げた')
    expect(lineOf('sato_knit').text.raw).toContain('編み上げた')
    expect(lineOf('sato_tip').text.raw).toContain('冷えることがある')
    expect(lineOf('close').text.raw).toContain('仕上げた')
    expect(lineOf('sorosoro').source).toBe('tatoeba:1175011')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day140-cleaning')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day140.yaml: cleaning 昼 first', () => {
    const day = parseDayYaml(readFileSync('content/days/day140.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day140-cleaning', location: 'home', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
