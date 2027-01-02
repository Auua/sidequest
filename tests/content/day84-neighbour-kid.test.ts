// Scripted playthrough of the real day84-neighbour-kid quest (content/quests/day84/neighbour-kid.yaml) with QuestRunner.
// Day 84, 夕方 at home (Sun 21 Feb, all profiles): ひなあられ for 蓮くん, 子どもの日 (typed), origami お内裏様;
// てやります and てごらん, と思います review; folding it all for him is the slip. Reads mamemaki_role and hina_doll.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day84/neighbour-kid.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 84,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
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
const start = (q: CompiledQuest, id: string, flags: Record<string, string> = {}) => new QuestRunner({ ...q, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (q: CompiledQuest, flags: Record<string, string>, callback: string[], answer: string, last: string) => {
  const r = new QuestRunner(q, fresh(flags))
  walk(r, ['recall', 'door', ...callback, 'ren_why'])
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['ren_kodomo', 'nakajima_kodomo'])
  r.choose(0)
  walk(r, ['nakajima_paper', 'fold_show', 'ren_stuck'])
  r.choose(0)
  walk(r, ['fold_ok', 'ren_done', 'nakajima_thanks'])
  r.choose(0)
  walk(r, ['nakajima_remember', 'ren_gift', last])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day84-neighbour-kid playthrough', () => {
  it.each([
    [{ mamemaki_role: 'oni', hina_doll: 'bought' }, ['ren_oni'], 'home_doll'],
    [{ mamemaki_role: 'beans', hina_doll: 'looked' }, ['ren_beans'], 'home'],
    [{}, [], 'home'],
  ])('with %o: callbacks %o, ending %s; no flags set; grammar taught', (flags, callback, last) => {
    const r = play(quest, flags, callback, '男の子には、五月五日の子どもの日があるよ', last)
    expect(r.state.flags).toEqual(flags)
    expect(r.state.relationships).toEqual({})
    for (const g of ['g-te-yaru', 'g-te-goran', 'g-to-omou']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('a vague "boys have a day too" branches to 中島さん naming 子どもの日, then rejoins', () => {
    const r = start(quest, 'answer_q')
    expect(r.submit('男の子の日もあるよ')).toEqual({ correct: true })
    walk(r, ['answer_vague'])
    expect(nodeOf(r)).toBe('ren_kodomo')
    expect(lineOf(quest, 'answer_vague').text.raw).toContain('五月五日')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    const node = inputOf(quest, 'answer_q')
    const lists: [readonly { raw: string; readingNorm: string }[], string][] = [[node.accept, 'ren_kodomo'], ...(node.branches ?? []).map((b) => [b.accept, b.next] as [typeof b.accept, string])]
    for (const [list, to] of lists)
      for (const a of list)
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(quest, 'answer_q')
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(to)
        }
  })

  it.each(['ひな祭り', '三月三日', 'わからない', 'ないよ', 'はい', '女の子の日'])('rejects %s', (answer) => {
    expect(start(quest, 'answer_q').submit(answer)).toEqual({ correct: false })
  })

  it('both fine choices lead on the same way', () => {
    for (const [id, i, next] of [
      ['fold_offer', 1, 'nakajima_paper'],
      ['help', 1, 'fold_ok'],
      ['reply', 1, 'nakajima_remember'],
    ] as const) {
      const r = start(quest, id)
      r.choose(i)
      expect(nodeOf(r)).toBe(next)
    }
  })

  it('slip: folding it all for him gets a note, then only the two ways to let him try', () => {
    for (const q of [quest, other]) {
      expect(choiceOf(q, 'help').options.filter((o) => o.etiquette).length).toBe(1)
      const r = start(q, 'help')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('help_again')
      const again = choiceOf(q, 'help_again').options
      expect(again).toHaveLength(2)
      expect(again.every((o) => o.text.raw.includes('ごらん'))).toBe(true)
      for (const i of [0, 1]) {
        const s = start(q, 'help_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('fold_ok')
      }
    }
    expect(choiceOf(quest, 'help').options[2]?.text.raw).toContain('私が')
    expect(choiceOf(other, 'help').options[2]?.text.raw).toContain('僕が')
  })

  it('てやります from 中島さん, てごらん to 蓮くん; no father mentioned', () => {
    expect(inputOf(quest, 'answer_q').text.raw).toContain('教えてやって')
    expect(lineOf(quest, 'nakajima_kodomo').text.raw).toContain('出してやる')
    expect(lineOf(quest, 'nakajima_thanks').text.raw).toContain('作ってやります')
    expect(lineOf(quest, 'fold_show').text.raw).toContain('見てごらん')
    expect(lineOf(quest, 'fold_ok').text.raw).toContain('折ってごらん')
    expect(lineOf(quest, 'nakajima_remember').text.raw).toContain('と思います')
    for (const n of Object.values(quest.nodes)) if (n.type === 'line') expect(n.text.raw).not.toMatch(/父親|パパ|主人|夫/)
  })

  it('profile variants: お姉ちゃん for a female player, お兄ちゃん for a male player', () => {
    for (const id of ['door', 'fold_show', 'ren_gift', 'ren_oni', 'ren_beans']) {
      expect(lineOf(quest, id).text.raw, id).toContain('お姉ちゃん')
      expect(lineOf(other, id).text.raw, id).toContain('お兄ちゃん')
      expect(lineOf(other, id).text.raw, id).not.toContain('お姉ちゃん')
    }
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day84-neighbour-kid')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day84.yaml: home 夕方, after the デパート, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day84.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day84-neighbour-kid', location: 'home', time: '夕方' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
