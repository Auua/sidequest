// Scripted playthrough of the real day20-nengajo quest (content/quests/day20/nengajo.yaml) with QuestRunner.
// Day 20, 夜 at home after the market: writing 年賀状 by hand (postage printed, 25日 → 元日), the example card, the 賀詞 for
// 部長 (賀正 is the slip), the typed 旧年中は大変お世話になりました and 本年もよろしくお願いいたします, the typed ても line for
// 鈴木さん, and 母's call (年賀状はもう全部書き終わった？) with 父 still behind on his.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day20/nengajo.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 20,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const OPENING = ['arrive', 'stamp', 'notice', 'deadline', 'list', 'family', 'addresses', 'suzuki_addr', 'habit', 'sample']

describe('day20-nengajo playthrough', () => {
  it('f-m: 謹賀新年, the three targets typed, ハルト on the list, 母 hears it is done', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, OPENING)
    expect(nodeOf(r)).toBe('gashi')
    r.choose(0)
    walk(r, ['top'])
    expect(nodeOf(r)).toBe('kyunen')
    expect(r.submit('旧年中は大変お世話になりました')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('honnen')
    expect(r.submit('本年もよろしくお願いいたします')).toEqual({ correct: true })
    walk(r, ['date', 'buchou_line', 'others'])
    expect(nodeOf(r)).toBe('suzuki_card')
    expect(r.submit('失敗しても大丈夫です')).toEqual({ correct: true })
    walk(r, ['friend', 'call'])
    expect(nodeOf(r)).toBe('mama_q')
    expect(r.submit('うん、もう書き終わった')).toEqual({ correct: true })
    walk(r, ['mama_done', 'mama_dad', 'finish'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    for (const w of ['年賀はがき', '切手', '干支', '元日', '届く', '住所', '宛名', '間に合う', '手書き', '筆ペン', '謹賀新年', '旧年', '本年', '賀詞', '元旦', '一言', '役に立つ', '寒がり']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-ukemi-mono', 'g-mada-te-inai', 'g-you-ni-shite-iru', 'g-temo', 'g-deshou', 'g-kadouka', 'g-ageru-morau']) {
      expect(taught.some((t) => t.includes(g)), g).toBe(true)
    }
    expect(textOf(quest, 'list')).toContain('ハルト')
    expect(textOf(quest, 'friend')).toContain('ハルトにも一枚')
  })

  it('other profiles: the slip, both notes, 母 hears it is not quite done', () => {
    const r = new QuestRunner(other, fresh())
    walk(r, OPENING)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('gashi_again')
    r.choose(1)
    walk(r, ['top'])
    expect(r.submit('去年はお世話になりました')).toEqual({ correct: true })
    walk(r, ['kyunen_note'])
    expect(r.submit('来年もよろしくお願いします')).toEqual({ correct: true })
    walk(r, ['honnen_note', 'date', 'buchou_line', 'others'])
    expect(r.submit('いつでも聞いてください')).toEqual({ correct: true })
    walk(r, ['suzuki_plain', 'friend', 'call'])
    expect(r.submit('まだ全部は書き終わってない')).toEqual({ correct: true })
    walk(r, ['mama_notyet', 'mama_dad', 'finish'])
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday.some((t) => t.includes('書き足す'))).toBe(true)
  })

  it('ハルト appears only on f-m, and never speaks', () => {
    for (const n of Object.values(quest.nodes)) {
      if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.speaker ?? '').not.toBe('partner')
    }
    for (const n of Object.values(other.nodes)) {
      if (n.type === 'line' || n.type === 'choice' || n.type === 'input') {
        expect(n.text?.raw ?? '').not.toMatch(/ハルト/)
        expect(n.hints.ja.raw + n.hints.en).not.toMatch(/ハルト|Haruto|boyfriend/)
      }
    }
  })

  it('the slip: 賀正 gets a note, then only the two remaining greetings', () => {
    const gashi = quest.nodes.gashi
    if (gashi?.type !== 'choice') throw new Error('gashi')
    expect(gashi.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(gashi.options[2]?.text.raw).toBe('賀正')
    const again = quest.nodes.gashi_again
    if (again?.type !== 'choice') throw new Error('gashi_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(['謹賀新年', 'あけましておめでとうございます'])
    expect(again.options.every((o) => !o.etiquette && o.next === 'top')).toBe(true)
  })

  it('shows the conventions before the typed lines expect them', () => {
    expect(textOf(quest, 'sample')).toContain('旧年中は大変お世話になりました')
    expect(textOf(quest, 'sample')).toContain('本年もよろしくお願いいたします')
    expect(textOf(quest, 'notice')).toContain('二十五日までに出された年賀状は、元日に配達されます')
    expect(textOf(quest, 'suzuki_addr')).toContain('まだ聞いていない')
    expect(textOf(quest, 'mama_dad')).toContain('まだ半分も書いていない')
    expect(inputOf(quest, 'suzuki_card').hints.ja.raw).toContain('失敗しても大丈夫です')
    expect(textOf(quest, 'honnen_note')).toContain('忘年会の乾杯では「来年も」')
    // The card to 部長 is written without 句読点 (a hedged convention in the note).
    expect(textOf(quest, 'sample')).not.toMatch(/[。、]/)
    expect(quest.nodes.sample?.type === 'line' && quest.nodes.sample.hints.note.raw).toContain('「。」や「、」を書かない')
  })

  it('reads 一月一日 as いちがつついたち and 一週間 as いっしゅうかん', () => {
    const tokensOf = (id: string) => {
      const n = quest.nodes[id]
      if (n?.type !== 'line') throw new Error(id)
      return [...n.text.tokens, ...n.hints.ja.tokens, ...n.hints.note.tokens]
    }
    for (const id of ['date', 'notice', 'deadline']) {
      const t = tokensOf(id).find((x) => x.surface === '一月一日')
      expect(t?.reading, id).toBe('いちがつついたち')
    }
    expect(tokensOf('deadline').find((x) => x.surface === '一週間')?.reading).toBe('いっしゅうかん')
  })

  it.each([
    ['kyunen', '今年は大変お世話になりました', 'kyunen_note'],
    ['kyunen', 'お世話になりました', 'kyunen_note'],
    ['kyunen', '昨年は大変お世話になりました', 'honnen'],
    ['suzuki_card', 'もし分からなかったら、いつでも聞いてください', 'friend'],
    ['suzuki_card', '今年も一緒に頑張りましょう', 'suzuki_plain'],
    ['mama_q', 'うん', 'mama_done'],
    ['mama_q', 'あと一枚だけ', 'mama_notyet'],
    ['mama_q', 'まだ', 'mama_notyet'],
    ['mama_q', 'まだ全部じゃない', 'mama_notyet'],
    ['mama_q', '鈴木さんのだけまだ', 'mama_notyet'],
    ['mama_q', 'うん、さっき終わった', 'mama_done'],
    ['honnen', '来年もよろしくお願いいたします', 'honnen_note'],
    ['honnen', 'よろしくお願いいたします', 'date'],
    ['honnen', 'どうぞ本年もよろしくお願いいたします', 'date'],
    ['kyunen', '昨年はありがとうございました', 'honnen'],
    ['kyunen', '今年もお世話になりました', 'kyunen_note'],
    ['suzuki_card', '何かあったら、いつでも言ってください', 'friend'],
    ['suzuki_card', '今年も一緒に頑張りましょう。失敗しても大丈夫です', 'friend'],
  ])('%s: %s goes to %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on (two profiles)', () => {
    for (const q of [quest, other]) {
      for (const id of ['kyunen', 'honnen', 'suzuki_card', 'mama_q']) {
        const n = inputOf(q, id)
        const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
        for (const [answers, next] of groups) {
          for (const a of answers) {
            for (const typed of [a.raw, a.readingNorm]) {
              const r = start(id, q)
              expect(r.submit(typed), typed).toEqual({ correct: true })
              expect(nodeOf(r), typed).toBe(next)
            }
          }
        }
      }
    }
  })

  it.each([
    ['kyunen', 'はい'],
    ['kyunen', '本年もよろしくお願いいたします'],
    ['honnen', '本年'],
    ['suzuki_card', '今年も一緒に頑張りましょう。いつでも聞いてください'],
    ['honnen', 'はい'],
    ['suzuki_card', 'はい'],
    ['suzuki_card', '失敗'],
    ['mama_q', 'はい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the authoring minimums and has its home 夜 slot after day20-market, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day20-nengajo')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day20.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day20-nengajo')).toBeGreaterThan(ids.indexOf('day20-market'))
    expect(ids.indexOf('day20-nengajo')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day20-nengajo')).toMatchObject({ location: 'home', time: '夜' })
  }, 120000)
})
