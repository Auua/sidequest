import { describe, expect, it } from 'vitest'
import { buildRequest, DEFAULT_MODEL, describeError, isRetryable, parseEnv, parseFindings, reviewConfig, updateReviewFile } from '../../scripts/lib/ai-review'

describe('ai-review: env', () => {
  it('parses KEY=value lines, comments, quotes and export', () => {
    const env = parseEnv('# comment\nGEMINI_API_KEY=abc123\n\nexport GEMINI_MODEL="gemini-x"\nOTHER = \'q v\'\nTRAIL=val # note\nnot a line\r\n')
    expect(env).toEqual({ GEMINI_API_KEY: 'abc123', GEMINI_MODEL: 'gemini-x', OTHER: 'q v', TRAIL: 'val' })
  })

  it('defaults the model, lets the process env win, and requires a key', () => {
    expect(reviewConfig({ GEMINI_API_KEY: 'k' })).toEqual({ apiKey: 'k', model: DEFAULT_MODEL })
    expect(reviewConfig({ GEMINI_API_KEY: 'k', GEMINI_MODEL: 'm1' }, { GEMINI_MODEL: 'm2' })).toEqual({ apiKey: 'k', model: 'm2' })
    expect(() => reviewConfig({}, {})).toThrow(/GEMINI_API_KEY/)
  })
})

describe('ai-review: request', () => {
  it('sends REVIEWING.md as the system instruction and the quest table as the prompt, asking for JSON', () => {
    const r = buildRequest('gemini-flash-latest', '# Reviewer prompt', '| node | ... |\n')
    expect(r.model).toBe('gemini-flash-latest')
    expect(r.config.systemInstruction).toBe('# Reviewer prompt')
    expect(r.config.responseMimeType).toBe('application/json')
    expect(r.contents.startsWith('| node | ... |')).toBe(true)
    expect(r.contents).toMatch(/JSON array only/)
  })
})

describe('ai-review: findings', () => {
  it('parses a JSON array, also inside a code fence', () => {
    const f = [{ node: 'greet', problem: 'p', fix: 'f' }]
    expect(parseFindings(JSON.stringify(f))).toEqual(f)
    expect(parseFindings('```json\n' + JSON.stringify(f) + '\n```')).toEqual(f)
    expect(parseFindings('[]')).toEqual([])
  })

  it('rejects non-arrays and malformed findings', () => {
    expect(() => parseFindings('{"node":"x"}')).toThrow(/array/)
    expect(() => parseFindings('[{"node":"x","problem":1,"fix":"y"}]')).toThrow(/finding 0/)
    expect(() => parseFindings('not json')).toThrow()
  })

  it('first run: creates the file with a dated run table (pipes and newlines escaped) and a Decisions stub', () => {
    const md = updateReviewFile(undefined, 'day1-morning', 'gemini-flash-latest', '2026-11-29', [{ node: 'a|b', problem: 'line1\nline2', fix: 'x' }])
    expect(md).toContain('# AI cross-check: day1-morning')
    expect(md).toContain('## Gemini run 2026-11-29 (gemini-flash-latest)')
    expect(md).toContain('| 1 | a\\|b | line1<br>line2 | x |')
    expect(md.indexOf('## Gemini run')).toBeLessThan(md.indexOf('## Decisions'))
    expect(updateReviewFile(undefined, 'q', 'm', 'd', [])).toContain('(no findings)')
  })

  it('later runs are inserted before Decisions; earlier runs and decisions are kept', () => {
    const first = updateReviewFile(undefined, 'q', 'm1', '2026-11-29', [{ node: 'n1', problem: 'p1', fix: 'f1' }])
    const decided = first.replace('(to be filled in by the author)', '| 1 | applied | ok |')
    const second = updateReviewFile(decided, 'q', 'm2', '2026-11-30', [{ node: 'n2', problem: 'p2', fix: 'f2' }])
    expect(second).toContain('## Gemini run 2026-11-29 (m1)')
    expect(second).toContain('| 1 | n1 | p1 | f1 |')
    expect(second).toContain('| 1 | applied | ok |')
    const i1 = second.indexOf('## Gemini run 2026-11-29'), i2 = second.indexOf('## Gemini run 2026-11-30'), id = second.indexOf('## Decisions')
    expect(i1).toBeLessThan(i2)
    expect(i2).toBeLessThan(id)
    expect(second.match(/^## Decisions/gm)).toHaveLength(1)
  })

  it('a file without a Decisions heading gets the run appended plus a stub', () => {
    const md = updateReviewFile('# old notes\n', 'q', 'm', 'd', [])
    expect(md.startsWith('# old notes')).toBe(true)
    expect(md).toMatch(/## Gemini run d \(m\)[\s\S]*## Decisions/)
  })
})

describe('ai-review: errors', () => {
  it('explains quota, auth and network errors without leaking details', () => {
    expect(describeError({ status: 429, message: 'RESOURCE_EXHAUSTED' })).toMatch(/quota/)
    expect(describeError({ status: 403, message: 'denied' })).toMatch(/API key/)
    expect(describeError(Object.assign(new TypeError('fetch failed'), { cause: { code: 'ENOTFOUND' } }))).toMatch(/Network error.*ENOTFOUND/)
    expect(isRetryable({ status: 429 })).toBe(true)
    expect(isRetryable({ status: 400 })).toBe(false)
    expect(isRetryable(new TypeError('fetch failed'))).toBe(true)
  })
})
