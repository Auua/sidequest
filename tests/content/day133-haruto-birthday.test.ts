// Scripted playthrough of the real day133-haruto-birthday quest (content/quests/day133/haruto-birthday.yaml).
// Day 133, 夜 at ルーチェ (Sun 11 Apr, f-m only): the surprise, the booking at the door (typed; はい、そうです branches),
// calling the waiter (shouting is the slip), the present per haruto_gift (knife → the 五円玉; apron; bento_box or
// unset → the bento box), the card, partner +1. No target; review g-te-ageru and g-o-suru. No flags set.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day133/haruto-birthday.yaml', 'utf8')
let q: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 133,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

beforeAll(async () => {
  q = await compileFixture(SRC, 'f-m')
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
const choiceOf = (id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}

describe('day133-haruto-birthday playthrough', () => {
  it.each([
    [{ haruto_gift: 'knife' }, ['knife_open', 'h_knife', 'coin'], '七時に二名で予約しています', 0],
    [{ haruto_gift: 'apron' }, ['h_apron'], 'はい、そうです', 1],
    [{ haruto_gift: 'bento_box' }, ['h_box'], '予約しています', 2],
    [{}, ['h_box'], 'はい、7時に2名で予約しています', 0],
  ])('gift %o → %o; partner +1, g-te-ageru and g-o-suru taught, no flags set', (flags, gift, booking, call) => {
    const r = new QuestRunner(q, fresh(flags))
    walk(r, ['open', 'arrive', 'h_surprise'])
    r.choose(call % 2)
    walk(r, ['h_moved'])
    expect(nodeOf(r)).toBe('rsv_in')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit(booking)).toEqual({ correct: true })
    if (booking === 'はい、そうです') walk(r, ['staff_time'])
    walk(r, ['staff_ok'])
    r.choose(call % 2)
    walk(r, ['seat'])
    r.choose(call)
    if (call === 2) {
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('order_again')
      r.choose(0)
    }
    walk(r, ['order'])
    r.choose(0)
    walk(r, ['h_open', ...gift, 'card', 'h_thanks'])
    r.choose(call % 2)
    walk(r, ['wedding_talk'])
    r.choose(1)
    walk(r, ['close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual(flags)
    expect(r.state.relationships).toEqual({ partner: 1 })
    for (const g of ['g-te-ageru', 'g-o-suru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('knife path: ハルト gives her a 五円玉 (the custom); every present path says 作ってあげるよ', () => {
    expect(lineOf('h_knife').text.raw).toContain('縁が切れる')
    expect(lineOf('coin').text.raw).toContain('五円玉')
    for (const id of ['coin', 'h_apron', 'h_box']) expect(lineOf(id).text.raw).toContain('作ってあげるよ')
    expect(lineOf('h_apron').text.raw).toContain('紺のデニム')
    expect(lineOf('h_box').text.raw).toContain('曲げわっぱ')
  })

  it('slip: shouting for the waiter gets a note, then only the two quiet ways', () => {
    const opts = choiceOf('order_call').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('大きな声')
    expect(choiceOf('order_again').options).toHaveLength(2)
  })

  it('canon: ルーチェ, the Christmas Eve order, the navy ribbon, the card', () => {
    expect(lineOf('arrive').text.raw).toContain('ルーチェ')
    expect(lineOf('order').text.raw).toContain('トマトクリームパスタとマルゲリータ')
    expect(choiceOf('gift_give').text?.raw).toContain('紺のリボン')
    expect(lineOf('card').text.raw).toContain('毎日使ってね')
  })

  it('f-m only, within the authoring limits', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    const nodes = Object.values(q.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day133.yaml: the station slot at ルーチェ in the evening, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day133.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day133-haruto-birthday', location: 'station', away: 'restaurant', time: '夜' })
    expect(day.slots[3]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
