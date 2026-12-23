// Scripted playthrough of the real day32-toshikoshi quest (content/quests/day32/toshikoshi.yaml) with QuestRunner.
// Day 32, 大晦日 at the 実家: 年越しそば with 母 (手を洗いなさい), どうして食べるか知ってる？ (知らない → mama_why, 知ってる → knew),
// おばあちゃん and 父 (手伝いなさい), いただきます (the slip: starting alone), あったかいなあ, 紅白 (この歌手、知ってる？), 早く寝なさい.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day32/toshikoshi.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 32,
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
const lineText = (id: string): string => {
  const n = quest.nodes[id]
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

describe('day32-toshikoshi playthrough', () => {
  it('知らない path: every node to the end, teach words and the three new grammar notes', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'wash'])
    expect(nodeOf(r)).toBe('wash_reply')
    r.choose(0)
    walk(r, ['mama_child', 'boil'])
    expect(nodeOf(r)).toBe('why_q')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('知っていない')).toEqual({ correct: false })
    expect(r.submit('ううん、知らない')).toEqual({ correct: true })
    walk(r, ['mama_why', 'why_more', 'grandma_in', 'mama_grandma', 'grandma_dad', 'dad_help', 'sit'])
    expect(nodeOf(r)).toBe('itadaki')
    r.choose(0)
    walk(r, ['eat'])
    expect(nodeOf(r)).toBe('obaachan_eat')
    r.choose(0)
    walk(r, ['obaachan_jisui', 'kohaku'])
    expect(nodeOf(r)).toBe('singer_q')
    expect(r.submit('誰？')).toEqual({ correct: false })
    expect(r.submit('おばあちゃん、この歌手知ってる？')).toEqual({ correct: true })
    walk(r, ['grandma_no', 'dad_knows', 'bed'])
    expect(nodeOf(r)).toBe('bed_reply')
    r.choose(1)
    walk(r, ['done_line'])
    expect(r.view().kind).toBe('end')

    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(18)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(r.state.taughtToday).toEqual(
      expect.arrayContaining(['grammar:g-nasai', 'grammar:g-shitte-iru', 'grammar:g-naa', 'grammar:g-nagara']),
    )
    expect(r.state.flags).toEqual({})
  })

  it('知ってる (or the reason itself) branches to knew, then rejoins why_more', () => {
    for (const a of ['知ってるよ', 'うん、知ってる', '長生きのため', '細く長く']) {
      const r = start('why_q')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('knew')
      r.advance()
      expect(nodeOf(r), a).toBe('why_more')
    }
  })

  it('the lines carry the targets: なさい from 母 and おばあちゃん, polite to the elder, なあ in her thought', () => {
    expect(lineText('wash')).toContain('洗いなさい')
    expect(lineText('grandma_dad')).toContain('手伝いなさい')
    expect(lineText('sit')).toContain('座りなさい')
    expect(lineText('bed')).toContain('寝なさい')
    expect(lineText('mama_grandma')).toContain('座っていてください')
    expect(lineText('mama_grandma')).not.toContain('なさい')
    expect(lineText('eat')).toContain('なあ')
    expect(lineText('grandma_no')).toContain('知らない')
    expect(lineText('dad_knows')).toContain('知っています')
  })

  it('slip: starting alone gets a note, then only the two いただきます', () => {
    const r = start('itadaki')
    expect(choiceOf('itadaki').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('itadaki_again')
    const again = choiceOf('itadaki_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.every((t) => t.includes('いただきます'))).toBe(true)
    r.choose(1)
    expect(nodeOf(r)).toBe('eat')
  })

  it('every choice option reaches the next scene', () => {
    for (const [id, next] of [
      ['wash_reply', 'mama_child'],
      ['itadaki', 'eat'],
      ['obaachan_eat', 'obaachan_jisui'],
      ['bed_reply', 'done_line'],
    ] as const) {
      const n = choiceOf(id).options.length
      for (let i = 0; i < n; i++) {
        if (choiceOf(id).options[i]?.etiquette) continue
        const r = start(id)
        r.choose(i)
        expect(nodeOf(r), `${id} ${i}`).toBe(next)
      }
    }
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const a of inputOf('why_q').accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('why_q')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('mama_why')
      }
    }
    for (const a of inputOf('why_q').branches?.[0]?.accept ?? []) {
      const r = start('why_q')
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe('knew')
    }
    for (const a of inputOf('singer_q').accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('singer_q')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('grandma_no')
      }
    }
  })

  it.each([
    ['why_q', '知りません'],
    ['why_q', 'いいえ、知りません'],
    ['why_q', '忘れちゃった'],
    ['why_q', 'なんで？'],
    ['singer_q', 'この人、知ってますか'],
    ['singer_q', 'この人、誰？'],
    ['singer_q', 'ねえ、この歌手知ってる？'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['why_q', 'はい'],
    ['why_q', 'ううん'],
    ['why_q', '知っていません'],
    ['why_q', 'おいしいから'],
    ['singer_q', 'うん'],
    ['singer_q', 'この歌手、知らない'],
    ['singer_q', 'お父さん、この歌手知ってる？'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day32-toshikoshi')
    expect(quest.presentation).toBe('dialogue')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day32.yaml: toshikoshi (away jikka, 夜) before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day32.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day32-toshikoshi', location: 'away', away: 'jikka', time: '夜' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'away', time: '夜' })
  })
})
