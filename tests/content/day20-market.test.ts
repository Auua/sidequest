// Scripted playthrough of the real day20-market quest (content/quests/day20/market.yaml) with QuestRunner.
// Day 20, 夕方 at 中央公園's Christmas market (the day-20 news): 行ってみたら、すごい人だった (…たら、…た), いい匂い／鈴の音
// (Nがする), ordering a hot drink, the typed シナモンの味がします, meeting 山口さん (振り向いたら…), the typed 来てみたら、
// すごい人でした, the tree lit at five, the mug (market_mug; leaving it on a bench is the slip), walking home together.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day20/market.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 20,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day20-market playthrough', () => {
  it('f-m: hot chocolate, the two targets, the tree, the mug returned, home with 山口さん', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'stalls', 'bells', 'menu'])
    expect(nodeOf(r)).toBe('order')
    expect(r.submit('ソーセージをください')).toEqual({ correct: false })
    expect(r.submit('ホットチョコレートを一つください')).toEqual({ correct: true })
    walk(r, ['served_choc', 'sip_choc'])
    expect(nodeOf(r)).toBe('taste_choc')
    expect(r.submit('オレンジの味がします')).toEqual({ correct: false })
    expect(r.submit('シナモンの味がします')).toEqual({ correct: true })
    walk(r, ['sip_more', 'voice', 'yamaguchi_hi'])
    expect(nodeOf(r)).toBe('hi_reply')
    r.choose(0)
    expect(nodeOf(r)).toBe('how')
    expect(r.submit('来てみたら、すごい人でした')).toEqual({ correct: true })
    walk(r, ['yama_story', 'countdown', 'lights', 'bigger'])
    expect(nodeOf(r)).toBe('mug')
    r.choose(0)
    expect(r.state.flags.market_mug).toBe('returned')
    walk(r, ['mug_return', 'home', 'walk'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    for (const w of ['屋台', '手作り', '飾り', '鈴', '黒板', '両手', '一口', '振り向く', '毎年', '周り', '集まる', '明かり', '空っぽ', '振り返る']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-ga-suru', 'g-tara-ta', 'g-to-kaite-aru']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('other profiles: wine, both plain branches, the slip, the mug kept', () => {
    const r = new QuestRunner(other, fresh())
    walk(r, ['arrive', 'stalls', 'bells', 'menu'])
    expect(r.submit('ホットワインをお願いします')).toEqual({ correct: true })
    walk(r, ['served_wine', 'sip_wine'])
    expect(nodeOf(r)).toBe('taste_wine')
    expect(r.submit('おいしいです')).toEqual({ correct: true })
    walk(r, ['taste_plain', 'voice', 'yamaguchi_hi'])
    r.choose(1)
    expect(r.submit('すごい人ですね')).toEqual({ correct: true })
    walk(r, ['how_plain', 'yama_story', 'countdown', 'lights', 'bigger'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('mug_again')
    r.choose(1)
    expect(r.state.flags.market_mug).toBe('kept')
    walk(r, ['mug_keep', 'home', 'walk'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    for (const w of ['温める', '毎年', '返却口', '集める']) expect(taught.some((t) => t.includes(w)), w).toBe(true)
    for (const g of ['g-ga-suru', 'g-tara-ta']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('ハルト never appears on screen; f-m only adds a closing thought, other profiles have no partner', () => {
    expect(textOf(quest, 'walk')).toContain('ハルトとも来たいな')
    for (const id of Object.keys(quest.nodes)) {
      if (id === 'walk') continue
      const n = quest.nodes[id]
      if (n?.type === 'line' || n?.type === 'choice' || n?.type === 'input') expect(n.speaker ?? '', id).not.toBe('partner')
    }
    for (const n of Object.values(other.nodes)) {
      if (n.type === 'choice') for (const o of n.options) expect(o.text.raw).not.toMatch(/ハルト/)
      if (n.type === 'line' || n.type === 'choice' || n.type === 'input') {
        expect(n.text?.raw ?? '').not.toMatch(/ハルト/)
        expect(n.hints.ja.raw + n.hints.en).not.toMatch(/ハルト|Haruto|boyfriend/)
      }
    }
  })

  it('the slip: leaving the mug on a bench gets a note, then only the two remaining options', () => {
    const mug = quest.nodes.mug
    if (mug?.type !== 'choice') throw new Error('mug')
    expect(mug.options.filter((o) => o.etiquette)).toHaveLength(1)
    const r = start('mug')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    const again = quest.nodes.mug_again
    if (again?.type !== 'choice') throw new Error('mug_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.every((o) => !o.etiquette)).toBe(true)
    r.choose(0)
    expect(r.state.flags.market_mug).toBe('returned')
    expect(nodeOf(r)).toBe('mug_return')
  })

  it.each(['おいしいです', '温かくておいしいです', '体が温まります', 'シナモンが効いています', 'ちょうどいい甘さです'])(
    'a plain taste reply (%s) branches to taste_plain on both drinks, which models 〜の味がする, then rejoins',
    (answer) => {
      for (const id of ['taste_choc', 'taste_wine']) {
        const r = start(id)
        expect(r.submit(answer)).toEqual({ correct: true })
        walk(r, ['taste_plain'])
        expect(nodeOf(r)).toBe('voice')
      }
    },
  )

  it('each drink accepts only its own flavours (chocolate; orange and wine); cinnamon goes on for both', () => {
    for (const [id, own, other] of [
      ['taste_choc', ['チョコレートの味がします', 'チョコの味がします'], ['オレンジの味がします', 'ワインの香りがします', 'シナモンとオレンジの味がします']],
      ['taste_wine', ['オレンジの味がします', 'ワインの香りがします', 'シナモンとオレンジの味がします'], ['チョコレートの味がします', 'チョコの味がします']],
    ] as const) {
      for (const a of [...own, 'シナモンの味がします', 'シナモンの味がちょっとします', 'いい香りがします']) {
        const r = start(id)
        expect(r.submit(a), `${id} ${a}`).toEqual({ correct: true })
        expect(nodeOf(r)).toBe('sip_more')
      }
      for (const a of other) expect(start(id).submit(a), `${id} ${a}`).toEqual({ correct: false })
    }
  })

  it.each(['すごい人ですね', '楽しいです', '初めて来ました', '人が多くてびっくりしました'])(
    'a plain reply (%s) branches to how_plain, which models 来てみたら…, then rejoins',
    (answer) => {
      const r = start('how')
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, ['how_plain'])
      expect(nodeOf(r)).toBe('yama_story')
    },
  )

  it('both grammar targets are modelled on the way and named in the hints', () => {
    expect(textOf(quest, 'arrive')).toContain('行ってみたら、すごい人だった')
    expect(textOf(quest, 'stalls')).toContain('いい匂いがする')
    expect(textOf(quest, 'bells')).toContain('鈴の音もする')
    expect(textOf(quest, 'voice')).toContain('声がした')
    expect(textOf(quest, 'voice')).toContain('振り向いたら')
    expect(textOf(quest, 'taste_plain')).toContain('シナモンの味がする')
    expect(textOf(quest, 'how_plain')).toContain('来てみたら')
    expect(textOf(quest, 'yama_story')).toContain('来たら')
    expect(textOf(quest, 'bigger')).toContain('気がします')
    expect(textOf(quest, 'menu')).toContain('と書いてある')
    expect(inputOf(quest, 'taste_choc').hints.ja.raw).toContain('〜の味がします')
    expect(inputOf(quest, 'taste_wine').hints.ja.raw).toContain('〜の味がします')
    expect(textOf(quest, 'how_plain')).toMatch(/^そうですか。/)
    expect(inputOf(quest, 'how').hints.ja.raw).toContain('来てみたら')
    // Both drinks carry cinnamon, so the taste target fits either order.
    expect(textOf(quest, 'served_choc')).toContain('シナモン')
    expect(textOf(quest, 'served_wine')).toContain('シナモン')
  })

  it('every accepted answer, in kanji and in kana, goes on (two profiles)', () => {
    for (const q of [quest, other]) {
      for (const id of ['order', 'taste_choc', 'taste_wine', 'how']) {
        const n = inputOf(q, id)
        const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
        for (const [answers, next] of groups) {
          for (const a of answers) {
            for (const typed of [a.raw, a.readingNorm]) {
              const r = start(id, q)
              expect(r.submit(typed), typed).toEqual({ correct: true })
              expect(nodeOf(r), typed).toBe(next)
            }
          }
        }
      }
    }
  })

  it.each([
    ['order', 'はい'],
    ['order', '一つください'],
    ['order', 'ソーセージをください'],
    ['taste_choc', 'はい'],
    ['taste_choc', 'シナモン'],
    ['taste_choc', 'まずいです'],
    ['taste_choc', '熱いです'],
    ['taste_wine', 'ちょっと甘いです'],
    ['taste_wine', 'シナモンの味が強いです'],
    ['how', 'はい'],
    ['how', 'いいえ'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the authoring minimums and has its park slot after day20-gift, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day20-market')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day20.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day20-market')).toBeGreaterThan(ids.indexOf('day20-gift'))
    expect(ids.indexOf('day20-market')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day20-market')).toMatchObject({ location: 'station', time: '夕方', away: 'park' })
  }, 120000)
})
