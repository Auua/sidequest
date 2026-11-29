import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/ui/styles.css', 'utf8')
/** Declarations of the first rule whose selector list is exactly `sel`. */
const rule = (sel: string): string => {
  const m = new RegExp(`(^|\\n)${sel.replace(/[.]/g, '\\.')}\\s*\\{([^}]*)\\}`).exec(css)
  if (!m) throw new Error(`no rule for ${sel}`)
  return m[2]!
}

describe('dialogue layout CSS (jsdom cannot lay out; guard the real-browser fixes)', () => {
  it('body map is shown large: no 22vh cap, wrapper positioned fixed above the dialogue box', () => {
    expect(css).not.toMatch(/\.body-map[^{]*\{[^}]*max-height:\s*22vh/)
    expect(rule('.body-wrap')).toMatch(/position:\s*fixed/)
    expect(rule('.body-map')).toMatch(/height:\s*52vh/)
  })
  it('dialogue text is large enough for Japanese with furigana', () => {
    expect(rule('.line-text')).toMatch(/font-size:\s*1\.7rem/)
    expect(rule('.dialogue-box')).toMatch(/height:\s*36vh/)
    expect(rule('.answer')).toMatch(/font-size:\s*1\.6rem/)
  })
})
