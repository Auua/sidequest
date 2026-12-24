// Scripted playthrough of the real day102-dentist quest (content/quests/day102/dentist.yaml) with QuestRunner.
// Day 102, 夕方 at 駅前の歯医者 (Thu 11 Mar, all profiles): the follow-up check (filling and gums); going straight to
// reception without brushing is the slip; 鈴木さん's LINE (typed ところです before and after, plain answers branch);
// ば〜のに about the floss; typed promise; next 定期検診 in September. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day102/dentist.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 102,
  completedToday: [],
  taughtToday: [],
  flags: {},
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
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day102-dentist playthrough', () => {
  it.each([
    ['まだです。今から診てもらうところです', [], '今、終わったところです', [], 0],
    ['これからです', ['wait_plain'], '終わりました', ['done_plain'], 1],
  ])('wait %s, done %s; no flags; ところです and ば〜のに taught', (wait, viaWait, done, viaDone, pick) => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'snack'])
    r.choose(pick)
    walk(r, ['brush_done', 'reception', 'suzuki_line'])
    expect(nodeOf(r)).toBe('wait_q')
    expect(r.submit('今、終わったところです')).toEqual({ correct: false })
    expect(r.submit(wait)).toEqual({ correct: true })
    walk(r, [...viaWait, 'suzuki_ok', 'called'])
    r.choose(pick)
    walk(r, ['filling_ok', 'gums'])
    r.choose(pick)
    walk(r, ['noni', 'advice'])
    expect(nodeOf(r)).toBe('floss_q')
    expect(r.submit('朝使います')).toEqual({ correct: false })
    expect(r.submit('寝る前にフロスを使うようにします')).toEqual({ correct: true })
    walk(r, ['next_check', 'reception_out'])
    expect(nodeOf(r)).toBe('done_q')
    expect(r.submit('今から診てもらうところです')).toEqual({ correct: false })
    expect(r.submit(done)).toEqual({ correct: true })
    walk(r, [...viaDone, 'suzuki_reply', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    for (const g of ['g-tokoro-desu', 'g-ba-noni']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: going straight to reception gets a note, then only the two brushing options', () => {
    const opts = choiceOf('brush').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    const r = start('brush')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('brush_again')
    expect(choiceOf('brush_again').options).toHaveLength(2)
    for (const i of [0, 1]) {
      const s = start('brush_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('brush_done')
    }
  })

  it('canon: 四時半 after leaving at 四時, the 10 Feb scaling, home afterwards, September check-up, 千二百円', () => {
    const a = lineOf('arrive').text.raw
    for (const s of ['三月十一日', '四時に会社を出て', '二月十日に歯石', 'このまま家に帰る']) expect(a).toContain(s)
    expect(lineOf('next_check').text.raw).toContain('九月ごろに定期検診')
    expect(lineOf('reception_out').text.raw).toContain('千二百円')
    expect(lineOf('noni').text.raw).toContain('使えばいいのに')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day102-dentist')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day102.yaml: the dentist from the station 夕方, before the review at home', () => {
    const day = parseDayYaml(readFileSync('content/days/day102.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day102-dentist')
    expect(day.slots[i]).toEqual({ quest: 'day102-dentist', location: 'station', time: '夕方', away: 'dentist' })
    expect(day.slots[i + 1]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
