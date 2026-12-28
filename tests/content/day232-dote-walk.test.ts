// Scripted playthrough of the real day232-dote-walk quest (content/quests/day232/dote-walk.yaml) with QuestRunner.
// Day 232, 夕方 on the 川沿いの土手 (Mon 19 July, 海の日; all profiles): the 下見 for Saturday's 花火大会 from the
// station's 東口 (f-m with ハルト, others with 藤井さん). The spot: on the top of the 土手, just downstream of the big
// 桜 by the second 橋. Leaving a sheet till Saturday is the slip. Targets g-wo-tsuuka and g-sa-meishi on nodes every
// profile sees (base and the f-m variant both teach them). No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day232/dote-walk.yaml', 'utf8')
const TARGETS: Record<string, string[]> = {
  'g-wo-tsuuka': ['n_walk', 'n_cool', 'n_along', 'n_bridge', 'companion_bridge'],
  'g-sa-meishi': ['n_cool', 'companion_cool', 'companion_bridge'],
}
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 232,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const speakerOf = (q: CompiledQuest, id: string): string | undefined => {
  const n = q.nodes[id]
  return n && 'speaker' in n ? (n.speaker as string | undefined) : undefined
}

const play = (q: CompiledQuest, spot: 0 | 1 | 'slip', again: 0 | 1, bring: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'companion_route', 'n_walk', 'n_dote', 'n_cool', 'companion_cool', 'n_along', 'n_sakura', 'companion_where'])
  expect(nodeOf(r)).toBe('c_spot')
  let pick: 0 | 1
  if (spot === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_spot_again')
    r.choose(again)
    pick = again
  } else {
    r.choose(spot)
    pick = spot
  }
  if (pick === 1) walk(r, ['spot_branch'])
  walk(r, ['spot_ok', 'n_bridge', 'companion_bridge'])
  expect(nodeOf(r)).toBe('c_bring')
  r.choose(bring)
  walk(r, ['companion_bring', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day232-dote-walk playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 0, 1],
    ['slip', 0, 1],
    ['slip', 1, 0],
  ] as const)('spot %s (again %s), bring %s: every target taught, no flags', (spot, again, bring) => {
    for (const q of quests) {
      const r = play(q, spot, again, bring)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of Object.keys(TARGETS)) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees (base and the f-m variant)', () => {
    for (const [g, ids] of Object.entries(TARGETS))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    const [fm, ff] = quests as [CompiledQuest, CompiledQuest]
    for (const q of quests) {
      expect(textOf(q, 'n_walk')).toContain('道を、川のほうへ')
      expect(textOf(q, 'n_cool')).toContain('川を渡ってくる風')
      expect(textOf(q, 'n_cool')).toContain('暑さ')
      expect(textOf(q, 'n_bridge')).toContain('橋を渡って')
      expect(textOf(q, 'companion_cool')).toContain('この涼しさ')
      expect(textOf(q, 'companion_bridge')).toContain('橋の上を歩くと、川の広さ')
    }
    expect(textOf(fm, 'companion_cool')).not.toBe(textOf(ff, 'companion_cool'))
  })

  it('f-m walks with ハルト; f-f, m-f and m-m with 藤井さん', () => {
    const [fm, ff, mf, mm] = quests as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    for (const id of ['companion_route', 'companion_cool', 'companion_where', 'slip_reply', 'spot_branch', 'spot_ok', 'companion_bridge', 'companion_bring']) {
      expect(speakerOf(fm, id), id).toBe('partner')
      for (const q of [ff, mf, mm]) expect(speakerOf(q, id), id).toBe('fujii')
    }
    expect(textOf(fm, 'open')).toContain('ハルト')
    expect(textOf(fm, 'close')).toContain('ハルト')
    for (const q of [ff, mf, mm]) {
      expect(textOf(q, 'open')).toContain('藤井さん')
      expect(textOf(q, 'close')).toContain('藤井さん')
      for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toContain('ハルト')
    }
  })

  it('the spot and the times agree with the rulings', () => {
    for (const q of quests) {
      expect(textOf(q, 'n_sakura')).toContain('駅から二つ目の橋')
      expect(textOf(q, 'n_sakura')).toContain('大きな桜')
      expect(textOf(q, 'spot_ok')).toContain('下流側')
      expect(textOf(q, 'companion_where')).toContain('向こう岸')
      expect(textOf(q, 'companion_bring')).toContain('六時半に東口')
      expect(textOf(q, 'companion_bring')).toContain('七時半')
      expect(textOf(q, 'n_dote')).toContain('有料席')
    }
  })

  it('slip: a sheet left till Saturday gets a note, then only the two spots', () => {
    const fm = quests[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_spot').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('シートを置いていこう')
    const again = choiceOf(fm, 'c_spot_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('シート')
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day232.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day232.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day232-dote-walk', location: 'station', away: 'riverside', time: '夕方' })
  })
})
