// Scripted playthrough of the real day87-collection quest (content/quests/day87/collection.yaml) with QuestRunner.
// Day 87, 昼 at the office (Wed 24 Feb; all profiles): 森課長's test this morning went well (部長), then collecting ¥1,000
// each for 田中先輩's present (十二人分, 一万二千円); 疑問詞＋ても and との／での／からの／までの／への; telling 田中先輩 the
// envelope is for her present is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day87/collection.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 87,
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
const node = (id: string) => {
  const n = quest.nodes[id]
  if (!n) throw new Error(id)
  return n
}
const text = (id: string): string => {
  const n = node(id)
  return 'text' in n && n.text ? n.text.raw : ''
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day87-collection playthrough', () => {
  for (const i of [0, 1]) {
    it(`option ${i} everywhere: both new grammar points taught, no flags`, () => {
      const r = new QuestRunner(quest, fresh())
      walk(r, ['back', 'bucho_news', 'tanaka_glad', 'naka_now', 'memo', 'naka_all'])
      r.choose(i)
      walk(r, ['suzuki_pay'])
      r.choose(i)
      r.choose(i)
      walk(r, ['bucho_pay'])
      r.choose(i)
      walk(r, ['bucho_card', 'tanaka_back'])
      r.choose(i)
      walk(r, ['tanaka_tease', 'total', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-gimonshi-temo')
      expect(r.state.taughtToday).toContain('grammar:g-particle-no')
    })
  }

  it('slip: telling 田中先輩 it is her present gets a note, then only the two cover-ups', () => {
    const n = node('secret')
    if (n.type !== 'choice') throw new Error('secret')
    expect(n.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('secret')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('secret_again')
    const again = node('secret_again')
    if (again.type !== 'choice') throw new Error('secret_again')
    expect(again.options).toHaveLength(2)
    for (const o of again.options) expect(o.text.raw).not.toContain('プレゼント')
    for (const i of [0, 1]) {
      const s = start('secret_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('tanaka_tease')
    }
  })

  it('canon: the test went well, the money adds up, nothing about why she moves', () => {
    expect(text('bucho_news')).toContain('大川商事でのテスト、無事に終わった')
    expect(text('bucho_news')).toContain('森課長')
    expect(text('memo')).toContain('十二人分で　一万二千円')
    expect(text('total')).toContain('十二人分、一万二千円')
    expect(text('naka_now')).toContain('田中さんへのプレゼント')
    expect(text('bucho_card')).toContain('みんなからの寄せ書き')
    expect(text('naka_all')).toContain('だれに聞いても')
    for (const id of Object.keys(quest.nodes)) {
      expect(text(id)).not.toContain('彼氏')
      expect(text(id)).not.toContain('ハルト')
    }
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day87-collection')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day87.yaml: the collection is the 昼 office slot, then the LINE, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day87.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day87-collection')
    expect(day.slots[i]).toEqual({ quest: 'day87-collection', location: 'office', time: '昼' })
    expect(day.slots[i + 1]).toEqual({ quest: 'day87-mama-hina', location: 'home', time: '夜' })
    expect(day.slots[i + 2]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
