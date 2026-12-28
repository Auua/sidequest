// Scripted playthrough of the real day245-july-page quest (content/quests/day245/july-page.yaml) with QuestRunner. Day
// 245, 昼 at home (Sun 1 August; all profiles): 蓮くん's 盆踊り photos go to 中島さん (posting one on SNS is the slip),
// then the July page of her notebook in plain written style (f-m variant: the 花火 with ハルト). Targets g-mada-koutei,
// g-no-ni-youto, g-kashira on document nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day245/july-page.yaml', 'utf8')
const TARGETS = ['g-mada-koutei', 'g-no-ni-youto', 'g-kashira']
const PAGES = ['page_head', 'page_yukata', 'page_hanabi', 'page_work', 'page_wait', 'page_lin', 'page_bon', 'page_obon']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 245,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = [
    await compileFixture(SRC, 'f-m'),
    await compileFixture(SRC, 'f-f'),
    await compileFixture(SRC, 'm-f'),
    await compileFixture(SRC, 'm-m'),
  ]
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, slip: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_phone'])
  expect(nodeOf(r)).toBe('c_photo')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('photo_again')
  }
  r.choose(a)
  walk(r, ['photo_sent', 'tea', ...PAGES])
  expect(nodeOf(r)).toBe('c_goal')
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day245-july-page playthrough', () => {
  it.each([
    [0, false],
    [1, false],
    [0, true],
    [1, true],
  ] as const)('choice %s, slip %s: all targets taught, no flags', (a, slip) => {
    for (const q of all) {
      const r = play(q, a, slip)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on document nodes every profile sees, with the same text', () => {
    const where: Record<string, string[]> = {
      'g-mada-koutei': ['page_head', 'page_wait'],
      'g-no-ni-youto': ['page_work', 'page_obon'],
      'g-kashira': ['page_bon'],
    }
    const fm = all[0] as CompiledQuest
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'page_head')).toContain('まだ毎日暑い')
    expect(textOf(fm, 'page_wait')).toContain('まだ少しどきどきしている')
    expect(textOf(fm, 'page_work')).toContain('書くのに、とても役に立った')
    expect(textOf(fm, 'page_obon')).toContain('涼むのにちょうどいい')
    expect(textOf(fm, 'page_bon')).toContain('「来年も、みんなで踊れるかしら」')
  })

  it('the page is plain written style, and only the 花火 paragraph differs for f-m', () => {
    const [fm, ff, mf] = all as [CompiledQuest, CompiledQuest, CompiledQuest]
    for (const id of PAGES) {
      const n = fm.nodes[id]
      expect(n && 'style' in n ? n.style : undefined, id).toBe('document')
      // quotes aside, no です／ます in the diary
      expect(textOf(fm, id).replace(/「[^」]*」/g, ''), id).not.toMatch(/です|ます/)
      if (id !== 'page_hanabi') expect(textOf(ff, id)).toBe(textOf(fm, id))
    }
    expect(textOf(fm, 'page_hanabi')).toContain('ハルト')
    for (const q of [ff, mf]) expect(textOf(q, 'page_hanabi')).toContain('藤井さんと美和さん')
  })

  it('facts: the proposal sent three days early, no amounts, answer after お盆; お盆 in twelve days', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'page_work')).toContain('二十七日')
    expect(textOf(fm, 'page_work')).toContain('三日早い')
    expect(textOf(fm, 'page_work')).not.toMatch(/万円/)
    expect(textOf(fm, 'page_wait')).toContain('お盆のあと')
    expect(textOf(fm, 'page_obon')).toContain('あと十二日')
  })

  it('slip: SNS gets a note, then only sending to 中島さん', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_photo').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('SNS')
    expect(choiceOf(fm, 'photo_again').options.map((o) => o.next)).toEqual(['photo_sent', 'photo_sent'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day245.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day245.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day245-july-page', location: 'home', time: '昼' })
  })
})
