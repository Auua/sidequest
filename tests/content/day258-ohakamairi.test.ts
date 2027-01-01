// Scripted playthrough of the real day258-ohakamairi quest (content/quests/day258/ohakamairi.yaml) with QuestRunner.
// Day 258, 昼 at the お寺 near the 実家 (Sat 14 August; all profiles): the 墓参り for 父方のおじいちゃん with 健太さん's
// family; washing the stone, the flowers (prices up), blowing out the 線香 is the slip. Targets g-te-iru-keireki,
// g-te-goran on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day258/ohakamairi.yaml', 'utf8')
const TARGETS = ['g-te-goran', 'g-te-iru-keireki']
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 258,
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
  walk(r, ['open', 'kenta_hi', 'mama_flowers', 'chichi_wash'])
  expect(nodeOf(r)).toBe('c_wash')
  r.choose(a)
  walk(r, ['n_wash', 'obaa_goran', 'sakura_pour', 'obaa_hill', 'obaa_never', 'kenta_kata'])
  expect(nodeOf(r)).toBe('c_memory')
  r.choose(a)
  walk(r, ['kenta_reply', 'n_incense'])
  expect(nodeOf(r)).toBe('c_fire')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('fire_slip')
  }
  r.choose(a)
  walk(r, ['chichi_goran', 'n_hands', 'yota_report', 'mama_osonae', 'obaa_glad', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day258-ohakamairi playthrough', () => {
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
      'g-te-goran': ['obaa_goran', 'chichi_goran'],
      'g-te-iru-keireki': ['obaa_hill', 'obaa_never'],
    }
    const fm = all[0] as CompiledQuest
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'obaa_goran')).toContain('かけてごらん')
    expect(textOf(fm, 'chichi_goran')).toContain('あおいでごらん')
    expect(textOf(fm, 'obaa_hill')).toContain('何百回も登っている')
    expect(textOf(fm, 'obaa_never')).toContain('休んでいない')
  })

  it('family facts: 父方のおじいちゃん\'s grave, おばあちゃん says おじいさん, flower prices, 健太さん\'s variant', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'open')).toContain('父方のおじいちゃんのお墓')
    expect(textOf(fm, 'obaa_hill')).toContain('おじいさん')
    expect(textOf(fm, 'mama_flowers')).toContain('二割')
    expect(textOf(fm, 'kenta_kata')).toContain('{player}ちゃん')
    expect(textOf(all[3] as CompiledQuest, 'kenta_kata')).toContain('{player}くん')
  })

  it('slip: blowing out the 線香 gets a note, then only the two fine options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_fire').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('息を吹きかけて')
    expect(choiceOf(fm, 'fire_slip').options.map((o) => o.next)).toEqual(['chichi_goran', 'chichi_goran'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day258.yaml slot after the 田んぼ', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day258.yaml', 'utf8'))
    const quests = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(quests.indexOf('day258-ohakamairi')).toBeGreaterThan(quests.indexOf('day258-yota-research'))
    expect(day.slots).toContainEqual({ quest: 'day258-ohakamairi', location: 'away', away: 'bodaiji', time: '昼' })
  })
})
