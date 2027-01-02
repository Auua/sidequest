// Scripted playthrough of the real day40-delay quest (content/quests/day40/delay.yaml) with QuestRunner.
// Day 40, the town station on a snowy morning: the 運行情報 board, Vそうです (appearance) for when the trains will run and
// when she'll get in, せいで for the reason on the phone to 部長 (etiquette: call before the start of work).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day40/delay.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 40,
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
const textOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day40-delay playthrough', () => {
  it('main path: board, the stranger, the bus, the call with せいで and そうです, the certificate, the queue', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'board', 'look', 'stranger'])
    expect(nodeOf(r)).toBe('stranger_q')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('九時ごろ動きそうです')).toEqual({ correct: true })
    walk(r, ['stranger_reply'])
    expect(nodeOf(r)).toBe('decide')
    r.choose(0)
    walk(r, ['bus_plan'])
    expect(nodeOf(r)).toBe('call_when')
    r.choose(0)
    expect(nodeOf(r)).toBe('reason_q')
    expect(r.submit('朝早くにすみません。雪のせいで電車が止まっています')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('time_q')
    expect(r.submit('九時半ごろになりそうです')).toEqual({ correct: true })
    walk(r, ['buchou_ok'])
    expect(nodeOf(r)).toBe('bye')
    r.choose(0)
    walk(r, ['gate', 'bus', 'stranger_bus'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    for (const w of ['改札', '大雪', '影響', '見合わせる', '再開', '見込み', '振替輸送', 'しばらく', '動く', '間に合う', '混む', '始業', '連絡', '滑る', '遅延証明書', '定期券', '列', 'お互い']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-sou-desu-yousou', 'g-sei-de']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
    expect(r.state.flags).toEqual({})
  })

  it('waiting first: the snow gets heavier and she takes the bus after all', () => {
    const r = start('decide')
    r.choose(1)
    walk(r, ['wait_line', 'bus_plan'])
    expect(nodeOf(r)).toBe('call_when')
  })

  it.each(['九時ごろです', '九時ごろ再開するそうです', '九時ごろの見込みです', '九時'])(
    'a plain or hearsay answer to the stranger (%s) branches to stranger_plain, then rejoins',
    (answer) => {
      const r = start('stranger_q')
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, ['stranger_plain'])
      expect(nodeOf(r)).toBe('stranger_reply')
    },
  )

  it.each(['雪で電車が止まっています', '大雪の影響で電車が止まっています', '電車が止まっています', '遅れそうです'])(
    'a reason without せいで (%s) branches to reason_plain, where 部長 says it with せいで, then rejoins',
    (answer) => {
      const r = start('reason_q')
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, ['reason_plain'])
      expect(nodeOf(r)).toBe('time_q')
    },
  )

  it.each([
    ['九時半ごろに着きます', 'time_plain'],
    ['三十分遅れます', 'time_plain'],
    ['十時ごろになりそうです', 'time_late'],
    ['一時間ぐらい遅れそうです', 'time_late'],
  ])('time_q: %s goes to %s, then rejoins at buchou_ok', (answer, node) => {
    const r = start('time_q')
    expect(r.submit(answer)).toEqual({ correct: true })
    walk(r, [node])
    expect(nodeOf(r)).toBe('buchou_ok')
  })

  it('slip: "explain when I get in" gets a note, then only the two good options', () => {
    const r = start('call_when')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('call_again')
    const again = quest.nodes.call_again
    if (again?.type !== 'choice') throw new Error('call_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.every((o) => !o.etiquette && o.next === 'reason_q')).toBe(true)
    r.choose(1)
    expect(nodeOf(r)).toBe('reason_q')
  })

  it('the second goodbye also reaches the gate', () => {
    const r = start('bye')
    r.choose(1)
    expect(nodeOf(r)).toBe('gate')
  })

  it('the scene shows what the answers need', () => {
    expect(textOf('board')).toContain('九時ごろの見込み')
    expect(textOf('bus_plan')).toContain('九時半ごろになりそう')
    expect(textOf('reason_plain')).toContain('雪のせいで')
    expect(textOf('stranger_plain')).toContain('来なさそう')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const id of ['stranger_q', 'reason_q', 'time_q']) {
      const n = inputOf(id)
      const all = [{ list: n.accept, next: n.next }, ...(n.branches ?? []).map((b) => ({ list: b.accept, next: b.next }))]
      for (const { list, next } of all) {
        for (const a of list) {
          for (const typed of [a.raw, a.readingNorm]) {
            const r = start(id)
            expect(r.submit(typed), typed).toEqual({ correct: true })
            expect(nodeOf(r), typed).toBe(next)
          }
        }
      }
    }
  }, 120000)

  it.each([
    ['stranger_q', 'わかりません'],
    ['stranger_q', '十時ごろ動きそうです'],
    ['reason_q', 'すみません'],
    ['reason_q', '寝坊しました'],
    ['time_q', '九時ごろになりそうです'],
    ['time_q', 'はい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the authoring minimums and has its station slot before the review on day 40', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day40-delay')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    const day = parseDayYaml(readFileSync('content/days/day40.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day40-delay')).toBeLessThan(ids.indexOf('review'))
    const slot = day.slots.find((s) => 'quest' in s && s.quest === 'day40-delay')
    expect(slot).toMatchObject({ location: 'station', time: '朝' })
    expect(slot && 'away' in slot ? slot.away : undefined).toBeUndefined()
  }, 120000)
})
