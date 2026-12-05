// npm run content: compile content/ → public/content/. Exits 1 on any error.
import { buildContent, loadVaultForBuild, report } from './lib/pipeline'
import { writeContent } from './lib/write-content'

const OUT = 'public/content'

const build = await buildContent(undefined, undefined, loadVaultForBuild())
if (report(build.issues)) process.exit(1)

writeContent(build, OUT)
console.log(
  `wrote ${build.quests.length} quest(s), ${build.news.length} news item(s), ${build.days.length} day(s), ${Object.keys(build.grammar).length} grammar note(s) to ${OUT}/`,
)
