// Scripted playthrough of the real day77-thanks-message quest (content/quests/day77/thanks-message.yaml) with QuestRunner.
// Day 77, 夜 at home (Sun 14 Feb, f-m only, LINE): her thank-you message to his parents, forwarded by ハルト; まして;
// お〜する review; ご苦労さまでした is the slip; reads temiyage (unset → the gift is not named).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day77/thanks-message.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 77,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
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

describe('day77-thanks-message playthrough', () => {
  for (const [flags, line] of [
    [{ temiyage: 'wagashi' }, 't_wagashi'],
    [{ temiyage: 'fruit' }, 't_fruit'],
    [{ temiyage: 'local' }, 't_local'],
    [{}, 't_none'],
  ] as const) {
    it(`main path with ${JSON.stringify(flags)} → ${line}, partner +1, まして and お〜する taught`, () => {
      const r = new QuestRunner(quest, fresh({ ...flags }))
      walk(r, ['home'])
      r.choose(0)
      walk(r, ['h_ok', line, 'h_tip'])
      r.choose(0)
      walk(r, ['c1_note'])
      r.choose(0) // c2
      r.choose(0) // c3
      r.choose(0) // c4
      walk(r, ['draft'])
      r.choose(0)
      walk(r, ['h_read', 'h_reply', 'mom_reply'])
      r.choose(0)
      walk(r, ['h_night', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual(flags)
      expect(r.state.relationships).toEqual({ partner: 1 })
      expect(r.state.taughtToday).toContain('grammar:g-mashite')
      expect(r.state.taughtToday).toContain('grammar:g-o-suru')
    })
  }

  it('the other options of the fine choices lead on the same way', () => {
    for (const [id, i, next] of [
      ['ask', 1, 'h_ok'],
      ['c1', 1, 'c1_note'],
      ['c2', 1, 'c3'],
      ['c3', 1, 'c4'],
      ['c4', 1, 'draft'],
      ['send', 1, 'h_read'],
      ['last', 1, 'h_night'],
    ] as const) {
      const r = start(id)
      r.choose(i)
      expect(nodeOf(r)).toBe(next)
    }
    const l = start('last')
    l.choose(1)
    expect(l.state.relationships).toEqual({ partner: 1 })
  })

  it('slip: ご苦労さまでした gets a note, then only the two thankful lines', () => {
    expect(choiceOf('c2').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('c2')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('c2_again')
    const again = choiceOf('c2_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('ご苦労'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('c2_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('c3')
    }
  })

  it('the gift lines name the gift only when temiyage is set; the message keeps まして and お〜する', () => {
    expect(lineOf('t_wagashi').text.raw).toContain('どら焼き')
    expect(lineOf('t_fruit').text.raw).toContain('ゼリー')
    expect(lineOf('t_local').text.raw).toContain('パン屋')
    expect(lineOf('t_none').text.raw).not.toMatch(/どら焼き|ゼリー|パン屋/)
    expect(lineOf('draft').style).toBe('document')
    expect(lineOf('draft').text.raw).toContain('お招きいただきまして')
    expect(lineOf('draft').text.raw).toContain('迎えていただきまして')
    expect(lineOf('draft').text.raw).toContain('お話しできて')
    expect(lineOf('draft').text.raw).toContain('お会いできる')
    expect(lineOf('c1_note').text.raw).toContain('美和さんのカード')
    expect(lineOf('mom_reply').style).toBe('document')
  })

  it('is f-m only, a phone scene, and meets the authoring minimums', () => {
    const parsed = parseQuestYaml(SRC)
    expect(parsed.profiles).toEqual(['f-m'])
    expect(parsed.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day77.yaml: valentine, 佐藤さん, the thank-you, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day77.yaml', 'utf8'))
    expect(day.slots.map((s) => ('quest' in s ? s.quest : 'review'))).toEqual(['day77-valentine', 'day77-sato-friend-choco', 'day77-thanks-message', 'review'])
    expect(day.slots[2]).toEqual({ quest: 'day77-thanks-message', location: 'home', time: '夜' })
    expect(day.slots[3]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
