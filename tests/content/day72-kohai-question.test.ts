// Scripted playthrough of the real day72-kohai-question quest (content/quests/day72/kohai-question.yaml) with QuestRunner.
// Day 72, office 昼 (all profiles): 鈴木さん's first mail to 小林さん; 謙譲語 (申す・拝見する・伺う・おる・存じる),
// に慣れる, ちゃう・とく・てる (ruling 8); the slip is taking the mail over and rewriting it yourself.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day72/kohai-question.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 72,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'm-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (q: CompiledQuest, id: string, flags: Record<string, string> = {}) => new QuestRunner({ ...q, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const minimums = (q: CompiledQuest) => {
  const nodes = Object.values(q.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const words = (r: QuestRunner) => r.state.taughtToday.filter((t) => t.startsWith('word:'))

describe('day72-kohai-question playthrough', () => {
  it('main path: the right word each time, every target taught, no flags', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'suzuki_ask'])
    r.choose(0)
    walk(r, ['draft'])
    r.choose(0)
    walk(r, ['name_ok'])
    r.choose(0)
    walk(r, ['mita_ok'])
    r.choose(0)
    walk(r, ['iku_ok', 'tanaka_check', 'suzuki_oh', 'tanaka_me', 'final'])
    r.choose(0)
    walk(r, ['sent', 'suzuki_happy', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    expect(words(r).length).toBeGreaterThanOrEqual(15)
    expect(words(r).length).toBeLessThanOrEqual(25)
    expect(r.state.taughtToday).toEqual(
      expect.arrayContaining(['grammar:g-tokubetsu-kenjougo', 'grammar:g-ni-nareru', 'grammar:g-chau-toku-teru', 'grammar:g-o-suru', 'grammar:g-ni-taishite']),
    )
  })

  it.each([
    ['name_q', 'name_fix', 'name_ok'],
    ['mita_q', 'mita_fix', 'mita_ok'],
    ['iku_q', 'iku_fix', 'iku_ok'],
  ])('%s: the 尊敬語 option goes to %s, then on to %s', (id, fix, ok) => {
    const r = start(quest, id)
    r.choose(1)
    walk(r, [fix])
    expect(nodeOf(r)).toBe(ok)
    expect(choiceOf(quest, id).options.some((o) => o.etiquette)).toBe(false)
  })

  it('slip: rewriting it all yourself gets a note, then only the two good options', () => {
    expect(choiceOf(quest, 'help').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(quest, 'help')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('help_again')
    const again = choiceOf(quest, 'help_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('書き直して'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('draft')
  })

  it('the corrected mail has every humble word; the draft has none', () => {
    const final = lineOf(quest, 'final').text.raw
    for (const w of ['お世話になっております', '鈴木と申します', '拝見しました', 'お送りします', '存じます', '部長の山本', '伺います']) expect(final).toContain(w)
    const draft = lineOf(quest, 'draft').text.raw
    for (const w of ['申します', '拝見', '伺います']) expect(draft).not.toContain(w)
  })

  it('ruling 8 lines: に慣れる and ちゃう・とく・てる', () => {
    expect(lineOf(quest, 'suzuki_ask').text.raw).toContain('慣れていなくて')
    expect(lineOf(quest, 'suzuki_happy').text.raw).toContain('慣れてきました')
    expect(lineOf(quest, 'tanaka_check').text.raw).toContain('見とく')
    expect(lineOf(quest, 'suzuki_oh').text.raw).toContain('忘れちゃって')
    expect(lineOf(quest, 'tanaka_me').text.raw).toContain('間違えてた')
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    minimums(quest)
  })

  it('day72.yaml: the office quest comes first, 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day72.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day72-kohai-question', location: 'office', time: '昼' })
  })
})
