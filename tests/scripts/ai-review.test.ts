import { describe, expect, it } from 'vitest'
import { buildRequest, DEFAULT_MODELS, describeError, interactionText, isLiteModel, isRetryable, parseEnv, parseFindings, reviewConfig, runChain, updateReviewFile } from '../../scripts/lib/ai-review'

describe('ai-review: env', () => {
  it('parses KEY=value lines, comments, quotes and export', () => {
    const env = parseEnv('# comment\nGEMINI_API_KEY=abc123\n\nexport GEMINI_MODEL="gemini-x"\nOTHER = \'q v\'\nTRAIL=val # note\nnot a line\r\n')
    expect(env).toEqual({ GEMINI_API_KEY: 'abc123', GEMINI_MODEL: 'gemini-x', OTHER: 'q v', TRAIL: 'val' })
  })

  it('defaults to the model chain, GEMINI_MODEL pins one model (process env wins), and requires a key', () => {
    expect(reviewConfig({ GEMINI_API_KEY: 'k' })).toEqual({ apiKey: 'k', models: ['gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'] })
    expect(DEFAULT_MODELS.at(-1)).toBe('gemini-3.5-flash-lite')
    expect(DEFAULT_MODELS.filter(isLiteModel)).toEqual(['gemini-3.5-flash-lite']) // M10: concrete lite model, no -latest alias
    expect(DEFAULT_MODELS.some((m) => m.includes('latest'))).toBe(false)
    expect(reviewConfig({ GEMINI_API_KEY: 'k', GEMINI_MODEL: 'm1' }, { GEMINI_MODEL: 'm2' })).toEqual({ apiKey: 'k', models: ['m2'] })
    expect(reviewConfig({ GEMINI_API_KEY: 'k', GEMINI_MODEL: 'm1' })).toEqual({ apiKey: 'k', models: ['m1'] })
    expect(() => reviewConfig({}, {})).toThrow(/GEMINI_API_KEY/)
  })
})

describe('ai-review: request', () => {
  it('builds an Interactions API body: REVIEWING.md as system_instruction, the quest table as input, JSON response_format', () => {
    const r = buildRequest('gemini-3.8-flash', '# Reviewer prompt', '| node | ... |\n')
    expect(r.model).toBe('gemini-3.8-flash')
    expect(r.system_instruction).toBe('# Reviewer prompt')
    expect(r.response_format).toMatchObject({ type: 'text', mime_type: 'application/json', schema: { type: 'array' } })
    expect(r.input.startsWith('| node | ... |')).toBe(true)
    expect(r.input).toMatch(/JSON array only/)
  })

  it('reads the reply text from output_text (SDK) or steps[model_output].content[text] (REST)', () => {
    expect(interactionText({ output_text: '[]' })).toBe('[]')
    const rest = { steps: [{ type: 'thought', content: [{ type: 'text', text: 'thinking' }] }, { type: 'model_output', content: [{ type: 'text', text: '[{"node":"a","problem":"p","fix":"f"}]' }] }] }
    expect(parseFindings(interactionText(rest))).toEqual([{ node: 'a', problem: 'p', fix: 'f' }])
    expect(interactionText({ outputs: [{ type: 'text', text: '[' }, { type: 'text', text: ']' }] })).toBe('[]')
    expect(() => interactionText({ steps: [] })).toThrow(/no text/)
  })
})

describe('ai-review: model chain (no network)', () => {
  const err = (status: number) => Object.assign(new Error(`status ${status}`), { status })
  const noSleep = { sleep: async () => {}, backoffMs: 1 }

  it('falls through 503 (with retries) and 404 to the next model, and reports which model answered', async () => {
    const calls: string[] = []
    const res = await runChain(['a', 'b', 'c-lite'], async (m) => {
      calls.push(m)
      if (m === 'a') throw err(503)
      if (m === 'b') throw err(404)
      return '[]'
    }, noSleep)
    expect(calls).toEqual(['a', 'a', 'b', 'c-lite']) // 503 retried once, 404 not retried
    expect(res.model).toBe('c-lite')
    expect(res.failed.map((f) => f.model)).toEqual(['a', 'b'])
    expect(res.failed[0]?.error).toMatch(/503/)
    expect(res.failed[1]?.error).toMatch(/404/)
  })

  it('backs off between tries on 503 and succeeds on the second try of the first model', async () => {
    const waits: number[] = []
    let n = 0
    const res = await runChain(['a', 'b'], async () => (n++ === 0 ? Promise.reject(err(503)) : '[]'), { sleep: async (ms) => void waits.push(ms), backoffMs: 100 })
    expect(res).toEqual({ model: 'a', text: '[]', failed: [] })
    expect(waits).toEqual([100])
  })

  it('a timeout moves on to the next model without a retry', async () => {
    const calls: string[] = []
    const timeout = Object.assign(new Error('Request timed out.'), { name: 'APIConnectionTimeoutError' })
    const res = await runChain(['a', 'b'], async (m) => (calls.push(m), m === 'a' ? Promise.reject(timeout) : '[]'), noSleep)
    expect(calls).toEqual(['a', 'b'])
    expect(res.failed).toEqual([{ model: 'a', error: 'request timed out.' }])
  })

  it('stops at once on an auth error, and fails when no model answers', async () => {
    const calls: string[] = []
    await expect(runChain(['a', 'b'], async (m) => (calls.push(m), Promise.reject(err(403))), noSleep)).rejects.toThrow(/API key/)
    expect(calls).toEqual(['a'])
    await expect(runChain(['a', 'b'], async () => Promise.reject(err(503)), noSleep)).rejects.toThrow(/no model answered \(a, b\)/)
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

describe('ai-review: run section', () => {
  it('names the model that answered, the models that failed, and flags a lite model as weaker', () => {
    const md = updateReviewFile(undefined, 'q', 'gemini-flash-lite-latest', '2026-11-29', [], [{ model: 'gemini-3.8-flash', error: 'Gemini server error (503). Try again later.' }])
    expect(md).toContain('## Gemini run 2026-11-29 (gemini-flash-lite-latest)')
    expect(md).toContain('after: gemini-3.8-flash (Gemini server error (503)')
    expect(md).toMatch(/Lite model.*weaker reviewer/)
    expect(updateReviewFile(undefined, 'q', 'gemini-3.8-flash', 'd', [])).not.toMatch(/Lite model|after:/)
    expect(isLiteModel('gemini-3.5-flash-lite')).toBe(true)
    expect(isLiteModel('gemini-3.5-flash')).toBe(false)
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

describe('describeError redacts keys (M12)', () => {
  const key = 'AIzaSyD' + 'x'.repeat(32)
  it('removes AIza… keys and key= parameters from echoed SDK text', () => {
    const msg = describeError({ status: 400, message: `bad request https://generativelanguage.googleapis.com/v1beta/x?key=${key}&alt=json; header ${key}` })
    expect(msg).not.toContain(key)
    expect(msg).not.toMatch(/AIza[0-9A-Za-z_-]{8,}/)
    expect(msg).toContain('key=[redacted]')
    expect(msg).toContain('alt=json')
  })
  it('redacts plain errors too', () => {
    expect(describeError(new Error(`oops api_key=${key}`))).not.toContain(key)
  })
})

describe('ai-review: output cap', () => {
  it('asks for at most 8192 output tokens', () => {
    expect(buildRequest('m', 'x', 'y').generation_config).toEqual({ max_output_tokens: 8192 })
  })
})
