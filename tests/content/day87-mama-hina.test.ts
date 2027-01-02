// Scripted playthrough of the real day87-mama-hina quest (content/quests/day87/mama-hina.yaml) with QuestRunner.
// Day 87, 夜, family group LINE (Wed 24 Feb; all profiles; phone): female players' ひな人形 at the 実家 and 父 slow to put
// them away (片付けるように言ってる); everyone: the ちらし寿司 prawns (買ってくるように頼んだ), blaming 父 is the slip;
// per hina_doll bought her own dolls' photo; the 米寿 is being planned (details Friday).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day87/mama-hina.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 87,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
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
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

function play(q: CompiledQuest, female: boolean, i: number, flags: StoryState['flags']) {
  const r = new QuestRunner(q, fresh(flags))
  walk(r, ['home', 'mama_photo', 'photo'])
  r.choose(i)
  if (female) {
    walk(r, ['papa_slow', 'mama_youni'])
    r.choose(i)
  }
  walk(r, ['chirashi', 'papa_ebi'])
  r.choose(i)
  walk(r, ['mama_laugh', ...(flags.hina_doll === 'bought' ? ['own_dolls', 'mama_own'] : []), 'beiju'])
  r.choose(i)
  walk(r, ['papa_night', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual(flags)
  expect(r.state.taughtToday).toContain('grammar:g-you-ni-iu')
  return r
}

describe('day87-mama-hina playthrough', () => {
  it('f-m with hina_doll bought: her dolls, 父 slow to tidy, her own photo', () => {
    play(fm, true, 0, { hina_doll: 'bought' })
    expect(text(fm, 'mama_photo')).toContain('おひな様、出したわよ')
    expect(text(fm, 'mama_youni')).toContain('片付けるように言ってる')
    expect(text(fm, 'own_dolls')).toContain('蓮くん')
  })

  it('f-m with hina_doll looked, and unset, skips her photo', () => {
    play(fm, true, 1, { hina_doll: 'looked' })
    play(fm, true, 0, {})
  })

  it('m-f: さくらちゃん\'s dolls, no お嫁 saying, straight to the ちらし寿司', () => {
    play(mf, false, 0, {})
    play(mf, false, 1, { hina_doll: 'bought' })
    expect(text(mf, 'mama_photo')).toContain('さくらちゃん')
    for (const o of (node(mf, 'react') as { options: { next: string }[] }).options) expect(o.next).toBe('chirashi')
  })

  it('slip: blaming 父 gets a note, then only the two kind replies', () => {
    for (const q of [fm, mf]) {
      const n = node(q, 'ebi')
      if (n.type !== 'choice') throw new Error('ebi')
      expect(n.options.filter((o) => o.etiquette).length).toBe(1)
      const r = start(q, 'ebi')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('ebi_again')
      for (const i of [0, 1]) {
        const s = start(q, 'ebi_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('mama_laugh')
      }
    }
  })

  it('ように頼む for everyone; the 米寿 details come on Friday', () => {
    for (const q of [fm, mf]) {
      expect(text(q, 'chirashi')).toContain('買ってくるように頼んだ')
      expect(text(q, 'beiju')).toContain('米寿')
      expect(text(q, 'beiju')).toContain('金曜日')
    }
  })

  it('is a phone quest for every profile and meets the authoring minimums', async () => {
    const parsed = parseQuestYaml(SRC)
    expect(parsed.profiles).toEqual([...ALL_PROFILES])
    expect(parsed.presentation).toBe('phone')
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day87-mama-hina')
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const q of [fm, mf])
      for (const n of Object.values(q.nodes))
        if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
