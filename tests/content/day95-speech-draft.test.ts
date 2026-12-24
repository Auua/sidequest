// Scripted playthrough of the real day95-speech-draft quest (content/quests/day95/speech-draft.yaml) with QuestRunner.
// Day 95, 夜 at home (ruling 4): writing the farewell speech; ずに, ずにはいられない, と言っても過言ではない; 謙譲語 review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day95/speech-draft.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
let male: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 95,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'f-f')
  male = await compileFixture(SRC, 'm-f')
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
const start = (id: string, q: CompiledQuest = quest, flags: StoryState['flags'] = {}) => new QuestRunner({ ...q, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const everyAnswer = (id: string, next: string) => {
  const n = inputOf(id)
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
}

describe('day95-speech-draft playthrough', () => {
  it('good path: the memo, a kind memory, 迷わずに, the final draft, recited without looking', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'memo', 'plan'])
    r.choose(0)
    walk(r, ['draft1'])
    expect(nodeOf(r)).toBe('zu_q')
    expect(r.submit('困った時は、迷わないで田中さんに相談しました')).toEqual({ correct: false })
    expect(r.submit('困った時は、迷わずに田中さんに相談しました')).toEqual({ correct: true })
    walk(r, ['zu_note', 'thanks_line', 'kagon', 'kenjou', 'final', 'rehearse'])
    expect(r.submit('ありがとうございました')).toEqual({ correct: false })
    expect(r.submit('田中さんがいなかったら、今の私はいない、と言っても過言ではありません')).toEqual({ correct: true })
    walk(r, ['recite_ok', 'message', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
    expect(taught).toEqual(expect.arrayContaining(['grammar:g-zu-ni', 'grammar:g-zu-ni-wa-irarenai', 'grammar:g-to-ittemo-ii', 'grammar:g-tokubetsu-kenjougo', 'word:過言']))
  })

  it('迷うことなく branches to zu_other, then rejoins', () => {
    const r = start('zu_q')
    expect(r.submit('迷うことなく田中さんに相談しました')).toEqual({ correct: true })
    walk(r, ['zu_other'])
    expect(nodeOf(r)).toBe('zu_note')
  })

  it('slip: the deleted-database story, she drops it, then only the two kind memories', () => {
    const c = choiceOf('memory')
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('memory')
    r.choose(2)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    walk(r, ['memory_slip'])
    expect(nodeOf(r)).toBe('memory_again')
    expect(choiceOf('memory_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['draft1', undefined],
      ['draft1', undefined],
    ])
  })

  it('the grammar lines and the speech text', () => {
    expect(lineText('zu_note')).toContain('見ずに話したい')
    expect(lineText('thanks_line')).toContain('感謝せずにはいられません')
    expect(lineText('kagon')).toContain('と言ってもいい')
    expect(lineText('kagon')).toContain('と言っても過言ではありません')
    expect(lineText('kenjou')).toContain('申し上げます')
    const f = lineText('final')
    for (const s of ['迷わずに', '感謝せずにはいられません', '今の私はいない、と言っても過言ではありません', 'お祈りしております']) expect(f).toContain(s)
    expect(f).not.toMatch(/である/)
    expect(lineText('final', male)).toContain('今の僕はいない')
  })

  it('f-m: ハルト messages; other profiles: 中村さん, no ハルト', () => {
    expect(lineText('message')).toContain('ハルト')
    expect(lineText('message', other)).toContain('中村さん')
    for (const n of Object.values(other.nodes)) if (n?.type === 'line') expect(n.text.raw).not.toContain('ハルト')
  })

  it('every accepted answer of zu_q and recite_q, in kanji and in kana, goes on', () => {
    everyAnswer('zu_q', 'zu_note')
    everyAnswer('recite_q', 'recite_ok')
  })

  it.each(['迷わないで相談しました', '迷いました', 'はい', '相談しました'])('zu_q rejects %s', (answer) => {
    expect(start('zu_q').submit(answer)).toEqual({ correct: false })
  })

  it.each(['ありがとうございました', '感謝せずにはいられません', 'はい'])('recite_q rejects %s', (answer) => {
    expect(start('recite_q').submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile; day 95 slot: home 夜', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day95-speech-draft')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day95.yaml', 'utf8'))
    expect(day.slots[1]).toMatchObject({ quest: 'day95-speech-draft', location: 'home', time: '夜' })
  })
})
