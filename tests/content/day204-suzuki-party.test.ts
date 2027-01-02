// Scripted playthrough of the real day204-suzuki-party quest (content/quests/day204/suzuki-party.yaml) with QuestRunner.
// Day 204, 朝 at the office (Mon 21 June, 夏至; all profiles): the team celebrates 鈴木さん's pass before work; he explains
// 脆弱性 with とは; typed: its meaning, for 中村さん; what to study next (べき); まるや planned for Fri 25 June 七時, six
// people; asking the 主役 to book is the slip. Targets g-to-wa, g-beki, g-no-question on all-profile nodes with no
// variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day204/suzuki-party.yaml', 'utf8')
const TARGETS = ['g-to-wa', 'g-beki', 'g-no-question']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 204,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const play = (q: CompiledQuest, book: 0 | 1 | 'slip', again: 0 | 1, typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'board', 'n_welcome', 's_shy', 'fujii_box', 'n_wazawaza', 'fujii_why', 'takahashi_speech'])
  walk(r, ['buchou_words', 's_thanks', 'n_how', 's_word'])
  expect(nodeOf(r)).toBe('n_missed')
  for (const wrong of ['システムの強いところです', '攻撃です', 'ウイルスです']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['n_ok', 'f_card', 's_next', 't_next', 'b_next', 'b_maruya', 't_beer'])
  expect(nodeOf(r)).toBe('c_book')
  if (book === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_book'])
    expect(nodeOf(r)).toBe('c_book_again')
    r.choose(again)
  } else r.choose(book)
  walk(r, ['n_book', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day204-suzuki-party playthrough', () => {
  it.each([
    [0, 0, 'システムの弱いところです'],
    [1, 0, '弱いところです'],
    ['slip', 0, 'セキュリティの穴です'],
    ['slip', 1, '攻撃されやすいところです'],
  ] as const)('book %s, again %s, typed %s: all targets taught, no flags', (book, again, typed) => {
    for (const q of quests) {
      const r = play(q, book, again, typed)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-to-wa': ['s_word', 'f_card'],
      'g-beki': ['s_next', 't_next', 'b_next'],
      'g-no-question': ['n_wazawaza', 'n_how', 'n_book'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC.includes('variants:')).toBe(false)
  })

  it('まるや is Friday 七時 for six people (controller ruling)', () => {
    expect(SRC).toContain('まるやの予約は、私に任せて。金曜日の夜七時、六人ね。')
  })

  it('slip: asking the 主役 to book gets a note, then only the two good options', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_book').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_book_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('day204.yaml: suzuki-party is the office 朝 slot before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day204.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day204-suzuki-party', location: 'office', time: '朝' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
