// Scripted playthrough of the real day213-sato quest (content/quests/day213/sato.yaml) with QuestRunner.
// Day 213, 夜 at home (Wed 30 June; all profiles): 佐藤さん fixes Sunday's 梅 jam (Sun 4 July, 三時, ３０６, 蓮くん may
// come); sugar not bought yet; leaving everything to her is the slip; bring a clean jar with a lid (it must be boiled).
// Targets g-kamoshiremasen (plus g-mou-mada, g-nakute-wa-naranai) on all-profile nodes with no variants. sato +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day213/sato.yaml', 'utf8')
const TARGETS = ['g-kamoshiremasen', 'g-mou-mada', 'g-nakute-wa-naranai']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 213,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const play = (q: CompiledQuest, day: 0 | 1, offer: 0 | 1 | 'slip', again: 0 | 1, jar: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'sato_hi', 'sato_day'])
  expect(nodeOf(r)).toBe('c_day')
  r.choose(day)
  walk(r, ['sato_ren', 'sato_late', 'sato_sugar', 'n_notyet', 'sato_plenty'])
  expect(nodeOf(r)).toBe('c_offer')
  if (offer === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_offer'])
    expect(nodeOf(r)).toBe('c_offer_again')
    r.choose(again)
  } else r.choose(offer)
  walk(r, ['sato_jar'])
  expect(nodeOf(r)).toBe('c_jar')
  r.choose(jar)
  walk(r, ['sato_frozen', 'sato_bye', 'techo', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day213-sato playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 1, 0, 1],
    [0, 'slip', 0, 1],
    [1, 'slip', 1, 0],
  ] as const)('day %s, offer %s, again %s, jar %s: sato +1, no flags, all targets', (day, offer, again, jar) => {
    for (const q of quests) {
      const r = play(q, day, offer, again, jar)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1 })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-kamoshiremasen': ['sato_ren', 'sato_late'],
      'g-mou-mada': ['sato_sugar', 'n_notyet'],
      'g-nakute-wa-naranai': ['sato_jar'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC.includes('variants:')).toBe(false)
  })

  it('Sunday is fixed: 4 July, 三時, ３０６, 佐藤さん and 蓮くん; 美和さん is not mentioned', () => {
    expect(SRC).toContain('手帳「七月四日（日曜日）　三時　３０６　佐藤さん・蓮くん　梅ジャム')
    expect(SRC.split('\nnodes:')[1]!.includes('美和')).toBe(false)
  })

  it('slip: leaving everything to 佐藤さん gets a note, then only the two offers', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_offer').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_offer_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('is reviewed or awaiting review', () => {
    expect(['unreviewed', 'ai-checked']).toContain(parseQuestYaml(SRC).review)
  })

  it('day213.yaml: sato is the home 夜 slot after the office, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day213.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day213-fujii-last', location: 'office', time: '夕方' })
    expect(day.slots[1]).toEqual({ quest: 'day213-sato', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
