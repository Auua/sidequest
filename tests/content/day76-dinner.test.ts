// Scripted playthrough of the real day76-dinner quest (content/quests/day76/dinner.yaml) with QuestRunner.
// Day 76, 夕方 at ハルトの実家 (Sat 13 Feb, f-m only): tea and his father's talk before she leaves (lunch was the meal);
// お〜です (お疲れでしょうね, お帰りですか, お持ちですか); 伺います typed; the coat put on indoors is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day76/dinner.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 76,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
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
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string, flags: Record<string, string> = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const day = () => parseDayYaml(readFileSync('content/days/day76.yaml', 'utf8'))
const minimums = () => {
  const nodes = Object.values(quest.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const allAccepts = (id: string, want: string, branch?: number) => {
  const n = inputOf(id)
  const list = branch === undefined ? n.accept : n.branches![branch]!.accept
  for (const a of list) {
    for (const typed of [a.raw, a.readingNorm]) {
      const r = start(id)
      expect(r.submit(typed), typed).toEqual({ correct: true })
      expect(nodeOf(r), typed).toBe(want)
    }
  }
}

describe('day76-dinner playthrough', () => {
  for (const [flag, node] of [
    ['wagashi', 't_wagashi'],
    ['fruit', 't_fruit'],
    ['local', 't_local'],
    [undefined, 't_none'],
  ] as const) {
    it(`main path, temiyage ${flag ?? 'unset'} → ${node}; partner +1, no flags set`, () => {
      const flags: Record<string, string> = flag ? { temiyage: flag } : {}
      const r = new QuestRunner(quest, fresh(flags))
      walk(r, ['tea', node, 'mom_away', 'alone', 'dad_work'])
      r.choose(0)
      walk(r, ['dad_design', 'dad_tired'])
      r.choose(0)
      walk(r, ['dad_gloves', 'dad_son', 'dad_ume'])
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('はい、ぜひ伺います')).toEqual({ correct: true })
      walk(r, ['laugh', 'dark', 'mom_okaeri'])
      r.choose(0)
      walk(r, ['mom_bye', 'dad_bye', 'h_walk'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual(flags)
      expect(r.state.relationships).toEqual({ partner: 1 })
      expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-o-desu']))
      expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
    })
  }

  it('the tea lines name the gift per temiyage, and unset names none', () => {
    expect(lineOf('t_wagashi').text.raw).toContain('どら焼き')
    expect(lineOf('t_fruit').text.raw).toContain('ゼリー')
    expect(lineOf('t_local').text.raw).toContain('焼き菓子')
    for (const w of ['どら焼き', 'ゼリー', '焼き菓子']) expect(lineOf('t_none').text.raw).not.toContain(w)
  })

  it('the other options of the fine choices lead on the same way', () => {
    for (const [id, i, next] of [
      ['work', 1, 'dad_design'],
      ['tired', 1, 'dad_gloves'],
      ['coat', 1, 'mom_bye'],
      ['coat_again', 0, 'mom_bye'],
      ['coat_again', 1, 'mom_bye'],
    ] as const) {
      const r = start(id)
      r.choose(i)
      expect(nodeOf(r)).toBe(next)
    }
  })

  it('slip: the coat on in the 和室 gets a note, then only the two outside options', () => {
    expect(choiceOf('coat').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('coat')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('coat_again')
    const again = choiceOf('coat_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.every((t) => t.includes('外'))).toBe(true)
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    allAccepts('ume_q', 'laugh')
  })

  it.each(['ぜひ伺います', 'ぜひうかがいます', '喜んで', 'ぜひお手伝いさせてください', 'はい、行きます', 'ぜひ参ります'])('ume_q accepts %s', (a) => {
    const r = start('ume_q')
    expect(r.submit(a)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('laugh')
  })

  it.each(['はい', 'いいえ', '考えておきます', '伺いました', '来ます'])('ume_q rejects %s', (a) => {
    expect(start('ume_q').submit(a)).toEqual({ correct: false })
  })

  it('the grammar lines: お疲れでしょうね (tatoeba), もうお帰りですか, 手袋はお持ちですか', () => {
    expect(lineOf('dad_tired').text.raw).toBe('今日は朝から気を遣って、お疲れでしょう。')
    expect(lineOf('dad_tired').source).toBe('authored')
    expect(lineOf('mom_okaeri').text.raw).toContain('もうお帰りですか')
    expect(lineOf('mom_bye').text.raw).toContain('手袋はお持ちですか')
    expect(lineOf('dad_bye').text.raw).not.toContain('また来なさい')
  })

  it('is f-m only and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    minimums()
  })

  it('day76.yaml: the tea slot is third, away haruto-home 夕方', () => {
    expect(day().slots[2]).toEqual({ quest: 'day76-dinner', location: 'station', away: 'haruto-home', time: '夕方' })
  })
})
