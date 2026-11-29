// npm run ai-review <questId>: Gemini cross-check of review/<id>.md with content/REVIEWING.md as the system prompt.
// Adds a dated run section to content/reviews/<id>.md, keeping earlier runs and the Decisions section. The API key comes from .env.local (or the environment) and is never printed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { GoogleGenAI } from '@google/genai'
import { buildRequest, describeError, isRetryable, parseEnv, parseFindings, reviewConfig, updateReviewFile } from './lib/ai-review'

const TRIES = 2

function fail(msg: string): never {
  console.error(`ai-review: ${msg}`)
  process.exit(1)
}

const questId = process.argv[2]
if (!questId) fail('usage: npm run ai-review <questId>')
const questMdPath = join('review', `${questId}.md`)
if (!existsSync(questMdPath)) fail(`${questMdPath} not found; run npm run export-review ${questId} first`)

let config
try {
  config = reviewConfig(existsSync('.env.local') ? parseEnv(readFileSync('.env.local', 'utf8')) : {}, process.env)
} catch (e) {
  fail((e as Error).message)
}

const req = buildRequest(config.model, readFileSync(join('content', 'REVIEWING.md'), 'utf8'), readFileSync(questMdPath, 'utf8'))
// v1beta: the -latest aliases (gemini-flash-latest) are only served there.
const ai = new GoogleGenAI({ apiKey: config.apiKey, apiVersion: 'v1beta' })

let text: string | undefined
for (let attempt = 1; attempt <= TRIES && text === undefined; attempt++) {
  try {
    console.log(`asking ${config.model} (try ${attempt}/${TRIES})…`)
    const res = await ai.models.generateContent(req)
    text = res.text ?? ''
  } catch (e) {
    console.error(`ai-review: ${describeError(e)}`)
    if (attempt === TRIES || !isRetryable(e)) process.exit(1)
    await new Promise((r) => setTimeout(r, 5000))
  }
}

let findings
try {
  findings = parseFindings(text ?? '')
} catch (e) {
  fail(`could not parse the model's reply as findings: ${(e as Error).message}`)
}

mkdirSync(join('content', 'reviews'), { recursive: true })
const out = join('content', 'reviews', `${questId}.md`)
const existing = existsSync(out) ? readFileSync(out, 'utf8') : undefined
writeFileSync(out, updateReviewFile(existing, questId, config.model, new Date().toISOString().slice(0, 10), findings))
console.log(`wrote ${out} (${findings.length} finding(s))`)
