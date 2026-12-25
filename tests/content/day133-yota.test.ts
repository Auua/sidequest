// Scripted playthrough of the real day133-yota quest (content/quests/day133/yota.yaml) with QuestRunner.
// Day 133, 朝 at the 実家 (Sun 11 Apr, all profiles): 健太さん's family drop by; 陽太くん in his junior-high blazer
// (typed congratulations; a compliment alone branches), the 月見寺 お守り (naming the price is the slip), さくらちゃん's
// bell charm per omamori_sakura (unset → only 陽太くん's), the wedding photos (typed: Vた＋N). Targets g-ta-noun and
// g-hodo-degree on every path. No flags set.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day133/yota.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (flags: Record<string, string | boolean> = {}): StoryState => ({
  day: 133,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mm = await compileFixture(SRC, 'm-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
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

const play = (q: CompiledQuest, flags: Record<string, string | boolean>, greet: string, slip: boolean, photo: string) => {
  const r = new QuestRunner(q, fresh(flags))
  walk(r, ['open', 'photos', 'obaachan_happy', 'chime', 'kenta_hi', 'uniform', 'grow', 'yota_hi'])
  expect(nodeOf(r)).toBe('greet_in')
  expect(r.submit('おはよう')).toEqual({ correct: false })
  expect(r.submit(greet)).toEqual({ correct: true })
  if (!greet.includes('おめでとう')) walk(r, ['yota_proud'])
  walk(r, ['yota_thanks', 'pass', 'kenta_train'])
  expect(nodeOf(r)).toBe('omamori')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('omamori_again')
    r.choose(1)
  } else r.choose(0)
  walk(r, ['give'])
  if (flags.omamori_sakura === true) walk(r, ['sakura_give', 'sakura_thanks'])
  walk(r, ['kenta_like', 'yota_bag'])
  expect(nodeOf(r)).toBe('photo_in')
  expect(r.submit('写真')).toEqual({ correct: false })
  expect(r.submit(photo)).toEqual({ correct: true })
  walk(r, ['yota_photo', 'obaachan_photo', 'leave'])
  r.choose(slip ? 1 : 0)
  walk(r, ['yota_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day133-yota playthrough', () => {
  it.each([
    [{ omamori_sakura: true }, '入学おめでとう', false, '昨日、結婚式で撮った写真だよ'],
    [{ omamori_sakura: false }, '制服、似合ってるね', true, '結婚式の写真'],
    [{}, '陽太くん、中学入学おめでとう', false, '結婚式で撮った写真'],
  ])('flags %o, greet %s, slip %s → targets taught, no flags set', (flags, greet, slip, photo) => {
    for (const q of [fm, mm]) {
      const r = play(q, flags, greet, slip, photo)
      expect(r.state.flags).toEqual(flags)
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-ta-noun', 'g-hodo-degree', 'g-chan-kun']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('omamori_sakura: true gives さくらちゃん the bell charm; false or unset skips her', () => {
    const seen = (flags: Record<string, boolean>) => {
      const r = new QuestRunner({ ...fm, start: 'give' }, fresh(flags))
      r.advance()
      return nodeOf(r)
    }
    expect(seen({ omamori_sakura: true })).toBe('sakura_give')
    expect(seen({ omamori_sakura: false })).toBe('kenta_like')
    expect(seen({})).toBe('kenta_like')
  })

  it('slip: naming the price gets a note, then only the two kind hand-overs', () => {
    const opts = choiceOf(fm, 'omamori').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('八百円')
    const again = choiceOf(fm, 'omamori_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('円')
  })

  it('targets: Vた＋N and ほど on lines every profile sees', () => {
    for (const q of [fm, mm]) {
      expect(lineOf(q, 'photos').text.raw).toContain('結婚式で撮った写真')
      expect(lineOf(q, 'uniform').text.raw).toContain('卒業式で着た')
      expect(lineOf(q, 'pass').text.raw).toContain('買いに行った定期券')
      expect(choiceOf(q, 'omamori').text?.raw).toContain('月見寺で買ったお守り')
      expect(lineOf(q, 'obaachan_happy').text.raw).toContain('泣きたいほど')
      expect(lineOf(q, 'grow').text.raw).toContain('見違えるほど')
      expect(lineOf(q, 'kenta_like').text.raw).toContain('行きたいほど')
    }
  })

  it('variants: children say {player}くん to male players; ハルト only in f-m', async () => {
    expect(lineOf(fm, 'yota_hi').text.raw).toContain('ちゃん、おはよう')
    expect(lineOf(mm, 'yota_hi').text.raw).toContain('くん、おはよう')
    expect(lineOf(mm, 'sakura_thanks').text.raw).toContain('くん')
    expect(lineOf(fm, 'close').text.raw).toContain('ハルトの誕生日')
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
  }, 60000)

  it('canon: 十時すぎ, the 十二時 新幹線, leave at 十一時', () => {
    expect(lineOf(fm, 'chime').text.raw).toContain('十時すぎ')
    expect(lineOf(fm, 'leave').text.raw).toContain('十二時')
    expect(lineOf(fm, 'close').text.raw).toContain('十一時')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day133-yota')
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day133.yaml: the 実家 morning first (no-walk slot)', () => {
    const day = parseDayYaml(readFileSync('content/days/day133.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day133-yota', location: 'away', away: 'jikka', time: '朝' })
  })
})
