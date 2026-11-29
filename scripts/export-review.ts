// npm run export-review [questId]: write review/<id>.md (one section per profile) for human / AI review.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { exportReviewMarkdown } from '../src/content/review'
import { buildContent, formatIssues } from './lib/pipeline'

const wanted = process.argv[2]
const build = await buildContent()
const quests = build.quests.filter((q) => wanted === undefined || q.src.id === wanted)
if (wanted !== undefined && quests.length === 0) {
  console.error(`unknown quest "${wanted}"`)
  process.exit(1)
}
mkdirSync('review', { recursive: true })
for (const q of quests) {
  const issues = build.issues.filter((i) => i.questId === q.src.id)
  const md = [
    `# Review: ${q.src.title} (${q.src.id})`,
    '',
    `source file: ${q.file}`,
    '',
    ...(issues.length > 0 ? ['### Validator issues', '', ...formatIssues(issues).map((l) => `- ${l}`), ''] : []),
    ...[...q.byProfile.values()].map((r) => exportReviewMarkdown(r.quest)),
  ].join('\n')
  const out = join('review', `${q.src.id}.md`)
  writeFileSync(out, md)
  console.log(`wrote ${out}`)
}
if (quests.length === 0) console.log('no quests to export')
