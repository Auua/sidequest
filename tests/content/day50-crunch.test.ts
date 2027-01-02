// Scripted playthrough of the real day50-crunch quest (content/quests/day50/crunch.yaml) with QuestRunner.
// Day 50, the demo moves up to Wednesday (story ruling 1); she asks 部長 to let her leave on time on Friday.
// Grammar: 〜（さ）せてもらえませんか・〜（さ）せていただけないでしょうか, なくちゃ／なきゃ. Reads and sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day50/crunch.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 50,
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

describe('day50-crunch playthrough', () => {
  it('good path: the demo news, なきゃ, the request to 部長; no flags set', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'gather', 'buchou_news', 'tanaka_shock'])
    expect(nodeOf(r)).toBe('react')
    r.choose(0)
    walk(r, ['buchou_scope', 'suzuki_worry'])
    expect(nodeOf(r)).toBe('team_q')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('今週は残業しなければいけませんね')).toEqual({ correct: true })
    walk(r, ['suzuki_ok', 'afternoon'])
    expect(nodeOf(r)).toBe('decide')
    r.choose(0)
    walk(r, ['buchou_desk'])
    expect(nodeOf(r)).toBe('ask')
    expect(r.submit('金曜日は定時で帰ります')).toEqual({ correct: false })
    expect(r.submit('金曜日は定時で帰らせていただけないでしょうか')).toEqual({ correct: true })
    walk(r, ['buchou_why'])
    r.choose(0)
    walk(r, ['buchou_ok'])
    r.choose(0)
    walk(r, ['tanaka_joke', 'buchou_laugh', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:デモ', 'word:引き受ける', 'word:残業', 'word:納品', 'word:定時', 'word:代わり',
        'grammar:g-sasete-moraemasen-ka', 'grammar:g-nakucha-nakya',
      ]),
    )
  })

  it('slip: only どうして断らなかったんですか gets a note, then only the two good replies', () => {
    const react = choiceOf('react')
    const slip = react.options.findIndex((o) => o.etiquette)
    expect(react.options[slip]?.text.raw).toContain('どうして断らなかった')
    expect(react.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('react')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('react_again')
    const again = choiceOf('react_again')
    expect(again.options.map((o) => [o.text.raw, o.next, o.etiquette])).toEqual(
      react.options.filter((o) => !o.etiquette).map((o) => [o.text.raw, 'buchou_scope', undefined]),
    )
  })

  it('a reassuring 間に合いますよ branches to team_calm, which still says なきゃ, then afternoon', () => {
    const r = start('team_q')
    expect(r.submit('大丈夫です、間に合いますよ')).toEqual({ correct: true })
    walk(r, ['team_calm'])
    expect(nodeOf(r)).toBe('afternoon')
    expect(lineText('team_calm')).toContain('しなきゃいけない')
  })

  it('waiting for 部長 goes through wait_line to buchou_desk', () => {
    const r = start('decide')
    r.choose(1)
    walk(r, ['wait_line'])
    expect(nodeOf(r)).toBe('buchou_desk')
  })

  it('a permission question branches to ask_plain, which echoes 帰らせてほしい, then buchou_why', () => {
    for (const a of ['金曜日は定時で帰ってもいいですか', '週末に予定があって、金曜日は定時で帰ってもよろしいでしょうか']) {
      const r = start('ask')
      expect(r.submit(a), a).toEqual({ correct: true })
      walk(r, ['ask_plain'])
      expect(nodeOf(r)).toBe('buchou_why')
    }
    expect(lineText('ask_plain')).toContain('帰らせてほしい')
  })

  it('the other choices are all fine', () => {
    for (const id of ['decide', 'reason', 'thanks']) for (const o of choiceOf(id).options) expect(o.etiquette, id).toBeUndefined()
    expect(choiceOf('reason').options.map((o) => o.next)).toEqual(['buchou_ok', 'buchou_ok'])
    expect(choiceOf('thanks').options.map((o) => o.next)).toEqual(['tanaka_joke', 'tanaka_joke'])
  })

  it('the grammar lines show なくちゃ／なきゃ and the causative requests', () => {
    expect(lineText('tanaka_shock')).toContain('残業しなくちゃ')
    expect(lineText('suzuki_worry')).toContain('まとめなきゃ')
    expect(lineText('close')).toContain('残業しなくちゃ')
    expect(lineText('afternoon')).toContain('帰らせてもらえないか')
    expect(lineText('tanaka_joke')).toContain('帰らせてもらえませんか')
  })

  it('profiles: f-m names ハルト in the weekend plan; other profiles go away without him; 部長 hears the same reason', async () => {
    expect(lineText('afternoon')).toContain('ハルト')
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      const q = await compileFixture(SRC, p)
      expect(lineText('afternoon', q)).not.toContain('ハルト')
      expect(lineText('afternoon', q)).toContain('出かける予定')
      const opts = (q.nodes.reason?.type === 'choice' ? q.nodes.reason.options : []).map((o) => o.text.raw)
      expect(opts).toEqual(choiceOf('reason').options.map((o) => o.text.raw))
    }
    for (const o of choiceOf('reason').options) expect(o.text.raw).not.toContain('ハルト')
  })

  it.each([
    ['team_q', 'suzuki_ok', 'team_calm'],
    ['ask', 'buchou_why', 'ask_plain'],
  ])('every accepted answer of %s, in kanji and in kana, goes on', (id, next, branch) => {
    const n = inputOf(id)
    for (const [list, to] of [[n.accept, next], [n.branches?.[0]?.accept ?? [], branch]] as const) {
      expect(list.length).toBeGreaterThan(0)
      for (const a of list) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(to)
        }
      }
    }
  })

  it.each(['はい', 'そうですね', '残業します', '頑張ります', '定時で帰ります'])('team_q rejects %s', (answer) => {
    expect(start('team_q').submit(answer)).toEqual({ correct: false })
  })

  it.each(['はい', '金曜日は定時で帰ります', '金曜日は休ませてください', '定時で帰らせていただけないでしょうか', '週末に予定があります'])(
    'ask rejects %s',
    (answer) => {
      expect(start('ask').submit(answer)).toEqual({ correct: false })
    },
  )

  it('is compiled for every profile and has its slot on day 50, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day50-crunch')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day50.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day50-crunch')).toBe(0)
    expect(ids.indexOf('day50-crunch')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day50-crunch')).toMatchObject({ location: 'office', time: '昼' })
  })
})
