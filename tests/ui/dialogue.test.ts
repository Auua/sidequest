// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { CompiledQuest } from '../../src/content/compiled'
import { BODY_REGIONS } from '../../src/content/schema'
import { QuestRunner, type RunnerEvent } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { Settings } from '../../src/save/storage'
import { Srs } from '../../src/srs/srs'
import { REGION_LABELS } from '../../src/ui/bodyMap'
import { DialogueController, type DialogueDeps } from '../../src/ui/dialogue'
import { speak } from '../../src/ui/tts'
import { compileFixture, fixtureCtx, readFixture } from '../helpers/compile'

let quest: CompiledQuest
let phone: CompiledQuest
const fresh = (): StoryState => ({ day: 1, completedToday: [], taughtToday: [], flags: {}, relationships: {}, dayLog: [], dayStart: { flags: {}, relationships: {} } })
const at = (nodeId: string, q = quest) => new QuestRunner({ ...q, start: nodeId }, fresh())
const svg = (map: string) => readFileSync(`public/assets/body/${map}.svg`, 'utf8')

beforeAll(async () => {
  await fixtureCtx()
  quest = await compileFixture(readFixture('runner'))
  phone = await compileFixture(readFixture('phone'))
}, 60000)

let root: HTMLElement
function setup(over: Partial<DialogueDeps> = {}, settings: Partial<Settings> = {}) {
  root = document.createElement('div')
  document.body.append(root)
  const onTeach = vi.fn<(e: RunnerEvent) => void>()
  const deps: DialogueDeps = {
    srs: new Srs(),
    settings: { furigana: 'never', tts: false, profile: 'f-m', playerName: 'Anna', ...settings },
    dict: {},
    grammar: {},
    onTeach,
    onTapWord: vi.fn(),
    loadSvg: async (m) => svg(m),
    ...over,
  }
  return { ctl: new DialogueController(root, deps), onTeach, deps }
}
const key = (k: string, init: KeyboardEventInit = {}, target: EventTarget = document) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }))
const text = () => root.textContent ?? ''

afterEach(() => {
  document.body.replaceChildren()
})

describe('DialogueController', () => {
  it('renders speaker and text, Enter advances', () => {
    const { ctl } = setup()
    const r = at('greet')
    void ctl.play(r, 'dialogue')
    expect(root.querySelector('.speaker')!.textContent).toBe('店員')
    expect(root.querySelector('.line-text')!.textContent).toContain('いらっしゃいませ。')
    key('Enter')
    expect(r.view()).toMatchObject({ kind: 'input', nodeId: 'ask' })
    expect(root.querySelector('input[lang="ja"]')).not.toBeNull()
  })

  it('speaker label goes through speakerName', () => {
    const { ctl } = setup({ speakerName: (s) => `<${s}>` })
    void ctl.play(at('greet'), 'dialogue')
    expect(root.querySelector('.speaker')!.textContent).toBe('<店員>')
  })

  it('dialogue box shows a speaker avatar with the first letter of the display name', () => {
    const { ctl } = setup({ speakerName: (s) => `<${s}>` })
    void ctl.play(at('greet'), 'dialogue')
    const av = root.querySelector('.dialogue-box .avatar')!
    expect(av.textContent).toBe('店')
    expect(av.getAttribute('aria-hidden')).toBe('true')
    expect(root.querySelector('.dialogue-box')!.classList.contains('with-avatar')).toBe(true)
    expect(root.querySelector('.answer-field input.answer')).toBeNull()
    key('Enter')
    expect(root.querySelector('.answer-field input.answer')).not.toBeNull()
  })

  it('phone bubbles have no avatar', () => {
    const { ctl } = setup()
    void ctl.play(at('one', phone), 'phone')
    expect(root.querySelector('.avatar')).toBeNull()
  })

  it('pressing 2 picks option 2 and shows etiquette feedback ja then en after H', () => {
    const { ctl } = setup()
    const r = at('pick')
    void ctl.play(r, 'dialogue')
    expect(root.querySelectorAll('.options .option')).toHaveLength(2)
    key('2')
    expect(r.view().kind).toBe('feedback')
    expect(text()).toContain('少しカジュアルです。')
    expect(text()).not.toContain('A bit casual.')
    key('h')
    expect(text()).toContain('A bit casual.')
    key('Enter')
    expect(r.view()).toMatchObject({ kind: 'line', nodeId: 'bad' })
  })

  it('H three times shows ja, note, en in order', () => {
    const { ctl } = setup()
    const r = at('greet')
    void ctl.play(r, 'dialogue')
    const hints = () => [...root.querySelectorAll('.hints > *')].map((e) => e.textContent)
    expect(hints()).toEqual([])
    key('h')
    expect(hints()).toEqual(['こんにちは。'])
    key('H')
    expect(hints()).toEqual(['こんにちは。', '袋です。'])
    key('h')
    expect(hints()).toEqual(['こんにちは。', '袋です。', 'Welcome.'])
    expect(root.querySelector('.hints > :nth-child(1)')!.className).toBe('hint-ja')
    expect(root.querySelector('.hints > :nth-child(2)')!.className).toBe('hint-note')
    expect(root.querySelector('.hints > :nth-child(3)')!.className).toBe('hint-en')
  })

  it('typing a correct answer + Enter advances', () => {
    const { ctl } = setup()
    const r = at('ask')
    void ctl.play(r, 'dialogue')
    const input = root.querySelector('input[lang="ja"]') as HTMLInputElement
    input.value = '大丈夫です'
    key('Enter', {}, input)
    expect(r.view()).toMatchObject({ kind: 'point', nodeId: 'where' })
  })

  it('a wrong answer shakes and shows the new hint level; reveal shows the answer and つぎへ', () => {
    const { ctl } = setup()
    const r = at('ask')
    void ctl.play(r, 'dialogue')
    const submit = (v: string) => {
      const input = root.querySelector('input[lang="ja"]') as HTMLInputElement
      input.value = v
      key('Enter', {}, input)
      return root.querySelector('input[lang="ja"]') as HTMLInputElement
    }
    const after = submit('ちがう')
    expect(after.classList.contains('shake')).toBe(true)
    expect(root.querySelectorAll('.hints > *')).toHaveLength(1)
    submit('ちがう')
    submit('ちがう')
    submit('ちがう')
    expect(root.querySelector('.revealed')!.textContent).toContain('大丈夫です')
    const next = [...root.querySelectorAll('button')].find((b) => b.textContent === 'つぎへ')!
    next.click()
    expect(r.view().kind).toBe('point')
  })

  it('the answer field has maxLength 100 and an over-long answer is ignored', () => {
    const { ctl } = setup()
    const r = at('ask')
    void ctl.play(r, 'dialogue')
    const input = root.querySelector('input[lang="ja"]') as HTMLInputElement
    expect(input.maxLength).toBe(100)
    input.value = '大丈夫です' + 'あ'.repeat(100)
    key('Enter', {}, input)
    expect(r.view()).toMatchObject({ kind: 'input', nodeId: 'ask' })
  })

  it('clicking こたえる submits a correct answer and advances', () => {
    const { ctl } = setup()
    const r = at('ask')
    void ctl.play(r, 'dialogue')
    const input = root.querySelector('input[lang="ja"]') as HTMLInputElement
    input.value = '大丈夫です'
    const answer = [...root.querySelectorAll('button')].find((b) => b.textContent === 'こたえる')!
    expect(answer.classList.contains('submit')).toBe(true)
    answer.click()
    expect(r.view()).toMatchObject({ kind: 'point', nodeId: 'where' })
  })

  it('clicking こたえる on an empty field after the reveal advances', () => {
    const { ctl } = setup()
    const r = at('ask')
    void ctl.play(r, 'dialogue')
    const answer = () => [...root.querySelectorAll('button')].find((b) => b.textContent === 'こたえる')!
    for (let i = 0; i < 4; i++) {
      ;(root.querySelector('input[lang="ja"]') as HTMLInputElement).value = 'ちがう'
      answer().click()
    }
    expect(root.querySelector('.revealed')!.textContent).toContain('大丈夫です')
    expect(r.view()).toMatchObject({ kind: 'input', nodeId: 'ask' })
    answer().click()
    expect(r.view().kind).toBe('point')
  })

  it('after the reveal, Enter in the input advances instead of re-submitting the wrong answer', () => {
    const { ctl } = setup()
    const r = at('ask')
    void ctl.play(r, 'dialogue')
    for (let i = 0; i < 4; i++) {
      const input = root.querySelector('input[lang="ja"]') as HTMLInputElement
      input.value = 'ちがう'
      key('Enter', {}, input)
    }
    const input = root.querySelector('input[lang="ja"]') as HTMLInputElement
    expect(root.querySelector('.revealed')).not.toBeNull()
    expect(input.value).toBe('')
    key('Enter', {}, input)
    expect(r.view()).toMatchObject({ kind: 'point', nodeId: 'where' })
  })

  it('clicking ヒント on an input node raises the hint level', () => {
    const { ctl } = setup()
    const r = at('ask')
    void ctl.play(r, 'dialogue')
    const hint = root.querySelector('button.hint') as HTMLButtonElement
    expect(hint.textContent).toBe('ヒント')
    hint.click()
    expect(r.hintLevel()).toBe(1)
    expect(root.querySelectorAll('.hints > *')).toHaveLength(1)
  })

  it('a ヒント button shows on line, choice and point views', async () => {
    for (const [node, kind] of [['greet', 'line'], ['pick', 'choice'], ['where', 'point']] as const) {
      const { ctl } = setup()
      const r = at(node)
      void ctl.play(r, 'dialogue')
      expect(r.view().kind).toBe(kind)
      ;(root.querySelector('button.hint') as HTMLButtonElement).click()
      expect(r.hintLevel(), node).toBe(1)
      document.body.replaceChildren()
    }
  })

  it('Esc blurs the answer field so H requests a hint', () => {
    const { ctl } = setup()
    const r = at('ask')
    void ctl.play(r, 'dialogue')
    const input = root.querySelector('input[lang="ja"]') as HTMLInputElement
    expect(document.activeElement).toBe(input)
    key('Escape', {}, input)
    expect(document.activeElement).not.toBe(input)
    key('h')
    expect(r.hintLevel()).toBe(1)
  })

  it('a failed body-map load shows a Japanese message and logs the error', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const { ctl } = setup({ loadSvg: () => Promise.reject(new Error('404')) })
      void ctl.play(at('where'), 'dialogue')
      await vi.waitFor(() => expect(root.querySelector('.body-wrap')!.textContent).toBe('図を読み込めませんでした。'))
      expect(err).toHaveBeenCalledTimes(1)
    } finally {
      err.mockRestore()
    }
  })

  it('Enter during IME composition does not submit', () => {
    const { ctl } = setup()
    const r = at('ask')
    void ctl.play(r, 'dialogue')
    const input = root.querySelector('input[lang="ja"]') as HTMLInputElement
    input.value = '大丈夫です'
    input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
    key('Enter', { isComposing: true }, input)
    expect(r.view()).toMatchObject({ kind: 'input', nodeId: 'ask' })
    key('Enter', {}, input) // still composing per our own flag
    expect(r.view()).toMatchObject({ kind: 'input', nodeId: 'ask' })
    input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
    // Safari fires compositionend before the confirming keydown, which carries keyCode 229
    key('Enter', { keyCode: 229 }, input)
    expect(r.view()).toMatchObject({ kind: 'input', nodeId: 'ask' })
    expect(r.hintLevel()).toBe(0)
    key('Enter', {}, input)
    expect(r.view()).toMatchObject({ kind: 'point', nodeId: 'where' })
  })

  it('keys typed into the input do not trigger global shortcuts', () => {
    const { ctl } = setup()
    const r = at('ask')
    void ctl.play(r, 'dialogue')
    const input = root.querySelector('input[lang="ja"]') as HTMLInputElement
    key('h', {}, input)
    key('1', {}, input)
    expect(r.hintLevel()).toBe(0)
  })

  it('teach events reach onTeach', () => {
    const { ctl, onTeach } = setup()
    void ctl.play(at('greet'), 'dialogue')
    expect(onTeach).toHaveBeenCalledTimes(1)
    expect(onTeach.mock.calls[0]![0]).toMatchObject({ type: 'teach', ids: ['word:いらっしゃる'] })
    key('Enter')
    expect(onTeach).toHaveBeenCalledTimes(1)
  })

  it("point: clicking the knee on the viewer's left of body-front submits \"knee-r\"", async () => {
    const submitted: string[] = []
    const { ctl } = setup()
    const r = at('where')
    const orig = r.submitPoint.bind(r)
    r.submitPoint = (region: string) => (submitted.push(region), orig(region))
    void ctl.play(r, 'dialogue')
    await vi.waitFor(() => expect(root.querySelector('[data-region="knee-r"]')).not.toBeNull())
    const minX = (id: string) => Math.min(...[...root.querySelectorAll(`[data-region="${id}"] rect, rect[data-region="${id}"]`)].map((e) => Number(e.getAttribute('x'))))
    const midX = Number(root.querySelector('svg')!.getAttribute('viewBox')!.split(' ')[2]) / 2
    expect(minX('knee-r')).toBeLessThan(midX)
    expect(minX('knee-l')).toBeGreaterThan(midX)
    ;(root.querySelector('[data-region="knee-r"]') as SVGElement).dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(submitted).toEqual(['knee-r'])
    expect(r.view().kind).toBe('choice')
    // the correct region is labelled with furigana before moving on
    expect(root.querySelector('.region-label ruby')).not.toBeNull()
    expect(root.querySelector('.region-label')!.textContent).toContain('右膝')
    key('Enter')
    expect(root.querySelectorAll('.options .option')).toHaveLength(2)
  })

  it('point: a wrong region climbs hints; revealed region is labelled', async () => {
    const { ctl } = setup()
    const r = at('where')
    void ctl.play(r, 'dialogue')
    await vi.waitFor(() => expect(root.querySelector('[data-region="head"]')).not.toBeNull())
    for (let i = 0; i < 4; i++) {
      ;(root.querySelector('[data-region="head"]') as SVGElement).dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await vi.waitFor(() => expect(root.querySelector('[data-region="head"]')).not.toBeNull())
    }
    expect(r.hintLevel()).toBe(3)
    expect(root.querySelector('[data-region="knee-r"]')!.classList.contains('revealed')).toBe(true)
    expect(root.querySelector('.region-label')!.textContent).toContain('右膝')
    key('Enter')
    expect(r.view().kind).toBe('choice')
  })

  it('every BODY_REGIONS id appears in body-front.svg or body-back.svg, and every id has a REGION_LABELS entry', () => {
    const all = svg('body-front') + svg('body-back')
    for (const id of BODY_REGIONS) {
      expect(all, id).toContain(`data-region="${id}"`)
      expect(REGION_LABELS[id], id).toBeDefined()
    }
    expect(REGION_LABELS['knee-r']).toEqual({ label: '右膝', reading: 'みぎひざ' })
    expect(REGION_LABELS['lower-back']).toEqual({ label: '腰', reading: 'こし' })
  })

  it('phone presentation keeps previous bubbles', () => {
    const { ctl } = setup({ speakerName: (s) => (s === 'tanaka' ? '田中先輩' : s) })
    const r = at('one', phone)
    void ctl.play(r, 'phone')
    expect(root.querySelector('.phone')).not.toBeNull()
    expect(root.querySelectorAll('.bubble')).toHaveLength(1)
    key('Enter')
    expect(root.querySelectorAll('.bubble')).toHaveLength(2)
    expect(root.querySelector('.bubble .speaker')!.textContent).toBe('田中先輩')
  })

  it('phone presentation: the chosen option stays as a player bubble', () => {
    const { ctl } = setup()
    const r = at('pick')
    void ctl.play(r, 'phone')
    key('2')
    const me = root.querySelector('.bubble.me')
    expect(me?.textContent).toContain('どうも。')
    expect(root.querySelector('.feedback')?.textContent).toContain('少しカジュアルです。')
  })

  it('style: document renders in a document block', () => {
    const { ctl } = setup()
    void ctl.play(at('two', phone), 'dialogue')
    const doc = root.querySelector('.doc') as HTMLElement
    expect(doc).not.toBeNull()
    expect(doc.textContent).toContain('会議')
  })

  it('🔊 calls speak with ja-JP only when tts is on', () => {
    const spoken: { text: string; lang: string }[] = []
    class U { lang = ''; constructor(public text: string) {} }
    vi.stubGlobal('SpeechSynthesisUtterance', U)
    vi.stubGlobal('speechSynthesis', { cancel: () => {}, speak: (u: U) => spoken.push({ text: u.text, lang: u.lang }) })
    try {
      setup().ctl.play(at('greet'), 'dialogue')
      expect(root.querySelector('button.tts')).toBeNull()
      document.body.replaceChildren()
      const { ctl } = setup({}, { tts: true })
      void ctl.play(at('greet'), 'dialogue')
      ;(root.querySelector('button.tts') as HTMLButtonElement).click()
      expect(spoken).toEqual([{ text: 'いらっしゃいませ。', lang: 'ja-JP' }])
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('speak no-ops without speechSynthesis', () => {
    expect(() => speak('こんにちは')).not.toThrow()
  })

  it('tapping a word opens one popup at a time, Esc closes it', () => {
    const { ctl, deps } = setup()
    void ctl.play(at('greet'), 'dialogue')
    const word = root.querySelector('.line-text .word') as HTMLElement
    word.click()
    word.click()
    expect(document.querySelectorAll('.word-popup')).toHaveLength(1)
    expect(deps.onTapWord).toHaveBeenCalledWith(expect.objectContaining({ content: true }), expect.objectContaining({ raw: 'いらっしゃいませ。' }), 'Welcome.')
    key('Escape')
    expect(document.querySelectorAll('.word-popup')).toHaveLength(0)
  })

  describe('words inside choice options', () => {
    const start = () => {
      const { ctl, deps } = setup()
      const r = at('pick')
      void ctl.play(r, 'dialogue')
      const opt = root.querySelector('.options .option') as HTMLElement
      const word = opt.querySelector('.word') as HTMLElement
      return { r, deps, opt, word }
    }

    it('options are role=button containers, not <button>, with no button nesting', () => {
      const { opt, word } = start()
      expect(opt.tagName).not.toBe('BUTTON')
      expect(opt.getAttribute('role')).toBe('button')
      expect(opt.tabIndex).toBe(0)
      expect(word).not.toBeNull()
      expect(root.querySelector('button button')).toBeNull()
    })

    it('clicking a word opens the popup and does not choose', () => {
      const { r, deps, word } = start()
      word.click()
      expect(document.querySelectorAll('.word-popup')).toHaveLength(1)
      expect(deps.onTapWord).toHaveBeenCalledTimes(1)
      expect(r.view().kind).toBe('choice')
    })

    it('clicking the number badge chooses', () => {
      const { r, opt } = start()
      ;(opt.querySelector('.option-num') as HTMLElement).click()
      expect(r.view().kind).not.toBe('choice')
    })

    it('clicking the row itself chooses', () => {
      const { r, opt } = start()
      opt.click()
      expect(r.view().kind).not.toBe('choice')
    })

    it('number key still chooses', () => {
      const { r } = start()
      key('1')
      expect(r.view().kind).not.toBe('choice')
    })

    it('Enter and Space on the focused option choose', () => {
      for (const k of ['Enter', ' ']) {
        document.body.replaceChildren()
        const { r, opt } = start()
        key(k, {}, opt)
        expect(r.view().kind, k).not.toBe('choice')
      }
    })

    it('Enter on a focused word opens the popup, not the choice', () => {
      const { r, word } = start()
      key('Enter', {}, word)
      expect(document.querySelectorAll('.word-popup')).toHaveLength(1)
      expect(r.view().kind).toBe('choice')
    })

    it('Esc closes the popup without choosing', () => {
      const { r, word } = start()
      word.click()
      key('Escape')
      expect(document.querySelectorAll('.word-popup')).toHaveLength(0)
      expect(r.view().kind).toBe('choice')
    })
  })

  it('play resolves on end and removes root children', async () => {
    const { ctl } = setup()
    const r = at('bad')
    const done = ctl.play(r, 'dialogue')
    expect(root.children.length).toBeGreaterThan(0)
    key('Enter')
    await done
    expect(root.children).toHaveLength(0)
    expect(r.view().kind).toBe('end')
  })

  it('end removes the keydown listener; a second play handles each key once', async () => {
    const add = vi.spyOn(document, 'addEventListener')
    const remove = vi.spyOn(document, 'removeEventListener')
    try {
      const { ctl } = setup()
      const done = ctl.play(at('bad'), 'dialogue')
      const handler = add.mock.calls.find((c) => c[0] === 'keydown')![1]
      key('Enter')
      await done
      expect(remove).toHaveBeenCalledWith('keydown', handler)
      const r2 = at('one', phone)
      void ctl.play(r2, 'dialogue')
      key('Enter')
      expect(r2.view()).toMatchObject({ kind: 'line', nodeId: 'two' })
    } finally {
      add.mockRestore()
      remove.mockRestore()
    }
  })
})

describe('grammar notes from word popups (I3)', () => {
  const tok = { surface: '水', reading: 'みず', base: '水', pos: '名詞', posDetail: '一般', content: true, ruby: [{ text: '水', rt: 'みず' }], dictId: 'd1' }
  const grammar: DialogueDeps['grammar'] = {
    'g-test': {
      id: 'g-test', title: 'テストの文法', pattern: 'never-in-the-text', ja: '説明です。', en: 'An explanation.',
      examples: [{ ja: '水。', en: 'Water.' }], exampleTexts: [{ raw: '水。', tokens: [tok] }],
    },
  }
  const withGrammar = () => {
    const greet = quest.nodes.greet!
    if (greet.type !== 'line') throw new Error('greet is not a line')
    return { ...quest, nodes: { ...quest.nodes, greet: { ...greet, teachIds: [...greet.teachIds, 'grammar:g-test', 'grammar:g-missing'] } } }
  }
  const dict = { d1: { id: 'd1', kanji: ['水'], kana: ['みず'], senses: [{ pos: ['n'], gloss: ['water'] }], kanjiInfo: [] } }

  it('links the node’s grammar teach ids (not a pattern match) and opens the note; Esc closes it and focus returns', () => {
    const { ctl, deps } = setup({ grammar, dict })
    const r = at('greet', withGrammar())
    void ctl.play(r, 'dialogue')
    const word = root.querySelector('.line-text .word') as HTMLElement
    word.click()
    const links = [...document.querySelectorAll<HTMLButtonElement>('.word-popup .wp-grammar')]
    expect(links.map((b) => b.textContent)).toEqual(['テストの文法'])
    links[0]!.click()
    expect(document.querySelector('.word-popup')).toBeNull()
    const note = document.querySelector('.grammar-note')!
    expect(note.getAttribute('role')).toBe('dialog')
    expect(note.textContent).toContain('説明です。')
    expect(note.textContent).toContain('An explanation.')
    expect(note.textContent).toContain('Water.')
    expect(document.activeElement?.textContent).toBe('とじる')
    // Example words are tappable (grammar-dict entries) and Esc closes that popup first.
    ;(note.querySelector('.gn-ex-ja .word') as HTMLElement).click()
    expect(document.querySelector('.word-popup')?.textContent).toContain('water')
    expect(deps.onTapWord).toHaveBeenLastCalledWith(expect.objectContaining({ base: '水' }), expect.objectContaining({ raw: '水。' }), 'Water.')
    key('Escape')
    expect(document.querySelector('.word-popup')).toBeNull()
    expect(document.querySelector('.grammar-note')).not.toBeNull()
    key('Enter', {}, document.activeElement!) // modal: Enter on the close button does not advance the dialogue
    expect(r.view()).toMatchObject({ nodeId: 'greet' })
    key('Escape')
    expect(document.querySelector('.grammar-note')).toBeNull()
    expect(document.activeElement).toBe(word)
  })

  it('a node without grammar teach ids shows no grammar links', () => {
    const { ctl } = setup({ grammar, dict })
    void ctl.play(at('greet'), 'dialogue')
    ;(root.querySelector('.line-text .word') as HTMLElement).click()
    expect(document.querySelectorAll('.word-popup .wp-grammar')).toHaveLength(0)
  })

  it('word tokens are keyboard reachable: Enter opens the popup instead of advancing (M7)', () => {
    const { ctl } = setup()
    const r = at('greet')
    void ctl.play(r, 'dialogue')
    const word = root.querySelector('.line-text .word') as HTMLElement
    expect(word.tabIndex).toBe(0)
    expect(word.getAttribute('role')).toBe('button')
    word.focus()
    key('Enter', {}, word)
    expect(document.querySelectorAll('.word-popup')).toHaveLength(1)
    expect(r.view()).toMatchObject({ nodeId: 'greet' })
  })
})

describe('body map keyboard (M7)', () => {
  it('regions are focusable and Enter on one submits it', async () => {
    const submitted: string[] = []
    const { ctl } = setup()
    const r = at('where')
    const orig = r.submitPoint.bind(r)
    r.submitPoint = (region: string) => (submitted.push(region), orig(region))
    void ctl.play(r, 'dialogue')
    await vi.waitFor(() => expect(root.querySelector('[data-region="knee-r"]')).not.toBeNull())
    const knee = root.querySelector('[data-region="knee-r"]') as SVGElement
    expect(knee.getAttribute('tabindex')).toBe('0')
    key('Enter', {}, knee)
    expect(submitted).toEqual(['knee-r'])
  })
})
