// Scripted playthrough of the real day1-morning quest (content/quests/day1/morning.yaml) with QuestRunner.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

let quest: CompiledQuest
const fresh = (): StoryState => ({ day: 1, completedToday: [], taughtToday: [], flags: {}, relationships: {}, dayLog: [], dayStart: { flags: {}, relationships: {} } })

beforeAll(async () => {
  quest = await compileFixture(readFileSync('content/quests/day1/morning.yaml', 'utf8'), 'f-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}

describe('day1-morning playthrough', () => {
  it('walks the polite path to end: wrong bag first, help offered, いってきます typed', () => {
    const r = new QuestRunner(quest, fresh())
    const seen: string[] = []
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      seen.push(expected)
      act()
    }
    step('forgot', () => r.advance())
    step('calendar', () => {
      expect(r.view()).toMatchObject({ kind: 'line', style: 'document' })
      r.advance()
    })
    step('which_bag', () => r.choose(1)) // cans on a Friday: etiquette feedback, then back to the choice
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    step('which_bag', () => r.choose(0))
    step('arrive', () => r.advance())
    step('greet', () => r.choose(0))
    step('sato_hello', () => {
      expect(r.view()).toMatchObject({ kind: 'line', speaker: 'sato' })
      r.advance()
    })
    step('sato_weather', () => {
      expect(r.view()).toMatchObject({ kind: 'choice', speaker: 'sato' }) // her line stays on screen with the options
      r.choose(0)
    })
    step('sato_crows', () => r.choose(1)) // offers help → branch to sato_nohelp
    step('sato_nohelp', () => r.advance())
    step('sato_rule1', () => r.advance())
    step('sato_rule2', () => r.choose(0))
    step('sato_net', () => r.choose(0))
    step('sato_work', () => r.choose(1))
    step('sato_bye', () => {
      expect(r.submit('いってくる')).toEqual({ correct: false })
      expect(r.submit('行ってきます！')).toEqual({ correct: true })
    })
    step('sato_last', () => r.advance())
    step('sato_thanks', () => r.advance()) // relationship sato = 2 → the thank-you line
    step('head_out', () => {
      // 行ってきます is taught from a real line, so its review card has a sentence with furigana
      expect(r.drainEvents().at(-1)).toMatchObject({ ids: ['word:行ってきます'] })
      r.advance()
    })
    step('leave', () => r.advance())
    expect(r.view().kind).toBe('end')

    expect(r.state.flags).toMatchObject({ greeted_sato: true, offered_help_sato: true, took_out_rubbish: true })
    expect(r.state.relationships.sato).toBe(2)
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(expect.arrayContaining(['word:おはようございます', 'word:行ってきます', 'grammar:g-tewa-ikenai']))
    expect(seen.length).toBeGreaterThanOrEqual(18)
  })

  it('the impolite path skips the thank-you line and still ends', () => {
    const r = new QuestRunner(quest, fresh())
    r.advance()
    r.advance()
    r.choose(0) // right bag
    r.advance() // arrive
    r.choose(1) // おはよう！ → etiquette
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    r.advance() // sato_hello
    r.choose(1) // sato_weather
    r.choose(2) // sato_crows: defensive → etiquette
    r.advance()
    expect(nodeOf(r)).toBe('sato_rule1')
    r.advance() // sato_rule1
    r.choose(1) // sato_rule2: night-before → etiquette
    r.advance()
    r.choose(1) // sato_net: bag on top of the net → etiquette, back to the choice
    r.advance()
    expect(nodeOf(r)).toBe('sato_net')
    r.choose(0)
    r.choose(0) // sato_work
    expect(r.submit('いってまいります')).toEqual({ correct: true })
    r.advance() // sato_last
    expect(nodeOf(r)).toBe('head_out')
    r.advance()
    expect(nodeOf(r)).toBe('leave')
    r.advance()
    expect(r.view().kind).toBe('end')
    expect(r.state.relationships.sato ?? 0).toBe(0)
  })

  it.each([
    '行ってきます',
    'いってきます',
    'はい、行ってきます',
    'はい、いってきます',
    '行ってまいります',
    'いってまいります',
    'はい、行ってまいります',
    'ありがとうございます、行ってきます',
    'ありがとうございます、行ってまいります',
    'ありがとうございます。いってまいります！',
  ])('sato_bye accepts %s', (answer) => {
    const r = new QuestRunner({ ...quest, start: 'sato_bye' }, fresh())
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('sato_last')
  })

  it('sato_bye rejects a wrong reply', () => {
    const r = new QuestRunner({ ...quest, start: 'sato_bye' }, fresh())
    expect(r.submit('行ってらっしゃい')).toEqual({ correct: false })
  })

  it('every speaking node has the full hint ladder and the quest meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    for (const n of nodes) if (n.type === 'choice' && n.teachIds.length > 0) expect(n.text).toBeDefined()
  })

  it('day1.yaml starts with the morning at home and ends with the bedtime review', () => {
    const day = parseDayYaml(readFileSync('content/days/day1.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day1-morning', location: 'home', time: '朝' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
