// Scripted playthrough of the real day8-release quest (content/quests/day8/release.yaml) with QuestRunner.
// Carry-over from earlier days: リリース (day3-estimate, which planned this Monday-afternoon release), デプロイ／手順／本番
// (day1-office), マージ (day2-code-review) and g-made-ni (day2-parcel, day3-estimate) are taught again here.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day8/release.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 8,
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

describe('day8-release playthrough', () => {
  it('good path: もう／まだ answers, を止めます, the deploy, an honest report', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'tanaka_quake', 'buchou_come', 'checklist'])
    expect(nodeOf(r)).toBe('ask_merge')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('はい、もうマージしました')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('ask_notes')
    expect(r.submit('いいえ、まだです')).toEqual({ correct: true })
    walk(r, ['notes_ok'])
    expect(nodeOf(r)).toBe('ask_first')
    expect(r.submit('まず、メールのサーバーを止めます')).toEqual({ correct: true })
    walk(r, ['first_ok', 'notes_written'])
    expect(nodeOf(r)).toBe('deploy_start')
    expect(r.view()).toMatchObject({ kind: 'line' })
    r.advance()
    expect(nodeOf(r)).toBe('ask_deployed')
    expect(r.submit('はい、終わりました')).toEqual({ correct: true })
    walk(r, ['check', 'cause', 'restart'])
    expect(nodeOf(r)).toBe('report')
    r.choose(0)
    expect(r.state.relationships.buchou).toBe(1)
    walk(r, ['buchou_reply', 'closing'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeLessThanOrEqual(20)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:リリース', // carried over from day3-estimate
        'word:デプロイ', // carried over from day1-office
        'word:マージ', // carried over from day2-code-review
        'word:止まる',
        'word:止める',
        'word:動く',
        'word:動かす',
        'grammar:g-mou-mada',
        'grammar:g-jidoushi-tadoushi',
        'grammar:g-made-ni', // carried over from day2-parcel / day3-estimate
      ]),
    )
  })

  it('slip: the intransitive report gets a note, then only the two honest reports', () => {
    const r = start('report')
    const report = choiceOf('report')
    const slip = report.options.findIndex((o) => o.etiquette)
    expect(report.options[slip]?.text.raw).toContain('サーバーが20分ほど止まっていました')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('report_again')
    const again = choiceOf('report_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('buchou_reply')
      expect(o.text.raw).toContain('サーバーを')
    }
    r.choose(1)
    expect(nodeOf(r)).toBe('buchou_reply')
  })

  it.each([
    ['ask_merge', 'まだです', 'merge_oops', 'ask_notes'],
    ['ask_notes', 'もう書きました', 'notes_oops', 'notes_ok'],
    ['ask_first', 'サーバーが止まります', 'tomaru_fix', 'first_ok'],
    ['ask_first', 'デプロイします', 'before_deploy', 'first_ok'],
    ['ask_deployed', 'まだ終わっていません', 'deploy_almost', 'check'],
    ['ask_deployed', 'もうすぐです', 'deploy_almost', 'check'],
    ['ask_merge', 'まだしてません', 'merge_oops', 'ask_notes'],
  ])('%s: %s branches to %s, then rejoins at %s', (id, answer, branch, rejoin) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(branch)
    r.advance()
    expect(nodeOf(r)).toBe(rejoin)
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['ask_merge', 'ask_notes'],
      ['ask_notes', 'notes_ok'],
      ['ask_first', 'first_ok'],
      ['ask_deployed', 'check'],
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
    ['ask_merge', 'もうマージしました'],
    ['ask_merge', 'はい、金曜日の夕方にマージしました'],
    ['ask_merge', 'マージ済みです'],
    ['ask_merge', 'はい、マージは完了しています'],
    ['ask_notes', 'まだ書いていません'],
    ['ask_notes', 'すみません、まだです。これから書きます'],
    ['ask_notes', 'まだかいてません'],
    ['ask_first', 'メール送信のサーバーを止めます'],
    ['ask_first', 'サーバーを止めるんですよね'],
    ['ask_first', 'メールサーバー止めます'],
    ['ask_deployed', 'はい、もう終わりました'],
    ['ask_deployed', 'デプロイが完了しました'],
    ['ask_deployed', 'はい、ちょうど終わりました'],
    ['ask_deployed', '終わったみたいです'],
    ['ask_notes', 'まだ書けていません'],
    ['ask_notes', 'まだです。リリースまでに書きます'],
    ['ask_notes', 'これから書くところです'],
    ['ask_first', 'メールのサーバーを止めておきます'],
    ['ask_first', 'サーバーをいったん止めます'],
    ['ask_first', 'メールの送信サーバーを止めます'],
    ['ask_merge', 'マージは終わっています'],
    ['ask_merge', 'はい、金曜にマージしました'],
  ])('%s accepts %s', (id, answer) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(quest.nodes[id]?.type === 'input' && nodeOf(r) === inputOf(id).next).toBe(true)
  })

  it.each([
    ['ask_merge', 'はい'],
    ['ask_notes', 'いいえ'],
    ['ask_notes', 'はい'],
    ['ask_first', 'はい'],
    ['ask_first', '止めます'],
    ['ask_deployed', 'はい'],
    ['ask_deployed', 'うん、終わりました'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day8-release')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day8.yaml has the release at the office at 昼, after the earthquake and before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day8.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day8-release')
    expect(day.slots[i]).toEqual({ quest: 'day8-release', location: 'office', time: '昼' })
    expect(day.slots[i - 1]).toEqual({ quest: 'day8-earthquake', location: 'home', time: '朝' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
