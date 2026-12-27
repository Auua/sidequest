// Scripted playthrough of the real day217-ume-jam quest (content/quests/day217/ume-jam.yaml) with QuestRunner.
// Day 217, 夕方 at 佐藤さん's ３０６ (Sun 4 July, 三時; all profiles): 梅 jam from the frozen syrup plums with 佐藤さん
// and 蓮くん (美和さん is at her cooking class, drops in at about five); typed: the sugar, 三割 of 二百グラム = 六十グラム;
// tasting off the 木べら is the slip; 蓮くん: あまくて、ちょっとすっぱい！; the jar is the player's. The day's three
// targets on all-profile nodes without variants. sato +1; no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day217/ume-jam.yaml', 'utf8')
const TARGETS = ['g-kara-tsukurareru', 'g-te-kara', 'g-kute-de']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 217,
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
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n ? JSON.stringify(n.text) : ''
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, aji: 0 | 1 | 'slip', typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'sato_door', 'ren_hi', 'n_ume', 'ren_ask', 'sato_kara', 'sato_syrup', 'sato_wash', 'n_simmer', 'sato_tane', 'sato_kute', 'n_ren_tane', 'n_scale', 'sato_ratio'])
  expect(nodeOf(r)).toBe('q_sugar')
  for (const wrong of ['百グラム', '二百グラム', '三十グラム']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['sato_mix', 'n_smell'])
  expect(nodeOf(r)).toBe('c_aji')
  if (aji === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_aji_again')
    r.choose(a)
  } else r.choose(aji)
  walk(r, ['ren_taste', 'n_echo'])
  r.choose(a)
  walk(r, ['n_jar', 'sato_jar'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day217-ume-jam playthrough', () => {
  it.each([
    [0, 0, '六十グラム'],
    [1, 1, '60グラムです'],
    [0, 'slip', '梅の三割だから六十グラム'],
    [1, 'slip', '六十'],
  ] as const)('choices %s, aji %s, typed %s: all three targets, sato +1, no flags', (a, aji, typed) => {
    for (const q of quests) {
      const r = play(q, a, aji, typed)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1 })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('all profiles, unreviewed or ai-checked', () => {
    const p = parseQuestYaml(SRC)
    expect(p.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(p.review)
  })

  it('targets sit on all-profile nodes without variants', () => {
    const where: Record<string, string[]> = {
      'g-kara-tsukurareru': ['sato_kara', 'sato_syrup'],
      'g-te-kara': ['sato_wash', 'sato_tane', 'sato_mix'],
      'g-kute-de': ['sato_kute', 'n_smell', 'ren_taste'],
    }
    const raw = parseQuestYaml(SRC)
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = raw.nodes[id]
        expect(n && 'variants' in n ? n.variants : undefined, id).toBeUndefined()
        for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect(new Set(quests.map((q) => textOf(q, id))).size, id).toBe(1)
      }
  })

  it('f-m comes back from 若葉台; 蓮くん says お兄ちゃん to male players only', () => {
    quests.forEach((q, i) => {
      expect(textOf(q, 'open').includes('若葉台'), PROFILES[i]).toBe(PROFILES[i] === 'f-m')
      expect(textOf(q, 'ren_hi').includes('兄'), PROFILES[i]).toBe(PROFILES[i]!.startsWith('m'))
    })
  })

  it('美和 is not there; she drops in at about five; the jar is the player\'s', () => {
    const body = SRC.split('\n').filter((l) => !l.trimStart().startsWith('#')).join('\n')
    expect(body).toContain('料理教室')
    expect(body).toContain('五時ごろ寄る')
    expect(body).toContain('その瓶は、{player}さんの分よ')
    expect(body).not.toMatch(/speaker: (sato-musume|nakajima)/)
  })

  it('slip: tasting off the 木べら gets a note, then only the two small-plate replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_aji').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_aji_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('day217.yaml: ume-jam is home 夕方, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day217.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day217-ume-jam', location: 'home', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
