// Scripted playthrough of the real day55-ryokan quest (content/quests/day55/ryokan.yaml) with QuestRunner.
// Day 55 at 旅館「やまゆり」: the 雪まつり preparations, the 女将さん's welcome, 蒸したて／炊きたて (たて for all profiles),
// the dinner time (typed; 十八時半 keeps, 十八時／十九時 branch; flag dinner_time), the bath rules, the towel question
// (typed; 〜なくてもかまいません), the 貸切風呂 and futon, the 浴衣 (etiquette: right over left) and the 露天風呂.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day55/ryokan.yaml', 'utf8')
let quest: CompiledQuest
let alone: CompiledQuest
let male: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 55,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  alone = await compileFixture(SRC, 'f-f')
  male = await compileFixture(SRC, 'm-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  if (!n || !('text' in n) || !n.text) throw new Error(`${id} has no text`)
  return n.text.raw
}
const start = (id: string, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day55-ryokan playthrough', () => {
  for (const [name, q] of [['f-m', () => quest], ['f-f', () => alone]] as const) {
    it(`${name}: keeps 十八時半 and wears the 浴衣 right first time`, () => {
      const r = new QuestRunner(q(), fresh())
      walk(r, ['arrive', 'genkan', 'room', 'manju'])
      expect(nodeOf(r)).toBe('dinner_q')
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('十八時半でお願いします')).toEqual({ correct: true })
      walk(r, ['dinner_keep', 'rice', 'bath', 'bath_rules'])
      expect(nodeOf(r)).toBe('towel_q')
      expect(r.submit('タオルをください')).toEqual({ correct: false })
      expect(r.submit('タオルは持っていかなくてもいいですか')).toEqual({ correct: true })
      walk(r, ['towel_ans', 'kashikiri', 'futon'])
      expect(nodeOf(r)).toBe('yukata')
      r.choose(0)
      walk(r, ['yukata_ok', 'rotenburo'])
      expect(r.view().kind).toBe('end')

      const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
      expect(words.length).toBeGreaterThanOrEqual(16)
      expect(words.length).toBeLessThanOrEqual(26)
      expect(r.state.taughtToday).toEqual(
        expect.arrayContaining(['grammar:g-tate', 'grammar:g-nakutemo-kamawanai', 'grammar:g-temo-kamawanai', 'grammar:g-naide-kudasai']),
      )
      expect(r.state.flags).toEqual({ dinner_time: 1830 })
    })
  }

  it.each([
    ['十八時でお願いします', 'dinner_18', 1800],
    ['六時にします', 'dinner_18', 1800],
    ['十九時でお願いします', 'dinner_19', 1900],
    ['7時で', 'dinner_19', 1900],
    ['そのままでお願いします', 'dinner_keep', 1830],
  ])('dinner_q: %s → %s (dinner_time %s), then rice', (answer, node, time) => {
    const r = start('dinner_q')
    expect(r.submit(answer)).toEqual({ correct: true })
    walk(r, [node])
    expect(nodeOf(r)).toBe('rice')
    expect(r.state.flags).toEqual({ dinner_time: time })
  })

  it('slip: right over left gets a note, then the two other options; the sheet leads to yukata_ok', () => {
    expect(choiceOf(quest, 'yukata').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('yukata')
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('yukata_again')
    const again = choiceOf(quest, 'yukata_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('右側を上'))).toBe(false)
    r.choose(1)
    walk(r, ['yukata_paper', 'yukata_ok', 'rotenburo'])
    expect(r.view().kind).toBe('end')
  })

  it('たて (ruling 6) and なくてもかまいません are in the all-profile text', () => {
    for (const q of [quest, alone, male]) {
      expect(textOf(q, 'manju')).toContain('蒸したて')
      expect(textOf(q, 'rice')).toContain('炊きたて')
      expect(textOf(q, 'towel_ans')).toContain('なくてもかまいません')
    }
  })

  it('f-m is a party of two with ハルト; other profiles are alone', () => {
    expect(textOf(quest, 'genkan')).toContain('お二人様')
    expect(textOf(quest, 'rotenburo')).toContain('ハルト')
    for (const q of [alone, male]) {
      expect(textOf(q, 'genkan')).not.toContain('二人')
      for (const n of Object.values(q.nodes)) if ('text' in n && n.text) expect(n.text.raw).not.toContain('ハルト')
    }
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['dinner_q', 'dinner_keep'],
      ['towel_q', 'towel_ans'],
    ] as const) {
      for (const a of inputOf(quest, id).accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['towel_q', 'タオルは大浴場にありますか'],
    ['towel_q', 'タオルは持っていかなければなりませんか'],
    ['towel_q', 'タオルは持っていかなくてもかまいませんか'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['dinner_q', '大丈夫です'],
    ['dinner_q', '二十時でお願いします'],
    ['towel_q', 'タオル'],
    ['towel_q', 'タオルはどこですか'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day55-ryokan')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day55.yaml has the ryokan second, as a no-walk slot at the ryokan at 夕方', () => {
    const day = parseDayYaml(readFileSync('content/days/day55.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day55-ryokan', location: 'away', away: 'ryokan', time: '夕方' })
  })
})
