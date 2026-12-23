// Scripted playthrough of the real day15-incident quest (content/quests/day15/incident.yaml) with QuestRunner.
// Her first day back after the cold: the Monday greeting (day13-recovered), then data deleted by an old test batch that
// the day-8 release switched on; the passive (データが消された), 〜かどうか and …のは N です.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day15/incident.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 15,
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day15-incident playthrough', () => {
  it('good path: the greeting, the passive, かどうか, the cleft, the restore', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive'])
    expect(nodeOf(r)).toBe('greet')
    r.choose(0)
    expect(r.state.relationships.buchou).toBe(1)
    walk(r, ['buchou_reply', 'tanaka_hello', 'thank_tanaka', 'tanaka_issue', 'suzuki_log', 'log'])
    expect(nodeOf(r)).toBe('ask_deleted')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('夜中の2時に消されました')).toEqual({ correct: true })
    walk(r, ['tanaka_batch', 'buchou_check'])
    expect(nodeOf(r)).toBe('ask_suzuki')
    expect(r.submit('リリースが原因かどうか確認してください')).toEqual({ correct: true })
    walk(r, ['suzuki_found'])
    expect(nodeOf(r)).toBe('ask_cause')
    expect(r.submit('データを消したのは古いバッチ処理です')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('own_it')
    r.choose(0)
    walk(r, ['buchou_noblame'])
    expect(nodeOf(r)).toBe('ask_restore')
    expect(r.submit('はい、昨日のバックアップから戻せます')).toEqual({ correct: true })
    walk(r, ['restore_plan', 'restore_done', 'buchou_report', 'end_thought'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeLessThanOrEqual(20)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:体調', // carried over from day11–13
        'word:本番', // carried over from day8-release
        'word:消す',
        'word:上書き',
        'word:原因',
        'word:報告書',
        'grammar:g-ukemi-mono',
        'grammar:g-kadouka',
        'grammar:g-noha-desu',
      ]),
    )
  })

  it('slip: only "I\'m fine" gets a note, then only the two good greetings', () => {
    const r = start('greet')
    const greet = choiceOf('greet')
    const slip = greet.options.findIndex((o) => o.etiquette)
    expect(greet.options[slip]?.text.raw).toContain('もう元気です')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('greet_again')
    expect(r.state.relationships.buchou).toBeUndefined()
    const again = choiceOf('greet_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('buchou_reply')
    }
    expect(again.options.map((o) => o.text.raw).join()).toMatch(/ご迷惑をおかけしました.*ありがとうございました/)
    r.choose(1)
    expect(nodeOf(r)).toBe('buchou_reply')
  })

  it('side_note models the passive with で, not an inanimate に-agent', () => {
    const n = quest.nodes.side_note
    expect(n?.type === 'line' && n.text.raw).toContain('バッチ処理でデータが消された')
  })

  it('both own_it options go to 部長, who blames the procedure', () => {
    const own = choiceOf('own_it')
    expect(own.options.length).toBe(2)
    for (const o of own.options) expect(o.next).toBe('buchou_noblame')
    expect(own.options[0]?.text.raw).toContain('デプロイしたのは私です')
  })

  it.each([
    ['ask_deleted', '消えました', 'side_note', 'tanaka_batch'],
    ['ask_deleted', 'データがなくなりました', 'side_note', 'tanaka_batch'],
    ['ask_deleted', 'バッチ処理が消しました', 'side_note', 'tanaka_batch'],
    ['ask_cause', 'リリースです', 'release_side', 'own_it'],
    ['ask_cause', '原因は先週のリリースです', 'release_side', 'own_it'],
    ['ask_restore', '今日のバックアップから戻せます', 'today_no', 'restore_plan'],
    ['ask_restore', 'はい、3時のバックアップから戻せます', 'today_no', 'restore_plan'],
    ['ask_cause', 'リリースのせいです', 'release_side', 'own_it'],
    ['ask_deleted', '注文データが消えました', 'side_note', 'tanaka_batch'],
    ['ask_restore', '今朝のバックアップなら戻せます', 'today_no', 'restore_plan'],
  ])('%s: %s branches to %s, then rejoins at %s', (id, answer, branch, rejoin) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(branch)
    r.advance()
    expect(nodeOf(r)).toBe(rejoin)
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['ask_deleted', 'tanaka_batch'],
      ['ask_suzuki', 'suzuki_found'],
      ['ask_cause', 'own_it'],
      ['ask_restore', 'restore_plan'],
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
    ['ask_deleted', '夜中の2時に消されました'],
    ['ask_deleted', 'データが削除されました'],
    ['ask_deleted', 'バッチ処理に消されたようです'],
    ['ask_deleted', '12480件削除されました'],
    ['ask_suzuki', '鈴木さん、リリースが原因かどうか調べてください'],
    ['ask_suzuki', '先週のリリースが原因かどうか確認してもらえますか'],
    ['ask_suzuki', 'リリースが原因か確認して'],
    ['ask_suzuki', 'リリースで何が変わったか確認してください'],
    ['ask_suzuki', 'リリースが原因かどうかチェックしてください'],
    ['ask_cause', '古いバッチ処理です'],
    ['ask_cause', 'テスト用のバッチ処理です'],
    ['ask_cause', '古いバッチ処理だと思います'],
    ['ask_restore', '昨日のバックアップから戻せると思います'],
    ['ask_restore', '日曜日のバックアップから戻せます'],
    ['ask_restore', 'はい、戻せます'],
    ['ask_deleted', 'バッチ処理によって削除されました'],
    ['ask_deleted', '削除されたと思います'],
    ['ask_deleted', '注文データが12480件削除されました'],
    ['ask_suzuki', 'リリースが原因かどうかを確認してください'],
    ['ask_suzuki', 'リリースが原因かどうか確認お願いします'],
    ['ask_suzuki', '設定ファイルが変わったかどうか確認してください'],
    ['ask_cause', 'バッチです'],
    ['ask_restore', '昨日のバックアップなら戻せます'],
  ])('%s accepts %s', (id, answer) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(inputOf(id).next)
  })

  it.each([
    ['ask_deleted', 'はい'],
    ['ask_deleted', '消しました'],
    ['ask_suzuki', '私が確認します'],
    ['ask_suzuki', 'リリースを確認してください'],
    ['ask_cause', 'わかりません'],
    ['ask_restore', 'はい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day15-incident')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day15.yaml has the incident at the office at 朝, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day15.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day15-incident', location: 'office', time: '朝' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
