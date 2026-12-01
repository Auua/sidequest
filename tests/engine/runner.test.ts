import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture, fixtureCtx, readFixture } from '../helpers/compile'

let quest: CompiledQuest
const fresh = (): StoryState => ({ day: 1, completedToday: [], taughtToday: [], flags: {}, relationships: {}, dayLog: [], dayStart: { flags: {}, relationships: {} } })
const runner = (state = fresh()) => new QuestRunner(quest, state)
const at = (nodeId: string, state = fresh()) => new QuestRunner({ ...quest, start: nodeId }, state)

beforeAll(async () => {
  await fixtureCtx()
  quest = await compileFixture(readFixture('runner'))
}, 60000)

describe('practice events', () => {
  const teaching = async () => {
    const q = await compileFixture(readFixture('runner').replace('    accept: [大丈夫です, いいえ、大丈夫です]', '    teach: { words: [大丈夫] }\n    accept: [大丈夫です, いいえ、大丈夫です]'))
    return new QuestRunner({ ...q, start: 'ask' }, fresh())
  }
  const practice = (r: QuestRunner) => r.drainEvents().filter((e) => e.type === 'practice')

  it('a wrong typed answer on a node with teach ids emits one practice/wrong event', async () => {
    const r = await teaching()
    r.drainEvents()
    r.submit('ちがう')
    const ev = practice(r)
    expect(ev).toHaveLength(1)
    expect(ev[0]).toMatchObject({ type: 'practice', kind: 'wrong', ids: ['word:大丈夫'], questId: 'fixture-runner', en: 'Do you need a bag?' })
    expect(ev[0]?.sentence.raw).toBe('袋はご利用ですか？')
  })

  it('a hint step emits practice/hint, once per step that raises the level', async () => {
    const r = await teaching()
    r.drainEvents()
    for (let i = 0; i < 5; i++) r.requestHint()
    expect(practice(r).map((e) => (e as { kind: string }).kind)).toEqual(['hint', 'hint', 'hint'])
  })

  it('a node without teach ids emits none', () => {
    const r = at('ask')
    r.submit('ちがう')
    r.requestHint()
    expect(practice(r)).toEqual([])
  })
})

describe('QuestRunner', () => {
  it('line -> advance -> next', () => {
    const r = runner()
    expect(r.view()).toMatchObject({ kind: 'line', nodeId: 'greet', style: 'speech', speaker: '店員' })
    r.advance()
    expect(r.view()).toMatchObject({ kind: 'input', nodeId: 'ask' })
  })

  it('entering a node with teach emits a teach event; taughtToday is deduped', () => {
    const state = fresh()
    const r = runner(state)
    const ev = r.drainEvents()
    expect(ev).toHaveLength(1)
    expect(ev[0]).toMatchObject({ type: 'teach', ids: ['word:いらっしゃる'], en: 'Welcome.', questId: 'fixture-runner' })
    expect(ev[0]?.sentence.raw).toBe('いらっしゃいませ。')
    expect(r.drainEvents()).toEqual([])
    expect(r.state.taughtToday).toEqual(['word:いらっしゃる'])
    expect(state.taughtToday).toEqual([])
    const r2 = runner(structuredClone(r.state))
    expect(r2.drainEvents()).toHaveLength(1)
    expect(r2.state.taughtToday).toEqual(['word:いらっしゃる'])
  })

  it('requestHint climbs 1,2,3 and stays at 3', () => {
    const r = runner()
    expect(r.hintLevel()).toBe(0)
    expect([r.requestHint(), r.requestHint(), r.requestHint(), r.requestHint()]).toEqual([1, 2, 3, 3])
    r.advance()
    expect(r.hintLevel()).toBe(0)
  })

  it('choose applies option effects, shows feedback with etiquette, then advances', () => {
    const r = at('pick')
    r.choose(0)
    expect(r.state.flags.bought_pudding).toBe(true)
    expect(r.state.relationships.partner).toBe(1)
    expect(r.view().kind).toBe('end')

    const r2 = at('pick')
    r2.choose(1)
    expect(r2.view()).toMatchObject({ kind: 'feedback', etiquette: { en: 'A bit casual.' } })
    r2.advance()
    expect(r2.view()).toMatchObject({ kind: 'line', nodeId: 'bad' })
  })

  it('branch on flag and on relationship gte', () => {
    const a = at('gate', { ...fresh(), flags: { bought_pudding: true }, relationships: { partner: 2 } })
    expect(a.view().kind).toBe('end')
    const b = at('gate', fresh())
    expect(b.view()).toMatchObject({ nodeId: 'bad' })
    const c = at('rel', { ...fresh(), relationships: { partner: 1 } })
    expect(c.view().kind).toBe('end')
    const d = at('rel', fresh())
    expect(d.view()).toMatchObject({ nodeId: 'bad' })
  })

  it('submit correct moves on', () => {
    const r = at('ask')
    expect(r.submit('だいじょうぶです')).toEqual({ correct: true })
    expect(r.view()).toMatchObject({ kind: 'point' })
  })

  it('four wrong answers reveal the answer; advance or typing it moves on', () => {
    const r = at('ask')
    const levels: number[] = []
    for (let i = 0; i < 3; i++) {
      expect(r.submit('ちがう')).toEqual({ correct: false })
      levels.push(r.hintLevel())
    }
    expect(levels).toEqual([1, 2, 3])
    const v = r.view()
    expect(v.kind === 'input' && v.revealed).toBeFalsy()
    r.submit('ちがう')
    const v2 = r.view()
    expect(v2.kind === 'input' && v2.revealed?.raw).toBe('大丈夫です')
    r.advance()
    expect(r.view().kind).toBe('point')

    const r2 = at('ask')
    for (let i = 0; i < 4; i++) r2.submit('ちがう')
    expect(r2.submit('大丈夫です').correct).toBe(true)
    expect(r2.view().kind).toBe('point')
  })

  it('input branches: a branch answer goes to its own next, the base answer to the base next', () => {
    const r = at('ask')
    expect(r.submit('はい、おねがいします')).toEqual({ correct: true })
    expect(r.view()).toMatchObject({ kind: 'line', nodeId: 'bad' })

    const base = at('ask')
    expect(base.submit('大丈夫です')).toEqual({ correct: true }) // listed in base and branch 2: base is checked first
    expect(base.view().kind).toBe('point')

    const second = at('ask')
    expect(second.submit('けっこうです')).toEqual({ correct: true })
    expect(second.view().kind).toBe('end')
  })

  it('input branches: a miss still climbs the hints and the reveal shows base accept[0]', () => {
    const r = at('ask')
    for (let i = 0; i < 3; i++) r.submit('ちがう')
    expect(r.hintLevel()).toBe(3)
    r.submit('ちがう')
    const v = r.view()
    expect(v.kind === 'input' && v.revealed?.raw).toBe('大丈夫です')
    expect(r.submit('お願いします')).toEqual({ correct: true }) // a branch answer still works after the reveal
    expect(r.view()).toMatchObject({ nodeId: 'bad' })
  })

  it('advance on an unrevealed input throws', () => {
    expect(() => at('ask').advance()).toThrow()
  })

  it('point node: wrong region climbs hints, accepted moves on, 4th miss reveals region id', () => {
    const r = at('where')
    expect(r.submitPoint('head')).toEqual({ correct: false })
    expect(r.hintLevel()).toBe(1)
    r.submitPoint('head')
    r.submitPoint('head')
    expect(r.hintLevel()).toBe(3)
    r.submitPoint('head')
    const v = r.view()
    expect(v.kind === 'point' && v.revealed).toBe('knee-r')
    r.advance()
    expect(r.view().kind).toBe('choice')

    const r2 = at('where')
    expect(r2.submitPoint('knee-l')).toEqual({ correct: true })
    expect(r2.view().kind).toBe('choice')
  })

  it('constructor does not mutate the input state', () => {
    const state = fresh()
    const before = structuredClone(state)
    const r = runner(state)
    r.advance()
    r.submit('大丈夫です')
    expect(state).toEqual(before)
  })

  it('advance on a choice throws', () => {
    expect(() => at('pick').advance()).toThrow()
  })
})
