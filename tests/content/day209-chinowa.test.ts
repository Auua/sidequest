// Scripted playthrough of the real day209-chinowa quest (content/quests/day209/chinowa.yaml) with QuestRunner.
// Day 209, 昼 (Sat 26 June, hot and humid; all profiles; away town-shrine): 茅の輪くぐり with 佐藤さん and 蓮くん. The
// board's figure-eight order (左・右・左, then through to the 本殿); typed: the second round (右). Pulling a stalk of 茅
// out for 蓮くん is the slip. The 人形: name and age, stroke the body, breathe on it three times. Targets g-gimonshi-temo,
// g-furi-wo-suru and g-koto-wa-ga on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day209/chinowa.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 209,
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
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const TARGETS = ['grammar:g-gimonshi-temo', 'grammar:g-furi-wo-suru', 'grammar:g-koto-wa-ga']

const play = (q: CompiledQuest, ren: number, answer: string, grass: number, again: number, help: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 's_heat', 'ren_know', 'n_furi', 'me_koto', 'board', 's_why', 'n_right'])
  r.choose(ren)
  walk(r, ['ren_oops', 'walk1'])
  expect(nodeOf(r)).toBe('ren_ask')
  expect(r.submit('左')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['walk2', 'ren_temo', 'n_grass'])
  r.choose(grass)
  if (grass === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['grass_slip'])
    expect(nodeOf(r)).toBe('grass_again')
    r.choose(again)
  }
  walk(r, ['s_hitogata', 'ren_scared', 'n_scared'])
  r.choose(help)
  walk(r, ['hitogata_do', 's_end', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day209-chinowa playthrough', () => {
  it.each([
    [0, '右', 0, 0, 0],
    [1, '次は右です', 1, 0, 1],
    [0, 'みぎまわり', 2, 0, 0],
    [1, '右に回ろう', 2, 1, 1],
  ])('ren %i, typed %s, grass %i/%i, help %i: all targets taught; no flags', (ren, answer, grass, again, help) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, ren, answer, grass, again, help)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the board gives the figure-eight order and the 人形 steps', () => {
    const board = textOf(mm, 'board')
    expect(board).toMatch(/左に回ります[\s\S]*右に回ります[\s\S]*左に回ります[\s\S]*本殿/)
    expect(board).toContain('茅を抜かないでください')
    expect(board).toContain('お名前と年齢')
    expect(board).toContain('息を三回')
  })

  it('the slip: pulling a stalk out; grass_again offers two other replies', () => {
    const opts = choiceOf(mm, 'c_grass').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('抜いて')
    expect(choiceOf(mm, 'grass_again').options).toHaveLength(2)
  })

  it('typed: the second round goes to the right', () => {
    const at = () => new QuestRunner({ ...mm, start: 'ren_ask' }, fresh())
    for (const ok of ['右', 'みぎ', '右です', '右に回る', '次は右', '今度は右', '右回り', '右って書いてある']) expect(at().submit(ok), ok).toEqual({ correct: true })
    for (const bad of ['左', '左に回る', 'まっすぐ', 'はい']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('蓮くん calls the player お姉ちゃん, or お兄ちゃん for male players', () => {
    for (const id of ['ren_ask', 'ren_scared']) {
      expect(textOf(fm, id)).toContain('お姉ちゃん')
      expect(textOf(ff, id)).toContain('お姉ちゃん')
      expect(textOf(mm, id)).toContain('お兄ちゃん')
    }
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-gimonshi-temo': ['s_heat', 'ren_temo'],
      'g-furi-wo-suru': ['n_furi', 'n_right', 'n_scared'],
      'g-koto-wa-ga': ['me_koto', 's_end'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = raw[id]
        if (!n || !('hints' in n)) throw new Error(id)
        expect(n.variants, id).toBeUndefined()
        expect(n.teach?.grammar, id).toContain(g)
        for (const q of [fm, ff, mm]) {
          const c = q.nodes[id]
          expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain(`grammar:${g}`)
        }
      }
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(mm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day209.yaml: the shrine slot is an away slot at 昼, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day209.yaml', 'utf8'))
    expect(day.slots).toContainEqual({ quest: 'day209-chinowa', location: 'station', away: 'town-shrine', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
