// Scripted playthrough of the real day138-new-senior-drink quest (content/quests/day138/new-senior-drink.yaml).
// Day 138, 夜 at まるや (Fri 16 Apr, all profiles): a drink with 高橋さん, 鈴木さん and 藤井さん; the typed drink order;
// 高橋さん's first senior's rule (なぜなら～からだ), いくら説明を書いたって / 今さら後悔したって (たって); Golden Week
// (typed: 実家に帰ります); 藤井さん leaves early for the flea market (pressing her to stay is the slip); 高橋さん pays.
// f-m: she lets slip that her boyfriend meets her parents; 高橋さん: いくら準備したって、緊張はするもんです. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day138/new-senior-drink.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 138,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mm = await compileFixture(SRC, 'm-m')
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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}

describe('day138-new-senior-drink playthrough', () => {
  it.each([
    ['生ビールをお願いします', '実家に帰ります', 0],
    ['ウーロン茶をください', '一日から三日まで、実家に帰ります', 1],
    ['同じもので', '帰省します', 2],
  ])('drink %s, GW %s, leave %i → the end; no flags, g-nazenara and g-tatte taught', (drink, gw, leave) => {
    for (const q of [fm, mm]) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['open', 't_hi'])
      expect(nodeOf(r)).toBe('order')
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit(drink)).toEqual({ correct: true })
      walk(r, ['toast', 's_ask', 't_why', 't_rule', 'f_ask'])
      r.choose(leave % 2)
      walk(r, ['t_tatte', 's_regret', 'f_memo', 't_gw'])
      expect(nodeOf(r)).toBe('gw_in')
      expect(r.submit('どこも行きません')).toEqual({ correct: false })
      expect(r.submit(gw)).toEqual({ correct: true })
      walk(r, ['gw_tell', 't_gw2', 'f_leave'])
      r.choose(leave)
      if (leave === 2) {
        expect(r.view().kind).toBe('feedback')
        r.advance()
        expect(nodeOf(r)).toBe('leave_again')
        r.choose(0)
      }
      walk(r, ['f_go', 't_pay'])
      r.choose(leave % 2)
      walk(r, ['close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      for (const g of ['g-nazenara', 'g-tatte']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets on all-profile lines: なぜなら～からだ (高橋さん), たって (高橋さん, 鈴木さん)', () => {
    for (const q of [fm, mm]) {
      expect(lineOf(q, 't_rule').text.raw).toContain('なぜなら、未来の自分は他人だからだ')
      expect(lineOf(q, 't_tatte').text.raw).toContain('書いたって')
      expect(lineOf(q, 's_regret').text.raw).toContain('後悔したって')
      expect(lineOf(q, 't_rule').speaker).toBe('takahashi')
      expect(lineOf(q, 's_regret').speaker).toBe('suzuki')
    }
  })

  it('slip: pressing 藤井さん to stay gets a note, then only the two kind send-offs', () => {
    const opts = choiceOf(mm, 'leave').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('もう一杯だけ')
    expect(choiceOf(mm, 'leave_again').options.map((o) => o.text.raw)).toEqual(opts.slice(0, 2).map((o) => o.text.raw))
  })

  it('canon: 藤井さん goes to the 中央公園 flea market tomorrow; 高橋さん: his wife\'s family is here', () => {
    expect(lineOf(mm, 'f_leave').text.raw).toContain('中央公園のフリーマーケット')
    expect(lineOf(mm, 't_why').text.raw).toContain('妻の実家')
  })

  it('f-m: her boyfriend meets her parents; other profiles: no partner', () => {
    expect(lineOf(fm, 'gw_tell').text.raw).toContain('両親に会う')
    expect(lineOf(fm, 't_gw2').text.raw).toContain('いくら準備したって')
    for (const id of ['gw_tell', 't_gw2']) {
      expect(lineOf(mm, id).text.raw).not.toContain('彼')
      expect(lineOf(mm, id).text.raw).not.toContain('両親に会う')
    }
  })

  it('all profiles, within the authoring limits', () => {
    expect(parseQuestYaml(SRC).profiles ?? ALL_PROFILES).toEqual(ALL_PROFILES)
    const nodes = Object.values(mm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day138.yaml: まるや after the booking, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day138.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day138-new-senior-drink', location: 'station', away: 'izakaya', time: '夜' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
