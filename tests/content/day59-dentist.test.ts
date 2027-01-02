// Scripted playthrough of the real day59-dentist quest (content/quests/day59/dentist.yaml) with QuestRunner.
// Day 59, 夕方 at 駅前の歯医者 (story ruling 3): a small cavity; Nが (new information), Vないで、V2 (instead of).
// Reads and sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day59/dentist.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 59,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day59-dentist playthrough', () => {
  it('good path: slippers, the booking, the right back tooth (Nが), no anaesthetic, ないで confirmed; no flags', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive'])
    expect(nodeOf(r)).toBe('entrance')
    r.choose(0)
    expect(nodeOf(r)).toBe('reception')
    expect(r.submit('目がかゆくて')).toEqual({ correct: false })
    expect(r.submit('四時半に予約している者です')).toEqual({ correct: true })
    walk(r, ['monshin', 'form', 'called'])
    expect(nodeOf(r)).toBe('doc_point')
    expect(r.submitPoint('knee-r')).toEqual({ correct: false })
    expect(r.submitPoint('mouth')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('doc_where')
    expect(r.submit('前歯がしみます')).toEqual({ correct: false })
    expect(r.submit('右の奥の歯がしみます')).toEqual({ correct: true })
    walk(r, ['exam', 'find'])
    r.choose(0)
    walk(r, ['no_masui', 'treat', 'after'])
    r.choose(0)
    walk(r, ['habit_reply', 'advice'])
    expect(nodeOf(r)).toBe('confirm')
    expect(r.submit('右でかむんですね')).toEqual({ correct: false })
    expect(r.submit('今日は、右でかまないで、左でかむんですね')).toEqual({ correct: true })
    walk(r, ['confirm_ok', 'reception_out', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
    expect(taught).toEqual(
      expect.arrayContaining(['word:歯医者', 'word:しみる', 'word:虫歯', 'word:麻酔', 'word:治療', 'word:かむ', 'grammar:g-ga-new-info', 'grammar:g-naide']),
    )
  })

  it('anaesthetic path goes through yes_masui (注射, しびれる) and rejoins at treat', () => {
    const r = start('masui_q')
    r.choose(1)
    walk(r, ['yes_masui'])
    expect(nodeOf(r)).toBe('treat')
    expect(lineText('yes_masui')).toContain('注射')
  })

  it('asking about shoes goes through shoes_ok to reception', () => {
    const r = start('entrance')
    r.choose(1)
    walk(r, ['shoes_ok'])
    expect(nodeOf(r)).toBe('reception')
  })

  it('slip: only walking in with shoes on gets a note, then only the two good options', () => {
    const ent = choiceOf('entrance')
    const slip = ent.options.findIndex((o) => o.etiquette)
    expect(ent.options[slip]?.text.raw).toContain('靴のまま')
    expect(ent.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('entrance')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('entrance_again')
    const again = choiceOf('entrance_again')
    expect(again.options.map((o) => [o.text.raw, o.next, o.etiquette])).toEqual(
      ent.options.filter((o) => !o.etiquette).map((o) => [o.text.raw, o.next, undefined]),
    )
  })

  it('the other choices are all fine', () => {
    for (const id of ['masui_q', 'habit']) for (const o of choiceOf(id).options) expect(o.etiquette, id).toBeUndefined()
    expect(choiceOf('masui_q').options.map((o) => o.next)).toEqual(['no_masui', 'yes_masui'])
    expect(choiceOf('habit').options.map((o) => o.next)).toEqual(['habit_reply', 'habit_reply'])
  })

  it('short answers branch to the echo lines, which use the target grammar', () => {
    let r = start('doc_where')
    expect(r.submit('右の奥の歯です')).toEqual({ correct: true })
    walk(r, ['doc_echo'])
    expect(nodeOf(r)).toBe('exam')
    r = start('confirm')
    expect(r.submit('左でかむんですね')).toEqual({ correct: true })
    walk(r, ['confirm_plain'])
    expect(nodeOf(r)).toBe('confirm_ok')
    expect(lineText('doc_echo')).toContain('右の奥の歯がしみる')
    expect(lineText('confirm_plain')).toContain('右でかまないで、左でかんで')
  })

  it('the grammar lines show Nが and ないで', () => {
    expect(lineText('find')).toContain('虫歯が一本あります')
    expect(choiceOf('masui_q').text?.raw).toContain('麻酔をしないで治療する')
    expect(choiceOf('habit').text?.raw).toContain('歯を磨かないで寝てしまう')
    expect(lineText('advice')).toContain('右側でかまないで、左側でかんで')
    expect(lineText('reception_out')).toContain('二月十日')
  })

  it.each([
    ['reception', 'monshin'],
    ['doc_where', 'exam'],
    ['confirm', 'confirm_ok'],
  ])('every accepted answer of %s, in kanji and in kana, goes on', (id, next) => {
    const n = inputOf(id)
    expect(n.accept.length).toBeGreaterThan(0)
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start(id)
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe(next)
      }
    }
    for (const b of n.branches ?? []) for (const a of b.accept) {
      const r = start(id)
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe(b.next)
    }
  })

  it.each(['はい', '前歯がしみます', '左の奥歯がしみます', '口です'])('doc_where rejects %s', (answer) => {
    expect(start('doc_where').submit(answer)).toEqual({ correct: false })
  })

  it.each(['はい', '右でかむんですね', '何も食べないでください', '左でかまないで、右でかむんですね'])('confirm rejects %s', (answer) => {
    expect(start('confirm').submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot first on day 59 (夕方, away dentist)', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day59-dentist')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeLessThanOrEqual(30)
    expect(nodes.filter((n) => n.type === 'point')).toHaveLength(1)
    const day = parseDayYaml(readFileSync('content/days/day59.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day59-dentist')).toBe(0)
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day59-dentist')).toMatchObject({ location: 'station', away: 'dentist', time: '夕方' })
  })
})
