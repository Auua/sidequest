// Scripted playthrough of the real day33-akeome quest (content/quests/day33/akeome.yaml) with QuestRunner.
// Day 33 (元日) night at the 実家, f-m only: ハルト's New Year voice call (as promised on 大晦日). The greeting, the
// children's names with くん／ちゃん, her 吉 (his too: 俺も吉), 待ち人, omikuji_kept, 三日, and the 良いお年を slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day33/akeome.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 33,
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
const lineText = (id: string): string => {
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

describe('day33-akeome playthrough', () => {
  it('omikuji_kept unset: greeting, names, 吉, 待ち人, a warm goodbye', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['ring'])
    expect(nodeOf(r)).toBe('greet')
    expect(r.submit('もしもし')).toEqual({ correct: false })
    expect(r.submit('あけましておめでとう。今年もよろしく')).toEqual({ correct: true })
    walk(r, ['haruto_greet'])
    r.choose(0)
    expect(nodeOf(r)).toBe('haruto_day')
    r.choose(1)
    expect(nodeOf(r)).toBe('kids_q')
    expect(r.submit('陽太くん')).toEqual({ correct: false })
    expect(r.submit('陽太くんとさくらちゃん')).toEqual({ correct: true })
    walk(r, ['kids_reply'])
    r.choose(0)
    expect(nodeOf(r)).toBe('omikuji_q')
    expect(r.submit('大吉だった')).toEqual({ correct: false })
    expect(r.submit('吉だった')).toEqual({ correct: true })
    walk(r, ['haruto_omikuji'])
    r.choose(0)
    walk(r, ['machi_reply'])
    expect(nodeOf(r)).toBe('back')
    r.choose(0)
    walk(r, ['haruto_meet'])
    r.choose(0)
    walk(r, ['close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.relationships).toEqual({ partner: 2 })
    expect(r.state.flags).toEqual({})
    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(12)
    expect(words.length).toBeLessThanOrEqual(25)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-mo', 'grammar:g-chan-kun', 'grammar:g-to-kaite-aru']))
  })

  it('canon: he calls as promised on 大晦日, saw the sunrise with his 親父 near his 実家; 母 notices the call', () => {
    expect(lineText('ring')).toContain('明日、また連絡する')
    expect(lineText('haruto_omikuji')).toContain('親父')
    expect(lineText('haruto_omikuji')).toContain('実家')
    expect(lineText('haruto_omikuji')).toContain('俺も吉')
    expect(lineText('close')).toContain('母がこっちを見て')
  })

  it('omikuji_kept true shows the wallet line; false and unset skip it', () => {
    for (const [flags, want] of [
      [{ omikuji_kept: true }, 'kept_line'],
      [{ omikuji_kept: false }, 'back'],
      [{}, 'back'],
    ] as const) {
      const r = start('machi_secret', flags)
      r.advance()
      expect(nodeOf(r), JSON.stringify(flags)).toBe(want)
    }
  })

  it('slip: 良いお年を on 元日 gets a note, then only the two good goodbyes', () => {
    const r = start('bye')
    expect(choiceOf('bye').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('bye_again')
    const again = choiceOf('bye_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('良いお年'))).toBe(false)
    r.choose(0)
    walk(r, ['close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.relationships).toEqual({ partner: 1 })
  })

  it('branches and the secret: bare names → kids_plain; 内緒 → machi_secret', () => {
    const k = start('kids_q')
    expect(k.submit('陽太とさくら')).toEqual({ correct: true })
    walk(k, ['kids_plain'])
    expect(nodeOf(k)).toBe('yota_story')
    const m = start('machibito')
    m.choose(1)
    walk(m, ['machi_secret'])
    expect(nodeOf(m)).toBe('back')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['greet', 'haruto_greet'],
      ['kids_q', 'kids_reply'],
      ['omikuji_q', 'haruto_omikuji'],
    ] as const) {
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
    ['greet', 'あけおめ、ことよろ'],
    ['greet', 'あけましておめでとうございます'],
    ['kids_q', 'さくらちゃんと陽太くんだよ'],
    ['omikuji_q', '私は吉だったよ'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['greet', '良いお年を'],
    ['kids_q', 'さくらちゃん'],
    ['kids_q', '陽太さんとさくらさん'],
    ['omikuji_q', '小吉'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only, within the authoring limits, and has its slot after day33-hatsumode', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day33.yaml', 'utf8'))
    expect(day.slots.map((s) => ('quest' in s ? s.quest : 'review'))).toEqual(['day33-osechi', 'day33-hatsumode', 'day33-akeome', 'review'])
    expect(day.slots[2]).toEqual({ quest: 'day33-akeome', location: 'away', away: 'jikka', time: '夜' })
  })
})
