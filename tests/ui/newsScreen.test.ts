// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CompiledNews, RichText, Token } from '../../src/content/compiled'
import { NewsScreen } from '../../src/ui/newsScreen'
import { Srs } from '../../src/srs/srs'

const tok = (surface: string, base = surface, o: Partial<Token> = {}): Token => ({
  surface, reading: surface, base, pos: '名詞', posDetail: '', content: true, ruby: [{ text: surface }], gloss: `${surface}-gloss`, ...o,
})
const rt = (tokens: Token[]): RichText => ({ raw: tokens.map((t) => t.surface).join(''), tokens })
const news: CompiledNews = {
  id: 'news-day1',
  day: 1,
  headline: rt([tok('駅')]),
  sentences: [rt([tok('猫'), tok('が', 'が', { content: false, pos: '助詞' })]), rt([tok('魚')])],
  en: 'A cat at the station.',
  review: 'unreviewed',
}
const settings = { furigana: 'never' as const, tts: false, profile: 'f-m' as const, playerName: 'ハナ' }

function setup(over: { picks?: string[]; vaultKnown?: Set<string> } = {}) {
  const root = document.createElement('div')
  document.body.append(root)
  const onPick = vi.fn()
  const onUnpick = vi.fn()
  const onClose = vi.fn()
  const screen = new NewsScreen(root, { news, dict: {}, settings, srs: new Srs(), vaultKnown: over.vaultKnown ?? new Set(), picks: over.picks ?? [], onPick, onUnpick, onClose })
  const done = screen.open()
  return { root, onPick, onUnpick, onClose, done }
}
const word = (root: HTMLElement, text: string) => [...root.querySelectorAll<HTMLElement>('.word')].find((w) => w.textContent === text)!
const popupBtn = () => [...document.querySelectorAll<HTMLButtonElement>('.word-popup button')].find((b) => b.textContent === 'メモに追加')!
const notes = (root: HTMLElement) => root.querySelector('.news-notes')!.textContent ?? ''

afterEach(() => document.body.replaceChildren())

describe('NewsScreen', () => {
  it('renders the headline and every sentence, with the empty-notes hint', () => {
    const { root } = setup()
    expect(root.querySelector('.news-headline')!.textContent).toBe('駅')
    expect([...root.querySelectorAll('.news-sentence')].map((p) => p.textContent)).toEqual(['猫が', '魚'])
    expect(notes(root)).toContain('気になる言葉をタップしてね')
  })
  it('tapping a word then メモに追加 picks it once and lists it; again does nothing', () => {
    const { root, onPick } = setup()
    word(root, '猫').click()
    popupBtn().click()
    expect(onPick).toHaveBeenCalledTimes(1)
    expect(onPick.mock.calls[0]![0]).toBe('猫')
    expect((onPick.mock.calls[0]![1] as RichText).raw).toBe('猫が')
    expect(notes(root)).toContain('猫')
    expect(notes(root)).not.toContain('気になる')
    word(root, '猫').click()
    popupBtn().click()
    expect(onPick).toHaveBeenCalledTimes(1)
    expect(root.querySelectorAll('.news-note')).toHaveLength(1)
  })
  it('a vault-known word can still be added to the notes (onPick reports it)', () => {
    const { root, onPick } = setup({ vaultKnown: new Set(['魚']) })
    word(root, '魚').click()
    popupBtn().click()
    expect(onPick).toHaveBeenCalledWith('魚', expect.anything())
    expect(notes(root)).toContain('魚')
  })
  it('shows saved picks and × removes one', () => {
    const { root, onUnpick } = setup({ picks: ['駅'] })
    expect(root.querySelectorAll('.news-note')).toHaveLength(1)
    ;(root.querySelector('.news-note button') as HTMLButtonElement).click()
    expect(onUnpick).toHaveBeenCalledWith('駅')
    expect(notes(root)).toContain('気になる')
  })
  it('とじる resolves open() and removes the screen', async () => {
    const { root, done, onClose } = setup()
    ;[...root.querySelectorAll('button')].find((b) => b.textContent === 'とじる')!.click()
    await done
    expect(onClose).toHaveBeenCalled()
    expect(root.querySelector('.news-screen')).toBeNull()
  })
})
