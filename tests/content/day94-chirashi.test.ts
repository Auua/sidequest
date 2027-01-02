// Scripted playthrough of the real day94-chirashi quest (content/quests/day94/chirashi.yaml) with QuestRunner.
// Day 94, 夕方 at home (ruling 3): 母's ちらし寿司; ながら and うちに review. Reads and sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day94/chirashi.yaml', 'utf8')
let quest: CompiledQuest
let male: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 94,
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
const lineText = (id: string, q: CompiledQuest = quest) => {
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
const everyAnswer = (id: string, next: string) => {
  const n = inputOf(id)
  for (const a of n.accept) {
    for (const typed of [a.raw, a.readingNorm]) {
      const r = start(id)
      expect(r.submit(typed), typed).toEqual({ correct: true })
      expect(nodeOf(r), typed).toBe(next)
    }
  }
  for (const b of n.branches ?? []) for (const a of b.accept) {
    const r = start(id)
    expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
    expect(nodeOf(r), a.raw).toBe(b.next)
  }
}

describe('day94-chirashi playthrough', () => {
  it('good path: the recipe, 母 phones, 五人, mixing in cutting strokes, off to 佐藤さん', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'recipe', 'plan', 'renkon', 'kinshi', 'phone', 'mama_hello'])
    expect(nodeOf(r)).toBe('mama_q')
    expect(r.submit('三人')).toEqual({ correct: false })
    expect(r.submit('五人で食べる')).toEqual({ correct: true })
    walk(r, ['mama_rice', 'mama_kanikama', 'mama_hina', 'beep', 'mama_hot'])
    r.choose(0)
    walk(r, ['mix_ok', 'mama_bye', 'assemble', 'taste', 'wrap'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(20)
    expect(taught).toEqual(expect.arrayContaining(['word:錦糸卵', 'word:炊飯器', 'grammar:g-nagara', 'grammar:g-uchi-ni']))
  })

  it('四人 (the guests without herself) branches to mama_count, then rejoins', () => {
    const r = start('mama_q')
    expect(r.submit('四人です')).toEqual({ correct: true })
    walk(r, ['mama_count'])
    expect(nodeOf(r)).toBe('mama_rice')
  })

  it('both good mixing options go to mix_ok', () => {
    expect(choiceOf('mix').options.map((o) => [o.next, Boolean(o.etiquette)])).toEqual([
      ['mix_ok', false],
      ['mix_ok', false],
      ['mix_slip', true],
    ])
  })

  it('slip: kneading the rice, 母 stops her, then only the two good options', () => {
    const r = start('mix')
    r.choose(2)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    walk(r, ['mix_slip'])
    expect(nodeOf(r)).toBe('mix_again')
    expect(choiceOf('mix_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['mix_ok', undefined],
      ['mix_ok', undefined],
    ])
  })

  it('the grammar lines', () => {
    expect(lineText('recipe')).toContain('あおぎながら')
    expect(lineText('phone')).toContain('ゆでながら話す')
    expect(lineText('mix_ok')).toContain('あおぎながら')
    expect(lineText('mama_hot')).toContain('熱いうちに')
    expect(lineText('recipe')).toContain('かにかまでもいい')
  })

  it('female players: 母 puts away her ひな人形 tomorrow; male players: さくらちゃん\'s dolls, 僕 in the count', () => {
    expect(lineText('mama_hina')).toContain('{player}のおひな様')
    expect(lineText('mama_hina', male)).toContain('さくらちゃん')
    expect(lineText('mama_hina', male)).not.toContain('{player}のおひな様')
    expect(lineText('plan', male)).toContain('僕も入れて')
    for (const id of Object.keys(quest.nodes)) {
      const n = quest.nodes[id]
      if (n?.type === 'line') expect(n.text.raw).not.toContain('ハルト')
    }
  })

  it('every accepted answer of mama_q, in kanji and in kana, goes on', () => everyAnswer('mama_q', 'mama_rice'))

  it.each(['三人', '六人', 'はい', 'わからない', '二人'])('mama_q rejects %s', (answer) => {
    expect(start('mama_q').submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile; day 94 slot: home 夕方', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day94-chirashi')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day94.yaml', 'utf8'))
    expect(day.slots[0]).toMatchObject({ quest: 'day94-chirashi', location: 'home', time: '夕方' })
  })
})
