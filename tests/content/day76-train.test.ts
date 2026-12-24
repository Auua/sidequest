// Scripted playthrough of the real day76-train quest (content/quests/day76/train.yaml) with QuestRunner.
// Day 76, 朝 (Sat 13 Feb, f-m only): the local train to 若葉台 with ハルト; the gift on her lap (the empty seat is the
// slip); her memo (document); the gift line typed (召し上がってください); いくら〜ても; reads temiyage.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day76/train.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 76,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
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
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string, flags: Record<string, string> = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const day = () => parseDayYaml(readFileSync('content/days/day76.yaml', 'utf8'))
const minimums = () => {
  const nodes = Object.values(quest.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const allAccepts = (id: string, want: string, branch?: number) => {
  const n = inputOf(id)
  const list = branch === undefined ? n.accept : n.branches![branch]!.accept
  for (const a of list) {
    for (const typed of [a.raw, a.readingNorm]) {
      const r = start(id)
      expect(r.submit(typed), typed).toEqual({ correct: true })
      expect(nodeOf(r), typed).toBe(want)
    }
  }
}

describe('day76-train playthrough', () => {
  for (const [flag, node] of [
    ['wagashi', 'g_wagashi'],
    ['fruit', 'g_fruit'],
    ['local', 'g_local'],
    [undefined, 'g_none'],
  ] as const) {
    it(`main path, temiyage ${flag ?? 'unset'} → ${node}; partner +1, no flags set`, () => {
      const flags: Record<string, string> = flag ? { temiyage: flag } : {}
      const r = new QuestRunner(quest, fresh(flags))
      walk(r, ['gate', 'h_hi', node, 'seat'])
      r.choose(0)
      walk(r, ['lap', 'memo', 'h_memo'])
      r.choose(0)
      walk(r, ['h_calm'])
      expect(r.submit('はじめまして')).toEqual({ correct: false })
      expect(r.submit('心ばかりのものですが、皆さんで召し上がってください')).toEqual({ correct: true })
      walk(r, ['h_perfect', 'window', 'announce', 'h_next', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual(flags)
      expect(r.state.relationships).toEqual({ partner: 1 })
      expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-ikura-temo', 'grammar:g-tokubetsu-sonkeigo', 'grammar:g-go-itadaku']))
      expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
    })
  }

  it('the gift lines name the gift per temiyage, and unset names none', () => {
    expect(lineOf('g_wagashi').text.raw).toContain('どら焼き')
    expect(lineOf('g_fruit').text.raw).toContain('ゼリー')
    expect(lineOf('g_local').text.raw).toContain('パン屋')
    for (const w of ['どら焼き', 'ゼリー', 'パン屋']) expect(lineOf('g_none').text.raw).not.toContain(w)
  })

  it('the other options of the fine choices lead on the same way', () => {
    for (const [id, i, next] of [
      ['bag', 1, 'lap'],
      ['nerves', 1, 'h_calm'],
      ['bag_again', 0, 'lap'],
      ['bag_again', 1, 'lap'],
    ] as const) {
      const r = start(id)
      r.choose(i)
      expect(nodeOf(r)).toBe(next)
    }
  })

  it('slip: the bag on the empty seat gets a note, then only the two lap options', () => {
    expect(choiceOf('bag').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('bag')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('bag_again')
    const again = choiceOf('bag_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('隣'))).toBe(false)
  })

  it('食べてください is the branch: ハルト suggests 召し上がって, then rejoins', () => {
    const r = start('quiz')
    expect(r.submit('皆さんで食べてください')).toEqual({ correct: true })
    walk(r, ['h_eat', 'h_perfect'])
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    allAccepts('quiz', 'h_perfect')
    allAccepts('quiz', 'h_eat', 0)
  })

  it.each(['召し上がってください', 'どうぞ召し上がってください', 'よろしければ、皆さんで召し上がってください', 'お口に合うといいのですが', 'つまらないものですが', 'えっと、召し上がってください'])(
    'quiz accepts %s',
    (a) => {
      const r = start('quiz')
      expect(r.submit(a)).toEqual({ correct: true })
      expect(nodeOf(r)).toBe('h_perfect')
    },
  )

  it.each(['はじめまして', 'いただきます', 'ありがとうございます', 'どうぞ', 'お邪魔します', '召し上がります'])('quiz rejects %s', (a) => {
    expect(start('quiz').submit(a)).toEqual({ correct: false })
  })

  it('the memo is a document; いくら練習しても in h_calm; 若葉台 in the announcement', () => {
    expect(lineOf('memo').style).toBe('document')
    expect(lineOf('memo').text.raw).toContain('と申します')
    expect(lineOf('memo').text.raw).toContain('召し上がってください')
    expect(lineOf('h_calm').text.raw).toContain('いくら練習しても')
    expect(lineOf('announce').text.raw).toContain('若葉台')
  })

  it('is f-m only and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    minimums()
  })

  it('day76.yaml: the train is the first slot, away train-local 朝', () => {
    expect(day().slots[0]).toEqual({ quest: 'day76-train', location: 'station', away: 'train-local', time: '朝' })
  })
})
