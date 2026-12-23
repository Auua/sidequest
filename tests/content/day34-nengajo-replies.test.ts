// Scripted playthrough of the real day34-nengajo-replies quest (content/quests/day34/nengajo-replies.yaml) with QuestRunner.
// Day 34, 実家 夜: the 年賀状 that came to the 実家 (美咲, 旧姓), the reply card, 松の内／寒中見舞い.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day34/nengajo-replies.yaml', 'utf8')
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day34-nengajo-replies playthrough', () => {
  it('good path: the cards, the decision about the flat, 美咲, the reply, the address, the postbox', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'mama_cards', 'mama_two', 'flat', 'here', 'card', 'react', 'mama_q'])
    expect(nodeOf(r)).toBe('not_sent')
    expect(r.submit('出した')).toEqual({ correct: false })
    expect(r.submit('まだ出していない')).toEqual({ correct: true })
    walk(r, ['mama_advice', 'kanchu', 'chichi_cards'])
    expect(nodeOf(r)).toBe('first_line')
    r.choose(0)
    expect(nodeOf(r)).toBe('reply')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('今年こそ会おうね')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('address')
    expect(r.submit('美咲様')).toEqual({ correct: false })
    expect(r.submit('高橋美咲様')).toEqual({ correct: true })
    walk(r, ['written', 'obaachan', 'chichi_jimai', 'post'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(18)
    expect(words.length).toBeLessThanOrEqual(22)
    expect(taught).toEqual(
      expect.arrayContaining(['word:宛て', 'word:配達', 'word:返事', 'word:郵便受け', 'word:旧姓', 'word:松の内', 'word:寒中見舞い', 'word:余る',
        'grammar:g-kankeisetsu', 'grammar:g-ta-hou-ga-ii', 'grammar:g-mada-te-inai', 'grammar:g-you-to-omotte-iru']),
    )
    expect(taught).not.toContain('word:名字')   // kimura_note only
    expect(r.state.flags).toEqual({})
  })

  it('the card is a document from 美咲 with her new and old surname', () => {
    const card = quest.nodes.card
    if (card?.type !== 'line') throw new Error('card is not a line')
    expect(card.style).toBe('document')
    for (const s of ['あけましておめでとう', '結婚しました', '今年こそ会おうね', '令和九年', '高橋美咲', '旧姓', '木村']) expect(card.text.raw).toContain(s)
  })

  it('her own cards went from the flat; f-m also names ハルト', async () => {
    expect(lineText('flat')).toContain('アパートの郵便受け')
    expect(lineText('flat')).toContain('ハルト')
    const m = await compileFixture(SRC, 'm-f')
    const flat = m.nodes.flat
    if (flat?.type !== 'line') throw new Error('flat is not a line')
    expect(flat.text.raw).not.toContain('ハルト')
    expect(lineText('mama_two')).toContain('二日')
    expect(lineText('mama_advice')).toContain('松の内')
    expect(lineText('kanchu')).toContain('寒中見舞い')
  })

  it('slip on the first line: only "forgot" gets a note, then only the two openings', () => {
    const r = start('first_line')
    const first = choiceOf('first_line')
    const slip = first.options.findIndex((o) => o.etiquette)
    expect(first.options[slip]?.text.raw).toContain('忘れて')
    expect(first.options.filter((o) => o.etiquette).length).toBe(1)
    for (const o of first.options) if (!o.etiquette) expect(o.next).toBe('reply')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('first_again')
    const again = choiceOf('first_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('reply')
      expect(o.text.raw).not.toContain('忘れ')
    }
  })

  it.each([['木村美咲様'], ['木村美咲'], ['木村様']])('address: %s branches to kimura_note, then rejoins at written', (answer) => {
    const r = start('address')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('kimura_note')
    r.advance()
    expect(nodeOf(r)).toBe('written')
    expect(r.state.taughtToday).toContain('word:名字')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['not_sent', 'mama_advice'],
      ['reply', 'address'],
      ['address', 'written'],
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
    ['not_sent', '出していない'],
    ['not_sent', 'ううん、まだ出していない'],
    ['not_sent', '忘れていた'],
    ['reply', 'ぜひ会おう'],
    ['reply', '今度帰ったら会おうね'],
    ['address', '高橋様'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['not_sent', 'はい'],
    ['not_sent', '出しました'],
    ['not_sent', 'うん'],
    ['reply', 'はい'],
    ['reply', '会わない'],
    ['reply', '今年もよろしく'],
    ['address', '美咲'],
    ['address', 'はい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its no-walk 夜 slot just before the review on day 34', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day34-nengajo-replies')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day34.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids).toEqual(['day34-cousin', 'day34-hatsuuri', 'day34-nengajo-replies', 'review'])
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day34-nengajo-replies')).toMatchObject({ location: 'away', away: 'jikka', time: '夜' })
  })
})
