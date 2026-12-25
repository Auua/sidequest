// Scripted playthrough of the real day120-manual-update quest (content/quests/day120/manual-update.yaml) with QuestRunner.
// Day 120, 昼 at the office (Mon 29 Mar, all profiles): the 予約システム 手順書 for 高橋さん and the new hire (決して～ない,
// のだ／なのである), 鈴木さん's idea to mail the password as the slip, his typed test (no direct changes to production).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day120/manual-update.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 120,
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
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (style: number, pw: number, answer: string, reply: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'doc_rules', 'think', 'suzuki_hi', 'suzuki_read', 'doc_faq', 'doc_user', 'suzuki_style'])
  r.choose(style)
  walk(r, ['suzuki_tanaka', 'password'])
  r.choose(pw)
  if (pw === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['pw_slip'])
    r.choose(0)
  }
  walk(r, ['pw_ok'])
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['suzuki_ok', 'buchou'])
  r.choose(reply)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day120-manual-update playthrough', () => {
  it('the straight path teaches both targets and sets no flags', () => {
    const r = play(0, 0, 'いいえ、決して直接変更しないでください', 0)
    expect(r.state.flags).toEqual({})
    for (const g of ['g-kesshite-nai', 'g-no-da', 'g-de-aru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('every other choice reaches the end', () => {
    play(1, 1, 'だめです', 1)
    play(0, 2, '直接変更しちゃだめです', 1)
  })

  it('slip: mailing the password gets a note, then only the two good ways', () => {
    expect(choiceOf('pw_choice').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('pw_choice')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('pw_slip')
    r.advance()
    expect(nodeOf(r)).toBe('pw_again')
    const again = choiceOf('pw_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('メールで送っておいて'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('pw_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('pw_ok')
    }
  })

  it('every accepted answer goes to suzuki_ok', () => {
    const n = inputOf('suzuki_test')
    expect(n.branches ?? []).toHaveLength(0)
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('suzuki_test')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('suzuki_ok')
      }
    }
  })

  it.each(['はい', 'はい、いいです', 'いいですよ', '大丈夫です', 'いいです', '変更してもいいです', 'ちょっとだけなら', 'わかりません'])('suzuki_test rejects %s', (a) => {
    expect(start('suzuki_test').submit(a)).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(lineOf('doc_rules').text.raw).toContain('本番のデータベースは、決して直接変更しないこと')
    expect(lineOf('doc_rules').text.raw).toContain('パスワードは、決してメールで送らないこと')
    expect(lineOf('think').text.raw).toContain('私たちなのだ')
    expect(lineOf('doc_faq').text.raw).toContain('同時に同じ時間を選ぶからである')
    expect(lineOf('doc_user').text.raw).toContain('受付の方なのである')
    expect(lineOf('suzuki_hi').text.raw).toContain('申請書')
    expect(lineOf('close').text.raw).toContain('書くものなのだ')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day120-manual-update')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
