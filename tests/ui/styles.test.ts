import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/ui/styles.css', 'utf8')
/** Declarations of the first rule whose selector list is exactly `sel`. */
const rule = (sel: string): string => {
  const m = new RegExp(`(^|\\n)${sel.replace(/[.]/g, '\\.')}\\s*\\{([^}]*)\\}`).exec(css)
  if (!m) throw new Error(`no rule for ${sel}`)
  return m[2]!
}
/** Declarations of every rule whose comma-separated selector list contains `sel` (shared + own rules). */
const rules = (sel: string): string =>
  [...css.matchAll(/(?:^|\n)([^{}\n]+)\{([^}]*)\}/g)]
    .filter((m) => m[1]!.split(',').map((x) => x.trim()).includes(sel))
    .map((m) => m[2]!)
    .join(';')

describe('dialogue layout CSS (jsdom cannot lay out; guard the real-browser fixes)', () => {
  it('body map is shown large: no 22vh cap, wrapper positioned fixed above the dialogue box', () => {
    expect(css).not.toMatch(/\.body-map[^{]*\{[^}]*max-height:\s*22vh/)
    expect(rule('.body-wrap')).toMatch(/position:\s*fixed/)
    expect(rule('.body-map')).toMatch(/height:\s*48vh/)
  })
  it('dialogue box is tall enough and its text readable with furigana', () => {
    expect(rule('.line-text')).toMatch(/font-size:\s*1\.4rem/)
    expect(rule('.dialogue-box')).toMatch(/height:\s*42vh/)
    expect(rule('.answer')).toMatch(/font-size:\s*1\.4rem/)
  })
  it('choices in the dialogue box sit in two columns', () => {
    expect(rule('.dialogue-box .options')).toMatch(/grid-template-columns:\s*repeat\(2,/)
  })
})

describe('visual direction D tokens (soft pixel, high contrast)', () => {
  const root = () => rule(':root')
  it('news article is a dialogue-style card with readable text, notes a lighter card', () => {
    const card = rule('.news-article')
    expect(card).toMatch(/background:\s*var\(--paper\)/)
    expect(card).toMatch(/border:\s*5px solid var\(--frame\)/)
    expect(card).toMatch(/border-radius:\s*26px/)
    expect(card).toMatch(/box-shadow:\s*var\(--shadow\)/)
    expect(rule('.news-headline')).toMatch(/DotGothic16/)
    expect(rule('.news-sentence')).toMatch(/font-size:\s*1\.4rem/)
    expect(rule('.news-sentence')).toMatch(/line-height:\s*2\.15/)
    expect(rule('.news-notes')).toMatch(/background:\s*var\(--field\)/)
  })
  it('HUD is hidden while the news screen is open', () => {
    expect(css).toMatch(/body:has\(\.news-screen\) #hud\s*\{[^}]*visibility:\s*hidden/)
  })
  it('news screen is a centred container over a dimmed backdrop', () => {
    expect(rule('.news-screen')).toMatch(/max-width:\s*1100px/)
    expect(rule('.news-screen')).toMatch(/margin:\s*0 auto/)
    expect(rule('.news-screen')).toMatch(/0 0 0 100vmax rgba\(/)
  })
  it('news screen is two columns that stack under 900px', () => {
    expect(rule('.news-screen')).toMatch(/grid-template-columns:\s*2fr 1fr/)
    expect(css).toMatch(/@media \(max-width: 900px\)\s*\{\s*\.news-screen\s*\{[^}]*grid-template-columns:\s*1fr/)
  })
  it.each([
    ['ink', '#1d1a2e'],
    ['frame', '#2a2440'],
    ['furigana', '#4a4060'],
    ['paper', '#ffffff'],
    ['field', '#f4f1fa'],
    ['accent', '#ffd23f'],
    ['primary', '#0f5f56'],
    ['primary-light', '#d3f0eb'],
  ])(':root defines --%s: %s', (name, value) => {
    expect(root()).toMatch(new RegExp(`--${name}:\\s*${value};`, 'i'))
  })
  it(':root defines the hard offset shadows', () => {
    expect(root()).toMatch(/--shadow:\s*8px 8px 0 rgba\(42,\s*36,\s*64,\s*0\.45\)/)
    expect(root()).toMatch(/--shadow-sm:\s*4px 4px 0 rgba\(42,\s*36,\s*64,\s*0\.35\)/)
  })
  it('dialogue box is a white card with the frame border, 26px radius and offset shadow', () => {
    const d = rule('.dialogue-box')
    expect(d).toMatch(/background:\s*var\(--paper\)/)
    expect(d).toMatch(/border:\s*5px solid var\(--frame\)/)
    expect(d).toMatch(/border-radius:\s*26px/)
    expect(d).toMatch(/box-shadow:\s*var\(--shadow\)/)
    expect(d).toMatch(/font-family:\s*'Zen Maru Gothic'/)
  })
  it('no blurred shadows anywhere (box-shadow, text-shadow, drop-shadow blur radius is 0)', () => {
    const vals = [...css.matchAll(/(?:box-shadow|text-shadow):\s*([^;}]+)/g), ...css.matchAll(/drop-shadow\(([^)]*\)?)\)/g)].map((m) => m[1]!)
    expect(vals.length).toBeGreaterThan(0)
    for (const v of vals) {
      if (/^(none|var\()/.test(v.trim())) continue
      for (const shadow of v.split(/,(?![^(]*\))/)) {
        const lens = shadow.replace(/rgba?\([^)]*\)|#[0-9a-f]+|var\([^)]*\)|inset/gi, '').trim().split(/\s+/).filter(Boolean)
        // offset-x offset-y [blur [spread]]
        expect(lens[2] === undefined || /^0(px)?$/.test(lens[2]), `blurred shadow: ${shadow}`).toBe(true)
      }
    }
  })
  it('speaker name tag is a yellow DotGothic16 tab overlapping the top border', () => {
    const s = rule('.dialogue-box .speaker')
    expect(s).toMatch(/top:\s*-28px/)
    expect(s).toMatch(/background:\s*var\(--accent\)/)
    expect(s).toMatch(/border:\s*4px solid var\(--frame\)/)
    expect(s).toMatch(/font-family:\s*'DotGothic16'/)
  })
  it('speaker avatar is a 112px teal-light circle', () => {
    const a = rule('.avatar')
    expect(a).toMatch(/width:\s*112px/)
    expect(a).toMatch(/background:\s*var\(--primary-light\)/)
    expect(a).toMatch(/border-radius:\s*50%/)
    expect(a).toMatch(/font-weight:\s*900/)
  })
  it('furigana is bold in the furigana color', () => {
    const r = rule('.rt rt')
    expect(r).toMatch(/color:\s*var\(--furigana\)/)
    expect(r).toMatch(/font-weight:\s*700/)
  })
  it('primary buttons are teal pills with a hard frame shadow; focus ring is yellow', () => {
    const n = rules('.next')
    expect(n).toMatch(/background:\s*var\(--primary\)/)
    expect(n).toMatch(/border-radius:\s*999px/)
    expect(n).toMatch(/box-shadow:\s*3px 3px 0 var\(--frame\)/)
    expect(rule(':focus-visible')).toMatch(/outline:\s*3px solid var\(--accent\)/)
  })
  it('answer field is a pill on the field color', () => {
    const f = rule('.answer-field')
    expect(f).toMatch(/background:\s*var\(--field\)/)
    expect(f).toMatch(/border:\s*3px solid var\(--frame\)/)
    expect(f).toMatch(/border-radius:\s*999px/)
  })
  it.each(['.next', '.submit', '.hint', '.option', '.review-grades .option', '.hud-menu', '.ql-choice', ".ql-choice[aria-pressed='true']", '.ng-choice', '.wp-grammar', '.tts'])(
    '%s keeps the frame halo on :focus-visible (a later rule with its own box-shadow must not win)',
    (sel) => {
      const all = [...css.matchAll(/(?:^|\n)([^{}\n]+)\{([^}]*)\}/g)].map((m) => ({ sels: m[1]!.split(',').map((x) => x.trim()), body: m[2]!, at: m.index }))
      const focus = all.filter((r) => r.sels.includes(`${sel}:focus-visible`) && /box-shadow:[^;]*0 0 0 6px var\(--frame\)/.test(r.body) && /outline:\s*3px solid var\(--accent\)/.test(r.body))
      expect(focus.length, `no ${sel}:focus-visible halo rule`).toBeGreaterThan(0)
      const lastFocus = Math.max(...focus.map((r) => r.at))
      // Same-specificity rules for the control that set box-shadow must come before the focus rule.
      for (const r of all) if (r.sels.includes(sel) && /box-shadow/.test(r.body)) expect(r.at).toBeLessThan(lastFocus)
    },
  )
})
