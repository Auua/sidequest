// Scripted playthrough of the real day48-phone-plan quest (content/quests/day48/phone-plan.yaml) with QuestRunner.
// Day 48, 駅前の携帯ショップ: a cheaper plan, declining the extras; とは限らない, とても〜ない, 結構です. Sets phone_plan.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day48/phone-plan.yaml', 'utf8')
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

describe('day48-phone-plan playthrough', () => {
  it('light path: say why, the usage sheet, ライトプラン, a clear decline, no protection (phone_plan = light)', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'staff_hello'])
    expect(nodeOf(r)).toBe('say_why')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('プランを変えたいんですが')).toEqual({ correct: true })
    walk(r, ['staff_check', 'usage', 'thought', 'staff_compare', 'compare'])
    expect(nodeOf(r)).toBe('pick')
    expect(r.submit('たっぷりプランにします')).toEqual({ correct: false })
    expect(r.submit('ライトプランにします')).toEqual({ correct: true })
    walk(r, ['light_ok', 'video_offer'])
    expect(nodeOf(r)).toBe('video')
    r.choose(0)
    walk(r, ['declined', 'insure_offer'])
    expect(nodeOf(r)).toBe('insure')
    expect(r.submit('いいです')).toEqual({ correct: false })
    expect(r.submit('いえ、結構です')).toEqual({ correct: true })
    walk(r, ['insure_no', 'sum_light', 'staff_bye', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ phone_plan: 'light' })

    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(16)
    expect(words.length).toBeLessThanOrEqual(22)
    expect(taught).toEqual(
      expect.arrayContaining(['word:携帯', 'word:見直す', 'word:使用量', 'word:使い切る', 'word:比較', 'word:見放題', 'word:結構', 'word:補償',
        'word:承る', 'word:手続き', 'grammar:g-totemo-nai', 'grammar:g-to-wa-kagiranai']),
    )
  })

  it('standard path, the はい、結構です slip, protection taken (phone_plan = standard)', () => {
    const r = start('pick')
    expect(r.submit('スタンダードプランでお願いします')).toEqual({ correct: true })
    walk(r, ['standard_ok', 'video_offer'])
    const slip = choiceOf('video').options.findIndex((o) => o.etiquette)
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('video_again')
    r.choose(0)
    walk(r, ['declined', 'insure_offer'])
    expect(r.submit('お願いします')).toEqual({ correct: true })
    walk(r, ['insure_yes', 'sum_standard', 'staff_bye', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ phone_plan: 'standard' })
  })

  it('video: only はい、結構です is a slip; video_again offers only the two clear declines', () => {
    const video = choiceOf('video')
    expect(video.options.filter((o) => o.etiquette).length).toBe(1)
    expect(video.options.find((o) => o.etiquette)?.text.raw).toBe('はい、結構です。')
    for (const o of video.options) if (!o.etiquette) expect(o.next).toBe('declined')
    const again = choiceOf('video_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('declined')
      expect(o.text.raw).toContain('いえ')
    }
  })

  it('summary follows phone_plan (unset → light)', () => {
    for (const [flags, want] of [[{ phone_plan: 'standard' }, 'sum_standard'], [{ phone_plan: 'light' }, 'sum_light'], [{}, 'sum_light']] as const) {
      const r = start('insure_no', { ...flags })
      r.advance()
      expect(nodeOf(r)).toBe(want)
    }
  })

  it('documents and grammar lines', () => {
    for (const id of ['usage', 'compare', 'sum_light', 'sum_standard']) {
      const n = quest.nodes[id]
      if (n?.type !== 'line') throw new Error(id)
      expect(n.style).toBe('document')
    }
    for (const s of ['七千百五十円', '四千四百円', '二千九百七十円']) expect(lineText('compare')).toContain(s)
    expect(lineText('sum_light')).toContain('二千九百七十円')
    expect(lineText('sum_standard')).toContain('四千四百円')
    expect(lineText('thought')).toContain('とても使い切れない')
    expect(lineText('staff_compare')).toContain('お得とは限りません')
    expect(lineText('close')).toContain('いいとは限らない')
    expect(lineText('declined')).toContain('結構です')
    expect(lineText('open')).toContain('雪')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    const lists = [
      ['say_why', inputOf('say_why').accept, 'staff_check'],
      ['pick', inputOf('pick').accept, 'light_ok'],
      ['pick', inputOf('pick').branches?.[0]?.accept ?? [], 'standard_ok'],
      ['insure', inputOf('insure').accept, 'insure_no'],
      ['insure', inputOf('insure').branches?.[0]?.accept ?? [], 'insure_yes'],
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
    ['say_why', 'はい'],
    ['say_why', 'スマホを買いたいです'],
    ['pick', 'お願いします'],
    ['pick', '今のままでいいです'],
    ['insure', 'はい'],
    ['insure', 'はい、結構です'],
    ['insure', 'いいです'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its station slot (away: phone-shop, 昼) first on day 48, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day48-phone-plan')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day48.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids[0]).toBe('day48-phone-plan')
    expect(ids.indexOf('day48-phone-plan')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots[0]).toMatchObject({ location: 'station', away: 'phone-shop', time: '昼' })
  })
})
