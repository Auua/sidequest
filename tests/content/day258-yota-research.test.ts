// Scripted playthrough of the real day258-yota-research quest (content/quests/day258/yota-research.yaml) with QuestRunner.
// Day 258, 朝 in the 田んぼ near the 実家 (Sat 14 August; all profiles): 陽太くん's 自由研究 with 父 (reads yota_research:
// tanbo or unset → the nets and the メダカ count; kawa → the three bottles and the 下流 temperature), 父 wears the 手ぬぐい
// (reads papa_tenugui), stepping into the paddy is the slip. Targets g-te-goran, g-te-iru-keireki on nodes every
// profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day258/yota-research.yaml', 'utf8')
const TARGETS = ['g-te-goran', 'g-te-iru-keireki']
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 258,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

beforeAll(async () => {
  all = [
    await compileFixture(SRC, 'f-m'),
    await compileFixture(SRC, 'f-f'),
    await compileFixture(SRC, 'm-f'),
    await compileFixture(SRC, 'm-m'),
  ]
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

type Research = 'tanbo' | 'kawa' | undefined
type Tenugui = 'inaho' | 'tonbo' | undefined
const flagsOf = (research: Research, tenugui: Tenugui): Record<string, string> => ({
  ...(research ? { yota_research: research } : {}),
  ...(tenugui ? { papa_tenugui: tenugui } : {}),
})

const play = (q: CompiledQuest, research: Research, tenugui: Tenugui, a: 0 | 1, slip: boolean) => {
  const r = new QuestRunner(q, fresh(flagsOf(research, tenugui)))
  walk(r, ['open', tenugui === 'inaho' ? 'n_inaho' : tenugui === 'tonbo' ? 'n_tonbo' : 'n_plain', 'yota_hi'])
  expect(nodeOf(r)).toBe('c_boots')
  r.choose(a)
  walk(r, ['yota_boots', 'chichi_forty', 'chichi_yota', 'chichi_goran'])
  expect(nodeOf(r)).toBe('c_step')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('step_slip')
  }
  r.choose(a)
  walk(r, ['chichi_aze'])
  if (research === 'kawa') {
    walk(r, ['k_bottles', 'k_hand', 'k_note'])
    expect(nodeOf(r)).toBe('q_temp')
    expect(r.submit('二十三度')).toEqual({ correct: false })
    expect(r.submit(a === 0 ? '二十五度です' : '下流は二十五度')).toEqual({ correct: true })
    walk(r, ['k_done'])
  } else {
    walk(r, ['t_net', 't_bucket'])
    expect(nodeOf(r)).toBe('q_medaka')
    expect(r.submit('三匹')).toEqual({ correct: false })
    expect(r.submit(a === 0 ? '七匹です' : 'メダカは全部で七匹')).toEqual({ correct: true })
    walk(r, ['t_back'])
  }
  walk(r, ['chichi_home', 'n_photo', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day258-yota-research playthrough', () => {
  it.each([
    ['tanbo', 'inaho', 0, false],
    ['kawa', 'tonbo', 1, true],
    [undefined, undefined, 0, true],
    ['tanbo', 'tonbo', 1, true],
    ['kawa', undefined, 0, false],
    [undefined, 'inaho', 1, false],
  ] as const)('yota_research %s, papa_tenugui %s, choice %s, slip %s: targets taught, flags unchanged', (research, tenugui, a, slip) => {
    for (const q of all) {
      const r = play(q, research, tenugui, a, slip)
      expect(r.state.flags).toEqual(flagsOf(research, tenugui))
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, with the same text', () => {
    const where: Record<string, string[]> = {
      'g-te-goran': ['chichi_goran', 't_net', 'k_hand'],
      'g-te-iru-keireki': ['chichi_forty', 'chichi_yota'],
    }
    const fm = all[0] as CompiledQuest
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'chichi_goran')).toContain('ほら、見てごらん')
    expect(textOf(fm, 't_net')).toContain('入れてごらん')
    expect(textOf(fm, 'k_hand')).toContain('入れてごらん')
    expect(textOf(fm, 'chichi_forty')).toContain('もう四十年、米を作っています')
    expect(textOf(fm, 'chichi_yota')).toContain('もう三回ここに来ています')
  })

  it('facts: the 長靴 from the 物置, the nets, the three bottles, the 手ぬぐい patterns, the お寺 at noon', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'open')).toContain('物置')
    expect(textOf(fm, 'open')).toContain('長靴')
    expect(textOf(fm, 't_net')).toContain('網を、二本')
    expect(textOf(fm, 't_bucket')).toContain('メダカが七匹')
    expect(textOf(fm, 'k_bottles')).toContain('三本')
    expect(textOf(fm, 'k_bottles')).toContain('上流と、橋の下と、下流')
    expect(textOf(fm, 'k_note')).toContain('二十三度')
    expect(textOf(fm, 'n_inaho')).toContain('稲穂')
    expect(textOf(fm, 'n_tonbo')).toContain('とんぼ')
    expect(textOf(fm, 'chichi_home')).toContain('お寺')
  })

  it('f-m: the photo is the one ハルト asked for; other profiles do not mention him', () => {
    const [fm, ...others] = all as [CompiledQuest, ...CompiledQuest[]]
    expect(textOf(fm, 'n_photo')).toContain('ハルト')
    for (const q of others) expect(textOf(q, 'n_photo')).not.toContain('ハルト')
    expect(textOf(all[2] as CompiledQuest, 'yota_hi')).toContain('{player}くん')
    expect(textOf(fm, 'yota_hi')).toContain('{player}ちゃん')
  })

  it('slip: stepping into the paddy gets a note, then only the two fine options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_step').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('田んぼの中に')
    expect(choiceOf(fm, 'step_slip').options.map((o) => o.next)).toEqual(['chichi_aze', 'chichi_aze'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day258.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day258.yaml', 'utf8'))
    expect(day.slots).toContainEqual({ quest: 'day258-yota-research', location: 'away', away: 'jikka-fields', time: '朝' })
  })
})
