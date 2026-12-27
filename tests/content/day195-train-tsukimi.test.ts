// Scripted playthrough of the real day195-train-tsukimi quest (content/quests/day195/train-tsukimi.yaml) with QuestRunner.
// Day 195, 朝 (Sat 12 June; all profiles): the 九時十二分 各駅停車 to 月見町 for the 紫陽花まつり; 藤井さん is the companion,
// ハルト in f-m. The wet umbrella on the seat is the slip; typed: how long to 月見町 (一時間ぐらい; 十時十五分 branches).
// Targets g-nan-nani and g-joshi-wa on nodes with no variant.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day195/train-tsukimi.yaml', 'utf8')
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

const play = (q: CompiledQuest, hi: number, umb: number, answer: string, talk: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'c_greet'])
  r.choose(hi)
  walk(r, ['gate', 'visitor_ask', 'ekiin_ans', 'announce', 'board'])
  r.choose(umb)
  if (umb === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['umb_slip'])
    expect(nodeOf(r)).toBe('umb_again')
    r.choose(0)
  }
  walk(r, ['umb_ok', 'woman_hi'])
  expect(nodeOf(r)).toBe('woman_q')
  expect(r.submit('三十分です')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, [answer.startsWith('十時') ? 'woman_time' : 'woman_ok', 'comp_talk'])
  r.choose(talk)
  walk(r, ['child', 'mother', 'boy_ask', 'mother2', 'arrive', 'banner', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day195-train-tsukimi playthrough', () => {
  it.each([
    [0, 0, '一時間ぐらいです', 0],
    [1, 2, '十時十五分に着きます', 1],
    [0, 1, '一時間ちょっとかかります', 1],
  ])('hi %i, umbrella %i, answer %s, talk %i: both targets taught; no flags', (hi, umb, answer, talk) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, hi, umb, answer, talk)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-nan-nani', 'g-joshi-wa']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('f-m: ハルト’s romance options add partner +1 each; other profiles get none', () => {
    expect(play(fm, 1, 0, '一時間ぐらいです', 0).state.relationships).toEqual({ partner: 2 })
    expect(play(fm, 0, 0, '一時間ぐらいです', 1).state.relationships).toEqual({})
    expect(play(ff, 1, 0, '一時間ぐらいです', 0).state.relationships).toEqual({})
  })

  it('the slip: the wet umbrella on the seat; umb_again offers only the two good options', () => {
    const opts = choiceOf(mm, 'umbrella').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('となりの席')
    expect(choiceOf(mm, 'umb_again').options).toHaveLength(2)
  })

  it('typed: the time to 月見町 accepts natural answers; the arrival time branches', () => {
    const at = () => new QuestRunner({ ...mm, start: 'woman_q' }, fresh())
    for (const ok of ['一時間ぐらいです', '一時間くらいかかります', '1時間ぐらいです', '確か一時間ほどです', '六十分ぐらいです', '一時間ちょっと']) {
      const r = at()
      expect(r.submit(ok), ok).toEqual({ correct: true })
      expect(nodeOf(r), ok).toBe('woman_ok')
    }
    for (const ok of ['十時十五分に着きます', '十時十五分着です', '十時十五分です']) {
      const r = at()
      expect(r.submit(ok), ok).toEqual({ correct: true })
      expect(nodeOf(r), ok).toBe('woman_time')
    }
    for (const bad of ['三十分です', '二時間ぐらいです', '十時です', 'はい']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('companion: 藤井さん in the base nodes, ハルト in f-m on every companion node', () => {
    for (const id of ['c_greet', 'comp_talk', 'close']) {
      expect(speakerOf(ff, id), id).toBe('fujii')
      expect(speakerOf(mm, id), id).toBe('fujii')
      expect(speakerOf(fm, id), id).toBe('partner')
    }
    for (const q of [ff, mm]) for (const n of Object.values(q.nodes)) if (n.type === 'line' || n.type === 'choice') {
      expect(n.text?.raw ?? '').not.toContain('ハルト')
      if (n.type === 'choice') for (const o of n.options) expect(o.effects?.relationships).toBeUndefined()
    }
  })

  it('targets sit on nodes with no variant (every profile sees the same sentence)', () => {
    const raw = parseQuestYaml(SRC).nodes
    const targets: Record<string, string[]> = {
      'g-nan-nani': ['visitor_ask', 'woman_q', 'boy_ask', 'mother2'],
      'g-joshi-wa': ['ekiin_ans', 'woman_q', 'mother', 'banner'],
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
  })

  it('canon: 一番線, the 九時十二分 各駅停車, 十時十五分 at 月見町', () => {
    const line = (id: string) => {
      const n = mm.nodes[id]
      return n && 'text' in n ? (n.text?.raw ?? '') : ''
    }
    expect(line('ekiin_ans')).toContain('一番線です。九時十二分発の各駅停車')
    expect(line('arrive')).toContain('十時十五分、月見町駅に着いた')
    expect(line('open')).toContain('八時四十分')
    const fmOpen = fm.nodes.open
    expect(fmOpen && 'text' in fmOpen ? fmOpen.text?.raw : '').toContain('いつもの改札')
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(mm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day195.yaml: the train is the first slot, away on the local train at 朝', () => {
    const day = parseDayYaml(readFileSync('content/days/day195.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day195-train-tsukimi', location: 'station', away: 'train-local', time: '朝' })
  })
})
