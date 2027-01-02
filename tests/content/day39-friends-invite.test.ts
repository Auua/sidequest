// Scripted playthrough of the real day39-friends-invite quest (content/quests/day39/friends-invite.yaml) with QuestRunner.
// Day 39 (f-m), LINE: ハルト's friends 大輔 and 彩 want to meet her (Sat 9 Jan 七時, まるや); 伝聞そうです.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day39/friends-invite.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 39,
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
describe('day39-friends-invite playthrough', () => {
  it('good path: 七草がゆ, the invitation, 彩さん, Saturday, まるや, the goodbye', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['home', 'h_open'])
    expect(nodeOf(r)).toBe('nanakusa_q')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('一年間病気をしないそうだよ')).toEqual({ correct: true })
    walk(r, ['h_lol', 'h_friend', 'h_want'])
    expect(nodeOf(r)).toBe('ask_aya')
    r.choose(0)
    walk(r, ['h_aya'])
    expect(nodeOf(r)).toBe('free_q')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('空いてるよ')).toEqual({ correct: true })
    walk(r, ['h_maruya'])
    expect(nodeOf(r)).toBe('maruya_q')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('うん、忘年会で行った')).toEqual({ correct: true })
    walk(r, ['h_loud'])
    r.choose(0)
    walk(r, ['h_bye', 'close'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    expect(taught).toEqual(expect.arrayContaining(['word:旅行会社', 'word:彼女', 'word:看護師', 'word:安心', 'grammar:g-sou-desu-denbun']))
    expect(taught).not.toContain('word:夜勤')    // h_only_sat only
    expect(taught).not.toContain('word:忘年会')  // h_maruya_where only
    expect(r.state.relationships).toEqual({ partner: 1 })
    expect(r.state.flags).toEqual({})
  })

  it('the lines carry 伝聞そうです and the ruling-3 facts', () => {
    expect(lineText('h_want')).toContain('会いたいそうだ')
    expect(lineText('h_want')).toContain('会いたいって言ってる')
    expect(lineText('h_aya')).toContain('大輔によると')
    expect(lineText('h_aya')).toContain('看護師')
    expect(lineText('h_echo')).toContain('しないそうだ')
    expect(lineText('h_friend')).toContain('旅行会社')
    expect(inputOf('free_q').text.raw).toContain('土曜の夜')
    expect(inputOf('free_q').text.raw).toContain('七時に駅前のまるや')
    expect(lineText('close')).toContain('七時　まるや')
  })

  it('slip: only the bare names get a note, then only the two ways with さん', () => {
    const c = choiceOf('ask_aya')
    const slip = c.options.findIndex((o) => o.etiquette)
    expect(c.options[slip]?.text.raw).toContain('大輔と彩')
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    for (const o of c.options) if (!o.etiquette) expect(o.text.raw).toContain('彩さん')
    const r = start('ask_aya')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('aya_again')
    expect(r.state.relationships).toEqual({})
    const a = choiceOf('aya_again')
    expect(a.options.length).toBe(2)
    for (const o of a.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('h_aya')
      expect(o.text.raw).toContain('彩さん')
    }
  })

  it('both messages for 大輔 and 彩 go on', () => {
    for (const o of choiceOf('message').options) expect(o.next).toBe('h_bye')
  })

  it.each([
    ['nanakusa_q', '病気をしないため', ['h_echo'], 'h_friend'],
    ['nanakusa_q', '胃を休めるんだって', ['h_echo'], 'h_friend'],
    ['nanakusa_q', '病気にならないらしいよ', ['h_echo'], 'h_friend'],
    ['free_q', '土曜日はちょっと', ['h_only_sat', 'make_room'], 'h_maruya'],
    ['free_q', 'ごめん、行けない', ['h_only_sat', 'make_room'], 'h_maruya'],
    ['maruya_q', '知らない', ['h_maruya_where'], 'h_loud'],
    ['maruya_q', 'どこ？', ['h_maruya_where'], 'h_loud'],
  ])('%s: %s branches through %j, then rejoins at %s', (id, answer, path, rejoin) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    walk(r, path)
    expect(nodeOf(r)).toBe(rejoin)
  })

  it('the branch lines teach 伝聞そうです, 夜勤 and 忘年会', () => {
    const e = start('h_echo')
    e.advance()
    expect(e.state.taughtToday).toContain('grammar:g-sou-desu-denbun')
    const s = start('h_only_sat')
    s.advance()
    expect(s.state.taughtToday).toEqual(expect.arrayContaining(['word:夜勤', 'grammar:g-sou-desu-denbun']))
    const m = start('h_maruya_where')
    m.advance()
    expect(m.state.taughtToday).toContain('word:忘年会')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['nanakusa_q', 'h_lol'],
      ['free_q', 'h_maruya'],
      ['maruya_q', 'h_loud'],
    ] as const) {
      for (const a of inputOf(id).accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  }, 60000)

  it.each([
    ['nanakusa_q', 'うん'],
    ['nanakusa_q', '作ったよ'],
    ['nanakusa_q', 'おいしいから'],
    ['free_q', 'うん'],
    ['free_q', 'はい'],
    ['maruya_q', 'うん'],
    ['maruya_q', '居酒屋'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only and has its slot after requirements, before the review on day 39', async () => {
    expect(quest.profiles).toEqual(['f-m'])
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day39.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids).toEqual(['day39-requirements', 'day39-friends-invite', 'review'])
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day39-friends-invite')).toMatchObject({ location: 'home', time: '夜' })
  })
})
