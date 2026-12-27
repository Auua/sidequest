// Scripted playthrough of the real day208-go-live quest (content/quests/day208/go-live.yaml) with QuestRunner.
// Day 208, 朝 at 大川商事's showroom (Fri 25 June, go-live; all profiles): the 七時 switch-over is done; the first
// customer at 十時 (speaking to 井上さん while she serves is the slip); a walk-in goes on the 十一時 waiting list;
// typed: 三人 waiting; 森課長 and 井上さん (予想に反して; やり通す); the call to 部長. Targets g-toosu, g-ni-hanshite
// and g-to-iu-koto-wo on all-profile nodes with no variants. Last night's bug is not named. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day208/go-live.yaml', 'utf8')
const TARGETS = ['g-toosu', 'g-ni-hanshite', 'g-to-iu-koto-wo']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 208,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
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

const play = (q: CompiledQuest, a: 0 | 1, wait: 0 | 1 | 'slip', typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 't_switch', 'matsuda_hi', 'inoue_ready'])
  r.choose(a)
  walk(r, ['n_first'])
  expect(nodeOf(r)).toBe('c_wait')
  if (wait === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['matsuda_slip'])
    expect(nodeOf(r)).toBe('c_wait_again')
    r.choose(a)
  } else r.choose(wait)
  walk(r, ['inoue_after', 'n_phone', 'walkin', 'inoue_ask'])
  r.choose(a)
  walk(r, ['inoue_enter', 'screen', 'mori_hi'])
  expect(nodeOf(r)).toBe('q_machi')
  for (const wrong of ['二人です', '四人', '満席です']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['mori_nod', 'inoue_hanshite', 'mori_hanshite', 'mori_toosu'])
  r.choose(a)
  walk(r, ['inoue_toosu', 'n_call', 'buchou_hi', 'buchou_tell', 'inoue_part', 'n_leave', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day208-go-live playthrough', () => {
  it.each([
    [0, 0, '三人です'],
    [1, 1, '満席で、三名様お待ちです'],
    [0, 'slip', '3人'],
    [1, 'slip', '今は三人待っています'],
  ] as const)('choices %s, wait %s, typed %s: all targets taught, no flags', (a, wait, typed) => {
    for (const q of quests) {
      const r = play(q, a, wait, typed)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-toosu': ['mori_toosu', 'inoue_toosu'],
      'g-ni-hanshite': ['inoue_hanshite', 'mori_hanshite'],
      'g-to-iu-koto-wo': ['n_call', 'buchou_tell', 'inoue_part'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC.includes('variants:')).toBe(false)
  })

  it('keeps the controller rulings: 七時 switch-over, まるや at 七時, the screen shows 2 → 3 waiting', () => {
    const body = SRC.split('\n').filter((l) => !l.trimStart().startsWith('#')).join('\n')
    expect(body).toContain('七時の切り替え')
    expect(body).toContain('今夜は七時に、まるやだ')
    expect(body).toContain('待ち　２人　→　待ち　３人')
  })

  it('slip: speaking to 井上さん mid-customer gets a note, then only the two quiet options', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_wait').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_wait_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('day208.yaml: go-live is the first slot, station away showroom 朝', () => {
    const day = parseDayYaml(readFileSync('content/days/day208.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day208-go-live', location: 'station', away: 'showroom', time: '朝' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
