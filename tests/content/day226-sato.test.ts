// Scripted playthrough of the real day226-sato quest (content/quests/day226/sato.yaml) with QuestRunner.
// Day 226, 夜 (Tue 13 July; all profiles): 佐藤さん's July お盆 — the 迎え火 with 美和さん, twenty お団子, incense at
// her husband's 仏壇; blowing out the incense is the slip. Targets g-wa-betsu-to-shite and g-ikutsu on nodes with no
// variant. No flags; sato +1 on going in.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day226/sato.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 226,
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
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const TARGETS = ['grammar:g-wa-betsu-to-shite', 'grammar:g-ikutsu']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, senko: 0 | 1 | 'slip', a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'sato_hi'])
  r.choose(a)
  walk(r, ['sato_july', 'miwa_smoke', 'sato_betsu', 'n_august'])
  r.choose(a)
  walk(r, ['sato_dango', 'miwa_ikutsu', 'sato_twenty', 'miwa_betsu', 'sato_invite'])
  r.choose(a)
  walk(r, ['n_butsudan', 'miwa_horse'])
  expect(nodeOf(r)).toBe('c_senko')
  if (senko === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['sato_slip'])
    expect(nodeOf(r)).toBe('c_senko_again')
    r.choose(a)
  } else {
    r.choose(senko)
    if (senko === 1) walk(r, ['miwa_show'])
  }
  walk(r, ['n_pray', 'sato_thanks'])
  r.choose(a)
  walk(r, ['sato_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day226-sato playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('incense %s, choices %s: all targets taught; no flags; sato +1', (senko, a) => {
    for (const q of quests) {
      const r = play(q, senko, a)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1 })
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('canon: a July お盆 (the husband\'s family way), the 仏壇 and his black bicycle; 美和 rolled the lumpy dumplings', () => {
    const q = quests[0]!
    expect(textOf(q, 'sato_july')).toContain('お盆は七月')
    expect(textOf(q, 'n_august')).toContain('八月')
    expect(textOf(q, 'n_butsudan')).toContain('仏壇')
    expect(textOf(q, 'n_butsudan')).toContain('黒い自転車')
    expect(textOf(q, 'sato_twenty')).toContain('二十')
    expect(textOf(q, 'miwa_betsu')).toContain('形は別として')
  })

  it('the slip: blowing out the incense; c_senko_again offers only thanks or an apology', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_senko').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('息')
    const again = choiceOf(q, 'c_senko_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('息')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-wa-betsu-to-shite': ['sato_betsu', 'miwa_betsu'],
      'g-ikutsu': ['miwa_ikutsu', 'sato_thanks'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = raw[id]
        if (!n || !('hints' in n)) throw new Error(id)
        expect(n.variants, id).toBeUndefined()
        expect(n.teach?.grammar, id).toContain(g)
        for (const q of quests) {
          const c = q.nodes[id]
          expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain(`grammar:${g}`)
        }
      }
  })

  it('is for all profiles, unreviewed or ai-checked, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...PROFILES])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day226.yaml: the sato slot is the second, at home at 夜, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day226.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day226-sato', location: 'home', time: '夜' })
    expect(day.slots[2]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
