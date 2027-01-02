// Scripted playthrough of the real day54-packing quest (content/quests/day54/packing.yaml) with QuestRunner.
// Day 54 night at home (all profiles; f-m variants with ハルト): the ryokan's confirmation mail (document), a LINE
// asking what time check-in is (三時からって書いてある; 母, or ハルト on f-m: 明日、駅に八時な), the reply to the ryokan
// (三時ごろ着く予定です; without ごろ → reply_ni), the late-train slip, the packing list, 何も忘れていない (忘れ物は
// ない → check_plain), 十時ごろ寝よう.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day54/packing.yaml', 'utf8')
let quest: CompiledQuest
let solo: CompiledQuest
const fresh = (): StoryState => ({
  day: 54,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  solo = await compileFixture(SRC, 'm-f')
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
const lineText = (id: string, q = quest): string => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const speakerOf = (id: string, q: CompiledQuest): string | undefined => {
  const n = q.nodes[id]
  return n?.type === 'line' || n?.type === 'input' ? n.speaker : undefined
}
const start = (id: string, q = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day54-packing playthrough', () => {
  it('main path (f-m): 三時からって書いてある, 三時ごろ着く予定です, 何も忘れていない', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'mail_in', 'mail', 'line_in'])
    expect(nodeOf(r)).toBe('ask_q')
    expect(r.submit('十時から')).toEqual({ correct: false })
    expect(r.submit('三時からって書いてある')).toEqual({ correct: true })
    walk(r, ['ask_reply', 'bus'])
    expect(nodeOf(r)).toBe('reply_q')
    expect(r.submit('三時ごろ着く')).toEqual({ correct: false })
    expect(r.submit('三時ごろ着く予定です')).toEqual({ correct: true })
    walk(r, ['reply_doc'])
    expect(nodeOf(r)).toBe('late_choice')
    r.choose(0)
    walk(r, ['late_ok', 'list', 'towel'])
    expect(nodeOf(r)).toBe('check_q')
    expect(r.submit('何か忘れた')).toEqual({ correct: false })
    expect(r.submit('何も忘れていない')).toEqual({ correct: true })
    walk(r, ['lock', 'close'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(15)
    expect(words.length).toBeLessThanOrEqual(26)
    expect(taught).toEqual(expect.arrayContaining(['grammar:g-gimonshi-mo-nai', 'grammar:g-goro', 'grammar:g-to-kaite-aru']))
    expect(r.state.flags).toEqual({})
  })

  it('f-m variants: ハルト asks, 明日、駅に八時な, お二人様, the meeting at eight', () => {
    expect(speakerOf('ask_q', quest)).toBe('partner')
    expect(speakerOf('ask_reply', quest)).toBe('partner')
    expect(lineText('ask_reply')).toContain('明日、駅に八時な')
    expect(lineText('mail')).toContain('お二人様')
    expect(lineText('open')).toContain('ハルト')
    expect(lineText('line_in')).toContain('ハルト')
    expect(lineText('close')).toContain('ハルトと待ち合わせ')
  })

  it('other profiles: 母 asks, お一人様, no ハルト anywhere', () => {
    expect(speakerOf('ask_q', solo)).toBe('mama')
    expect(speakerOf('ask_reply', solo)).toBe('mama')
    expect(lineText('mail', solo)).toContain('お一人様')
    expect(lineText('close', solo)).toContain('八時に駅')
    for (const n of Object.values(solo.nodes)) {
      if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.speaker ?? '').not.toBe('partner')
      if (n.type === 'line' || n.type === 'input') expect(n.text.raw).not.toContain('ハルト')
    }
    const r = new QuestRunner(solo, fresh())
    walk(r, ['open', 'mail_in', 'mail', 'line_in'])
    expect(r.submit('十五時からと書いてあります')).toEqual({ correct: true })
    walk(r, ['ask_reply', 'bus'])
    expect(r.submit('当日は、二時半のバスで、三時ごろ着く予定です')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('reply_doc')
  })

  it('reply without ごろ → reply_ni, which models ごろ, then rejoins', () => {
    const r = start('reply_q')
    expect(r.submit('三時に着きます')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('reply_ni')
    expect(lineText('reply_ni')).toContain('三時ごろ')
    walk(r, ['reply_ni', 'reply_doc'])
    expect(nodeOf(r)).toBe('late_choice')
  })

  it('忘れ物はない → check_plain, which models 何も, then rejoins', () => {
    const r = start('check_q')
    expect(r.submit('忘れ物はない')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('check_plain')
    expect(lineText('check_plain')).toContain('何も忘れていない')
    walk(r, ['check_plain', 'lock'])
  })

  it('slip: not phoning when late gets a note, then only the two that keep the ryokan informed', () => {
    const r = start('late_choice')
    expect(choiceOf('late_choice').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('late_again')
    const again = choiceOf('late_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('連絡しなくていい'))).toBe(false)
    r.choose(1)
    walk(r, ['late_ok'])
  })

  it('the mail carries the canon', () => {
    for (const q of [quest, solo]) {
      const mail = lineText('mail', q)
      for (const s of ['一月二十三日（土）から一泊', '夕食・朝食つき', 'チェックイン：十五時から', '十時まで', '十八時半ごろ', '十四時半と十五時半', 'キャンセル料', '遅れる場合は、お電話で']) expect(mail).toContain(s)
    }
    expect(lineText('reply_doc')).toContain('二時半の送迎バスで、三時ごろ着く予定です')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['ask_q', 'ask_reply'],
      ['reply_q', 'reply_doc'],
      ['check_q', 'lock'],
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
    ['ask_q', '三時から', 'ask_reply'],
    ['ask_q', '15時からって書いてある', 'ask_reply'],
    ['reply_q', '15時ごろ到着の予定です', 'reply_doc'],
    ['reply_q', '三時ぐらいに着きます', 'reply_doc'],
    ['check_q', '何も忘れてない', 'lock'],
    ['check_q', '大丈夫', 'check_plain'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['ask_q', '十時から'],
    ['ask_q', '六時半'],
    ['reply_q', '三時ごろ着く'],
    ['reply_q', '三時半ごろ着きます'],
    ['reply_q', '四時ごろ着きます'],
    ['check_q', '何でも忘れていない'],
    ['check_q', 'タオル'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile, meets the minimums, home 夜 slot after the milestone, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day54-packing')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day54.yaml', 'utf8'))
    expect(day.slots).toEqual([
      { quest: 'day54-milestone', location: 'office', time: '昼' },
      { quest: 'day54-packing', location: 'home', time: '夜' },
      { review: true, location: 'home', time: '夜' },
    ])
  }, 120000)
})
