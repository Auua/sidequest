// Scripted playthrough of the real day51-eyes quest (content/quests/day51/eyes.yaml) with QuestRunner.
// Day 51, 夕方 at 駅前のクリニック's 眼科 (story ruling 5): dry eye and eye strain; てしょうがない／てしかたがない.
// Reads and sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day51/eyes.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 51,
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
const lineText = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day51-eyes playthrough', () => {
  it('good path: reception, the form, both eyes, かゆくてしょうがない, the advice and drops; no flags set', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive'])
    expect(nodeOf(r)).toBe('reception')
    expect(r.submit('腰が痛くて')).toEqual({ correct: false })
    expect(r.submit('先週から目がかゆくて')).toEqual({ correct: true })
    walk(r, ['monshin', 'form'])
    expect(nodeOf(r)).toBe('form_hours')
    expect(r.submit('三時間')).toEqual({ correct: false })
    expect(r.submit('十時間ぐらい')).toEqual({ correct: true })
    walk(r, ['called'])
    expect(nodeOf(r)).toBe('doc_where')
    expect(r.submitPoint('nose')).toEqual({ correct: false })
    expect(r.submitPoint('eye-r')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('doc_how')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('両方とも、目がかゆくてしょうがないです')).toEqual({ correct: true })
    walk(r, ['exam', 'diag'])
    r.choose(0)
    walk(r, ['sleep_reply', 'advice'])
    r.choose(0)
    walk(r, ['rx', 'reception_out'])
    expect(nodeOf(r)).toBe('bye')
    r.choose(0)
    walk(r, ['close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
    expect(taught).toEqual(
      expect.arrayContaining(['word:眼科', 'word:かゆい', 'word:ドライアイ', 'word:眼精疲労', 'word:目薬', 'word:お大事に', 'grammar:g-te-shouganai']),
    )
  })

  it('either eye is accepted at doc_where', () => {
    for (const eye of ['eye-l', 'eye-r']) {
      const r = start('doc_where')
      expect(r.submitPoint(eye), eye).toEqual({ correct: true })
      expect(nodeOf(r)).toBe('doc_how')
    }
  })

  it('a plain 目がかゆいです branches to doc_plain, which echoes it with しかたがない, then exam', () => {
    const r = start('doc_how')
    expect(r.submit('目がかゆいです')).toEqual({ correct: true })
    walk(r, ['doc_plain'])
    expect(nodeOf(r)).toBe('exam')
    expect(lineText('doc_plain')).toContain('かゆくてしかたがない')
  })

  it('slip: only answering お大事に back gets a note, then only the two good replies', () => {
    const bye = choiceOf('bye')
    const slip = bye.options.findIndex((o) => o.etiquette)
    expect(bye.options[slip]?.text.raw).toBe('お大事に。')
    expect(bye.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('bye')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('bye_again')
    const again = choiceOf('bye_again')
    expect(again.options.map((o) => [o.text.raw, o.next, o.etiquette])).toEqual(
      bye.options.filter((o) => !o.etiquette).map((o) => [o.text.raw, 'close', undefined]),
    )
  })

  it('the other choices are all fine', () => {
    for (const id of ['doc_sleep', 'humid']) for (const o of choiceOf(id).options) expect(o.etiquette, id).toBeUndefined()
    expect(choiceOf('doc_sleep').options.map((o) => o.next)).toEqual(['sleep_reply', 'sleep_reply'])
    expect(choiceOf('humid').options.map((o) => o.next)).toEqual(['rx', 'rx'])
  })

  it('the grammar lines show てしょうがない／てしかたがない; the advice is the twenty-minute rule', () => {
    expect(lineText('arrive')).toContain('かゆくてしょうがない')
    expect(lineText('arrive')).toContain('抜けさせてもらって')
    expect(lineText('diag')).toContain('かゆくてしょうがない')
    expect(lineText('sleep_reply')).toContain('眠くてしかたがない')
    expect(lineText('advice')).toContain('二十分ごとに、二十秒ぐらい遠くを見て')
    expect(lineText('rx')).toContain('一日四回')
    expect(lineText('close')).toContain('六時半に会社に戻った')
  })

  it.each([
    ['reception', 'monshin'],
    ['form_hours', 'called'],
    ['doc_how', 'exam'],
  ])('every accepted answer of %s, in kanji and in kana, goes on', (id, next) => {
    const n = inputOf(id)
    expect(n.accept.length).toBeGreaterThan(0)
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start(id)
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe(next)
      }
    }
    for (const b of n.branches ?? []) for (const a of b.accept) {
      const r = start(id)
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe(b.next)
    }
  })

  it.each(['はい', '右です', '痛いです', 'かゆくないです', 'しょうがないです'])('doc_how rejects %s', (answer) => {
    expect(start('doc_how').submit(answer)).toEqual({ correct: false })
  })

  it.each(['三時間', '先週から', 'かゆい', '二十時間'])('form_hours rejects %s', (answer) => {
    expect(start('form_hours').submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot on day 51 before day51-kohai-overwork (夕方 before 夜)', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day51-eyes')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeLessThanOrEqual(30)
    expect(nodes.filter((n) => n.type === 'point')).toHaveLength(1)
    const day = parseDayYaml(readFileSync('content/days/day51.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day51-eyes')).toBe(0)
    expect(ids.indexOf('day51-eyes')).toBeLessThan(ids.indexOf('day51-kohai-overwork'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day51-eyes')).toMatchObject({ location: 'station', away: 'clinic', time: '夕方' })
  })
})
