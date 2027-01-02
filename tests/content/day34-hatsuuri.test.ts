// Scripted playthrough of the real day34-hatsuuri quest (content/quests/day34/hatsuuri.yaml) with QuestRunner.
// Day 34, 実家の近くのスーパー 昼: the 初売り and 福袋 with 理沙ちゃん (Nでも).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day34/hatsuuri.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 34,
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
const lineText = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string, flags: StoryState["flags"] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day34-hatsuuri playthrough', () => {
  it('good path (sweets bag): the sale, the board, the queue, no point card, お茶でも, opening the bags', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'clerk', 'board', 'risa_inside'])
    expect(nodeOf(r)).toBe('pick')
    r.choose(0)
    expect(r.state.flags.fukubukuro).toBe('okashi')
    walk(r, ['risa_pick', 'manjuu', 'queue'])
    expect(nodeOf(r)).toBe('card')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('いいえ、持っていません')).toEqual({ correct: true })
    walk(r, ['paid', 'tired'])
    expect(nodeOf(r)).toBe('ocha')
    expect(r.submit('お茶')).toEqual({ correct: false })
    expect(r.submit('お茶でも飲もうか')).toEqual({ correct: true })
    walk(r, ['bench'])
    expect(nodeOf(r)).toBe('open_okashi')
    walk(r, ['open_okashi', 'risa_open', 'risa_bye', 'home'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(18)
    expect(words.length).toBeLessThanOrEqual(22)
    expect(taught).toEqual(
      expect.arrayContaining(['word:初売り', 'word:福袋', 'word:相当', 'word:中身', 'word:列', 'word:休憩', 'word:ぎっしり', 'word:得',
        'grammar:g-demo-rei', 'grammar:g-te-miru', 'grammar:g-kankeisetsu']),
    )
    expect(taught).not.toContain('word:豆')   // open_coffee only
  })

  it('coffee bag: sets fukubukuro = coffee and opens the coffee beans', () => {
    const r = start('pick')
    r.choose(1)
    expect(r.state.flags.fukubukuro).toBe('coffee')
    const b = start('which', { fukubukuro: 'coffee' })
    expect(nodeOf(b)).toBe('open_coffee')
    b.advance()
    expect(nodeOf(b)).toBe('risa_open')
    expect(b.state.taughtToday).toContain('word:豆')
  })

  it('an unset flag opens the sweets bag', () => {
    expect(nodeOf(start('which'))).toBe('open_okashi')
  })

  it('the Nでも lines and the board', () => {
    expect(lineText('manjuu')).toContain('おまんじゅうでも')
    expect(lineText('ocha_echo')).toContain('お茶でも飲もう')
    expect(lineText('home')).toContain('お茶でも入れて')
    const board = quest.nodes.board
    if (board?.type !== 'line') throw new Error('board is not a line')
    expect(board.style).toBe('document')
    for (const s of ['お菓子福袋', '千円', 'コーヒー福袋', '二千円', '日用品福袋', '三千円', '相当', '各一点まで']) expect(board.text.raw).toContain(s)
  })

  it('slip: only opening a bag gets a note, then only the two bags, each setting the flag', () => {
    const r = start('pick')
    const pick = choiceOf('pick')
    const slip = pick.options.findIndex((o) => o.etiquette)
    expect(pick.options[slip]?.text.raw).toContain('開けて')
    expect(pick.options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('pick_again')
    const again = choiceOf('pick_again')
    expect(again.options.length).toBe(2)
    expect(again.options.map((o) => o.effects?.flags?.fukubukuro)).toEqual(['okashi', 'coffee'])
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('risa_pick')
    }
  })

  it.each([['お茶を飲もう'], ['ちょっと休もう'], ['休憩しようか']])('ocha: %s branches to ocha_echo, then rejoins at bench', (answer) => {
    const r = start('ocha')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('ocha_echo')
    r.advance()
    expect(nodeOf(r)).toBe('bench')
    expect(r.state.taughtToday).toContain('grammar:g-demo-rei')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['card', 'paid'],
      ['ocha', 'bench'],
    ] as const) {
      for (const a of inputOf(id).accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['card', '持っていません'],
    ['card', '結構です'],
    ['card', 'すみません、ないです'],
    ['ocha', 'コーヒーでもどう'],
    ['ocha', 'じゃあ、お茶でも飲んでいこう'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['card', 'はい'],
    ['card', '持っています'],
    ['card', 'お願いします'],
    ['ocha', 'はい'],
    ['ocha', '帰ろう'],
    ['ocha', 'お茶をください'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its no-walk slot after day34-cousin, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day34-hatsuuri')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day34.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day34-hatsuuri')).toBeGreaterThan(ids.indexOf('day34-cousin'))
    expect(ids.indexOf('day34-hatsuuri')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day34-hatsuuri')).toMatchObject({ location: 'away', away: 'jikka-shop', time: '昼' })
  })
})
