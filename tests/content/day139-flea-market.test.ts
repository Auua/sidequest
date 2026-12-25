// Scripted playthrough of the real day139-flea-market quest (content/quests/day139/flea-market.yaml).
// Day 139, 昼 at the 中央公園 flea market (Sat 17 Apr, all profiles): she meets 藤井さん (見るばかりで、何も買えていない),
// the blue glass 一輪挿し at an older woman's stall (孫は走り回るばかりで; typed price question, or asking to pick it up
// first), bargaining (a big cut is the slip), 藤井さん's two mugs. Targets g-kurai-da, g-bakari-de; review g-ikura-temo,
// g-mitai. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day139/flea-market.yaml', 'utf8')
let q: CompiledQuest
const fresh = (): StoryState => ({
  day: 139,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  q = await compileFixture(SRC, 'm-f')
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
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}

describe('day139-flea-market playthrough', () => {
  it.each([
    ['これはいくらですか', 0, 'paid_full'],
    ['これ、手に取ってもいいですか', 1, 'paid_less'],
    ['これをください', 2, 'paid_full'],
    ['おいくらですか', 2, 'paid_less'],
  ])('ask %s, haggle %i → %s → the end; all four grammar notes taught, no flags', (ask, haggle, paid) => {
    const r = new QuestRunner(q, fresh())
    walk(r, ['open', 'stalls', 'f_hi', 'f_why'])
    r.choose(haggle % 2)
    walk(r, ['stall', 'f_mitai', 'lady'])
    expect(nodeOf(r)).toBe('ask')
    expect(r.submit('きれいですね')).toEqual({ correct: false })
    expect(r.submit(ask)).toEqual({ correct: true })
    if (ask.includes('手に取って')) walk(r, ['touch'])
    walk(r, ['price'])
    r.choose(haggle)
    if (haggle === 2) {
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('haggle_again')
      r.choose(paid === 'paid_full' ? 0 : 1)
    }
    walk(r, [paid, 'f_mugs', 'wrap', 'f_thanks', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    for (const g of ['g-kurai-da', 'g-bakari-de', 'g-ikura-temo', 'g-mitai']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('targets: くらいだ twice, ばかりで～ない from 藤井さん and the stallholder', () => {
    expect(lineOf('open').text.raw).toContain('歩けないくらいだ')
    expect(lineOf('stalls').text.raw).toContain('びっくりするくらいだ')
    expect(lineOf('f_hi').text.raw).toContain('見るばかりで、まだ何も買えていない')
    expect(lineOf('lady').text.raw).toContain('走り回るばかりで、ちっとも手伝ってくれない')
    expect(lineOf('f_why').text.raw).toContain('いくら安くても')
    expect(lineOf('f_mitai').text.raw).toContain('水みたいな')
  })

  it('slip: asking for a big cut gets a note, then only the two fair ways', () => {
    const opts = choiceOf('haggle').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('百円')
    expect(choiceOf('haggle_again').options.map((o) => o.next)).toEqual(['paid_full', 'paid_less'])
  })

  it('canon: 一輪挿し 五百円 (or 四百円), 藤井さん buys two mugs for guests', () => {
    expect(lineOf('price').text.raw).toContain('五百円')
    expect(lineOf('paid_less').text.raw).toContain('四百円')
    expect(lineOf('f_mugs').text.raw).toContain('マグカップ、二つ')
  })

  it('all profiles, within the authoring limits', () => {
    expect(parseQuestYaml(SRC).profiles ?? ALL_PROFILES).toEqual(ALL_PROFILES)
    const nodes = Object.values(q.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day139.yaml: the park at noon, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day139.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day139-flea-market', location: 'station', away: 'park', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
