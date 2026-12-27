// Scripted playthrough of the real day216-library quest (content/quests/day216/library.yaml) with QuestRunner.
// Day 216, 昼 (Sat 3 July; all profiles; away library): the 市立図書館's 読み聞かせの会 in the 子ども室. The player reads
// 『ねこのポストやさん』 to about ten children; the children speak plain; typed: how the cat delivers the letters
// (赤い自転車で); a photo of the children is the slip. Targets g-futsuukei, g-he-de-to and g-ga-suki on every profile.
// yamaguchi +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day216/library.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 216,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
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
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const TARGETS = ['grammar:g-futsuukei', 'grammar:g-he-de-to', 'grammar:g-ga-suki']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, answer: string, photo: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'yamaguchi_hi', 'n_room'])
  r.choose(a)
  walk(r, ['boy_who', 'yamaguchi_intro', 'page1', 'page2', 'girl_q'])
  r.choose(a)
  walk(r, ['page3'])
  expect(nodeOf(r)).toBe('q_how')
  expect(r.submit('歩いて')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['boy_bike', 'girl_bus', 'page4', 'girl_yokatta'])
  r.choose(a)
  walk(r, ['boy_suki', 'girl_suki', 'yamaguchi_jouzu'])
  expect(nodeOf(r)).toBe('c_photo')
  if (photo === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['yamaguchi_slip'])
    expect(nodeOf(r)).toBe('c_photo_again')
    r.choose(a)
  } else r.choose(photo)
  walk(r, ['n_end', 'boy_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day216-library playthrough', () => {
  it.each([
    [0, '赤い自転車で', 0],
    [1, '自転車に乗って', 1],
    [0, 'じてんしゃ', 'slip'],
    [1, '毎朝赤い自転車で届けるんだよ', 'slip'],
  ] as const)('choices %s, typed %s, photo %s: all targets taught; yamaguchi +1; no flags', (a, answer, photo) => {
    for (const q of quests) {
      const r = play(q, a, answer, photo)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ yamaguchi: 1 })
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the book and the facts of the day: 『ねこのポストやさん』, the 子ども室, the red bicycle, about ten children', () => {
    const q = quests[0]!
    expect(textOf(q, 'open')).toContain('『ねこのポストやさん』')
    expect(textOf(q, 'open')).toContain('子ども室')
    expect(textOf(q, 'page1')).toContain('赤い自転車で')
    expect(textOf(q, 'yamaguchi_hi')).toContain('十人ぐらい')
    expect(textOf(q, 'yamaguchi_hi')).toContain('四歳から七歳')
    expect(textOf(q, 'girl_q')).toContain('その犬、どうなるの？')
  })

  it('typed: how the cat delivers the letters', () => {
    const at = () => new QuestRunner({ ...quests[0]!, start: 'q_how' }, fresh())
    for (const ok of ['自転車で', 'あかいじてんしゃで', '自転車', '自転車に乗って', '自転車で届けるよ', '毎朝自転車で']) expect(at().submit(ok), ok).toEqual({ correct: true })
    for (const bad of ['歩いて', '車で', '青い自転車で', '手で', 'はい']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('the slip: a photo of the children; c_photo_again offers two other replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_photo').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('写真')
    expect(choiceOf(q, 'c_photo_again').options).toHaveLength(2)
  })

  it('the children call the reader お姉さん, or お兄さん for male players', () => {
    PROFILES.forEach((p, i) => {
      const want = p.startsWith('m') ? 'お兄さん' : 'お姉さん'
      for (const id of ['boy_who', 'boy_bye']) expect(textOf(quests[i]!, id), `${p} ${id}`).toContain(want)
    })
  })

  it('targets are taught on every profile (boy_who and its male variant included)', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-futsuukei': ['boy_who', 'girl_q', 'girl_yokatta'],
      'g-he-de-to': ['boy_bike', 'girl_bus'],
      'g-ga-suki': ['boy_suki', 'girl_suki', 'yamaguchi_jouzu'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = raw[id]
        if (!n || !('hints' in n)) throw new Error(id)
        expect(n.teach?.grammar, id).toContain(g)
        for (const v of n.variants ?? []) if (v.teach) expect(v.teach.grammar, id).toContain(g)
        for (const q of quests) {
          const c = q.nodes[id]
          expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain(`grammar:${g}`)
        }
      }
  })

  it('is for all profiles, unreviewed or ai-checked, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...PROFILES])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day216.yaml: the library slot is the first, an away slot at 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day216.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day216-library', location: 'station', away: 'library', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
