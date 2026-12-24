// Scripted playthrough of the real day69-handmade quest (content/quests/day69/handmade.yaml) with QuestRunner.
// Day 69, 夕方 at home (ruling 5): truffles from the recipe card; より〜ほうが, とおりに and ながら review. Reads and sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day69/handmade.yaml', 'utf8')
let quest: CompiledQuest
let alone: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 69,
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

describe('day69-handmade playthrough', () => {
  it('good path: 湯せん, a dry spatula, 佐藤さん at the door, sixteen truffles', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'recipe', 'chop', 'method'])
    r.choose(0)
    walk(r, ['yusen'])
    r.choose(0)
    walk(r, ['cream_add', 'chill', 'sato_door'])
    expect(nodeOf(r)).toBe('sato_q')
    expect(r.submit('はい、楽です')).toEqual({ correct: false })
    expect(r.submit('でも、買うより作るほうが気持ちが伝わる気がして')).toEqual({ correct: true })
    walk(r, ['sato_bye', 'roll', 'count', 'taste', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
    expect(taught).toEqual(expect.arrayContaining(['word:湯せん', 'word:回覧板', 'grammar:g-yori-hou-ga', 'grammar:g-toori-ni', 'grammar:g-nagara']))
  })

  it('the microwave path goes through renji and rejoins at spatula', () => {
    const r = start('melt')
    expect(choiceOf('melt').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['yusen', undefined],
      ['renji', undefined],
    ])
    r.choose(1)
    walk(r, ['renji'])
    expect(nodeOf(r)).toBe('spatula')
  })

  it('slip: the wet spatula seizes the chocolate, then only the two good options, then the rescue', () => {
    const sp = choiceOf('spatula')
    const slip = sp.options.findIndex((o) => o.etiquette)
    expect(sp.options[slip]?.text.raw).toContain('このまま混ぜよう')
    expect(sp.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('spatula')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    walk(r, ['seize'])
    expect(nodeOf(r)).toBe('spatula_again')
    expect(choiceOf('spatula_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['rescue', undefined],
      ['rescue', undefined],
    ])
    r.choose(0)
    walk(r, ['rescue'])
    expect(nodeOf(r)).toBe('cream_add')
  })

  it('a plain reason branches to sato_plain, where 佐藤さん says it with より〜ほうが', () => {
    const r = start('sato_q')
    expect(r.submit('気持ちが伝わると思って')).toEqual({ correct: true })
    walk(r, ['sato_plain'])
    expect(nodeOf(r)).toBe('sato_bye')
  })

  it('the grammar lines', () => {
    expect(lineText('method')).toContain('湯せんで溶かすより、レンジで溶かすほうが早い')
    expect(lineText('sato_plain')).toContain('買うより作るほうが')
    expect(lineText('recipe')).toContain('混ぜながら')
    expect(lineText('cream_add')).toContain('加えながら')
    expect(lineText('yusen')).toContain('レシピのとおりに')
    expect(lineText('roll')).toContain('書いてあるとおりに')
    expect(lineText('recipe')).toContain('水が入ると')
  })

  it('f-m: practice for ハルト; other profiles: the 友チョコ only, no ハルト', () => {
    expect(lineText('count')).toContain('ハルトの本命')
    expect(lineText('taste')).toContain('ハルト')
    for (const id of ['count', 'taste', 'sato_bye']) expect(lineText(id, alone)).not.toContain('ハルト')
    expect(lineText('count', alone)).toContain('佐藤さんに六個')
    expect(lineText('taste', alone)).toContain('蓮くん')
  })

  it('every accepted answer of sato_q, in kanji and in kana, goes on', () => everyAnswer('sato_q', 'sato_bye'))

  it.each(['はい', '大変です', '作るより買うほうが楽です', 'そうですね'])('sato_q rejects %s', (answer) => {
    expect(start('sato_q').submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile; day 69 slot: home 夕方', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day69-handmade')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day69.yaml', 'utf8'))
    expect(day.slots[1]).toMatchObject({ quest: 'day69-handmade', location: 'home', time: '夕方' })
  })
})
