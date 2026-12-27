// Scripted playthrough of the real day195-ajisai quest (content/quests/day195/ajisai.yaml) with QuestRunner.
// Day 195, 昼 at 月見寺 (Sat 12 June; all profiles): the 紫陽花まつり board, the husband's tripod (typed: not on the
// 石段), photos (pulling a branch is the slip), the rain (f-m: ハルト's umbrella, +1), a father's 走るな／折るな on the
// wet 石段, the お寺の人 (千株, soil and colour, the そば屋 queue). Targets g-na-kinshi and g-joshi-wa on nodes with no variant.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day195/ajisai.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 195,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
  mm = await compileFixture(SRC, 'm-m')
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const speakerOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'speaker' in n ? n.speaker : undefined
}
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const play = (q: CompiledQuest, photo: number, rain: number, color: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['arrive', 'comp_wow', 'board', 'tripod'])
  expect(nodeOf(r)).toBe('tripod_q')
  expect(r.submit('大丈夫です')).toEqual({ correct: false })
  expect(r.submit('石段では三脚は使えません')).toEqual({ correct: true })
  walk(r, ['tripod_ok', 'wife', 'path', 'comp_photo'])
  r.choose(photo)
  if (photo === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['photo_slip'])
    expect(nodeOf(r)).toBe('photo_again')
    r.choose(1)
  }
  walk(r, ['photo_ok'])
  r.choose(rain)
  walk(r, ['steps', 'father', 'boy', 'father2', 'c_steps', 'hondo', 'staff'])
  r.choose(color)
  walk(r, ['color', 'staff_soba', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day195-ajisai playthrough', () => {
  it.each([
    [0, 0, 0],
    [2, 1, 1],
    [1, 0, 1],
  ])('photo %i, rain %i, colour %i: both targets taught; no flags', (photo, rain, color) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, photo, rain, color)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-na-kinshi', 'g-joshi-wa']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('f-m: sharing ハルト’s umbrella adds partner +1; other profiles get none', () => {
    expect(play(fm, 0, 0, 0).state.relationships).toEqual({ partner: 1 })
    expect(play(fm, 0, 1, 0).state.relationships).toEqual({})
    for (const q of [ff, mm]) for (const rain of [0, 1]) expect(play(q, 0, rain, 0).state.relationships).toEqual({})
  })

  it('the slip: pulling a branch; photo_again offers only the two good options (both profiles)', () => {
    for (const q of [fm, mm]) {
      const opts = choiceOf(q, 'photo').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('枝を手で')
      expect(choiceOf(q, 'photo_again').options).toHaveLength(2)
    }
    expect(choiceOf(mm, 'photo').options[0]?.text.raw).toContain('藤井さん')
    expect(choiceOf(fm, 'photo').options[0]?.text.raw).toContain('ハルト')
  })

  it('typed: what the board says about tripods on the 石段', () => {
    const at = () => new QuestRunner({ ...mm, start: 'tripod_q' }, fresh())
    for (const ok of ['石段では三脚は使えません', 'いいえ、石段ではだめです', '使えないそうです', '石段では三脚を使わないでくださいと書いてあります', '禁止です']) expect(at().submit(ok), ok).toEqual({ correct: true })
    for (const bad of ['大丈夫です', '使えます', 'はい', '枝を折らないでください']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('companion: 藤井さん in the base nodes, ハルト in f-m on every companion node', () => {
    for (const id of ['comp_wow', 'comp_photo', 'photo_ok', 'c_steps', 'close']) {
      expect(speakerOf(ff, id), id).toBe('fujii')
      expect(speakerOf(mm, id), id).toBe('fujii')
      expect(speakerOf(fm, id), id).toBe('partner')
    }
    expect(textOf(fm, 'c_rain')).toContain('ハルト')
    for (const q of [ff, mm]) for (const n of Object.values(q.nodes)) if (n.type === 'line' || n.type === 'choice') {
      expect(n.text?.raw ?? '').not.toContain('ハルト')
      if (n.type === 'choice') for (const o of n.options) expect(o.effects?.relationships).toBeUndefined()
    }
  })

  it('targets sit on nodes with no variant (every profile sees the same sentence)', () => {
    const raw = parseQuestYaml(SRC).nodes
    const targets: Record<string, string[]> = {
      'g-na-kinshi': ['father', 'father2'],
      'g-joshi-wa': ['board', 'tripod_ok', 'staff', 'staff_soba'],
    }
    for (const [g, ids] of Object.entries(targets)) for (const id of ids) {
      const n = raw[id]
      if (!n || !('hints' in n)) throw new Error(id)
      expect(n.variants, id).toBeUndefined()
      expect(n.teach?.grammar, id).toContain(g)
      for (const q of [fm, ff, mm]) {
        const c = q.nodes[id]
        expect(c && 'teachIds' in c ? c.teachIds : [], `${id} ${g}`).toContain(`grammar:${g}`)
      }
    }
    expect(textOf(mm, 'father')).toContain('走るな')
    expect(textOf(mm, 'father2')).toContain('折るな')
  })

  it('canon: the board agrees with news 195 (branches, tripods on the 石段); 千株; the そば屋 queue', () => {
    const board = textOf(mm, 'board')
    expect(board).toContain('枝を折らないでください')
    expect(board).toContain('石段では、三脚を使わないでください')
    expect(textOf(mm, 'staff')).toContain('千株')
    expect(textOf(mm, 'staff_soba')).toContain('山門の前のおそば屋さん')
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(mm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day195.yaml: the temple is the second slot, away at 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day195.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day195-ajisai', location: 'station', away: 'temple', time: '昼' })
  })
})
