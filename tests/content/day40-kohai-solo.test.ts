// Scripted playthrough of the real day40-kohai-solo quest (content/quests/day40/kohai-solo.yaml) with QuestRunner.
// Day 40, office 昼: 鈴木さん's first task alone (the day-26 時差 fix); the request family てもらえませんか／ていただけませんか／
// てもらえないでしょうか／ていただけないでしょうか; etiquette: let the junior do it himself.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day40/kohai-solo.yaml', 'utf8')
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

describe('day40-kohai-solo playthrough', () => {
  it('main path: his request, the diff, her request for a test, the tool, the review request to 田中先輩', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['back', 'suzuki_ask'])
    expect(nodeOf(r)).toBe('reply')
    r.choose(0)
    walk(r, ['diff', 'look'])
    expect(nodeOf(r)).toBe('test_ask')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('いいと思います。でも、テストを書いてもらえませんか')).toEqual({ correct: true })
    walk(r, ['test_ok', 'tool_ask'])
    expect(nodeOf(r)).toBe('how')
    r.choose(0)
    walk(r, ['tool_done', 'suzuki_glad'])
    expect(nodeOf(r)).toBe('tanaka_ask')
    expect(r.submit('田中先輩、鈴木さんの修正を見ていただけませんか')).toEqual({ correct: true })
    walk(r, ['tanaka_ok', 'suzuki_tanaka', 'tanaka_yes'])
    expect(nodeOf(r)).toBe('last')
    r.choose(1)
    walk(r, ['end_line'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    for (const w of ['任せる', '日付', '修正', 'コード', '時差', '設定', '合う', '追加', '確かめる', '変換', '使い方', '全部', '通る', 'レビュー', '会議', '手順', '手順書', 'うなずく']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-te-moraemasen-ka', 'g-sou-desu-yousou']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
    expect(r.state.flags).toEqual({})
  })

  it('"no need to be that formal": he asks again with てもらえませんか', () => {
    const r = start('reply')
    r.choose(1)
    walk(r, ['suzuki_polite'])
    expect(nodeOf(r)).toBe('diff')
  })

  it.each(['テストを書いてください', 'テストも追加してください', 'テストを書いてくれませんか', 'テストを書いてほしいです'])(
    'a direct request (%s) branches to test_direct, where he asks back with ていただけませんか, then rejoins',
    (answer) => {
      const r = start('test_ask')
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, ['test_direct'])
      expect(nodeOf(r)).toBe('test_ok')
    },
  )

  it.each(['レビューをお願いできますか', '鈴木さんの修正のレビューをお願いします', '鈴木さんの修正を見てください'])(
    'another polite request to 田中先輩 (%s) branches to tanaka_plain, then rejoins',
    (answer) => {
      const r = start('tanaka_ask')
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, ['tanaka_plain'])
      expect(nodeOf(r)).toBe('tanaka_ok')
    },
  )

  it('the whole request family is the target, in either spelling of 頂く', () => {
    for (const a of ['テストを書いていただけませんか', 'テストを書いて頂けませんか', 'テストを追加してもらえないでしょうか', 'テストを書いていただけないでしょうか']) {
      expect(start('test_ask').submit(a), a).toEqual({ correct: true })
    }
    for (const a of ['鈴木さんの修正を見て頂けませんか', 'レビューしていただけないでしょうか', 'レビューしてもらえませんか', '鈴木さんの修正を見てもらえないでしょうか']) {
      const r = start('tanaka_ask')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('tanaka_ok')
    }
  })

  it('slip: taking over the keyboard gets a note, then only the two good options', () => {
    const r = start('how')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('how_again')
    const again = quest.nodes.how_again
    if (again?.type !== 'choice') throw new Error('how_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.every((o) => !o.etiquette && o.next === 'tool_done')).toBe(true)
    r.choose(1)
    expect(nodeOf(r)).toBe('tool_done')
  })

  it('the text models all four request forms', () => {
    const all = Object.keys(quest.nodes).map((id) => { try { return textOf(id) } catch { return '' } }).join('\n')
    for (const f of ['てもらえませんか', 'ていただけませんか', 'てもらえないでしょうか', 'ていただけないでしょうか']) expect(all, f).toContain(f)
    expect(textOf('diff')).toContain('テスト：まだ')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const id of ['test_ask', 'tanaka_ask']) {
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
    ['test_ask', 'いいです'],
    ['test_ask', 'リリースしてください'],
    ['test_ask', 'テストを消してもらえませんか'],
    ['tanaka_ask', 'お疲れ様です'],
    ['tanaka_ask', 'リリースしていただけませんか'],
    ['tanaka_ask', 'お願いします'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the authoring minimums and has its office slot after day40-delay, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day40-kohai-solo')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    const day = parseDayYaml(readFileSync('content/days/day40.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day40-delay')).toBeLessThan(ids.indexOf('day40-kohai-solo'))
    expect(ids.indexOf('day40-kohai-solo')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day40-kohai-solo')).toMatchObject({ location: 'office', time: '昼' })
  }, 120000)
})
