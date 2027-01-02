// Scripted playthrough of the real day45-stretch quest (content/quests/day45/stretch.yaml) with QuestRunner.
// Day 45, 夜 at home (Wed 13 Jan, all profiles): a stretching video after the 整形外科 visit. ながら review; the
// 30-minute jumping video at ten at night is the etiquette slip; stretch_video = desk | short picks the last part; the
// typed sticky note (一時間に一回立つ; 寝る前にストレッチ branches to note_home).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day45/stretch.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 45,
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
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day45-stretch playthrough', () => {
  it('desk path: the desk video, breathing out while drawing the knees in, the seated stretch, the sticky note', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['home', 'results'])
    r.choose(0)
    expect(r.state.flags.stretch_video).toBe('desk')
    walk(r, ['ready', 'v_open', 'v_breath'])
    r.choose(0)
    walk(r, ['v_twist', 'feel', 'v_chair'])
    r.choose(0)
    expect(r.submit('ストレッチ')).toEqual({ correct: false })
    expect(r.submit('一時間に一回立つ')).toEqual({ correct: true })
    walk(r, ['note_reply', 'bed'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    for (const w of ['湿布', '検索', '布団', '筋トレ', '敷く', '再生', '仰向け', '膝', '抱える', '息', '吐く', '近づける', '吸う', '左右', '倒す', '反対', '続く', '背中', '丸める', '付箋']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-nagara', 'g-yasui-nikui']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('short path: the slip first, then the five-minute video, the wrong breathing corrected, the bedtime memo branch', () => {
    const r = start('pick')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    expect(r.state.flags.stretch_video).toBeUndefined()
    r.advance()
    expect(nodeOf(r)).toBe('pick_again')
    r.choose(1)
    expect(r.state.flags.stretch_video).toBe('short')
    walk(r, ['ready', 'v_open', 'v_breath'])
    r.choose(1)
    walk(r, ['follow_wrong', 'v_twist', 'feel', 'short_end'])
    r.choose(1)
    expect(r.submit('寝る前にストレッチ')).toEqual({ correct: true })
    walk(r, ['note_home', 'note_reply', 'bed'])
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday.some((t) => t.includes('止める'))).toBe(true)
  })

  it('the slip: one etiquette option, then only the two good ones, each setting stretch_video', () => {
    const c = quest.nodes.pick
    if (c?.type !== 'choice') throw new Error('pick')
    expect(c.options.map((o) => Boolean(o.etiquette))).toEqual([false, false, true])
    expect(c.options[2]?.effects).toBeUndefined()
    const again = quest.nodes.pick_again
    if (again?.type !== 'choice') throw new Error('pick_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(c.options.slice(0, 2).map((o) => o.text.raw))
    expect(again.options.map((o) => o.effects?.flags?.stretch_video)).toEqual(['desk', 'short'])
  })

  it('unset stretch_video falls back to the short ending', () => {
    walk(start('video_branch'), ['short_end'])
  })

  it.each([
    ['一時間に一回は立って歩くこと', 'note_reply'],
    ['一時間ごとに立つ', 'note_reply'],
    ['一時間に一度立つ', 'note_reply'],
    ['毎晩寝る前にストレッチする', 'note_home'],
    ['クッションを使う', 'note_home'],
  ])('note_q: %s goes to %s', (answer, next) => {
    const r = start('note_q')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([['腰'], ['立つ'], ['はい'], ['二時間に一回立つ'], ['一時間に一回座る']])('note_q rejects %s', (answer) => {
    expect(start('note_q').submit(answer)).toEqual({ correct: false })
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    const n = quest.nodes.note_q
    if (n?.type !== 'input') throw new Error('note_q')
    const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
    for (const [answers, next] of groups) {
      for (const a of answers) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start('note_q')
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it('is for all profiles, meets the minimums and has its home 夜 slot after day45-back-pain, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day45-stretch')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day45.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day45-stretch')).toBeGreaterThan(ids.indexOf('day45-back-pain'))
    expect(ids.indexOf('day45-stretch')).toBe(ids.indexOf('review') - 1)
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day45-stretch')).toMatchObject({ location: 'home', time: '夜' })
  }, 120000)
})
