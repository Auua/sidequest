// Scripted playthrough of the real day27-sato-mochi quest (content/quests/day27/sato-mochi.yaml) with QuestRunner.
// Day 27, 夕方 at home (Sat 26 Dec): 佐藤さん brings freshly pounded お餅 at the door. How she likes to eat them (typed;
// "never had it" → how_never), the safety tip (cut small), freezing the rest, returning the container (keeping it is the
// slip), the typed thanks, sato +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day27/sato-mochi.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 27,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const textOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day27-sato-mochi playthrough', () => {
  it('main path: thanks, 焼いて食べます, the tips, the container back, sato +1', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['bell', 'sato_hi'])
    r.choose(0)
    walk(r, ['sato_mochi'])
    r.choose(0)
    walk(r, ['sato_glad'])
    expect(r.submit('焼いて、しょうゆをつけて食べます')).toEqual({ correct: true })
    walk(r, ['how_ok', 'safety', 'keep'])
    r.choose(0)
    walk(r, ['sato_ok'])
    expect(r.submit('お餅、ありがとうございました')).toEqual({ correct: true })
    walk(r, ['sato_bye', 'eat'])
    expect(r.view().kind).toBe('end')
    expect(r.state.relationships.sato).toBe(1)
    const taught = r.state.taughtToday
    for (const w of ['片付ける', '片付く', '大掃除', 'お餅', '親戚', '搗く', '入れ物', 'つきたて', 'やわらかい', 'お雑煮', 'のど', '詰まる', '固い', '包む', '冷凍', '年末', 'お礼', '疲れ', '冷凍庫']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-jidoushi-tadoushi', 'g-kute-de', 'g-ni-suru', 'g-te-oku']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('side path: never had it, the slip (other profile)', () => {
    const r = new QuestRunner(other, fresh())
    walk(r, ['bell', 'sato_hi'])
    r.choose(1)
    walk(r, ['sato_mochi'])
    r.choose(1)
    walk(r, ['sato_glad'])
    expect(r.submit('食べたことがありません')).toEqual({ correct: true })
    walk(r, ['how_never', 'safety', 'keep'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('container_again')
    r.choose(1)
    walk(r, ['sato_ok'])
    expect(r.submit('ありがとうございます')).toEqual({ correct: true })
    walk(r, ['sato_bye', 'eat'])
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday.some((t) => t.includes('簡単'))).toBe(true)
  })

  it('the slip: one etiquette option, then only the two good ones', () => {
    const c = quest.nodes.container
    if (c?.type !== 'choice') throw new Error('container')
    expect(c.options.filter((o) => o.etiquette)).toHaveLength(1)
    const again = quest.nodes.container_again
    if (again?.type !== 'choice') throw new Error('container_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(c.options.slice(0, 2).map((o) => o.text.raw))
    expect(again.options.every((o) => !o.etiquette && o.next === 'sato_ok')).toBe(true)
  })

  it('keeps canon: after the cleaning, the safety tip, nothing about going away (day28-sato-away)', () => {
    expect(textOf('bell')).toContain('片付いた')
    expect(textOf('safety')).toContain('小さく切って')
    expect(textOf('keep')).toContain('冷凍しておく')
    const all = Object.keys(quest.nodes).map((id) => (['end', 'branch'].includes(quest.nodes[id]?.type ?? '') ? '' : textOf(id))).join('')
    expect(all).not.toMatch(/実家|帰省|留守/)
  })

  it.each([
    ['how_q', 'お雑煮に入れて食べます', 'how_ok'],
    ['how_q', 'やいてたべます', 'how_ok'],
    ['how_q', '磯辺焼きが好きです', 'how_ok'],
    ['how_q', 'お雑煮にします', 'how_ok'],
    ['how_q', 'どうやって食べるんですか', 'how_never'],
    ['bye_q', '本当にありがとうございました', 'sato_bye'],
    ['bye_q', 'ありがとうございました。大事にいただきます', 'sato_bye'],
  ])('%s: %s goes to %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on (two profiles)', () => {
    for (const q of [quest, other]) {
      for (const id of ['how_q', 'bye_q']) {
        const n = q.nodes[id]
        if (n?.type !== 'input') throw new Error(id)
        const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
        for (const [answers, next] of groups) {
          for (const a of answers) {
            for (const typed of [a.raw, a.readingNorm]) {
              const r = start(id, q)
              expect(r.submit(typed), typed).toEqual({ correct: true })
              expect(nodeOf(r), typed).toBe(next)
            }
          }
        }
      }
    }
  })

  it.each([
    ['how_q', 'はい'],
    ['how_q', '好きです'],
    ['how_q', '食べません'],
    ['bye_q', 'はい'],
    ['bye_q', 'ありがとう'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the minimums and has its home 夕方 slot after the lunch, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day27-sato-mochi')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.speaker ?? '').not.toBe('partner')
    const day = parseDayYaml(readFileSync('content/days/day27.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day27-sato-mochi')).toBeGreaterThan(ids.indexOf('day27-haruto-lunch'))
    expect(ids.indexOf('day27-sato-mochi')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day27-sato-mochi')).toMatchObject({ location: 'home', time: '夕方' })
  }, 120000)
})
