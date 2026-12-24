// Scripted playthrough of the real day96-after quest (content/quests/day96/after.yaml) with QuestRunner.
// Day 96, 夜 at home (Fri 5 Mar, f-m only, phone): LINE with ハルト after the 送別会; the speech, a photo (slip: posting
// the team's photo on SNS without asking), tanaka_knows → the secret line, typed: 七時の新幹線; ながらも, 込む review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day96/after.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 96,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
/** Every accepted answer of an input, as written and in kana, reaches its target. */
const allAccepted = (id: string) => {
  const n = inputOf(id)
  for (const a of n.accept) {
    for (const typed of [a.raw, a.readingNorm]) {
      const r = start(id)
      expect(r.submit(typed), typed).toEqual({ correct: true })
      expect(nodeOf(r), typed).toBe(n.next)
    }
  }
}

const play = (flags: StoryState['flags'], replyPick: number, photoPick: number, train: string, nightPick: number) => {
  const r = new QuestRunner(quest, fresh(flags))
  walk(r, ['home', 'h_msg'])
  r.choose(replyPick)
  walk(r, ['h_proud', 'told_nakamura', 'h_nakamura', 'h_photo'])
  r.choose(photoPick)
  walk(r, ['h_flowers', flags.tanaka_knows === 'yes' ? 'h_secret' : 'h_tanaka', 'h_tomorrow'])
  expect(r.submit(train)).toEqual({ correct: true })
  walk(r, ['h_early', 'alarm', 'h_grandpa'])
  r.choose(nightPick)
  walk(r, ['h_night', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day96-after playthrough', () => {
  it('no flags: h_tanaka; partner +1; ながらも and 込む taught', () => {
    const r = play({}, 0, 0, '七時の新幹線', 0)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    expect(r.state.taughtToday).toContain('grammar:g-nagaramo')
    expect(r.state.taughtToday).toContain('grammar:g-komu')
  })

  it('tanaka_knows = yes: the secret line', () => {
    const r = play({ tanaka_knows: 'yes' }, 1, 1, '朝七時です', 1)
    expect(r.state.relationships).toEqual({ partner: 1 })
  })

  it('the tanaka branch: no／unset → h_tanaka', () => {
    expect(nodeOf(start('tanaka'))).toBe('h_tanaka')
    expect(nodeOf(start('tanaka', { tanaka_knows: 'no' }))).toBe('h_tanaka')
    expect(nodeOf(start('tanaka', { tanaka_knows: 'yes' }))).toBe('h_secret')
  })

  it('slip: posting on SNS gets a note, then only the two private options', () => {
    expect(choiceOf('photo').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('photo')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('photo_again')
    const again = choiceOf('photo_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('SNSに載せる'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('photo_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('h_flowers')
    }
  })

  it('every accepted answer goes on (train_q)', () => {
    allAccepted('train_q')
  })

  it.each(['八時', '六時', '明日', '新幹線', 'はい', '七時半', '六時の新幹線', '朝'])('train_q rejects %s', (a) => {
    expect(start('train_q').submit(a)).toEqual({ correct: false })
  })

  it('is f-m only, phone, and meets the authoring minimums', () => {
    const parsed = parseQuestYaml(SRC)
    expect(parsed.profiles).toEqual(['f-m'])
    expect(parsed.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day96.yaml: the LINE slot follows the party, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day96.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day96-after', location: 'home', time: '夜' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
