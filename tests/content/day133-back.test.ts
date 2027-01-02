// Scripted playthrough of the real day133-back quest (content/quests/day133/back.yaml) with QuestRunner.
// Day 133, 夕方 back in town (Sun 11 Apr, all profiles): the 十二時 train back, 葉桜, the 引き出物, the wedding photos
// (posting the bride's photo at once is the slip), the thank-you LINE to 恵子おばさん (typed thanks; typed 写真を
// お送りします, お～する review). No flags; f-m: ハルト's present out of the wardrobe.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day133/back.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 133,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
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

describe('day133-back playthrough', () => {
  it.each([
    [0, '昨日はありがとうございました', '写真をお送りします'],
    [1, '昨日はお世話になりました', '昨日撮った写真を送ります'],
    [2, '昨日はありがとう', '写真、お送りしますね'],
  ])('sns %i, thanks %s, photos %s → the end; no flags, review grammar taught', (sns, thanks, photo) => {
    for (const q of [fm, mm]) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['train', 'walk', 'room', 'hikidemono', 'catalog', 'photos'])
      r.choose(sns)
      if (sns === 2) {
        expect(r.view().kind).toBe('feedback')
        r.advance()
        expect(nodeOf(r)).toBe('sns_again')
        r.choose(0)
      }
      walk(r, ['decide'])
      expect(r.submit('ただいま')).toEqual({ correct: false })
      expect(r.submit(thanks)).toEqual({ correct: true })
      expect(nodeOf(r)).toBe('photo_in')
      expect(r.submit('写真')).toEqual({ correct: false })
      expect(r.submit(photo)).toEqual({ correct: true })
      walk(r, ['send', 'keiko_reply', 'keiko_2'])
      r.choose(sns % 2)
      walk(r, ['keiko_3', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      for (const g of ['g-o-suru', 'g-ta-noun']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: posting the bride at once gets a note, then only asking or sending', () => {
    const opts = choiceOf(fm, 'sns').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('今すぐ載せよう')
    const again = choiceOf(fm, 'sns_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.next).toBe('decide')
  })

  it('variants: スーツ and 弟 for male players; the f-m close takes out ハルト\'s present, others mention work', async () => {
    expect(lineOf(fm, 'room').text.raw).toContain('ドレス')
    expect(lineOf(mm, 'room').text.raw).toContain('スーツを')
    expect(lineOf(fm, 'keiko_2').text.raw).toContain('妹')
    expect(lineOf(mm, 'keiko_2').text.raw).toContain('弟')
    expect(lineOf(fm, 'close').text.raw).toContain('紺のリボン')
    expect(lineOf(fm, 'close').text.raw).toContain('七時')
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      const q = await compileFixture(SRC, p)
      expect(lineOf(q, 'close').text.raw).toContain('藤井さん')
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ|ルーチェ/)
    }
  }, 60000)

  it('canon: the 十二時 train, in town at 四時ごろ, 葉桜, お見せする', () => {
    expect(lineOf(fm, 'train').text.raw).toContain('十二時の新幹線')
    expect(lineOf(fm, 'train').text.raw).toContain('四時ごろ')
    expect(lineOf(fm, 'walk').text.raw).toContain('葉桜')
    expect(lineOf(fm, 'keiko_reply').text.raw).toContain('お見せする')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day133-back')
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day133.yaml: home 夕方 with spawn: station after the 実家, then the review at home', () => {
    const day = parseDayYaml(readFileSync('content/days/day133.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day133-back', location: 'home', time: '夕方', spawn: 'station' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
