// Scripted playthrough of the real day273-library quest (content/quests/day273/library.yaml). Day 273, 昼 at the 市立
// 図書館 (Sun 29 August; all profiles): the notice (開館時間を夜八時まで延ばし、; closed on the 25th for the typhoon);
// 山口さん on an extra Sunday: かもめ浜に行ったんだって？; the boy who hasn't written a word (一文字も書いてないんだって);
// the 館長's sheet (読み、…考え、…比べ、); the boy reads, opens his book, sticks on a 付箋; the player borrows the other two
// of 山口さん's picks (summer_book); typed: the due date 九月十二日. A loud remark about the boy is the slip.
// Targets g-n-datte, g-renyou-chuushi. yamaguchi +1. Reads summer_book; sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day273/library.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 273,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, book: string | undefined, a: 0 | 1, boy: 0 | 1 | 'slip', typed: string) => {
  const flags: StoryState['flags'] = book === undefined ? {} : { summer_book: book }
  const r = new QuestRunner(q, fresh({ ...flags }))
  walk(r, ['open', 'inside', 'y_hello', 'y_sea'])
  expect(nodeOf(r)).toBe('c_sea')
  r.choose(a)
  walk(r, ['y_boy'])
  expect(nodeOf(r)).toBe('c_boy')
  if (boy === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['y_slip'])
    expect(nodeOf(r)).toBe('c_boy_again')
    r.choose(a)
  } else r.choose(boy)
  walk(r, ['y_book', 'sheet', 'n_boy', 'y_you'])
  const n = { chizu: 'n_chizu', asagohan: 'n_asagohan', kawa: 'n_kawa' }[book ?? ''] ?? 'n_book'
  walk(r, [n, 'y_counter', 'receipt'])
  expect(nodeOf(r)).toBe('ret_q')
  expect(r.submit('八月二十九日です')).toEqual({ correct: false })
  expect(r.submit('今日です')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['y_ret', 'close'])
  expect(r.view().kind).toBe('end')
  return { r, flags }
}

describe('day273-library playthrough', () => {
  it.each([
    ['chizu', 0, 0, '九月十二日です'],
    ['asagohan', 1, 1, '十二日です'],
    ['kawa', 0, 'slip', '再来週の日曜日です'],
    [undefined, 1, 'slip', '返却日は九月十二日です'],
  ] as const)('summer_book %s, choices %s, boy %s, typed %s: both targets, yamaguchi +1, flags unchanged', (book, a, boy, typed) => {
    for (const q of quests) {
      const { r, flags } = play(q, book, a, boy, typed)
      expect(r.state.flags).toEqual(flags)
      expect(r.state.relationships).toEqual({ yamaguchi: 1 })
      for (const g of ['g-n-datte', 'g-renyou-chuushi']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on the same nodes, with the same text, in every profile (no variants)', () => {
    const where: Record<string, string[]> = {
      'g-n-datte': ['y_sea', 'y_boy'],
      'g-renyou-chuushi': ['open', 'sheet', 'n_boy'],
    }
    const [fm] = quests as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    for (const q of quests) for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).toBe(textOf(fm, id))
    expect(textOf(fm, 'y_sea')).toContain('かもめ浜に行ったんだって？')
    expect(textOf(fm, 'y_boy')).toContain('一文字も書いてないんだって')
    expect(textOf(fm, 'open')).toContain('夜八時まで延ばし、')
    for (const s of ['最後まで読み、', 'どう思ったかを考え、', '生活と比べ、']) expect(textOf(fm, 'sheet')).toContain(s)
    expect(textOf(fm, 'n_boy')).toContain('紙を読み、本を開き、')
  })

  it('the facts: open to 八時 until the 31st, closed on the 25th, the due date 九月十二日', () => {
    const [fm] = quests as [CompiledQuest]
    expect(textOf(fm, 'open')).toContain('八月三十一日（火）まで')
    expect(textOf(fm, 'open')).toContain('八月二十五日（水）は、台風のため、休館しました')
    expect(textOf(fm, 'y_hello')).toContain('夏休み最後の日曜日')
    expect(textOf(fm, 'y_boy')).toContain('水曜日から学校')
    expect(textOf(fm, 'receipt')).toContain('返却日　九月十二日（日）')
    expect(textOf(fm, 'n_chizu')).toContain('『ひとり旅の朝ごはん』と『川の音を聞く』を借り')
    expect(textOf(fm, 'n_asagohan')).toContain('『夏休みの地図』と『川の音を聞く』を借り')
    expect(textOf(fm, 'n_kawa')).toContain('『夏休みの地図』と『ひとり旅の朝ごはん』を借り')
  })

  it('slip: a loud remark about the boy gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_boy').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('まだ一文字も？')
    const again = choiceOf(q, 'c_boy_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles; unreviewed or ai-checked; authoring minimums; day273.yaml slot first', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles ?? ['f-m', 'f-f', 'm-f', 'm-m']).toHaveLength(4)
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day273.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day273-library', location: 'station', away: 'library', time: '昼' })
  })
})
