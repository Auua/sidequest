// Scripted playthrough of the real day47-dondo quest (content/quests/day47/dondo.yaml) with QuestRunner.
// Day 47, どんど焼き at 駅の近くの神社 with 佐藤さん; お～になる review. Reads omikuji_kept; sets no flags; sato +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day47/dondo.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 47,
  completedToday: [],
  taughtToday: [],
  flags,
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
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day47-dondo playthrough', () => {
  it('good path (asks the helper, omikuji kept, accepts the mochi): sato +1, flags unchanged', () => {
    const r = new QuestRunner(quest, fresh({ omikuji_kept: true }))
    walk(r, ['arrive', 'fire', 'sato_hi'])
    r.choose(0)
    walk(r, ['sato_explain', 'sato_kannushi', 'staff'])
    expect(nodeOf(r)).toBe('put')
    r.choose(0)
    walk(r, ['staff_check', 'put_ok', 'kakizome', 'omikuji_line', 'mochi'])
    expect(nodeOf(r)).toBe('offer')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('ありがとうございます。いただきます')).toEqual({ correct: true })
    walk(r, ['roast', 'staff_warn', 'eat'])
    r.choose(1)
    walk(r, ['sato_year', 'walk', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ omikuji_kept: true })
    expect(r.state.relationships).toEqual({ sato: 1 })
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(20)
    expect(taught).toEqual(expect.arrayContaining(['word:どんど焼き', 'word:しめ飾り', 'word:無病息災', 'word:神主', 'word:書き初め', 'word:代わり', 'grammar:g-o-ni-naru']))
    expect(taught).not.toContain('word:遠慮')
  })

  it.each([[{ omikuji_kept: false }], [{}]] as const)('omikuji_kept %o skips the おみくじ line', (flags) => {
    const r = start('kakizome', { ...flags })
    r.advance()
    expect(nodeOf(r)).toBe('mochi')
  })

  it('slip: only putting it in as it is gets a note, then only the two good options', () => {
    const put = choiceOf('put')
    const slip = put.options.findIndex((o) => o.etiquette)
    expect(put.options[slip]?.text.raw).toContain('そのまま')
    expect(put.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('put')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('put_again')
    expect(choiceOf('put_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['staff_check', undefined],
      ['put_ok', undefined],
    ])
    const again = start('put_again')
    again.choose(1)
    expect(nodeOf(again)).toBe('put_ok')
  })

  it('a polite decline branches to offer_insist, then roast', () => {
    for (const a of ['大丈夫です', '結構です', '遠慮しておきます']) {
      const r = start('offer')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('offer_insist')
      r.advance()
      expect(nodeOf(r)).toBe('roast')
    }
  })

  it('the お～になる lines and the fire at 四時 (day 47 news)', () => {
    expect(lineText('sato_kannushi')).toContain('四時に、神主さんがおつけになった')
    expect(lineText('staff')).toContain('お持ちになった方')
    expect(lineText('staff_warn')).toContain('お焼きになる方')
  })

  it('the other choices are all fine', () => {
    for (const id of ['greet', 'taste']) for (const o of choiceOf(id).options) expect(o.etiquette, id).toBeUndefined()
    expect(choiceOf('greet').options.map((o) => o.next)).toEqual(['sato_explain', 'sato_explain'])
    expect(choiceOf('taste').options.map((o) => o.next)).toEqual(['sato_year', 'sato_year'])
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    const n = inputOf('offer')
    for (const [list, next] of [[n.accept, 'roast'], [n.branches?.[0]?.accept ?? [], 'offer_insist']] as const) {
      expect(list.length).toBeGreaterThan(0)
      for (const a of list) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start('offer')
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each(['はい', 'いいえ', 'ごちそうさまでした', 'おいしいです', 'ありがとう', 'いいです'])('offer rejects %s', (answer) => {
    expect(start('offer').submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its station → town-shrine slot on day 47, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day47-dondo')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day47.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day47-dondo')).toBe(ids.indexOf('day47-appraisal') + 1)
    expect(ids.indexOf('day47-dondo')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day47-dondo')).toMatchObject({ location: 'station', away: 'town-shrine', time: '夕方' })
  })
})
