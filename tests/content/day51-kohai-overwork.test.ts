// Scripted playthrough of the real day51-kohai-overwork quest (content/quests/day51/kohai-overwork.yaml) with QuestRunner.
// Day 51, 夜: 鈴木さん alone at nine (story ruling 3); 場合じゃない, NにNを使役 (鈴木さんにリストを送らせる).
// Sets kohai_home = sent | stayed; reads no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day51/kohai-overwork.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 51,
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
const lineText = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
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

describe('day51-kohai-overwork playthrough', () => {
  it('good path: 場合じゃない, the list sent via 使役, home now (kohai_home = sent)', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'look'])
    expect(nodeOf(r)).toBe('ask_him')
    r.choose(0)
    walk(r, ['suzuki_stuck', 'suzuki_sorry'])
    expect(nodeOf(r)).toBe('tell')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('一人で悩んでいる場合じゃないですよ')).toEqual({ correct: true })
    walk(r, ['idea'])
    r.choose(0)
    walk(r, ['suzuki_send', 'tanaka_chat'])
    expect(nodeOf(r)).toBe('reply')
    expect(r.submit('鈴木さんに送ります')).toEqual({ correct: false })
    expect(r.submit('今、鈴木さんにリストを送らせます')).toEqual({ correct: true })
    walk(r, ['tanaka_ok', 'sent_done'])
    r.choose(0)
    walk(r, ['go_home', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ kohai_home: 'sent' })

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(16)
    expect(taught).toEqual(
      expect.arrayContaining(['word:満席', 'word:同時に', 'word:枠', 'word:仕組み', 'word:抱える', 'grammar:g-shieki-ni-wo', 'grammar:g-baai-ja-nai']),
    )
  })

  it('staying thirty minutes sets kohai_home = stayed and goes through stay_late', () => {
    const r = start('home_choice')
    r.choose(1)
    walk(r, ['stay_late', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ kohai_home: 'stayed' })
    expect(lineText('stay_late')).toContain('遠慮している場合じゃない')
  })

  it('slip: only まだ終わらないんですか gets a note, then only the two good questions', () => {
    const ask = choiceOf('ask_him')
    const slip = ask.options.findIndex((o) => o.etiquette)
    expect(ask.options[slip]?.text.raw).toContain('まだ終わらないんですか')
    expect(ask.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('ask_him')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('ask_again')
    const again = choiceOf('ask_again')
    expect(again.options.map((o) => [o.text.raw, o.next, o.etiquette])).toEqual(
      ask.options.filter((o) => !o.etiquette).map((o) => [o.text.raw, 'suzuki_stuck', undefined]),
    )
  })

  it('a plain encouragement branches to tell_plain, which thinks it with 場合じゃない, then idea', () => {
    for (const a of ['一人で悩まないでください', '謝らなくていいですよ']) {
      const r = start('tell')
      expect(r.submit(a), a).toEqual({ correct: true })
      walk(r, ['tell_plain'])
      expect(nodeOf(r)).toBe('idea')
    }
    expect(lineText('tell_plain')).toContain('悩んでいる場合じゃない')
  })

  it('the request choices are お願い forms and both go on; home_choice options set the flag', () => {
    for (const o of choiceOf('request').options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('suzuki_send')
      expect(o.text.raw).not.toContain('送らせ')
    }
    expect(choiceOf('home_choice').options.map((o) => [o.next, o.effects?.flags])).toEqual([
      ['go_home', { kohai_home: 'sent' }],
      ['stay_late', { kohai_home: 'stayed' }],
    ])
  })

  it('the grammar lines show NにNを使役 and 場合じゃない', () => {
    expect(lineText('look')).toContain('部長が鈴木さんにテストの項目を考えさせた')
    expect(lineText('tanaka_ok')).toContain('鈴木さんに送らせて')
    expect(lineText('close')).toContain('鈴木さんにリストを送らせて')
    expect(lineText('suzuki_sorry')).toContain('帰っている場合じゃない')
  })

  it.each([
    ['tell', 'idea'],
    ['reply', 'tanaka_ok'],
  ])('every accepted answer of %s, in kanji and in kana, goes on', (id, next) => {
    const n = inputOf(id)
    expect(n.accept.length).toBeGreaterThan(0)
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start(id)
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe(next)
      }
    }
    for (const b of n.branches ?? []) for (const a of b.accept) {
      const r = start(id)
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe(b.next)
    }
  })

  it.each(['はい', '帰りましょう', '頑張ってください', '帰っている場合じゃないですね'])('tell rejects %s', (answer) => {
    expect(start('tell').submit(answer)).toEqual({ correct: false })
  })

  it.each(['はい', '了解です', '私が送ります', '鈴木さんに送ります', '鈴木さんにリストを送ります'])('reply rejects %s', (answer) => {
    expect(start('reply').submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot on day 51, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day51-kohai-overwork')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day51.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids).toContain('day51-kohai-overwork')
    expect(ids.indexOf('day51-kohai-overwork')).toBe(ids.indexOf('review') - 1)
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day51-kohai-overwork')).toMatchObject({ location: 'office', time: '夜' })
  })
})
