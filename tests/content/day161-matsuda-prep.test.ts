// Scripted playthrough of the real day161-matsuda-prep quest (content/quests/day161/matsuda-prep.yaml).
// Day 161, 夜 at home (Sun 9 May; all profiles): the spec notes and agenda for Mon 10 May, 二時, at 大川商事's showroom
// (松田さん, 井上さん, 藤井さん); さん for the client in the agenda is the slip; the time (typed: 十四時／二時); a question for
// 井上さん; 藤井さん's LINE (typed: 三十分). Targets g-to-no-koto, g-to-iu-to, g-to-iu-no-wa, no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (): StoryState => ({
  day: 161,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day161/matsuda-prep.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'm-f')
}, 60000)

const play = (att: number, k: number, time: string, mins: string, again = 0) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'memo', 'recall'])
  r.choose(att)
  if (att === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['att_slip'])
    expect(nodeOf(r)).toBe('att_again')
    r.choose(again)
  }
  expect(nodeOf(r)).toBe('time_q')
  expect(r.submit('三時')).toEqual({ correct: false })
  expect(r.submit('十日')).toEqual({ correct: false })
  expect(r.submit(time)).toEqual({ correct: true })
  walk(r, ['agenda', 'q_think'])
  r.choose(k)
  walk(r, ['q_note', 'f_line'])
  expect(nodeOf(r)).toBe('f_q')
  expect(r.submit('二時間')).toEqual({ correct: false })
  expect(r.submit(mins)).toEqual({ correct: true })
  walk(r, ['f_ok', 'f_doseki', 'f_other'])
  r.choose(k)
  walk(r, ['f_bye', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  for (const g of ['g-to-no-koto', 'g-to-iu-to', 'g-to-iu-no-wa']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
}

describe('day161-matsuda-prep playthrough', () => {
  for (const k of [0, 1])
    it(`attendees ${k}, choices ${k} → the end; all three targets`, () => {
      play(k, k, k ? '二時から' : '十四時', k ? '当日は三十分です' : '三十分')
    })

  for (const again of [0, 1])
    it(`slip: さん for the client in the agenda gets a note, then only the two 様 versions (again ${again})`, () => {
      const opts = choiceOf(quest, 'att').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('松田さん')
      expect(choiceOf(quest, 'att_again').options).toHaveLength(2)
      for (const o of choiceOf(quest, 'att_again').options) expect(o.text.raw).toContain('松田様')
      play(2, 0, '午後二時', '30分', again)
    })

  it('targets on nodes every profile sees, no variants; canon in the text', async () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...ALL_PROFILES])
    for (const [id, n] of Object.entries(src.nodes)) expect('variants' in n && n.variants, id).toBeFalsy()
    const at: [string, string, string][] = [
      ['memo', 'g-to-no-koto', '相談して決めたとのこと'],
      ['q_note', 'g-to-no-koto', 'ノートに書くとのこと'],
      ['f_line', 'g-to-iu-to', '明日と言うと'],
      ['f_other', 'g-to-iu-to', '「その他」と言うと'],
      ['f_doseki', 'g-to-iu-no-wa', '「同席」というのは'],
    ]
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const [id, g, phrase] of at) {
        expect(lineOf(q, id).teachIds, `${p} ${id}`).toContain(`grammar:${g}`)
        expect(lineOf(q, id).text.raw, `${p} ${id}`).toContain(phrase)
      }
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    expect(lineOf(quest, 'memo').text.raw).toContain('当日のキャンセルは三十分')
    expect(lineOf(quest, 'agenda').text.raw).toContain('五月十日（月）十四時から')
    expect(lineOf(quest, 'agenda').text.raw).toContain('ボタンの文字の大きさ')
    expect(lineOf(quest, 'open').text.raw).toContain('明日の二時')
  }, 120000)

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day161.yaml: 母 昼, then the prep at home 夜; review last', () => {
    const day = parseDayYaml(readFileSync('content/days/day161.yaml', 'utf8'))
    expect(day.slots.map((s) => ('quest' in s ? s.quest : 'review'))).toEqual(['day161-mama-flowers', 'day161-matsuda-prep', 'review'])
    expect(day.slots[1]).toEqual({ quest: 'day161-matsuda-prep', location: 'home', time: '夜' })
  })
})
