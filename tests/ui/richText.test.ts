// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import type { DictEntry, RichText, Token } from '../../src/content/compiled'
import { furiganaRule, renderRichText } from '../../src/ui/richText'
import type { Settings } from '../../src/save/storage'
import type { Srs } from '../../src/srs/srs'
import { showWordPopup } from '../../src/ui/wordPopup'

const tok = (o: Partial<Token>): Token => ({
  surface: '', reading: '', base: '', pos: '名詞', posDetail: '', content: true, ruby: [], ...o,
})
const taberu = tok({ surface: '食べ', reading: 'たべ', base: '食べる', ruby: [{ text: '食', rt: 'た' }, { text: 'べ' }] })
const masu = tok({ surface: 'ます', base: 'ます', pos: '助動詞', content: false, ruby: [{ text: 'ます' }] })
const wa = tok({ surface: 'は', base: 'は', pos: '助詞', content: false, ruby: [{ text: 'は' }] })
const player = tok({ surface: '{player}', base: '{player}', pos: 'player', content: false })
const rt = (tokens: Token[]): RichText => ({ raw: '', tokens })
const base = { playerName: 'Anna', showRuby: () => true }

describe('renderRichText', () => {
  it('renders ruby for kanji', () => {
    const el = renderRichText(rt([taberu, masu]), base)
    expect(el.querySelector('rt')!.textContent).toBe('た')
    expect(el.textContent).toContain('べ')
  })
  it('no ruby when showRuby false', () => {
    const el = renderRichText(rt([taberu]), { ...base, showRuby: () => false })
    expect(el.querySelector('ruby')).toBeNull()
    expect(el.textContent).toBe('食べ')
  })
  it('renders player name', () => {
    const el = renderRichText(rt([player]), base)
    expect(el.querySelector('span.player')!.textContent).toBe('Anna')
  })
  it('particle has no word class and no click', () => {
    const onWord = vi.fn()
    const el = renderRichText(rt([wa]), { ...base, onWord })
    expect(el.querySelector('.word')).toBeNull()
    ;(el.querySelector('span span') as HTMLElement).click()
    expect(onWord).not.toHaveBeenCalled()
  })
  it('click word calls onWord; highlight', () => {
    const onWord = vi.fn()
    const el = renderRichText(rt([taberu]), { ...base, onWord, highlightBase: '食べる' })
    const w = el.querySelector('.word') as HTMLElement
    expect(w.dataset.base).toBe('食べる')
    expect(w.classList.contains('hl')).toBe(true)
    w.click()
    expect(onWord).toHaveBeenCalledWith(taberu, w)
  })
})

describe('furiganaRule', () => {
  const srs = { isKnown: (id: string) => id === 'word:食べる' } as never
  const s = (furigana: 'auto' | 'always' | 'never') => ({ furigana }) as never
  it('auto hides known', () => {
    expect(furiganaRule(s('auto'), srs)(taberu)).toBe(false)
    expect(furiganaRule(s('auto'), srs)(tok({ base: '水' }))).toBe(true)
    expect(furiganaRule(s('always'), srs)(taberu)).toBe(true)
    expect(furiganaRule(s('never'), srs)(tok({ base: '水' }))).toBe(false)
  })
})

describe('showWordPopup', () => {
  it('shows senses and calls onAdd once', () => {
    const entry: DictEntry = {
      id: '1', kanji: ['食べる'], kana: ['たべる'],
      senses: [{ pos: [], gloss: ['to eat'] }],
      kanjiInfo: [{ literal: '食', meanings: ['eat'], on: ['ショク'], kun: ['た.べる'] }],
    }
    const onAdd = vi.fn()
    const anchor = document.createElement('span')
    document.body.append(anchor)
    const close = showWordPopup(anchor, taberu, entry, [{ id: 'g-masu', title: '〜ます' }], onAdd)
    const pop = document.querySelector('.word-popup')!
    expect(pop.textContent).toContain('to eat')
    expect(pop.textContent).toContain('ショク')
    expect(onAdd).toHaveBeenCalledTimes(1)
    close()
    expect(document.querySelector('.word-popup')).toBeNull()
  })
})

describe('showWordPopup: pinned sense and gloss (C1b)', () => {
  const entry: DictEntry = {
    id: '1002640', kanji: ['お返し'], kana: ['おかえし'],
    senses: [{ pos: [], gloss: ['return gift'] }, { pos: [], gloss: ['revenge'] }, { pos: [], gloss: ['change (in a cash transaction)'] }],
    kanjiInfo: [],
  }
  it('shows the pinned sense first', () => {
    const anchor = document.createElement('span')
    document.body.append(anchor)
    const close = showWordPopup(anchor, { ...taberu, surface: 'お返し', sense: 2 }, entry, [], () => {})
    const senses = [...document.querySelectorAll('.word-popup .wp-sense')].map((e) => e.textContent)
    expect(senses[0]).toBe('change (in a cash transaction)')
    expect(senses).toHaveLength(3)
    close()
  })
  it('shows an authored gloss when there is no entry', () => {
    const anchor = document.createElement('span')
    document.body.append(anchor)
    const close = showWordPopup(anchor, { ...taberu, gloss: 'soft and flaky' }, undefined, [], () => {})
    expect(document.querySelector('.word-popup .wp-sense')?.textContent).toBe('soft and flaky')
    close()
  })
})

describe('furiganaRule with vaultKnown', () => {
  const srs = { isKnown: () => false } as unknown as Srs
  const settings = (furigana: 'auto' | 'always' | 'never') => ({ furigana }) as Settings
  const known = new Set(['食べる'])
  it('auto hides ruby for a vault-known base', () => {
    expect(furiganaRule(settings('auto'), srs, known)(taberu)).toBe(false)
    expect(furiganaRule(settings('auto'), srs)(taberu)).toBe(true)
  })
  it('always still shows it', () => {
    expect(furiganaRule(settings('always'), srs, known)(taberu)).toBe(true)
  })
})
