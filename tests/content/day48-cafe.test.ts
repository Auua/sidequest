// Scripted playthrough of the real day48-cafe quest (content/quests/day48/cafe.yaml) with QuestRunner.
// Day 48, 夜, 駅前のカフェ (f-m): a calm date with ハルト after making up; reads phone_plan, sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day48/cafe.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 48,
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

describe('day48-cafe playthrough', () => {
  it('main path: order, work, the light plan, leaving the phone, forgiving, the onsen yes; partner +1, no flags set', () => {
    const r = new QuestRunner(quest, fresh({ phone_plan: 'light' }))
    walk(r, ['open', 'haruto_hi'])
    expect(nodeOf(r)).toBe('order')
    expect(r.submit('ありがとう')).toEqual({ correct: false })
    expect(r.submit('ホットのカフェラテにする')).toEqual({ correct: true })
    walk(r, ['back', 'haruto_work'])
    expect(nodeOf(r)).toBe('work_reply')
    r.choose(0)
    walk(r, ['haruto_promise', 'talk_light', 'haruto_plan', 'talk_grandma', 'buzz'])
    expect(nodeOf(r)).toBe('phone')
    r.choose(0)
    walk(r, ['haruto_monday'])
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('もういいよ')).toEqual({ correct: true })
    walk(r, ['haruto_onsen'])
    expect(r.submit('いいね、行きたい')).toEqual({ correct: true })
    walk(r, ['haruto_yes', 'closing', 'walk', 'haruto_bye', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ phone_plan: 'light' })
    expect(r.state.relationships).toEqual({ partner: 1 })

    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(15)
    expect(words.length).toBeLessThanOrEqual(22)
    expect(taught).toEqual(
      expect.arrayContaining(['word:顔色', 'word:引き継ぐ', 'word:落ち着く', 'word:温泉', 'word:閉店', 'grammar:g-you-ni-mieru', 'grammar:g-mitai']),
    )
  })

  it('phone_plan branch: standard → talk_standard, light or unset → talk_light', () => {
    for (const [flags, want] of [[{ phone_plan: 'standard' }, 'talk_standard'], [{ phone_plan: 'light' }, 'talk_light'], [{}, 'talk_light']] as const) {
      const r = start('haruto_promise', { ...flags })
      r.advance()
      expect(nodeOf(r)).toBe(want)
    }
    expect(lineText('talk_light')).toContain('ライトプラン')
    expect(lineText('talk_standard')).toContain('スタンダードプラン')
  })

  it('work_reply: all three warm, each partner +1', () => {
    for (const o of choiceOf('work_reply').options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('haruto_promise')
      expect(o.effects?.relationships).toEqual({ partner: 1 })
    }
  })

  it('slip: reading the phone in silence gets a note, then only the two kind options', () => {
    const phone = choiceOf('phone')
    const slip = phone.options.findIndex((o) => o.etiquette)
    expect(phone.options.filter((o) => o.etiquette).length).toBe(1)
    expect(phone.options[slip]?.text.raw).toContain('黙って')
    const r = start('phone')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('phone_again')
    const again = choiceOf('phone_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('haruto_monday')
    }
  })

  it('onsen: not rushing him branches to haruto_soon, then the same close', () => {
    const r = start('onsen_q')
    expect(r.submit('落ち着いてからでいいよ')).toEqual({ correct: true })
    walk(r, ['haruto_soon', 'closing'])
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    const lists = [
      ['order', inputOf('order').accept, 'back'],
      ['forgive_q', inputOf('forgive_q').accept, 'haruto_onsen'],
      ['onsen_q', inputOf('onsen_q').accept, 'haruto_yes'],
      ['onsen_q', inputOf('onsen_q').branches?.[0]?.accept ?? [], 'haruto_soon'],
    ] as const
    for (const [id, list, next] of lists) {
      expect(list.length).toBeGreaterThan(0)
      for (const a of list) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['order', 'はい'],
    ['order', 'ビール'],
    ['forgive_q', 'うん'],
    ['onsen_q', 'うん'],
    ['onsen_q', '行かない'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only, with its station slot (away: cafe, 夜) last before the review on day 48', () => {
    expect(quest.profiles).toEqual(['f-m'])
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day48.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day48-cafe')).toBe(ids.indexOf('day48-grandma-video') + 1)
    expect(ids.indexOf('day48-cafe')).toBe(ids.indexOf('review') - 1)
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day48-cafe')).toMatchObject({ location: 'station', away: 'cafe', time: '夜' })
  })
})
