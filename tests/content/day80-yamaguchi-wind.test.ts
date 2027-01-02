// Scripted playthrough of the real day80-yamaguchi-wind quest (content/quests/day80/yamaguchi-wind.yaml) with QuestRunner.
// Day 80, 夕方 at home (Wed 17 Feb, 春一番; all profiles): 山口さん's washing and a plant pot were blown off her balcony;
// the player helps (typed offer; 大丈夫ですか branches to yama_ok), finds the sock (typed ありました), cleans the path
// (the slip is leaving it for the management company); たまま／Nのまま, thing passive review; yamaguchi +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day80/yamaguchi-wind.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (): StoryState => ({
  day: 80,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mf = await compileFixture(SRC, 'm-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const node = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (!n) throw new Error(id)
  return n
}
const text = (q: CompiledQuest, id: string): string => {
  const n = node(q, id)
  return 'text' in n && n.text ? n.text.raw : ''
}
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())

function play(q: CompiledQuest, help: string, viaOk: boolean, pick: number) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'yama_hi', 'yama_why'])
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(help)).toEqual({ correct: true })
  walk(r, viaOk ? ['yama_ok', 'pick', 'yama_pot', 'yama_sock', 'find'] : ['pick', 'yama_pot', 'yama_sock', 'find'])
  expect(r.submit('いました')).toEqual({ correct: false })
  expect(r.submit('山口さん、ありましたよ')).toEqual({ correct: true })
  walk(r, ['yama_found'])
  r.choose(pick)
  walk(r, ['sweep', 'yama_thanks'])
  r.choose(pick)
  walk(r, ['yama_tea'])
  r.choose(pick)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({ yamaguchi: 1 })
  return r
}

describe('day80-yamaguchi-wind playthrough', () => {
  it('both help paths and both option sets reach the end, teach まま and the passive review, yamaguchi +1', () => {
    for (const q of [fm, mf]) {
      for (const r of [play(q, '手伝いましょうか', false, 0), play(q, '大丈夫ですか', true, 1)]) {
        expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-mama', 'grammar:g-ukemi-mono']))
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
      }
    }
  })

  it('slip: leaving the soil for the management company gets a note, then only the two remaining options', () => {
    const mess = node(fm, 'mess')
    if (mess.type !== 'choice') throw new Error('mess')
    expect(mess.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(fm, 'mess')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('mess_again')
    const again = node(fm, 'mess_again')
    if (again.type !== 'choice') throw new Error('mess_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('管理会社'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('sweep')
  })

  it('まま and the passive are in the text', () => {
    expect(text(fm, 'yama_hi')).toContain('風に飛ばされ')
    expect(text(fm, 'yama_why')).toContain('干したまま')
    expect(text(fm, 'yama_why')).toContain('スリッパのまま')
    expect(text(fm, 'yama_pot')).toContain('置いたまま')
    expect(text(fm, 'yama_pot')).toContain('落とされた')
    expect(text(fm, 'yama_sock')).toContain('見つからないまま')
    expect(text(fm, 'close')).toContain('開けたまま')
  })

  it('every accepted answer goes on; branch answers go to yama_ok', () => {
    for (const [id, next] of [['help_q', 'pick'], ['sock_q', 'yama_found']] as const) {
      const n = node(fm, id)
      if (n.type !== 'input') throw new Error(id)
      for (const a of n.accept) {
        const r = start(fm, id)
        expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
        expect(nodeOf(r), a.raw).toBe(next)
      }
    }
    const help = node(fm, 'help_q')
    if (help.type !== 'input') throw new Error('help_q')
    for (const a of help.branches?.[0]?.accept ?? []) {
      const r = start(fm, 'help_q')
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe('yama_ok')
    }
  })

  it.each([
    ['help_q', '大変ですね'],
    ['help_q', '手伝ってください'],
    ['sock_q', 'ありません'],
    ['sock_q', 'いました'],
  ])('%s rejects %s', (id, a) => {
    expect(start(fm, id).submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day80.yaml: lost property 朝, then 山口さん at home 夕方, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day80.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day80-lost-property', location: 'station', away: 'lost-found', time: '朝' })
    expect(day.slots[1]).toEqual({ quest: 'day80-yamaguchi-wind', location: 'home', time: '夕方' })
    expect(day.slots[2]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
