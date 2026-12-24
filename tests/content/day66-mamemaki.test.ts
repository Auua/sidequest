// Scripted playthrough of the real day66-mamemaki quest (content/quests/day66/mamemaki.yaml) with QuestRunner.
// Day 66, 夜: 豆まき next door with 中島さん and 蓮くん; ところが, Nをします. Sets mamemaki_role (oni | beans).
// Reads sato_helped (true → 佐藤さん joins; unset → she doesn't appear).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day66/mamemaki.yaml', 'utf8')
let quest: CompiledQuest
let male: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 66,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  male = await compileFixture(SRC, 'm-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day66-mamemaki playthrough', () => {
  it('oni path with sato_helped: she plays the 鬼, calms 蓮くん, the chant, 佐藤さん joins', () => {
    const r = new QuestRunner(quest, fresh({ sato_helped: true }))
    walk(r, ['recall', 'door'])
    r.choose(0)
    walk(r, ['ren_hi', 'nakajima_role'])
    expect(nodeOf(r)).toBe('role')
    r.choose(0)
    walk(r, ['oni_mask'])
    expect(nodeOf(r)).toBe('oni_react')
    r.choose(0)
    walk(r, ['oni_calm', 'brave', 'nakajima_where'])
    expect(nodeOf(r)).toBe('where')
    r.choose(1)
    expect(nodeOf(r)).toBe('chant_q')
    expect(r.submit('福は外、鬼は内')).toEqual({ correct: false })
    expect(r.submit('鬼は外！福は内！')).toEqual({ correct: true })
    walk(r, ['thrown', 'sato', 'sato_join', 'eat_beans', 'bye'])
    r.choose(0)
    walk(r, ['home'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ sato_helped: true, mamemaki_role: 'oni' })

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(20)
    expect(taught).toEqual(
      expect.arrayContaining(['word:豆まき', 'word:お面', 'word:鬼は外', 'word:福は内', 'word:手首', 'grammar:g-tokoroga', 'grammar:g-n-wo-shimasu', 'grammar:g-to-iwarete-iru']),
    )
  })

  it('beans path without sato_helped: 中島さん is the 鬼; 佐藤さん does not appear', () => {
    const r = start('role')
    r.choose(1)
    walk(r, ['beans_mask'])
    expect(nodeOf(r)).toBe('beans_react')
    r.choose(1)
    walk(r, ['beans_calm', 'brave', 'nakajima_where'])
    r.choose(0)
    expect(r.submit('鬼は外、福は内')).toEqual({ correct: true })
    walk(r, ['thrown', 'eat_beans', 'bye'])
    r.choose(1)
    walk(r, ['home'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ mamemaki_role: 'beans' })
  })

  it.each([
    ['oni_react', 'oni_again', '悪い子はいないか'],
    ['beans_react', 'beans_again', '弱いなあ'],
    ['where', 'where_again', '廊下に思いきり投げよう'],
  ])('slip at %s: a note, then only the remaining good options', (id, again, slipText) => {
    const c = choiceOf(id)
    const slip = c.options.findIndex((o) => o.etiquette)
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    expect(c.options[slip]?.text.raw).toContain(slipText)
    const r = start(id)
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe(again)
    expect(choiceOf(again).options.map((o) => [o.text.raw, o.next, o.etiquette])).toEqual(
      c.options.filter((o) => !o.etiquette).map((o) => [o.text.raw, o.next, undefined]),
    )
  })

  it('the other choices are all fine; role sets mamemaki_role', () => {
    for (const id of ['enter', 'role', 'bye_reply']) for (const o of choiceOf(id).options) expect(o.etiquette, id).toBeUndefined()
    expect(choiceOf('role').options.map((o) => o.effects?.flags?.mamemaki_role)).toEqual(['oni', 'beans'])
  })

  it('ところが on both mask paths and at the end; Nをします in the invitation and the roles', () => {
    expect(lineText('oni_mask')).toContain('ところが、')
    expect(lineText('beans_mask')).toContain('ところが、')
    expect(lineText('home')).toContain('ところが、')
    expect(lineText('recall')).toContain('豆まきをします')
    expect(lineText('nakajima_role')).toContain('鬼をして')
    expect(lineText('oni_calm')).toContain('鬼をして')
    expect(lineText('beans_calm')).toContain('豆まきをする')
  })

  it('蓮くん says お姉ちゃん to a female player and お兄ちゃん to a male player', () => {
    for (const id of ['ren_hi', 'oni_calm', 'beans_calm']) {
      expect(lineText(id)).toContain('お姉ちゃん')
      expect(lineText(id, male)).toContain('お兄ちゃん')
      expect(lineText(id, male)).not.toContain('お姉ちゃん')
    }
  })

  it('every accepted answer of chant_q, in kanji and in kana, goes on', () => {
    const n = inputOf('chant_q')
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('chant_q')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('thrown')
      }
    }
  })

  it.each(['はい', '豆まき', '鬼', '福は外、鬼は内', '鬼は内', 'がおー'])('chant_q rejects %s', (answer) => {
    expect(start('chant_q').submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot on day 66 at home 夜, after the pickup and before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day66-mamemaki')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day66.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids).toEqual(['day66-setsubun-office', 'day66-ehomaki-pickup', 'day66-mamemaki', 'review'])
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day66-mamemaki')).toMatchObject({ location: 'home', time: '夜' })
  })
})
