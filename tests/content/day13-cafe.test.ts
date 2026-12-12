// Scripted playthrough of the real day13-cafe quest (content/quests/day13/cafe.yaml) with QuestRunner.
// Carry-over from earlier days: 寄る (day6-train), 並ぶ (day1), 注文 (day1-super) and 会計 (day1-konbini) are taught
// again here; g-futsuu-gimon (day7-mama-line, day13-konbini-bills) is carried over in the couple's casual questions.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day13/cafe.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 13,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 120000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())

/** Runs from `order` with the given answers until `seat`, returning the visited node ids. */
const orderPath = (answers: Record<string, string>, payOption = 0): { r: QuestRunner; seen: string[] } => {
  const r = start('order')
  const seen: string[] = []
  for (let i = 0; i < 20 && nodeOf(r) !== 'seat'; i++) {
    const id = nodeOf(r) ?? ''
    seen.push(id)
    const v = r.view()
    if (v.kind === 'input') {
      const a = answers[id]
      if (!a) throw new Error(`no answer for ${id}`)
      expect(r.submit(a)).toEqual({ correct: true })
    } else if (v.kind === 'choice') r.choose(payOption)
    else r.advance()
  }
  seen.push(nodeOf(r) ?? '')
  return { r, seen }
}

describe('day13-cafe playthrough', () => {
  it('main path: menu, the couple, drink → ホット → size → 店内, IC card, window seat, tray returned', () => {
    const r = new QuestRunner(quest, fresh())
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    for (const id of ['arrive', 'line_up', 'menu', 'q_her', 'q_him', 'q_her2', 'q_him2']) step(id, () => r.advance())
    step('order', () => {
      expect(r.submit('はい')).toEqual({ correct: false }) // names no drink
      expect(r.submit('Mで')).toEqual({ correct: false }) // a size alone
      expect(r.submit('カフェラテをください')).toEqual({ correct: true })
    })
    step('ask_temp', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('ホットでお願いします')).toEqual({ correct: true })
    })
    step('ask_size', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('Mでお願いします')).toEqual({ correct: true })
    })
    step('ask_here', () => expect(r.submit('はい、店内で')).toEqual({ correct: true }))
    step('pay', () => r.choose(0))
    step('paid_ic', () => r.advance())
    step('handover', () => r.advance())
    step('recv_hot', () => r.advance())
    step('seat', () => r.advance())
    step('relax', () => r.advance())
    step('leave', () => r.choose(0))
    step('bye', () => r.advance())
    step('outside', () => r.advance())
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:寄る', // carried over from day6-train
        'word:注文', // carried over from day1
        'word:会計', // carried over from day1-konbini
        'word:ホット',
        'word:アイス',
        'word:サイズ',
        'word:返却口',
        'grammar:g-futsuu-gimon', // carried over from day7-mama-line / day13-konbini-bills
      ]),
    )
    expect(taught).not.toContain('word:持ち帰り') // only on the take-out path
  })

  it.each([
    ['drink alone', { order: '紅茶をお願いします', ask_temp: 'ホットで', ask_size: 'Sで', ask_here: '店内で' },
      ['order', 'ask_temp', 'ask_size', 'ask_here']],
    ['drink + ホット skips the temperature', { order: 'ホットのカフェラテをください', ask_size: 'Lで', ask_here: 'はい' },
      ['order', 'ask_size', 'ask_here']],
    ['a full order skips both questions', { order: 'ホットのカフェラテのMをお願いします', ask_here: 'ここで飲みます' },
      ['order', 'ask_here']],
    ['drink + size asks only the temperature', { order: 'カフェラテのMをください', ask_temp_sized: 'ホットで', ask_here: '店内で' },
      ['order', 'ask_temp_sized', 'ask_here']],
  ])('%s', (_name, answers, questions) => {
    const { seen } = orderPath(answers)
    expect(seen.filter((id) => quest.nodes[id]?.type === 'input')).toEqual(questions)
    expect(seen).toContain('recv_hot')
    expect(seen).not.toContain('recv_iced')
  })

  it.each([
    ['アイスコーヒーをください', { ask_size: 'Mで' }, 'iced_a'],
    ['アイスのカフェラテのSで', {}, 'iced_b'],
    ['紅茶', { ask_temp: 'アイスでお願いします', ask_size: 'Mで' }, 'iced_a'],
    ['カフェラテのLで', { ask_temp_sized: 'アイスで' }, 'iced_b'],
  ])('iced: %s goes through the iced line and gets the straw line', (order, more, iced) => {
    const { seen } = orderPath({ order, ask_here: '店内で', ...more })
    expect(seen).toContain(iced)
    expect(seen).toContain('recv_iced')
    expect(seen).not.toContain('recv_hot')
  })

  it.each([
    ['order', 'Mサイズのカフェラテをください', 'ask_temp_sized'],
    ['order', 'Mのカフェラテをください', 'ask_temp_sized'],
    ['order', 'カフェラテのMサイズをお願いします', 'ask_temp_sized'],
    ['order', 'カフェラテをMサイズでください', 'ask_temp_sized'],
    ['order', 'アイスのカフェラテのMサイズをください', 'iced_b'],
    ['ask_temp', 'ホットのMサイズでお願いします', 'ask_here'],
    ['ask_temp', '冷たい方で', 'iced_a'],
    ['ask_temp_sized', 'アイスのMで', 'iced_b'],
    ['ask_temp_sized', 'ホットのMでお願いします', 'ask_here'],
  ])('%s: %s goes to %s', (id, answer, node) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(node)
  })

  it('take-out: 持ち帰りで goes to takeout_change (she stays after all), then pay', () => {
    const r = start('ask_here')
    expect(r.submit('持ち帰りでお願いします')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('takeout_change')
    r.advance()
    expect(nodeOf(r)).toBe('pay')
    expect(r.state.taughtToday).toContain('word:持ち帰り')
  })

  it('paying cash goes through paid_cash to the handover', () => {
    const r = start('pay')
    r.choose(1)
    expect(nodeOf(r)).toBe('paid_cash')
    r.advance()
    expect(nodeOf(r)).toBe('handover')
  })

  it('leaving the tray on the table is the etiquette slip; leave_again offers only the two return options', () => {
    const r = start('leave')
    const first = quest.nodes.leave
    const again = quest.nodes.leave_again
    if (first?.type !== 'choice' || again?.type !== 'choice') throw new Error('expected choices')
    expect(first.options.map((o) => Boolean(o.etiquette))).toEqual([false, false, true])
    r.choose(2)
    expect(r.view().kind).not.toBe('choice')
    r.advance()
    expect(nodeOf(r)).toBe('leave_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.etiquette)).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('bye')
  })

  it.each([
    ['order', 'かふぇらてをください'],
    ['order', 'アイスティーをください'],
    ['order', 'Mサイズのホットコーヒーをください'],
    ['order', 'ホットのカフェラテをMサイズでお願いします'],
    ['order', 'ホットのカフェラテのMサイズをお願いします'],
    ['order', 'ホットのカフェラテをMでください'],
    ['order', 'ホットのブレンド、Mでお願いします'],
    ['order', 'カフェラテをホットのMサイズでお願いします'],
    ['ask_temp', '温かい方で'],
    ['ask_temp', 'ホット、お願いします'],
    ['ask_size', 'ミディアムで'],
    ['ask_here', 'イートインでお願いします'],
    ['ask_here', '中で飲んでいきます'],
    ['ask_here', '店内でいただきます'],
    ['ask_temp', '温かいのでお願いします'],
    ['ask_temp', 'ホットのMで'],
    ['ask_size', 'Ｍで'],
    ['ask_size', 'えむでお願いします'],
    ['ask_size', '一番小さいので'],
    ['ask_here', 'はい'],
    ['ask_here', 'はい、店内でお願いします'],
    ['order', 'カフェラテのMにします'],
    ['order', 'ホットのカフェラテのMがいいです'],
    ['order', 'ブレンドのSサイズにします'],
    ['order', 'ラテのSでください'],
    ['order', 'ホットコーヒーのMでください'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  // Openers (あ、えっと、あの、じゃあ、すみません、) are stripped by the matcher (engine task 2d), so the grids list none.
  it.each([
    ['order', 'じゃあ、カフェラテにします'],
    ['order', 'すみません、紅茶を一つください'],
    ['order', 'あ、カフェラテをください'],
    ['order', 'えっと、ホットのカフェラテください'],
    ['order', 'じゃあ、ホットのカフェラテのMで'],
    ['order', 'すみません、紅茶のLをください'],
    ['ask_size', 'じゃあ、Mで'],
    ['ask_here', 'あ、はい、店内で'],
  ])('%s accepts %s with an opener (filler stripping)', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['order', 'はい'],
    ['order', 'ホット'],
    ['ask_temp', 'はい'],
    ['ask_size', 'はい'],
    ['ask_here', 'いいえ'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day13-cafe')
    expect(quest.profiles).toEqual([...ALL_PROFILES])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
  }, 120000)

  it('day13.yaml has the cafe (station, away: cafe, 昼) after the konbini, before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day13.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day13-konbini-bills', location: 'konbini', time: '昼' })
    expect(day.slots[1]).toEqual({ quest: 'day13-cafe', location: 'station', time: '昼', away: 'cafe' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
