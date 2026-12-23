// Scripted playthrough of the real day17-kohai-mistake quest (content/quests/day17/kohai-mistake.yaml) with QuestRunner.
// Day 17 after lunch: 鈴木さん deleted a page of the 手順書; she restores it from the edit history and advises him gently
// (Vても／もし〜たら／いくら〜ても).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day17/kohai-mistake.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 17,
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
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day17-kohai-mistake playthrough', () => {
  it('good path: speak to him, reassure, restore, ても and もし〜たら answers, 田中先輩, the new item', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['after_lunch'])
    expect(nodeOf(r)).toBe('ask_wrong')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('大丈夫ですか')).toEqual({ correct: true })
    walk(r, ['confess', 'tried'])
    expect(nodeOf(r)).toBe('respond')
    r.choose(0)
    walk(r, ['history', 'restore', 'suzuki_relief'])
    expect(nodeOf(r)).toBe('ask_temo')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('消しても大丈夫です')).toEqual({ correct: true })
    walk(r, ['temo_ok'])
    expect(nodeOf(r)).toBe('ask_moshi')
    expect(r.submit('いいえ')).toEqual({ correct: false })
    expect(r.submit('もし分からなかったら、すぐ聞いてください')).toEqual({ correct: true })
    walk(r, ['moshi_ok', 'tanaka_comes', 'suzuki_tells', 'tanaka_story'])
    expect(nodeOf(r)).toBe('ask_you')
    r.choose(1)
    walk(r, ['tanaka_ikura', 'suzuki_redo', 'new_item', 'thanks', 'close'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeLessThanOrEqual(21)
    expect(taught).toEqual(expect.arrayContaining(['word:真っ青', 'word:変更履歴', 'word:遠慮', 'word:隠す', 'word:書き足す', 'grammar:g-temo']))
    expect(taught).not.toContain('word:責める')
  })

  it('the grammar lines show Vても, もし〜たら and いくら〜ても', () => {
    const text = (id: string) => {
      const n = quest.nodes[id]
      if (n?.type !== 'line') throw new Error(`${id} is not a line`)
      return n.text.raw
    }
    expect(text('temo_ok')).toContain('消しても')
    expect(text('temo_side')).toContain('もし消しても')
    expect(text('moshi_ok')).toContain('もし分からなかったら')
    expect(text('moshi_side')).toContain('もし困ったら')
    expect(text('tanaka_ikura')).toContain('いくら気をつけても')
  })

  it('the new 手順書 item is the day-15 countermeasure', () => {
    const doc = quest.nodes.new_item
    if (doc?.type !== 'line') throw new Error('new_item is not a line')
    expect(doc.style).toBe('document')
    expect(doc.text.raw).toContain('ステージング用のファイルが入っていないかどうか確認する')
  })

  it('slip: only the "why" question gets a note, then only the two kind replies', () => {
    const r = start('respond')
    const respond = choiceOf('respond')
    const slip = respond.options.findIndex((o) => o.etiquette)
    expect(respond.options[slip]?.text.raw).toContain('どうして')
    expect(respond.options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('respond_again')
    const again = choiceOf('respond_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('history')
      expect(o.text.raw).not.toContain('どうして')
    }
  })

  it('both answers to "have you made mistakes too?" go on to 田中先輩', () => {
    for (const o of choiceOf('ask_you').options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('tanaka_ikura')
    }
  })

  it.each([
    ['ask_temo', '大丈夫ですよ', 'temo_side', 'ask_moshi'],
    ['ask_temo', '履歴から戻せますよ', 'temo_side', 'ask_moshi'],
    ['ask_temo', '心配しないでください', 'temo_side', 'ask_moshi'],
    ['ask_moshi', 'いつでも聞いてください', 'moshi_side', 'tanaka_comes'],
    ['ask_moshi', '遠慮しないでくださいね', 'moshi_side', 'tanaka_comes'],
    ['ask_moshi', '分からない時は聞いてください', 'moshi_side', 'tanaka_comes'],
  ])('%s: %s branches to %s, then rejoins at %s', (id, answer, branch, rejoin) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(branch)
    r.advance()
    expect(nodeOf(r)).toBe(rejoin)
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['ask_wrong', 'confess'],
      ['ask_temo', 'temo_ok'],
      ['ask_moshi', 'moshi_ok'],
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
    ['ask_wrong', '鈴木さん、どうしたの？'],
    ['ask_temo', '消しても履歴から戻せますよ'],
    ['ask_temo', '間違えても大丈夫だよ'],
    ['ask_temo', '消してしまっても大丈夫です'],
    ['ask_moshi', '困ったら相談してくださいね'],
    ['ask_moshi', '忙しくても聞いてください'],
    ['ask_moshi', '次からは、分からなかったらすぐ聞いてください'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['ask_wrong', 'はい'],
    ['ask_temo', 'はい'],
    ['ask_temo', 'うん'],
    ['ask_moshi', 'はい'],
    ['ask_moshi', 'いいえ'],
  ])('%s rejects a bare %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('toast_topic suzuki adds the toast thought; other values and unset go straight to the close', () => {
    for (const [flags, path] of [
      [{ toast_topic: 'suzuki' }, ['toast_suzuki', 'close']],
      [{ toast_topic: 'release' }, ['close']],
      [{}, ['close']],
    ] as const) {
      const r = start('thanks', { ...flags })
      walk(r, ['thanks', ...path])
      expect(r.view().kind).toBe('end')
    }
  })

  it('is compiled for every profile and has its slot before the review on day 17', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day17-kohai-mistake')
    const day = parseDayYaml(readFileSync('content/days/day17.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day17-kohai-mistake')).toBeGreaterThanOrEqual(0)
    expect(ids.indexOf('day17-kohai-mistake')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day17-kohai-mistake')).toMatchObject({ location: 'office', time: '昼' })
  })
})
