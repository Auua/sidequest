// Scripted playthrough of the real day70-visit-plan quest (content/quests/day70/visit-plan.yaml) with QuestRunner.
// Day 70, 昼 at 駅前のファミレス (Sun 7 Feb, f-m only): the visit to ハルト's parents is planned for Sat 13 Feb, lunch;
// ちゃいけない (手ぶらで行っちゃいけない typed in temi_q), それ（文脈指示）, お〜する／お〜いただく review; arriving half an
// hour early is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day70/visit-plan.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 70,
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
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day70-visit-plan playthrough', () => {
  it('main path: 十三日 OK, go together, on time, 手ぶらで行っちゃいけない, partner +1', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'h_hi', 'h_date'])
    r.choose(0)
    walk(r, ['h_glad'])
    r.choose(0)
    walk(r, ['h_sore', 'h_time'])
    r.choose(1)
    walk(r, ['h_ontime', 'h_temi'])
    expect(r.submit('わかった')).toEqual({ correct: false })
    expect(r.submit('手ぶらで行っちゃいけないよ')).toEqual({ correct: true })
    walk(r, ['h_ok_temi', 'practice', 'h_tease'])
    r.choose(0)
    walk(r, ['h_dad', 'h_mom', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(25)
    expect(r.state.taughtToday).toEqual(
      expect.arrayContaining(['grammar:g-cha-ikenai', 'grammar:g-sore-bunmyaku', 'grammar:g-go-itadaku', 'grammar:g-o-suru']),
    )
  })

  it('the other options of the fine choices lead on the same way', () => {
    for (const [id, i, next] of [
      ['date_reply', 1, 'h_glad'],
      ['how_go', 1, 'h_sore'],
      ['early', 0, 'h_ontime'],
      ['laugh', 1, 'h_dad'],
    ] as const) {
      const r = start(id)
      r.choose(i)
      expect(nodeOf(r)).toBe(next)
    }
  })

  it('slip: half an hour early gets a note, then only the two on-time options', () => {
    expect(choiceOf('early').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('early')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('early_again')
    const again = choiceOf('early_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('早く'))).toBe(false)
    r.choose(0)
    expect(nodeOf(r)).toBe('h_ontime')
  })

  it('the grammar lines: 遅れちゃいけない, 気にしちゃいけない, それ、いいね, それなら, それは任せる, お招きいただいて, お持ちしましょうか', () => {
    expect(choiceOf('early').text?.raw).toContain('遅れちゃいけない')
    expect(lineOf('h_dad').text.raw).toContain('気にしちゃいけない')
    expect(lineOf('h_sore').text.raw).toBe('それ、いいね。')
    expect(lineOf('h_time').text.raw).toContain('それなら')
    expect(lineOf('h_ok_temi').text.raw).toContain('それは任せる')
    expect(lineOf('practice').text.raw).toContain('お招きいただいて')
    expect(lineOf('h_tease').text.raw).toContain('お持ちしましょうか')
    expect(lineOf('h_date').text.raw).toContain('十三日')
    expect(lineOf('h_glad').text.raw).toContain('四十分')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const a of inputOf('temi_q').accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('temi_q')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('h_ok_temi')
      }
    }
  })

  it.each(['手ぶらで行っちゃだめだよ', '手ぶらじゃだめだよ', '何か持っていかなきゃ', 'そういうわけにはいかないよ', '初めて会うのに、手ぶらで行っちゃいけないよ'])(
    'temi_q accepts %s',
    (answer) => {
      const r = start('temi_q')
      expect(r.submit(answer)).toEqual({ correct: true })
      expect(nodeOf(r)).toBe('h_ok_temi')
    },
  )

  it.each(['わかった', '手ぶらで行く', 'ありがとう', 'はい', '手ぶらで行ってもいい'])('temi_q rejects %s', (answer) => {
    expect(start('temi_q').submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day70.yaml: the visit plan is the first slot, the famires at 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day70.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day70-visit-plan', location: 'famires', time: '昼' })
  })
})
