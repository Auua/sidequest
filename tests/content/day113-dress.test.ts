// Scripted playthrough of the real day113-dress quest (content/quests/day113/dress.yaml).
// Day 113, 夕方 at 駅ビルの服屋 (away clothes-shop; all profiles): a dress (female) / a suit (male) for 美咲ちゃん's
// wedding. X ことは X が／けど and 上（に） taught on every path; どんなに～ても review. Photographing the racks without
// asking is the slip. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day113/dress.yaml', 'utf8')
let quest: CompiledQuest
let male: CompiledQuest
const fresh = (): StoryState => ({
  day: 113,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  male = await compileFixture(SRC, 'm-m')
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
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day113-dress playthrough', () => {
  it.each([
    [0, false, 'clerk_photo'],
    [1, true, 'mirror_photo'],
  ] as const)('pick %i, just looking %s → %s; all three targets taught, no flags', (pick, justLook, photoNode) => {
    for (const [q, item] of [[quest, 'ワンピースを探しています'], [male, 'スーツを探しています']] as const) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['arrive'])
      expect(nodeOf(r)).toBe('look_q')
      expect(r.submit('はい')).toEqual({ correct: false })
      if (justLook) {
        expect(r.submit('見ているだけです')).toEqual({ correct: true })
        walk(r, ['just_look'])
      } else {
        expect(r.submit(pick ? item : '結婚式に着ていく服を探しています')).toEqual({ correct: true })
      }
      walk(r, ['corner', 'rack', 'show1', 'look1'])
      r.choose(pick)
      walk(r, ['show2', 'look2', 'show3'])
      expect(nodeOf(r)).toBe('try_q')
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('試着してもいいですか')).toEqual({ correct: true })
      walk(r, ['fit_room', 'in_room', 'clerk_check'])
      r.choose(pick)
      walk(r, [photoNode, 'mama_reply'])
      expect(nodeOf(r)).toBe('decide')
      expect(r.submit('はい')).toEqual({ correct: false })
      if (justLook) {
        expect(r.submit('もう少し考えます')).toEqual({ correct: true })
        walk(r, ['think_more'])
      }
      expect(r.submit('これにします')).toEqual({ correct: true })
      walk(r, ['price', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      for (const g of ['g-koto-wa-ga', 'g-ue-ni', 'g-donna-ni-temo']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: photographing the racks gets a note, then only the two photos of herself', () => {
    for (const q of [quest, male]) {
      const opts = choiceOf(q, 'photo').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('棚のを全部撮って')
      const r = start(q, 'photo')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['photo_slip'])
      expect(nodeOf(r)).toBe('photo_again')
      expect(choiceOf(q, 'photo_again').options).toHaveLength(2)
      const a = start(q, 'photo_again')
      a.choose(0)
      expect(nodeOf(a)).toBe('clerk_photo')
      const b = start(q, 'photo_again')
      b.choose(1)
      expect(nodeOf(b)).toBe('mirror_photo')
    }
  })

  it('targets and the purchase in the text (dress / suit)', () => {
    expect(lineOf(quest, 'rack').text.raw).toContain('どんなに探しても')
    expect(lineOf(quest, 'look1').text.raw).toContain('かわいいことはかわいいけど')
    expect(lineOf(quest, 'look2').text.raw).toContain('安いことは安いが')
    expect(lineOf(quest, 'show3').text.raw).toContain('お手頃な上に、ご自宅で洗える')
    expect(lineOf(quest, 'in_room').text.raw).toContain('きれいな上に、ポケットまである')
    expect(lineOf(quest, 'price').text.raw).toContain('二万四千八百円')
    expect(lineOf(male, 'look1').text.raw).toContain('かっこいいことはかっこいいけど')
    expect(lineOf(male, 'look2').text.raw).toContain('安いことは安いが')
    expect(lineOf(male, 'show3').text.raw).toContain('しわになりにくい上に')
    expect(lineOf(male, 'in_room').text.raw).toContain('軽い上に、内ポケットまである')
    expect(lineOf(male, 'price').text.raw).toContain('三万六千円')
  })

  it('decide: the male profile buys the tie, not the bolero', () => {
    const r = start(male, 'decide')
    expect(r.submit('ボレロも一緒にお願いします')).toEqual({ correct: false })
    expect(r.submit('ネクタイも一緒にお願いします')).toEqual({ correct: true })
  })

  it('compiles for every profile, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day113.yaml: station away clothes-shop 夕方, after the call, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day113.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day113-dress', location: 'station', away: 'clothes-shop', time: '夕方' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
