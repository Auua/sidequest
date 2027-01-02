// Scripted playthrough of the real day101-wedding-invite quest (content/quests/day101/wedding-invite.yaml) with QuestRunner.
// Day 101, 朝 at home (Wed 10 Mar, all profiles): 美咲ちゃん's invitation, 母's LINE (deadline typed with って書いてある;
// とのことです), the reply card (typed: 御芳名ってどういう意味; blacking out 御欠席 is the slip), the message, typed: post it
// today; 美咲ちゃん on LINE. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day101/wedding-invite.yaml', 'utf8')
let quest: CompiledQuest
let male: CompiledQuest
const fresh = (): StoryState => ({
  day: 101,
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

const play = (q: CompiledQuest, deadline: string, via: string[], pick: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['morning', 'invite', 'thought'])
  expect(nodeOf(r)).toBe('deadline_q')
  expect(r.submit('四月十日')).toEqual({ correct: false })
  expect(r.submit(deadline)).toEqual({ correct: true })
  walk(r, [...via, 'mama_deadline', 'mama_misaki', 'hagaki'])
  expect(nodeOf(r)).toBe('fuyou_q')
  expect(r.submit('芳名')).toEqual({ correct: false })
  expect(r.submit('御芳名ってどういう意味？')).toEqual({ correct: true })
  walk(r, ['mama_fuyou', 'mama_rule'])
  r.choose(pick)
  walk(r, ['written', 'omote'])
  r.choose(pick)
  walk(r, ['message_done'])
  expect(nodeOf(r)).toBe('post_q')
  expect(r.submit('明日出すね')).toEqual({ correct: false })
  expect(r.submit('今日、会社の帰りに郵便局で出すね')).toEqual({ correct: true })
  walk(r, ['mama_photo', 'misaki_line'])
  r.choose(pick)
  walk(r, ['misaki_reply', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day101-wedding-invite playthrough', () => {
  it.each([
    ['三月二十日までって書いてある', [], 0],
    ['二十日までと書いてあります', [], 1],
    ['三月二十日までだよ', ['mama_plain'], 0],
  ])('deadline %s; no flags; とのことだ and と書いてある taught', (deadline, via, pick) => {
    for (const q of [quest, male]) {
      const r = play(q, deadline, via, pick)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-to-no-koto', 'g-to-kaite-aru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: blacking out 御欠席 gets a note, then only the two double-line options', () => {
    const opts = choiceOf(quest, 'shusseki').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('塗りつぶす')
    const r = start(quest, 'shusseki')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('shusseki_again')
    expect(choiceOf(quest, 'shusseki_again').options).toHaveLength(2)
    for (const i of [0, 1]) {
      const s = start(quest, 'shusseki_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('written')
    }
  })

  it('canon: the wedding facts, the deadline, the card etiquette, the invoice deadline', () => {
    const inv = lineOf(quest, 'invite').text.raw
    for (const s of ['四月十日（土曜日）', '挙式　午前十一時', '披露宴　正午', 'ホテルさくら坂', '三月二十日までに', '拓也　美咲']) expect(inv).toContain(s)
    expect(lineOf(quest, 'mama_deadline').text.raw).toContain('ぜひ来てほしいとのことです')
    expect(lineOf(quest, 'mama_rule').text.raw).toContain('「様」に直して')
    expect(lineOf(quest, 'written').text.raw).toContain('二重線')
    expect(lineOf(quest, 'close').text.raw).toContain('請求書の締め切り')
  })

  it('美咲ちゃん says {player}ちゃん to female players and {player}くん to male players', () => {
    expect(lineOf(quest, 'misaki_line').text.raw).toContain('{player}ちゃん')
    expect(lineOf(male, 'misaki_line').text.raw).toContain('{player}くん')
    expect(lineOf(male, 'misaki_reply').text.raw).toContain('{player}くん')
    for (const n of Object.values(quest.nodes)) if (n.type === 'line') expect(n.text.raw).not.toMatch(/ハルト|ユイ/)
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day101-wedding-invite')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day101.yaml: home 朝, then the post office, then the review at home', () => {
    const day = parseDayYaml(readFileSync('content/days/day101.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day101-wedding-invite', location: 'home', time: '朝' })
    expect(day.slots[1]).toEqual({ quest: 'day101-post-office', location: 'station', time: '夕方', away: 'post-office' })
    expect(day.slots[2]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
