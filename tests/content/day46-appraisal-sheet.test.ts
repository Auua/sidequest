// Scripted playthrough of the real day46-appraisal-sheet quest (content/quests/day46/appraisal-sheet.yaml) with QuestRunner.
// Day 46, 昼 at the office (Thu 14 Jan, all profiles): the 自己評価シート. ところです typed twice (ている to 田中先輩; た／辞書形
// to 部長, ている branches to buchou_wait); ばよかった typed in reflect_q and ば〜のに taught for all profiles (ruling 6);
// work_goal picks ③④ (unset → tests); sheet_good = team | suzuki; claiming the outage fix alone is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day46/appraisal-sheet.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 46,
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
const textOf = (id: string): string => {
  const n = quest.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}

describe('day46-appraisal-sheet playthrough', () => {
  it('main path (work_goal tests): team, 書いているところ, the regret, 書き終わったところ; sheet_good = team', () => {
    const r = new QuestRunner(quest, fresh({ work_goal: 'tests' }))
    walk(r, ['open', 'sheet'])
    r.choose(0)
    expect(r.state.flags.sheet_good).toBe('team')
    expect(nodeOf(r)).toBe('tanaka_q')
    expect(r.submit('はい、書きました')).toEqual({ correct: false })
    expect(r.submit('今、書いているところです')).toEqual({ correct: true })
    walk(r, ['tanaka_reply', 'reflect'])
    expect(r.submit('もっとよく確認します')).toEqual({ correct: false })
    expect(r.submit('リリースの前に、もっとよく確認すればよかったです')).toEqual({ correct: true })
    walk(r, ['reflect_reply', 'goal_tests', 'busy'])
    expect(r.submit('ちょうど書き終わったところです')).toEqual({ correct: true })
    walk(r, ['handed', 'buchou_thanks', 'close'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    for (const w of ['自己評価', '面談', '今日中', '反省', '目標', '悩む', '相談', '楽', '本番', '設定ファイル', '確認', '手順書', '書き足す', '自動化', '打ち合わせ', '準備', '見直す', '席', '付箋']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-tokoro-desu', 'g-ba-yokatta', 'g-ba-noni']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('the slip, then suzuki; work_goal mentoring; still writing → buchou_wait', () => {
    const r = new QuestRunner(quest, fresh({ work_goal: 'mentoring' }))
    walk(r, ['open', 'sheet'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    expect(r.state.flags.sheet_good).toBeUndefined()
    r.advance()
    expect(nodeOf(r)).toBe('good_again')
    r.choose(1)
    expect(r.state.flags.sheet_good).toBe('suzuki')
    expect(r.submit('まだ途中です')).toEqual({ correct: true })
    walk(r, ['tanaka_reply', 'reflect'])
    expect(r.submit('確認すればよかった')).toEqual({ correct: true })
    walk(r, ['reflect_reply', 'goal_mentor', 'busy'])
    expect(r.submit('まだ書いているところです')).toEqual({ correct: true })
    walk(r, ['buchou_wait', 'handed', 'buchou_thanks', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday.some((t) => t.includes('手伝う'))).toBe(true)
    expect(r.state.taughtToday.some((t) => t.includes('振り返り'))).toBe(true)
    expect(r.state.taughtToday.some((t) => t.includes('急ぐ'))).toBe(true)
  })

  it.each([
    [{ work_goal: 'speed' }, 'goal_speed'],
    [{ work_goal: 'tests' }, 'goal_tests'],
    [{ work_goal: 'mentoring' }, 'goal_mentor'],
    [{}, 'goal_tests'],
  ])('work_goal %o → %s', (flags, node) => {
    const r = start('reflect_reply', flags)
    r.advance()
    expect(nodeOf(r)).toBe(node)
    r.advance()
    expect(nodeOf(r)).toBe('busy')
  })

  it('the slip: one etiquette option, then only the two good ones, each setting sheet_good', () => {
    const c = quest.nodes.good
    if (c?.type !== 'choice') throw new Error('good')
    expect(c.options.map((o) => Boolean(o.etiquette))).toEqual([false, false, true])
    expect(c.options[2]?.effects).toBeUndefined()
    const again = quest.nodes.good_again
    if (again?.type !== 'choice') throw new Error('good_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(c.options.slice(0, 2).map((o) => o.text.raw))
    expect(again.options.map((o) => o.effects?.flags?.sheet_good)).toEqual(['team', 'suzuki'])
  })

  it('ところです in all three stages, ばよかった and ば〜のに in the text (ruling 6), and the form is the 自己評価シート', () => {
    expect(textOf('tanaka_reply')).toContain('これから書くところ')
    expect(textOf('buchou_wait')).toContain('書いているところ')
    expect(textOf('buchou_thanks')).toContain('読み終わったところ')
    expect(textOf('reflect_reply')).toContain('確認すればよかった')
    expect(textOf('tanaka_reply')).toContain('相談すれば、楽だったのに')
    expect(textOf('busy')).toContain('時間があれば、もっとゆっくり書けるのに')
    expect(textOf('sheet').split('\n')[0]).toBe('自己評価シート')
  })

  it.each([
    ['tanaka_q', 'ちょうど今、書いているところです', 'tanaka_reply'],
    ['reflect_q', '設定ファイルを確認すればよかったです', 'reflect_reply'],
    ['reflect_q', '確認しておけばよかった', 'reflect_reply'],
    ['buchou_q', '今から出すところです', 'handed'],
    ['buchou_q', 'できました', 'handed'],
    ['buchou_q', 'もう少しで終わります', 'buchou_wait'],
  ])('%s: %s goes to %s', (node, answer, next) => {
    const r = start(node)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['tanaka_q', 'はい'],
    ['tanaka_q', 'まだです'],
    ['reflect_q', '特になし'],
    ['reflect_q', '確認しました'],
    ['buchou_q', 'はい'],
    ['buchou_q', 'まだです'],
  ])('%s rejects %s', (node, answer) => {
    expect(start(node).submit(answer)).toEqual({ correct: false })
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const id of ['tanaka_q', 'reflect_q', 'buchou_q']) {
      const n = quest.nodes[id]
      if (n?.type !== 'input') throw new Error(id)
      const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
      for (const [answers, next] of groups) {
        for (const a of answers) {
          for (const typed of [a.raw, a.readingNorm]) {
            const r = start(id)
            expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
            expect(nodeOf(r), typed).toBe(next)
          }
        }
      }
    }
  })

  it('is for all profiles, meets the minimums and has its office 昼 slot before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day46-appraisal-sheet')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day46.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day46-appraisal-sheet')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day46-appraisal-sheet')).toMatchObject({ location: 'office', time: '昼' })
  }, 120000)
})
