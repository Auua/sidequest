// Scripted playthrough of the real day67-giri-talk quest (content/quests/day67/giri-talk.yaml) with QuestRunner.
// Day 67, 昼 at the office (story ruling 5): the team swaps 義理チョコ for one shared box; 部長 does White Day; ことになる.
// Reads no flags; sets none.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day67/giri-talk.yaml', 'utf8')
let quest: CompiledQuest
let male: CompiledQuest
let ff: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 67,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  male = await compileFixture(SRC, 'm-f')
  ff = await compileFixture(SRC, 'f-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day67-giri-talk playthrough', () => {
  it('main path: one big box for everyone, 部長 does White Day, she buys it', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'nakamura_q', 'tanaka_last', 'memory', 'suzuki', 'nakamura_trend'])
    expect(nodeOf(r)).toBe('opinion')
    r.choose(1)
    walk(r, ['tanaka_agree', 'suzuki_ok', 'bucho_in', 'bucho', 'decide'])
    expect(nodeOf(r)).toBe('who_buys')
    r.choose(0)
    walk(r, ['buy_me', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
    expect(taught).toEqual(expect.arrayContaining(['word:義理チョコ', 'word:任せる', 'word:予算', 'grammar:g-koto-ni-natte-iru']))
  })

  it('option 1 (a bit sad to stop) goes to tanaka_idea, then the same decision', () => {
    const r = new QuestRunner({ ...quest, start: 'opinion' }, fresh())
    r.choose(0)
    walk(r, ['tanaka_idea', 'suzuki_ok'])
    expect(nodeOf(r)).toBe('bucho_in')
  })

  it('slip: only asking 中村さん about 本命 gets a note, then only the two good options', () => {
    const opinion = choiceOf('opinion')
    expect(opinion.options.filter((o) => o.etiquette).length).toBe(1)
    const slip = opinion.options.findIndex((o) => o.etiquette)
    expect(opinion.options[slip]?.text.raw).toContain('本命チョコ')
    const r = new QuestRunner({ ...quest, start: 'opinion' }, fresh())
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('opinion_again')
    expect(choiceOf('opinion_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['tanaka_idea', undefined],
      ['tanaka_agree', undefined],
    ])
  })

  it('who_buys: both options are fine and go to buy_me', () => {
    expect(choiceOf('who_buys').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['buy_me', undefined],
      ['buy_me', undefined],
    ])
  })

  it('the lines carry the decision, ことになる and the facts later quests need', () => {
    expect(lineText('decide')).toContain('ということになりました')
    expect(lineText('close')).toContain('買いに行くことになった')
    expect(lineText('bucho')).toContain('ホワイトデーは私に任せなさい')
    expect(lineText('buy_me')).toContain('予算は二千円')
    expect(lineText('buy_me')).toContain('十二日')
    expect(lineText('open')).toContain('立春')
  })

  it('profiles: f-m thinks of ハルト, f-f of the neighbours; a male player received last year and may mention 逆チョコ', () => {
    expect(lineText('close')).toContain('ハルト')
    expect(lineText('close', ff)).not.toContain('ハルト')
    expect(lineText('close', male)).not.toContain('ハルト')
    expect(lineText('memory')).toContain('五百円出して')
    expect(lineText('memory', male)).toContain('もらう側')
    expect(choiceOf('opinion', male).options[1]?.text.raw).toContain('逆チョコ')
    expect(choiceOf('opinion', male).options.filter((o) => o.etiquette).length).toBe(1)
  })

  it('is compiled for every profile; day 67 slots: giri-talk 昼, chocolate 夕方, review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day67-giri-talk')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day67.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids).toEqual(['day67-giri-talk', 'day67-chocolate', 'review'])
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day67-giri-talk')).toMatchObject({ location: 'office', time: '昼' })
  })
})
