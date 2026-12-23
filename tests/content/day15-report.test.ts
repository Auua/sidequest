// Scripted playthrough of the real day15-report quest (content/quests/day15/report.yaml) with QuestRunner.
// Day 15 evening: she fills in the incident report with 田中先輩 (the cleft …のは N です), hands it to 部長 politely and
// takes leave.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day15/report.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 15,
  completedToday: ['day15-incident'],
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

describe('day15-report playthrough', () => {
  it('good path: the form, three cleft answers, a polite hand-in, taking leave', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['evening', 'template', 'suzuki_time', 'tanaka_help'])
    expect(nodeOf(r)).toBe('ask_found')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('問題がわかったのは今朝です')).toEqual({ correct: true })
    walk(r, ['write_found', 'draft'])
    expect(nodeOf(r)).toBe('ask_cause')
    expect(r.submit('データを削除したのは古いバッチ処理です')).toEqual({ correct: true })
    walk(r, ['tanaka_ok'])
    expect(nodeOf(r)).toBe('ask_measure')
    expect(r.submit('一番大事なのは手順のチェックです')).toEqual({ correct: true })
    walk(r, ['measure_ok', 'final_report', 'go_buchou'])
    expect(nodeOf(r)).toBe('handin')
    r.choose(0)
    expect(r.state.relationships.buchou).toBe(1)
    walk(r, ['buchou_reads', 'buchou_share'])
    expect(nodeOf(r)).toBe('ask_leave')
    expect(r.submit('お先に失礼します')).toEqual({ correct: true })
    walk(r, ['leave_end'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeLessThanOrEqual(20)
    expect(taught).toEqual(
      expect.arrayContaining(['word:件名', 'word:欄', 'word:復元', 'word:項目', 'word:共有', 'grammar:g-noha-desu', 'grammar:g-ukemi-mono', 'grammar:g-kadouka']),
    )
  })

  it('the finished report carries both countermeasures and the facts of the incident', () => {
    const doc = quest.nodes.final_report
    if (doc?.type !== 'line') throw new Error('final_report is not a line')
    expect(doc.style).toBe('document')
    for (const s of ['データを削除したのは、テスト環境用の古いバッチ処理である', '12480件', '2:00', '12月7日のリリース', 'ステージング用のファイルで上書きされた', 'ステージングのファイルを確認する項目がなかった', '12月13日　日曜日　3:00のバックアップ', '11:40', '入っていないかどうか', '古いバッチ処理を削除する'])
      expect(doc.text.raw).toContain(s)
  })

  it('slip: only 見てください gets a note, then only the two polite hand-ins', () => {
    const r = start('handin')
    const handin = choiceOf('handin')
    const slip = handin.options.findIndex((o) => o.etiquette)
    expect(handin.options[slip]?.text.raw).toContain('見てください')
    expect(handin.options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('handin_again')
    expect(r.state.relationships.buchou).toBeUndefined()
    const again = choiceOf('handin_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('buchou_reads')
      expect(o.text.raw).toContain('ご確認')
    }
  })

  it.each([
    ['ask_found', '夜中の2時です', 'found_side', 'write_found'],
    ['ask_found', 'データが消されたのは夜中の2時です', 'found_side', 'write_found'],
    ['ask_cause', '古いバッチ処理がデータを削除しました', 'cause_side', 'tanaka_ok'],
    ['ask_cause', 'データは古いバッチ処理に削除されました', 'cause_side', 'tanaka_ok'],
    ['ask_measure', '古いバッチ処理を削除することです', 'measure_side', 'final_report'],
    ['ask_measure', '古いバッチ処理を消します', 'measure_side', 'final_report'],
    ['ask_measure', '古いバッチ処理を止めることです', 'measure_side', 'final_report'],
    ['ask_found', '深夜2時です', 'found_side', 'write_found'],
  ])('%s: %s branches to %s, then rejoins at %s', (id, answer, branch, rejoin) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(branch)
    r.advance()
    expect(nodeOf(r)).toBe(rejoin)
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['ask_found', 'write_found'],
      ['ask_cause', 'tanaka_ok'],
      ['ask_measure', 'measure_ok'],
      ['ask_leave', 'leave_end'],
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
    ['ask_found', '今朝です'],
    ['ask_found', '今朝、お客様の問い合わせでわかりました'],
    ['ask_cause', 'データを消したのは古いバッチ処理です'],
    ['ask_cause', '注文データを削除したのは古いバッチ処理である'],
    ['ask_cause', '削除したのはテスト環境用の古いバッチ処理です'],
    ['ask_measure', 'ステージングのファイルが入っていないかどうか確認することです'],
    ['ask_measure', '大切なのは手順書にチェックを追加することです'],
    ['ask_measure', '手順書にチェックを追加します'],
    ['ask_leave', 'ありがとうございます。お先に失礼します'],
    ['ask_leave', 'お先に失礼いたします'],
    ['ask_found', 'お客様の問い合わせで発見しました'],
    ['ask_cause', 'データを削除したのは古いバッチ処理だ'],
    ['ask_measure', '手順です'],
    ['ask_measure', '手順を見直すことです'],
    ['ask_measure', 'ステージングのファイルが入っていないか確認することです'],
    ['ask_leave', 'お先に失礼します。お疲れ様です'],
  ])('%s accepts %s', (id, answer) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(inputOf(id).next)
  })

  it.each([
    ['ask_found', 'はい'],
    ['ask_cause', 'データを削除したのはリリースです'],
    ['ask_cause', 'はい'],
    ['ask_measure', 'わかりません'],
    ['ask_leave', 'はい'],
    ['ask_leave', 'お疲れ様でした'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day15-report')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day15.yaml has the report at the office at 夕方, after the incident and before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day15.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day15-report')
    const j = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day15-incident')
    expect(day.slots[i]).toEqual({ quest: 'day15-report', location: 'office', time: '夕方' })
    expect(j).toBeLessThan(i)
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
