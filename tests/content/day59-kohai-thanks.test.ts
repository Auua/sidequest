// Scripted playthrough of the real day59-kohai-thanks quest (content/quests/day59/kohai-thanks.yaml) with QuestRunner.
// Day 59, 夜: 鈴木さん thanks her for January (story ruling 4); けど／けれど; ようにしています, てくれます review.
// Reads kohai_home (unset → sent); sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day59/kohai-thanks.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 59,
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

describe('day59-kohai-thanks playthrough', () => {
  it('good path (kohai_home unset → sent): congratulations, thanks, modest reply, けど encouragement', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'suzuki_news'])
    expect(nodeOf(r)).toBe('react')
    r.choose(0)
    walk(r, ['thanks', 'thanks_sent'])
    expect(nodeOf(r)).toBe('humble')
    expect(r.submit('そうですね')).toEqual({ correct: false })
    expect(r.submit('鈴木さんが頑張ったからですよ')).toEqual({ correct: true })
    walk(r, ['suzuki_kedo'])
    r.choose(0)
    walk(r, ['suzuki_habit'])
    expect(nodeOf(r)).toBe('encourage')
    expect(r.submit('大変です')).toEqual({ correct: false })
    expect(r.submit('大変だけど、一緒に頑張りましょう')).toEqual({ correct: true })
    walk(r, ['suzuki_last', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
    expect(taught).toEqual(
      expect.arrayContaining(['word:レビュー', 'word:通る', 'word:不安', 'word:平気', 'grammar:g-kedo', 'grammar:g-you-ni-shite-iru', 'grammar:g-te-ageru']),
    )
  })

  it.each([
    [{ kohai_home: 'sent' }, 'thanks_sent'],
    [{ kohai_home: 'stayed' }, 'thanks_stayed'],
    [{}, 'thanks_sent'],
  ] as const)('kohai_home %o → %s', (flags, node) => {
    const r = new QuestRunner({ ...quest, start: 'thanks' }, fresh({ ...flags }))
    walk(r, ['thanks', node])
    expect(nodeOf(r)).toBe('humble')
    expect(r.state.flags).toEqual(flags)
  })

  it('the flag lines match day 51: sent home and the list, or thirty minutes together', () => {
    expect(lineText('thanks_sent')).toContain('帰るように言ってくれました')
    expect(lineText('thanks_sent')).toContain('リストを送って')
    expect(lineText('thanks_stayed')).toContain('三十分、一緒に残ってくれました')
  })

  it('slip: only the over-surprised reaction gets a note, then only the two good reactions', () => {
    const react = choiceOf('react')
    const slip = react.options.findIndex((o) => o.etiquette)
    expect(react.options[slip]?.text.raw).toContain('本当に鈴木さんが')
    expect(react.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('react')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('react_again')
    expect(choiceOf('react_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['thanks', undefined],
      ['thanks', undefined],
    ])
  })

  it('ask_habit options are both fine', () => {
    expect(choiceOf('ask_habit').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['suzuki_habit', undefined],
      ['suzuki_habit', undefined],
    ])
  })

  it('branches: こちらこそ → modest_reply; a plain encouragement → encourage_plain with けど', () => {
    let r = start('humble')
    expect(r.submit('こちらこそありがとうございます')).toEqual({ correct: true })
    walk(r, ['modest_reply'])
    expect(nodeOf(r)).toBe('suzuki_kedo')
    r = start('encourage')
    expect(r.submit('一緒に頑張りましょう')).toEqual({ correct: true })
    walk(r, ['encourage_plain'])
    expect(nodeOf(r)).toBe('suzuki_last')
    expect(lineText('encourage_plain')).toContain('思いますけど、頑張ります')
  })

  it('the grammar lines show けど, ようにしています and てくれる', () => {
    expect(lineText('suzuki_kedo')).toContain('まだ不安ですけど、頑張ります')
    expect(lineText('suzuki_habit')).toContain('メモするようにしています')
    expect(lineText('suzuki_habit')).toContain('恥ずかしかったんですけど')
    expect(lineText('thanks')).toContain('相談に乗ってくれて')
    expect(lineText('close')).toContain('虫歯があったけど')
  })

  it.each([
    ['humble', 'suzuki_kedo'],
    ['encourage', 'suzuki_last'],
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

  it.each(['はい', 'そうですね', 'おめでとうございます', '私が頑張ったからですよ'])('humble rejects %s', (answer) => {
    expect(start('humble').submit(answer)).toEqual({ correct: false })
  })

  it.each(['はい', '不安ですね', '大変です', '大変だけど'])('encourage rejects %s', (answer) => {
    expect(start('encourage').submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot after day59-dentist, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day59-kohai-thanks')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day59.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids).toEqual(['day59-dentist', 'day59-kohai-thanks', 'review'])
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day59-kohai-thanks')).toMatchObject({ location: 'office', time: '夜' })
  })
})
