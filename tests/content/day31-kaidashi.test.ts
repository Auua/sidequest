// Scripted playthrough of the real day31-kaidashi quest (content/quests/day31/kaidashi.yaml) with QuestRunner.
// Day 31 昼 at the supermarket near the 実家: the list per osechi_dish; 千二百円もするの？ (a plain 高い branches);
// grabbing the last pack of 黒豆 is the slip; 三十分も並んだ.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day31/kaidashi.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 31,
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

describe('day31-kaidashi playthrough', () => {
  it('osechi_dish datemaki: 卵を十個も, 千二百円もするの, どうぞ, 三十分も並んだ', () => {
    const r = new QuestRunner(quest, fresh({ osechi_dish: 'datemaki' }))
    walk(r, ['open', 'mama_list', 'list_datemaki', 'kamaboko'])
    expect(lineText('list_datemaki')).toContain('十個も')
    expect(nodeOf(r)).toBe('price_q')
    expect(r.submit('千二百円')).toEqual({ correct: false })
    expect(r.submit('えっ、千二百円もするの？')).toEqual({ correct: true })
    walk(r, ['price_main', 'kuromame'])
    expect(nodeOf(r)).toBe('kuromame_q')
    r.choose(0)
    walk(r, ['yuzuru', 'home_beans', 'queue'])
    expect(lineText('queue')).toContain('三十分も並んだ')
    expect(nodeOf(r)).toBe('register')
    r.choose(0)
    walk(r, ['car'])
    r.choose(1)
    expect(r.view().kind).toBe('end')
    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(16)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-ryou-mo', 'grammar:g-te-oku', 'word:おせち']))
    expect(r.state.flags).toEqual({ osechi_dish: 'datemaki' })
  })

  it('osechi_dish nishime or unset → the 煮しめ list', () => {
    for (const flags of <StoryState['flags'][]>[{ osechi_dish: 'nishime' }, {}]) {
      const r = new QuestRunner(quest, fresh(flags))
      walk(r, ['open', 'mama_list'])
      expect(nodeOf(r), JSON.stringify(flags)).toBe('list_nishime')
    }
    expect(lineText('list_nishime')).toContain('三キロも')
  })

  it('a plain 高い branches to price_plain (母 says it with も), then rejoins', () => {
    const r = start('price_q')
    expect(r.submit('うわ、高い！')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('price_plain')
    expect(lineText('price_plain')).toContain('千二百円もする')
    r.advance()
    expect(nodeOf(r)).toBe('kuromame')
  })

  it('slip: grabbing the last pack gets a note, then only the two kind options; asking 母 skips yuzuru', () => {
    const r = start('kuromame_q')
    expect(choiceOf('kuromame_q').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('kuromame_again')
    const again = choiceOf('kuromame_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('急いで'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('home_beans')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    const n = inputOf('price_q')
    for (const [list, next] of [[n.accept, 'price_main'], [n.branches?.[0]?.accept ?? [], 'price_plain']] as const) {
      for (const a of list.filter((_, i) => i % 3 === 0)) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start('price_q')
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['1200円もするの', 'price_main'],
    ['千二百円も！', 'price_main'],
    ['高くなってるね', 'price_plain'],
  ])('price_q accepts %s → %s', (answer, next) => {
    const r = start('price_q')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([['安い'], ['千円もするの'], ['うん']])('price_q rejects %s', (answer) => {
    expect(start('price_q').submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day31-kaidashi')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day31.yaml: kaidashi away at the jikka-shop 昼, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day31.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day31-kaidashi', location: 'away', away: 'jikka-shop', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'away', time: '夜' })
  })
})
