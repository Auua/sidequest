// Scripted playthrough of the real day17-bakery quest (content/quests/day17/bakery.yaml) with QuestRunner.
// Day 17 after work: the queue at 駅前のパン屋 for the prize-winning りんごパン (news-day17); what it is made from
// (Nから作られます) and the shop sign / newspaper clipping (〜によって).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day17/bakery.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 17,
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

describe('day17-bakery playthrough', () => {
  it('good path: join the queue, the sign, から作られています, order, the news, the clipping, home', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive'])
    expect(nodeOf(r)).toBe('queue')
    r.choose(0)
    walk(r, ['in_line', 'sign'])
    expect(nodeOf(r)).toBe('ask_made')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('県の小麦から作られています')).toEqual({ correct: true })
    walk(r, ['made_ok', 'turn'])
    expect(nodeOf(r)).toBe('ask_order')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('りんごパンを一つください')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('ask_hear')
    expect(r.submit('今朝のニュースで見ました')).toEqual({ correct: true })
    walk(r, ['hear_ok', 'baker_talk', 'clipping', 'handover', 'outside', 'close'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeLessThanOrEqual(21)
    expect(taught).toEqual(
      expect.arrayContaining(['word:列', 'word:生地', 'word:小麦', 'word:店主', 'word:焼きたて', 'grammar:g-kara-tsukurareru', 'grammar:g-niyotte']),
    )
    expect(taught).not.toContain('word:割り込み')
    expect(taught).not.toContain('word:本日')
  })

  it('the sign and the clipping carry the news: りんごパン, local apples, から作られています, によって', () => {
    const sign = quest.nodes.sign
    if (sign?.type !== 'line') throw new Error('sign is not a line')
    expect(sign.style).toBe('document')
    expect(sign.text.raw).toContain('小麦から作られています')
    expect(sign.text.raw).toContain('市内でとれたりんご')
    expect(sign.text.raw).toContain('店主によって')
    expect(sign.text.raw).toContain('お一人様二個まで')
    expect(lineText('clipping')).toContain('店主によって作られた「りんごパン」')
    expect(lineText('clipping')).toContain('一位に選ばれた')
    expect(lineText('arrive')).toContain('長い列')
    expect(lineText('outside')).toContain('列はさっきよりもっと長く')
    expect(lineText('made_ok')).toContain('から作られている')
    expect(lineText('made_side')).toContain('から作られている')
  })

  it('slip: only walking in past the queue gets a note, then only the two good options', () => {
    const r = start('queue')
    const queue = choiceOf('queue')
    const slip = queue.options.findIndex((o) => o.etiquette)
    expect(queue.options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('queue_again')
    const again = choiceOf('queue_again')
    expect(again.options.length).toBe(2)
    expect(again.options.map((o) => o.next)).toEqual(['in_line', 'last_man'])
    for (const o of again.options) expect(o.etiquette).toBeUndefined()
    r.choose(1)
    walk(r, ['last_man', 'in_line'])
  })

  it.each([
    ['ask_made', 'りんごがたくさん入っています', 'made_side', 'turn'],
    ['ask_made', 'りんごから作られています', 'made_side', 'turn'],
    ['ask_made', '県の小麦で作られています', 'made_side', 'turn'],
    ['ask_made', 'コンテストで一位になったパンです', 'made_side', 'turn'],
    ['ask_order', 'りんごパンを三つください', 'limit', 'ask_hear'],
    ['ask_hear', '列を見て', 'hear_side', 'baker_talk'],
    ['ask_hear', '友達に聞きました', 'hear_side', 'baker_talk'],
    ['ask_hear', '新聞で見ました', 'hear_side', 'baker_talk'],
    ['ask_order', 'りんごパンを四つにします', 'limit', 'ask_hear'],
  ])('%s: %s branches to %s, then rejoins at %s', (id, answer, branch, rejoin) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(branch)
    r.advance()
    expect(nodeOf(r)).toBe(rejoin)
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['ask_made', 'made_ok'],
      ['ask_order', 'ask_hear'],
      ['ask_hear', 'hear_ok'],
    ] as const) {
      for (const a of inputOf(id).accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['ask_made', '生地は県の小麦から作られていて、りんごがたくさん入っています'],
    ['ask_made', 'りんごがたくさん入っていて、生地は県の小麦から作られています'],
    ['ask_made', '地元の小麦から作ったパンです'],
    ['ask_order', '二つお願いします'],
    ['ask_order', 'りんごパンにします'],
    ['ask_hear', 'テレビのニュースで知りました'],
    ['ask_made', '県の小麦から作られているそうです'],
    ['ask_made', '県でとれた小麦から作られていて、市内でとれたりんごがたくさん入っています'],
    ['ask_order', '二つにします'],
    ['ask_order', 'りんごパンを一ついただけますか'],
    ['ask_hear', 'テレビで見ました'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['ask_made', 'はい'],
    ['ask_made', 'パンです'],
    ['ask_order', 'はい'],
    ['ask_hear', 'はい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its away slot between kohai-mistake and the review on day 17', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day17-bakery')
    const day = parseDayYaml(readFileSync('content/days/day17.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day17-bakery')).toBeGreaterThan(ids.indexOf('day17-kohai-mistake'))
    expect(ids.indexOf('day17-bakery')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day17-bakery')).toMatchObject({
      location: 'station',
      time: '夕方',
      away: 'bakery',
    })
  })
})
