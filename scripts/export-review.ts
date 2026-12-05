// npm run export-review [questId]: write review/<id>.md (one section per distinct profile table) for human / AI review.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { exportNewsMarkdown, exportReviewMarkdownAll } from '../src/content/review'
import { isQuestId } from './lib/quest-id'
import { buildContent, formatIssues } from './lib/pipeline'

const wanted = process.argv[2]
if (wanted !== undefined && !isQuestId(wanted)) {
  console.error('usage: npm run export-review [questId]  (lowercase letters, digits and single dashes, e.g. day1-konbini or news-day4)')
  process.exit(1)
}
const build = await buildContent()
const quests = build.quests.filter((q) => wanted === undefined || q.src.id === wanted)
const news = build.news.filter((n) => wanted === undefined || n.result.news.id === wanted)
if (wanted !== undefined && quests.length === 0 && news.length === 0) {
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
    exportReviewMarkdownAll(
      [...q.byProfile.values()].map((r) => r.quest),
      Object.assign({}, ...[...q.byProfile.values()].map((r) => r.dict)),
    ),
  ].join('\n')
  const out = join('review', `${q.src.id}.md`)
  writeFileSync(out, md)
  console.log(`wrote ${out}`)
}
for (const n of news) {
  const issues = build.issues.filter((i) => i.questId === n.result.news.id)
  const md = [
    `# Review: news, day ${n.src.day} (${n.result.news.id})`,
    '',
    `source file: ${n.file}`,
    '',
    ...(issues.length > 0 ? ['### Validator issues', '', ...formatIssues(issues).map((l) => `- ${l}`), ''] : []),
    exportNewsMarkdown(n.result.news),
  ].join('\n')
  const out = join('review', `${n.result.news.id}.md`)
  writeFileSync(out, md)
  console.log(`wrote ${out}`)
}
if (quests.length === 0 && news.length === 0) console.log('no quests to export')
