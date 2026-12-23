// Scripted playthrough of the real day57-souvenirs-office quest (content/quests/day57/souvenirs-office.yaml) with
// QuestRunner. Day 57 morning at the office (all profiles): the 温泉まんじゅう from 雪野; 昨日帰ってきたばかりです
// (a plain 昨日です → when_plain); 田中先輩's teasing (f-m: a secret; others: a solo trip; 関係ないじゃないですか is the
// slip); 部長 asks about skiing (初めてでした) and calls the January 振り返り for after lunch.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day57/souvenirs-office.yaml', 'utf8')
let quest: CompiledQuest
let solo: CompiledQuest
const fresh = (): StoryState => ({
  day: 57,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  solo = await compileFixture(SRC, 'f-f')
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day57-souvenirs-office playthrough', () => {
  it('main path (f-m): 帰ってきたばかり, a secret, the まんじゅう round, 初めてでした, the 振り返り', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'tanaka_hi'])
    r.choose(0)
    expect(nodeOf(r)).toBe('when_q')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('昨日帰ってきたばかりです')).toEqual({ correct: true })
    walk(r, ['when_bakari', 'tease'])
    r.choose(0)
    walk(r, ['tanaka_ok'])
    r.choose(1)
    walk(r, ['tanaka_diet', 'soft', 'suzuki_in', 'suzuki_try', 'others', 'bucho_in'])
    r.choose(0)
    walk(r, ['bucho_ski'])
    expect(r.submit('はい、よくします')).toEqual({ correct: false })
    expect(r.submit('いえ、初めてでした')).toEqual({ correct: true })
    walk(r, ['bucho_bakari', 'bucho_retro', 'close'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(12)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(taught).toContain('grammar:g-ta-bakari')
    expect(r.state.flags).toEqual({})
  })

  it('a plain time (昨日です) branches to when_plain, which models 帰ってきたばかり', () => {
    const r = start('when_q')
    expect(r.submit('昨日の夜です')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('when_plain')
    expect(lineText(quest, 'when_plain')).toContain('帰ってきたばかり')
    walk(r, ['when_plain', 'tease'])
  })

  it('f-m: the tease hints at a partner and the replies deflect; 内緒 in tanaka_ok', () => {
    expect(lineText(quest, 'tease')).toContain('その顔は')
    const opts = choiceOf(quest, 'deflect').options.map((o) => o.text.raw)
    expect(opts[0]).toContain('内緒')
    expect(lineText(quest, 'tanaka_ok')).toContain('内緒')
  })

  it('other profiles: a solo trip, no partner wording', () => {
    expect(lineText(solo, 'tease')).not.toContain('その顔は')
    const opts = choiceOf(solo, 'deflect').options.map((o) => o.text.raw)
    expect(opts[0]).toContain('一人')
    expect(lineText(solo, 'tanaka_ok')).toContain('一人旅')
    for (const n of Object.values(solo.nodes)) if (n.type === 'line') expect(n.text.raw).not.toContain('ハルト')
  })

  it.each([['f-m'], ['f-f']])('slip (%s): 関係ないじゃないですか gets a note, then only the two others', (p) => {
    const q = p === 'f-m' ? quest : solo
    const r = start('deflect', q)
    expect(choiceOf(q, 'deflect').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('deflect_again')
    const again = choiceOf(q, 'deflect_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('関係'))).toBe(false)
    expect(again).toEqual(choiceOf(q, 'deflect').options.slice(0, 2).map((o) => o.text.raw))
    r.choose(0)
    expect(nodeOf(r)).toBe('tanaka_ok')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [['when_q', 'when_bakari'], ['ski_q', 'bucho_bakari']] as const) {
      for (const a of inputOf(id).accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['when_q', '昨日の夜、帰ってきたばかりなんです', 'when_bakari'],
    ['when_q', '帰ってきたばかりです', 'when_bakari'],
    ['when_q', '日曜日の夜に帰ってきました', 'when_plain'],
    ['ski_q', '今回が初めてです', 'bucho_bakari'],
    ['ski_q', 'まだ始めたばかりです', 'bucho_bakari'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['when_q', '明日です'],
    ['when_q', '先週です'],
    ['when_q', '昨日行ったばかりです'],
    ['ski_q', 'よくします'],
    ['ski_q', '二回目です'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile, meets the minimums, office 朝 slot first', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day57-souvenirs-office')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day57.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day57-souvenirs-office', location: 'office', time: '朝' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  }, 120000)
})
