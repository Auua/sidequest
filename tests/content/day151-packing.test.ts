// Scripted playthrough of the real day151-packing quest (content/quests/day151/packing.yaml) with QuestRunner.
// Day 151, 昼 at home (Thu 29 Apr, 昭和の日, all profiles): packing for three days, the gifts (gw_temiyage, gw_obaachan_gift
// with fallbacks; f-m: ハルト brings his own), the bicycle in the 駐輪場, asking 佐藤さん to water the balcony flowers (an
// abrupt request is the slip). Targets g-ru-hitsuyou, g-nai-uchi-ni, g-hitsuyou-iru on all-profile lines with no variants,
// on every path. No flags set.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day151/packing.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (flags: Record<string, string>): StoryState => ({
  day: 151,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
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
const choose = (r: QuestRunner, id: string, i: number) => {
  expect(nodeOf(r)).toBe(id)
  r.choose(i)
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}

const play = (q: CompiledQuest, flags: Record<string, string>, umbrella: 0 | 1, ask: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh(flags))
  walk(r, ['open', 'suitcase', 'mama_line', 'no_towel', 'need', 'umbrella_q'])
  choose(r, 'umbrella', umbrella)
  walk(r, ['memo', flags.gw_temiyage === 'sake' ? 'tm_sake' : 'tm_sweets', flags.gw_obaachan_gift === 'yunomi' ? 'ob_yunomi' : 'ob_yokan', 'bike', 'bike_lock', 'sato_door'])
  if (ask === 'slip') {
    choose(r, 'ask', 2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['ask_slip'])
    choose(r, 'ask_again', umbrella)
  } else choose(r, 'ask', ask)
  walk(r, ['sato_ok', 'sato_key', 'miwa_add', 'sato_omiyage', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

const TARGETS = ['g-ru-hitsuyou', 'g-nai-uchi-ni', 'g-hitsuyou-iru']

describe('day151-packing playthrough', () => {
  it.each([
    [{ gw_temiyage: 'sake', gw_obaachan_gift: 'yunomi' }, 0, 0],
    [{ gw_temiyage: 'sweets', gw_obaachan_gift: 'yokan' }, 1, 1],
    [{}, 0, 'slip'],
    [{ gw_temiyage: 'sake', gw_obaachan_gift: 'yokan' }, 1, 'slip'],
  ] as const)('flags %o, umbrella %s, ask %s: every target taught, flags unchanged', (flags, umbrella, ask) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, { ...flags }, umbrella, ask)
      expect(r.state.flags).toEqual({ ...flags })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees, outside variants', () => {
    const where: Record<string, [string, string][]> = {
      'g-ru-hitsuyou': [['mama_line', '持ってくる必要はない'], ['no_towel', '持っていく必要はない'], ['need', '持っていく必要がある'], ['bike', 'かける必要がある'], ['sato_key', '預ける必要はない']],
      'g-nai-uchi-ni': [['memo', '忘れないうちに'], ['sato_ok', '暑くならないうちに'], ['close', '日が暮れないうちに']],
      'g-hitsuyou-iru': [['no_towel', 'ドライヤーも要らない'], ['need', '薬も要る'], ['umbrella_q', '傘は要るかな'], ['sato_ok', '何か要る物']],
    }
    const src = parseQuestYaml(SRC)
    for (const [g, list] of Object.entries(where)) {
      for (const [id, phrase] of list) {
        for (const q of [fm, ff, mm]) {
          expect(lineOf(q, id).text.raw, id).toContain(phrase)
          expect(lineOf(q, id).teachIds, id).toContain(`grammar:${g}`)
        }
        const node = src.nodes[id]
        expect(node && 'variants' in node ? node.variants : undefined, id).toBeUndefined()
      }
    }
  })

  it('gifts: f-m — ハルト brings the 手土産; others pack it themselves', () => {
    for (const id of ['tm_sake', 'tm_sweets']) {
      expect(lineOf(fm, id).text.raw).toContain('ハルトが自分で持ってくる')
      for (const q of [ff, mm]) expect(lineOf(q, id).text.raw).not.toContain('ハルト')
    }
    expect(lineOf(ff, 'tm_sake').text.raw).toContain('川霧')
    expect(lineOf(ff, 'tm_sweets').text.raw).toContain('最中')
    expect(lineOf(ff, 'ob_yunomi').text.raw).toContain('湯のみ')
    expect(lineOf(ff, 'ob_yokan').text.raw).toContain('栗羊羹')
  })

  it('slip: an abrupt request gets a note, then only the two polite requests', () => {
    const opts = choiceOf(fm, 'ask').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('しておいてください')
    const again = choiceOf(fm, 'ask_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).toContain('実家に帰る')
  })

  it('meets the authoring minimums; the day slot comes first', () => {
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day151.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day151-packing', location: 'home', time: '昼' })
  })
})
