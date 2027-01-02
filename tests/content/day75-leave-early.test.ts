// Scripted playthrough of the real day75-leave-early quest (content/quests/day75/leave-early.yaml) with QuestRunner.
// Day 75, 夕方 at the office (Fri 12 Feb, all profiles): the team's chocolate at three (reads office_choco, unset →
// assorted), もんだから, then asking 部長 to leave at five (させてもらえませんか review; f-m: the 生チョコ, others: city
// hall); the slip is only posting it in the chat; reads tanaka_knows (f-m only).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day75/leave-early.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 75,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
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
const node = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (!n) throw new Error(id)
  return n
}
const text = (q: CompiledQuest, id: string): string => {
  const n = node(q, id)
  return 'text' in n && n.text ? n.text.raw : ''
}
const start = (q: CompiledQuest, id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...q, start: id }, fresh(flags))

/** Plays from the start to the end; `box` is the line the chocolate branch should reach. */
function play(q: CompiledQuest, flags: StoryState['flags'], box: string, wink: boolean) {
  const r = new QuestRunner(q, fresh({ ...flags }))
  walk(r, ['open', 'tanaka_call', box, 'suzuki_wow', 'tanaka_diet', 'bucho_come'])
  r.choose(0)
  walk(r, ['bucho_white', 'suzuki_yay', 'think'])
  r.choose(0)
  walk(r, ['at_desk'])
  expect(r.submit('五時に帰ります')).toEqual({ correct: false })
  expect(r.submit('今日は五時に帰らせてもらえませんか')).toEqual({ correct: true })
  walk(r, ['bucho_ok'])
  r.choose(1)
  walk(r, wink ? ['bucho_reason', 'tanaka_wink', 'five'] : ['bucho_reason', 'five'])
  expect(r.submit('さようなら')).toEqual({ correct: false })
  expect(r.submit('お先に失礼します')).toEqual({ correct: true })
  walk(r, ['suzuki_bye', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual(flags)
  return r
}

describe('day75-leave-early playthrough', () => {
  for (const [flags, box] of [
    [{}, 'open_assorted'],
    [{ office_choco: 'assorted' }, 'open_assorted'],
    [{ office_choco: 'bar' }, 'open_bar'],
  ] as const) {
    it(`f-f with ${JSON.stringify(flags)} → ${box}, city hall, no whisper`, () => {
      const r = play(ff, flags, box, false)
      expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-mon-dakara', 'grammar:g-sasete-moraemasen-ka']))
      expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
    })
  }

  it('f-m: tanaka_knows = yes → 田中先輩 whispers; no or unset → no whisper', () => {
    play(fm, { tanaka_knows: 'yes', office_choco: 'bar' }, 'open_bar', true)
    play(fm, { tanaka_knows: 'no' }, 'open_assorted', false)
    play(fm, {}, 'open_assorted', false)
  })

  it('the reason differs by profile: city hall for others, the 生チョコ for f-m', () => {
    expect(text(ff, 'think')).toContain('市役所の二階')
    expect(text(ff, 'think')).toContain('五時十五分')
    expect(text(ff, 'think')).not.toContain('ハルト')
    expect(text(fm, 'think')).toContain('生チョコ')
    expect(text(fm, 'think')).toContain('ご両親')
    expect(text(ff, 'close')).toContain('市役所')
    expect(text(fm, 'close')).toContain('本番')
    for (const q of [ff, fm]) {
      expect(text(q, 'think')).toContain('帰らせてもらえない')
      const r = node(q, 'reason')
      if (r.type !== 'choice') throw new Error('reason')
      for (const o of r.options) expect(o.text.raw).toContain('もので')
    }
    const fmReason = node(fm, 'reason')
    if (fmReason.type !== 'choice') throw new Error('reason')
    for (const o of fmReason.options) expect(o.text.raw).not.toContain('市役所')
  })

  it('もんだから lines and the ホワイトデー promise', () => {
    expect(text(ff, 'suzuki_wow')).toContain('目がないもんだから')
    expect(text(ff, 'tanaka_diet')).toContain('あるもんだから')
    expect(text(ff, 'suzuki_yay')).toContain('おいしいもんだから')
    expect(text(ff, 'bucho_white')).toContain('ホワイトデーは私に任せなさい')
  })

  it('slip: only posting in the chat gets a note, then the two remaining options', () => {
    const how = node(ff, 'how_ask')
    if (how.type !== 'choice') throw new Error('how_ask')
    expect(how.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(ff, 'how_ask')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('how_again')
    const again = node(ff, 'how_again')
    if (again.type !== 'choice') throw new Error('how_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('チャット'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('at_desk')
  })

  it('a request without the time goes through ask_when', () => {
    const r = start(ff, 'ask_q')
    expect(r.submit('少し早く帰らせてもらえませんか')).toEqual({ correct: true })
    walk(r, ['ask_when', 'when_five'])
    expect(nodeOf(r)).toBe('bucho_ok')
  })

  it('every accepted answer goes on (ask_q, bye_q)', () => {
    for (const [id, next] of [['ask_q', 'bucho_ok'], ['bye_q', 'suzuki_bye']] as const) {
      const n = node(ff, id)
      if (n.type !== 'input') throw new Error(id)
      for (const a of n.accept) {
        const r = start(ff, id)
        expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
        expect(nodeOf(r), a.raw).toBe(next)
      }
    }
  })

  it.each(['五時に帰ります', '帰らせて', 'はい', '六時に帰らせてもらえませんか'])('ask_q rejects %s', (a) => {
    expect(start(ff, 'ask_q').submit(a)).toEqual({ correct: false })
  })

  it.each(['さようなら', '帰ります', 'お疲れ様でした'])('bye_q rejects %s', (a) => {
    expect(start(ff, 'bye_q').submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    for (const q of [ff, fm]) {
      const nodes = Object.values(q.nodes)
      expect(nodes.length).toBeGreaterThanOrEqual(12)
      expect(nodes.length).toBeLessThanOrEqual(30)
      for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    }
  })

  it('day75.yaml: office 夕方 first, then home 夜, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day75.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day75-leave-early', location: 'office', time: '夕方' })
    expect(day.slots[1]).toEqual({ quest: 'day75-mama-advice', location: 'home', time: '夜' })
    expect(day.slots[2]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
