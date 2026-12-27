// C1: the review cards of day 1 carry the sense the scene means. Uses the real JMdict (npm run fetch-data);
// skipped when data/raw is missing.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { CompileResult } from '../../src/content/compiler'
import { srsItemFor } from '../../src/srs/items'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
let build: ContentBuild

beforeAll(async () => {
  if (hasData) build = await fullBuild()
}, 120000)

function card(questId: string, nodeId: string, word: string) {
  const set = build.quests.find((q) => q.src.id === questId)
  const r: CompileResult | undefined = set?.byProfile.get('f-m') ?? set?.byProfile.values().next().value
  const n = r?.quest.nodes[nodeId]
  if (!r || !n || !('text' in n) || !n.text) throw new Error(`no node ${questId}/${nodeId}`)
  return srsItemFor(`word:${word}`, { sentence: n.text, en: '', questId, dict: r.dict, grammar: {} })
}

// [quest, node, teach word, reading, meaning starts with]
const CASES: [string, string, string, string, string][] = [
  ['day1-super', 'veg', 'かご', 'かご', 'basket (shopping, etc.)'],
  ['day1-super', 'veg', 'ずつ', 'ずつ', 'apiece, each'],
  ['day1-cooking', 'serve', 'よそう', 'よそう', 'to serve, to dish up'],
  ['day1-cooking', 'hungry', '空く', 'すく', 'to be hungry'],
  ['day1-line', 'weekend', '空く', 'あく', 'to be vacant, to be available, to be free'],
  ['day1-morning', 'sato_net', 'ネット', 'ネット', 'net (e.g. hairnet'],
  ['day1-line', 'sleepy', 'おやすみ', 'おやすみ', 'good night'],
  ['day1-konbini', 'change_202', 'お返し', 'おかえし', 'change (in a cash transaction)'],
  ['day1-konbini', 'pay_798', '会計', 'かいけい', 'bill (at a restaurant), check'],
  ['day1-cooking', 'taste', '薄い', 'うすい', 'weak (taste, etc.)'],
  ['day1-cooking', 'taste_salty', 'すぎる', 'すぎる', 'to be excessive, to be too much'],
  ['day1-office', 'buchou_ack', '反映', 'はんえい', 'application (of an update'],
  ['day1-office', 'ryoukai', '承知', 'しょうち', 'acceptance, consent'],
  ['day1-line', 'day_q', 'おかえり', 'おかえり', 'welcome home'],
]

describe.skipIf(!hasData)('day 1 review cards (real JMdict)', () => {
  it.each(CASES)('%s/%s %s → %s, "%s…"', (q, node, word, reading, meaning) => {
    const c = card(q, node, word)
    expect(c?.reading).toBe(reading)
    expect(c?.meaning.startsWith(meaning)).toBe(true)
  })

  it('every day 1 teach word has a meaning', () => {
    const empty: string[] = []
    for (const set of build.quests) {
      for (const r of set.byProfile.values()) {
        for (const [id, n] of Object.entries(r.quest.nodes)) {
          if (!('teachIds' in n)) continue
          for (const t of n.teachIds) {
            if (!t.startsWith('word:')) continue
            const c = srsItemFor(t, { sentence: n.text ?? { raw: '', tokens: [] }, en: '', questId: set.src.id, dict: r.dict, grammar: {} })
            if (!c?.meaning) empty.push(`${set.src.id}/${id} ${t}`)
          }
        }
      }
    }
    expect(empty).toEqual([])
  })
})
