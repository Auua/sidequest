// Scripted playthrough of the real day86-cinema quest (content/quests/day86/cinema.yaml) with QuestRunner.
// Day 86, 夕方 at the 映画館 (Tue 23 Feb, 天皇誕生日; all profiles): the 子ども向け anime is sold out, the typed pick
// (mystery → film_mystery, drama → film_drama; flag day86_film), the 券売機, seats, the phone slip; f-m with ハルト,
// other profiles with 中村さん.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day86/cinema.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (): StoryState => ({
  day: 86,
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
const node = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (!n) throw new Error(id)
  return n
}
const text = (q: CompiledQuest, id: string): string => {
  const n = node(q, id)
  return 'text' in n && n.text ? n.text.raw : ''
}
const speaker = (q: CompiledQuest, id: string) => {
  const n = node(q, id)
  return 'speaker' in n ? n.speaker : undefined
}
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

function play(q: CompiledQuest, answer: string, film: 'film_mystery' | 'film_drama', seat: number, phone: number) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['arrive', 'board', 'full', 'muke_note'])
  expect(nodeOf(r)).toBe('pick')
  expect(r.submit('アニメにしよう')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, [film, 'machine', 'staff'])
  r.choose(seat)
  walk(r, ['seated', 'notice'])
  r.choose(phone)
  walk(r, ['film', 'after', 'outside'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day86-cinema playthrough', () => {
  it('f-m, the mystery: day86_film = mystery, 向け taught, partner +1', () => {
    const r = play(fm, 'ミステリーにしよう', 'film_mystery', 0, 0)
    expect(r.state.flags).toEqual({ day86_film: 'mystery' })
    expect(r.state.relationships).toEqual({ partner: 1 })
    expect(r.state.taughtToday).toContain('grammar:g-muke')
  })

  it('m-f, the drama with 中村さん: day86_film = drama, no relationship change', () => {
    const r = play(mf, 'ドラマにしましょう', 'film_drama', 1, 1)
    expect(r.state.flags).toEqual({ day86_film: 'drama' })
    expect(r.state.relationships).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-muke')
  })

  it('every accepted and branch answer goes where it should', () => {
    for (const q of [fm, mf]) {
      const n = node(q, 'pick')
      if (n.type !== 'input') throw new Error('pick')
      for (const a of n.accept) {
        const r = start(q, 'pick')
        expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
        expect(nodeOf(r), a.raw).toBe('film_mystery')
      }
      for (const a of n.branches?.[0]?.accept ?? []) {
        const r = start(q, 'pick')
        expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
        expect(nodeOf(r), a.raw).toBe('film_drama')
      }
    }
  })

  it.each(['はい', 'アニメにしよう', 'どっちでもいい'])('pick rejects %s', (a) => {
    expect(start(fm, 'pick').submit(a)).toEqual({ correct: false })
  })

  it('slip: keeping the phone out gets a note, then only the two ways to put it away', () => {
    const n = node(fm, 'phone')
    if (n.type !== 'choice') throw new Error('phone')
    expect(n.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(fm, 'phone')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('phone_again')
    const again = node(fm, 'phone_again')
    if (again.type !== 'choice') throw new Error('phone_again')
    expect(again.options).toHaveLength(2)
    for (const i of [0, 1]) {
      const s = start(fm, 'phone_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('film')
    }
  })

  it('the companion: ハルト in f-m, 中村さん elsewhere; romance only in f-m', () => {
    for (const id of ['full', 'pick', 'film_mystery', 'film_drama', 'seated', 'after']) {
      expect(speaker(fm, id)).toBe('partner')
      expect(speaker(mf, id)).toBe('nakamura')
    }
    expect(text(fm, 'arrive')).toContain('デート')
    for (const id of Object.keys(mf.nodes)) {
      expect(text(mf, id)).not.toContain('ハルト')
      expect(text(mf, id)).not.toContain('デート')
    }
    expect(text(fm, 'full')).toContain('子ども向け')
    expect(text(mf, 'full')).toContain('子ども向け')
    expect(text(fm, 'board')).toContain('満席')
    expect(text(fm, 'outside')).toContain('傘')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day86-cinema')
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const q of [fm, mf])
      for (const n of Object.values(q.nodes))
        if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day86.yaml: the cinema is the 夕方 away slot before the taxi', () => {
    const day = parseDayYaml(readFileSync('content/days/day86.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day86-cinema')
    expect(day.slots[i]).toEqual({ quest: 'day86-cinema', location: 'station', away: 'cinema', time: '夕方' })
    expect(day.slots[i + 1]).toEqual({ quest: 'day86-taxi', location: 'station', away: 'taxi', time: '夜' })
  })
})
