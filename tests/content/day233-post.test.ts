// Scripted playthrough of the real day233-post quest (content/quests/day233/post.yaml) with QuestRunner. Day 233,
// 夕方 at 駅前の郵便局 (Tue 20 July; all profiles): posting the 暑中見舞い to おばあちゃん. Going straight to a free window
// without a number ticket is the slip. An older woman without her glasses asks the player to read the poster: typed,
// today's price — 八十五円 (九十五円 is from October). An 八十五円 stamp. Targets g-te-kudasaimasen-ka and g-shitte-iru on
// nodes every profile sees. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day233/post.yaml', 'utf8')
const TARGETS: Record<string, string[]> = {
  'g-te-kudasaimasen-ka': ['woman_ask', 'woman_number'],
  'g-shitte-iru': ['woman_know', 'close'],
}
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 233,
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

const play = (q: CompiledQuest, win: 0 | 1 | 'slip', again: 0 | 1, typed: string, know: 0 | 1, ask: 0 | 1, design: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['arrive', 'poster'])
  expect(nodeOf(r)).toBe('c_window')
  if (win === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_clerk'])
    expect(nodeOf(r)).toBe('c_window_again')
    r.choose(again)
  } else r.choose(win)
  walk(r, ['n_ticket', 'woman_ask'])
  expect(nodeOf(r)).toBe('q_price')
  for (const wrong of ['九十五円です', '百十円です', 'はい']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['woman_know'])
  r.choose(know)
  walk(r, ['woman_mago', 'woman_number', 'n_number', 'n_called'])
  r.choose(ask)
  walk(r, ['clerk_stamp'])
  r.choose(design)
  walk(r, ['clerk_ok', 'clerk_deliver', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day233-post playthrough', () => {
  it.each([
    [0, 0, '八十五円です', 0, 0, 0],
    [1, 0, '今は85円です', 1, 1, 1],
    ['slip', 0, 'はがきは八十五円です', 0, 1, 0],
    ['slip', 1, '今は八十五円で、十月から九十五円です', 1, 0, 1],
  ] as const)('window %s (again %s), typed %s: every target taught, no flags', (win, again, typed, know, ask, design) => {
    for (const q of quests) {
      const r = play(q, win, again, typed, know, ask, design)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of Object.keys(TARGETS)) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, with the same text', () => {
    const fm = quests[0] as CompiledQuest
    for (const [g, ids] of Object.entries(TARGETS))
      for (const id of ids)
        for (const q of quests) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'woman_ask')).toContain('読んでくださいませんか')
    expect(textOf(fm, 'woman_number')).toContain('見てくださいませんか')
    expect(textOf(fm, 'woman_know')).toContain('知っていました')
    expect(textOf(fm, 'close')).toContain('知っているだろうか')
  })

  it('the prices agree with canon 200 and the ruling: はがき 八十五円 now, 九十五円 from 1 October', () => {
    const fm = quests[0] as CompiledQuest
    const poster = fm.nodes.poster
    expect(poster?.type === 'line' && poster.style).toBe('document')
    expect(textOf(fm, 'poster')).toContain('十月一日（金）から　はがき　八十五円　→　九十五円')
    expect(textOf(fm, 'poster')).toContain('百十円　→　百二十円')
    expect(textOf(fm, 'clerk_stamp')).toContain('八十五円切手')
    expect(textOf(fm, 'clerk_ok')).toContain('八十五円')
  })

  it('slip: straight to a free window gets a note, then only ticket options', () => {
    const fm = quests[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_window').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('そのまま行く')
    const again = choiceOf(fm, 'c_window_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).toContain('番号札')
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day233.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day233.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day233-post', location: 'station', away: 'post-office', time: '夕方' })
  })
})
