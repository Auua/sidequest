// Scripted playthrough of the real day83-recipe-line quest (content/quests/day83/recipe-line.yaml) with QuestRunner.
// Day 83, 夜 at home (Sat 20 Feb, all profiles, phone): f-m: ハルトのお母さん's first LINE with her recipe card; 謙譲語
// review (拝見しました; ご覧になりました is the slip). Others: 母 sends her own 肉じゃが recipe and tip (cool it once);
// replying to 母 in business keigo is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day83/recipe-line.yaml', 'utf8')
let fm: CompiledQuest
const others: Record<string, CompiledQuest> = {}
const fresh = (): StoryState => ({
  day: 83,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  for (const p of ['f-f', 'm-f', 'm-m'] as const) others[p] = await compileFixture(SRC, p)
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day83-recipe-line f-m: his mother', () => {
  for (const i of [0, 1]) {
    it(`main path with option ${i} everywhere: 謙譲語 taught, no flags`, () => {
      const r = new QuestRunner(fm, fresh())
      walk(r, ['home'])
      r.choose(i)
      walk(r, ['fm_msg', 'fm_ate', 'fm_recipe', 'fm_hand'])
      r.choose(i)
      walk(r, ['fm_kenjou'])
      r.choose(i)
      walk(r, ['fm_mom2', 'fm_mom3'])
      r.choose(i)
      walk(r, ['fm_mom4', 'fm_close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-tokubetsu-kenjougo')
    })
  }

  it('slip: ご覧になりました gets a note, then only the two 拝見しました replies', () => {
    expect(choiceOf(fm, 'reply1').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(fm, 'reply1')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('reply1_again')
    const again = choiceOf(fm, 'reply1_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    for (const t of again) expect(t).toContain('拝見しました')
    for (const i of [0, 1]) {
      const s = start(fm, 'reply1_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('fm_kenjou')
    }
  })

  it('her message, the recipe card and the June callback', () => {
    expect(lineOf(fm, 'home').text.raw).toContain('ハルトのお母さん')
    expect(fm.nodes.fm_msg?.type === 'line' && fm.nodes.fm_msg.speaker).toBe('haruto-mother')
    expect(lineOf(fm, 'fm_msg').text.raw).toContain('ハルトから連絡先を聞きました')
    expect(lineOf(fm, 'fm_recipe').style).toBe('document')
    for (const w of ['牛肉', '糸こんにゃく', '砂糖を先に炒める', '一度冷ますと']) expect(lineOf(fm, 'fm_recipe').text.raw).toContain(w)
    expect(lineOf(fm, 'fm_mom3').text.raw).toContain('六月')
  })
})

describe('day83-recipe-line other profiles: 母', () => {
  for (const p of ['f-f', 'm-f', 'm-m'] as const) {
    for (const i of [0, 1]) {
      it(`${p}: main path with option ${i}`, () => {
        const q = others[p]!
        const r = new QuestRunner(q, fresh())
        walk(r, ['home'])
        r.choose(i)
        walk(r, ['m_reply', 'm_recipe', 'm_tip'])
        r.choose(i)
        walk(r, ['m_dad', 'm_close'])
        expect(r.view().kind).toBe('end')
        expect(r.state.flags).toEqual({})
      })
    }
  }

  it('slip: business keigo to 母 gets a note, then only the two casual thanks', () => {
    const q = others['m-f']!
    expect(choiceOf(q, 'm_thanks').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(q, 'm_thanks')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('m_thanks_again')
    expect(choiceOf(q, 'm_thanks_again').options).toHaveLength(2)
    for (const i of [0, 1]) {
      const s = start(q, 'm_thanks_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('m_dad')
    }
  })

  it('母 uses pork in her recipe and the tip is to let it cool', () => {
    const q = others['f-f']!
    expect(lineOf(q, 'home').text.raw).toContain('母の肉じゃが')
    expect(lineOf(q, 'm_recipe').text.raw).toContain('豚肉')
    expect(lineOf(q, 'm_tip').text.raw).toContain('冷める時に、味がしみる')
    for (const o of choiceOf(q, 'open').options) expect(o.next).toBe('m_reply')
  })
})

describe('day83-recipe-line shape', () => {
  it('is for every profile and meets the authoring minimums on each path', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(Object.keys(fm.nodes).length).toBeLessThanOrEqual(30)
    for (const q of [fm, others['m-m']!])
      for (const n of Object.values(q.nodes))
        if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day83.yaml: the recipe LINE is the 夜 slot at home, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day83.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day83-recipe-line', location: 'home', time: '夜' })
    expect(day.slots[3]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
