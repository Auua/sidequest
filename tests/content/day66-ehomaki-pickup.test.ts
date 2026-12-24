// Scripted playthrough of the real day66-ehomaki-pickup quest (content/quests/day66/ehomaki-pickup.yaml) with QuestRunner.
// Day 66, 夜: collecting the reserved 恵方巻 at the konbini and eating it at home facing 北北西; ますように review.
// Reads ehomaki_kind (seafood; else classic), ehomaki_size (whole; else half), ehomaki_wish (work | family | year | haruto;
// unset → an unnamed wish). Sets none.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day66/ehomaki-pickup.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 66,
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
const lineText = (id: string) => {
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

describe('day66-ehomaki-pickup playthrough', () => {
  it('good path with day-61 flags: queue, the pickup sentence, classic half, the work wish, eaten in silence', () => {
    const flags = { ehomaki_size: 'half', ehomaki_kind: 'classic', ehomaki_wish: 'work' }
    const r = new QuestRunner(quest, fresh(flags))
    walk(r, ['arrive'])
    expect(nodeOf(r)).toBe('queue')
    r.choose(1)
    expect(nodeOf(r)).toBe('pickup_q')
    expect(r.submit('恵方巻をください')).toEqual({ correct: false })
    expect(r.submit('予約していた恵方巻を受け取りに来ました')).toEqual({ correct: true })
    walk(r, ['clerk_slip', 'hand', 'classic_half'])
    expect(nodeOf(r)).toBe('confirm')
    r.choose(1)
    walk(r, ['clerk_bye', 'home', 'wish_work', 'eat', 'after'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual(flags)

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(12)
    expect(taught).toEqual(expect.arrayContaining(['word:拝見', 'word:方位磁石', 'word:一口', 'grammar:g-masu-you-ni']))
  })

  it.each([
    [{ ehomaki_kind: 'classic', ehomaki_size: 'half' }, 'classic_half'],
    [{ ehomaki_kind: 'classic', ehomaki_size: 'whole' }, 'classic_whole'],
    [{ ehomaki_kind: 'seafood', ehomaki_size: 'half' }, 'seafood_half'],
    [{ ehomaki_kind: 'seafood', ehomaki_size: 'whole' }, 'seafood_whole'],
    [{}, 'classic_half'],
    [{ ehomaki_kind: 'seafood' }, 'seafood_half'],
    [{ ehomaki_size: 'whole' }, 'classic_whole'],
  ])('the roll follows the day-61 flags %j → %s', (flags, line) => {
    const r = start('hand', flags)
    r.advance()
    expect(nodeOf(r)).toBe(line)
    r.advance()
    expect(nodeOf(r)).toBe('confirm')
  })

  it('each roll line names the kind and size the player reserved', () => {
    expect(lineText('classic_half')).toContain('定番恵方巻のハーフ')
    expect(lineText('classic_whole')).toContain('定番恵方巻、一本')
    expect(lineText('seafood_half')).toContain('海鮮恵方巻のハーフ')
    expect(lineText('seafood_whole')).toContain('海鮮恵方巻、一本')
  })

  it.each([
    ['work', 'wish_work', '仕事がうまくいきますように'],
    ['family', 'wish_family', '家族がみんな元気でいられますように'],
    ['year', 'wish_year', 'いい一年になりますように'],
    ['haruto', 'wish_haruto', 'ハルトと、ずっと仲良くいられますように'],
    [undefined, 'wish_none', '叶いますように'],
  ])('ehomaki_wish %s → %s (ますように in her thoughts)', (wish, line, text) => {
    const r = start('home', wish ? { ehomaki_wish: wish } : {})
    r.advance()
    expect(nodeOf(r)).toBe(line)
    expect(lineText(line)).toContain(text)
    r.advance()
    expect(nodeOf(r)).toBe('eat')
  })

  it('only wish_haruto names ハルト, and only the f-m flag value reaches it', () => {
    for (const id of ['wish_work', 'wish_family', 'wish_year', 'wish_none', 'eat', 'after', 'home']) expect(lineText(id)).not.toContain('ハルト')
  })

  it('slip: fetching it from the back fridge gets a note, then only the two good options', () => {
    const c = choiceOf('queue')
    const slip = c.options.findIndex((o) => o.etiquette)
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    expect(c.options[slip]?.text.raw).toContain('自分で取りに行こう')
    const r = start('queue')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('queue_again')
    expect(choiceOf('queue_again').options.map((o) => [o.text.raw, o.next, o.etiquette])).toEqual(
      c.options.filter((o) => !o.etiquette).map((o) => [o.text.raw, 'pickup_q', undefined]),
    )
  })

  it('confirm is all fine', () => {
    for (const o of choiceOf('confirm').options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('clerk_bye')
    }
  })

  it('the clerk wishes her a good year; she faces 北北西 and eats in silence; the 豆まき is next at eight', () => {
    expect(lineText('clerk_bye')).toContain('いい一年になりますように')
    expect(lineText('home')).toContain('北北西')
    expect(lineText('eat')).toContain('最後まで黙って食べる')
    expect(lineText('after')).toContain('八時からは、お隣の中島さんの家で豆まき')
  })

  it('every accepted answer of pickup_q, in kanji and in kana, goes on', () => {
    const n = inputOf('pickup_q')
    expect(n.branches ?? []).toEqual([])
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('pickup_q')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('clerk_slip')
      }
    }
  })

  it.each(['はい', '恵方巻をください', '恵方巻を予約したいです', '恵方巻を予約します', '控えです', 'こんばんは'])('pickup_q rejects %s', (answer) => {
    expect(start('pickup_q').submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot on day 66 at the konbini 夜, after the office and before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day66-ehomaki-pickup')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day66.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day66-setsubun-office')).toBeLessThan(ids.indexOf('day66-ehomaki-pickup'))
    expect(ids.indexOf('day66-ehomaki-pickup')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day66-ehomaki-pickup')).toMatchObject({ location: 'konbini', time: '夜' })
  })
})
