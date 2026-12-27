// Scripted playthrough of the real day209-sento quest (content/quests/day209/sento.yaml) with QuestRunner.
// Day 209, 夕方 (Sat 26 June, hot; all profiles; town building sento): washing off the shrine visit's sweat. 大人
// 五百五十円; on one option the 番台 hears about the 茅の輪. Showering standing up is the slip. The regular (older woman;
// male players: the older man behind the blue のれん); the player stays in too long pretending to be fine. The milk per
// sento_milk (fruit → フルーツ牛乳; coffee or unset → コーヒー牛乳). Targets g-gimonshi-temo, g-koto-wa-ga, g-furi-wo-suru.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day209/sento.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 209,
  completedToday: [],
  taughtToday: [],
  flags,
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
const speakerOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'speaker' in n ? n.speaker : undefined
}

const TARGETS = ['grammar:g-gimonshi-temo', 'grammar:g-koto-wa-ga', 'grammar:g-furi-wo-suru']

const play = (q: CompiledQuest, pay: number, shower: number, again: number, talk: number, milk?: string) => {
  const r = new QuestRunner(q, fresh(milk ? { sento_milk: milk } : {}))
  walk(r, ['open', 'noren', 'bandai_hi'])
  r.choose(pay)
  if (pay === 1) walk(r, ['bandai_chinowa'])
  walk(r, ['wash'])
  r.choose(shower)
  if (shower === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['shower_slip'])
    expect(nodeOf(r)).toBe('shower_again')
    r.choose(again)
  }
  walk(r, ['bath', 'regular', 'regular_heat'])
  r.choose(talk)
  walk(r, ['regular_reply', 'dizzy', 'regular_nobose', 'out'])
  walk(r, [milk === 'fruit' ? 'milk_fruit' : 'milk_coffee', 'bandai_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day209-sento playthrough', () => {
  it.each([
    [0, 0, 0, 0, undefined],
    [1, 1, 0, 1, 'coffee'],
    [0, 2, 0, 1, 'fruit'],
    [1, 2, 1, 0, undefined],
  ])('pay %i, shower %i/%i, talk %i, milk %s: all targets taught; no flags set', (pay, shower, again, talk, milk) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, pay, shower, again, talk, milk)
      expect(r.state.flags).toEqual(milk ? { sento_milk: milk } : {})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('canon: 五百五十円, 百六十円, the red のれん (blue for male players)', () => {
    expect(textOf(mm, 'c_pay')).toContain('五百五十円')
    expect(textOf(mm, 'milk_coffee')).toContain('百六十円')
    expect(textOf(fm, 'noren')).toContain('赤いのれん')
    expect(textOf(ff, 'noren')).toContain('赤いのれん')
    expect(textOf(mm, 'noren')).toContain('青いのれん')
  })

  it('the slip: showering standing up; shower_again offers two apologies', () => {
    const opts = choiceOf(mm, 'c_shower').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('立ったまま')
    expect(choiceOf(mm, 'shower_again').options).toHaveLength(2)
  })

  it('the regular is the older woman, or the older man for male players', () => {
    for (const id of ['shower_slip', 'regular', 'regular_heat', 'regular_reply', 'regular_nobose']) {
      expect(speakerOf(fm, id), id).toBe('常連のおばあさん')
      expect(speakerOf(ff, id), id).toBe('常連のおばあさん')
      expect(speakerOf(mm, id), id).toBe('常連のおじいさん')
    }
  })

  it('targets: on nodes with no variant, or on the base and every variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const plain: Record<string, string[]> = {
      'g-gimonshi-temo': ['bandai_hi', 'milk_coffee', 'milk_fruit'],
      'g-furi-wo-suru': ['dizzy'],
    }
    for (const [g, ids] of Object.entries(plain))
      for (const id of ids) {
        const n = raw[id]
        if (!n || !('hints' in n)) throw new Error(id)
        expect(n.variants, id).toBeUndefined()
        expect(n.teach?.grammar, id).toContain(g)
      }
    for (const [id, g] of [['regular_heat', 'g-koto-wa-ga'], ['regular_nobose', 'g-furi-wo-suru']] as const) {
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

  it('day209.yaml: the sento slot at 夕方 follows the shrine and comes before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day209.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day209-sento')).toBe(ids.indexOf('day209-chinowa') + 1)
    expect(day.slots).toContainEqual({ quest: 'day209-sento', location: 'sento', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
