// Pure parts of `npm run ai-review` (no network, no fs): env parsing, request assembly, findings → markdown.

export type Finding = { node: string; problem: string; fix: string }

export const DEFAULT_MODEL = 'gemini-flash-latest'

/** Minimal .env parser: KEY=value lines, `#` comments, optional surrounding quotes. */
export function parseEnv(text: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const m = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line)
    if (!m) continue
    let v = m[2]!.trim()
    const q = v[0]
    if ((q === '"' || q === "'") && v.endsWith(q) && v.length >= 2) v = v.slice(1, -1)
    else v = v.replace(/\s+#.*$/, '')
    out[m[1]!] = v
  }
  return out
}

export type ReviewConfig = { apiKey: string; model: string }

/** Reads GEMINI_API_KEY / GEMINI_MODEL, letting the process environment win over the file. */
export function reviewConfig(file: Record<string, string>, env: Record<string, string | undefined> = {}): ReviewConfig {
  const apiKey = env.GEMINI_API_KEY || file.GEMINI_API_KEY || ''
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set (put it in .env.local; see docs/ai-gemini.md)')
  return { apiKey, model: env.GEMINI_MODEL || file.GEMINI_MODEL || DEFAULT_MODEL }
}

export const FINDINGS_SCHEMA = {
  type: 'array',
  items: {
    type: 'object',
    properties: { node: { type: 'string' }, problem: { type: 'string' }, fix: { type: 'string' } },
    required: ['node', 'problem', 'fix'],
  },
} as const

export type ReviewRequest = { model: string; contents: string; config: { systemInstruction: string; responseMimeType: 'application/json'; responseJsonSchema: unknown } }

export function buildRequest(model: string, reviewingMd: string, questMd: string): ReviewRequest {
  return {
    model,
    contents: `${questMd.trim()}\n\nReview the quest above as instructed. Answer with the JSON array only.`,
    config: { systemInstruction: reviewingMd, responseMimeType: 'application/json', responseJsonSchema: FINDINGS_SCHEMA },
  }
}

/** Parses the model's reply; tolerates a ```json fence. Throws on anything that isn't a findings array. */
export function parseFindings(text: string): Finding[] {
  const body = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  const data: unknown = JSON.parse(body)
  if (!Array.isArray(data)) throw new Error('expected a JSON array of findings')
  return data.map((f, i) => {
    const o = f as Record<string, unknown>
    if (typeof o !== 'object' || o === null || typeof o.node !== 'string' || typeof o.problem !== 'string' || typeof o.fix !== 'string') {
      throw new Error(`finding ${i} is not {node, problem, fix}`)
    }
    return { node: o.node, problem: o.problem, fix: o.fix }
  })
}

const cell = (s: string): string => s.replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>')

/** One run's section: `## Gemini run <date> (<model>)` with a numbered findings table. */
export function runSection(model: string, date: string, findings: Finding[]): string {
  const lines = [`## Gemini run ${date} (${model})`, '']
  if (findings.length === 0) lines.push('(no findings)')
  else {
    lines.push('| # | node | problem | suggested fix |', '| --- | --- | --- | --- |')
    findings.forEach((f, i) => lines.push(`| ${i + 1} | ${cell(f.node)} | ${cell(f.problem)} | ${cell(f.fix)} |`))
  }
  return lines.join('\n') + '\n'
}

const DECISIONS = '## Decisions'

/**
 * The new content of content/reviews/<id>.md. A first run creates the file; later runs insert their section just
 * before `## Decisions`, so earlier runs and every decision already written are kept.
 */
export function updateReviewFile(existing: string | undefined, questId: string, model: string, date: string, findings: Finding[]): string {
  const run = runSection(model, date, findings)
  const stub = `${DECISIONS}\n\n(to be filled in by the author)\n`
  if (existing === undefined || existing.trim() === '') {
    return [
      `# AI cross-check: ${questId}`,
      '',
      `prompt: content/REVIEWING.md · input: review/${questId}.md · one section per Gemini run (newest last)`,
      '',
      'Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).',
      '',
      run,
      stub,
    ].join('\n')
  }
  const at = existing.search(/^## Decisions\s*$/m)
  if (at < 0) return `${existing.trimEnd()}\n\n${run}\n${stub}`
  return `${existing.slice(0, at).trimEnd()}\n\n${run}\n${existing.slice(at)}`
}

/** A short, key-free explanation of an SDK / network error. */
export function describeError(e: unknown): string {
  const err = e as { status?: number; message?: string; code?: string; cause?: { code?: string } }
  const status = typeof err?.status === 'number' ? err.status : undefined
  const msg = String(err?.message ?? e)
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(msg)) return 'Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.'
  if (status === 401 || status === 403 || /API key/i.test(msg)) return `Gemini rejected the API key (${status ?? 'auth'}). Check GEMINI_API_KEY in .env.local.`
  if (status !== undefined && status >= 500) return `Gemini server error (${status}). Try again later.`
  const code = err?.code ?? err?.cause?.code
  if (code || /fetch failed|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|network/i.test(msg)) return `Network error reaching Gemini${code ? ` (${code})` : ''}. Check your connection.`
  return `Gemini request failed${status ? ` (${status})` : ''}: ${msg.slice(0, 300)}`
}

/** Errors worth one more try (rate limit / server / network), not bad keys or bad requests. */
export function isRetryable(e: unknown): boolean {
  const status = (e as { status?: number })?.status
  if (typeof status === 'number') return status === 429 || status >= 500
  return true
}
