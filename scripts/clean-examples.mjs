import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { dirname, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
function parseArguments(args) {
  if (!args.length) return 'clean'
  if (
    args.length === 1 &&
    ['--dry-run', '--update-fingerprints'].includes(args[0])
  )
    return args[0]
  throw new Error(
    'Usage: pnpm clean:examples [--dry-run | --update-fingerprints]',
  )
}

const home = 'src/routes/index.tsx'
const tree = 'src/routeTree.gen.ts'
const self = 'scripts/clean-examples.mjs'
const docs = ['README.md', 'README.zh-CN.md']
const section = /<!-- examples:start -->[\s\S]*?<!-- examples:end -->\n\n/g
// Fingerprints cover only files or sections that will be discarded.
// fingerprints:start
const fingerprints = {
  'src/routes/index.tsx':
    '8822ba5807c6c019065d61b9a66722dba4921dfd2f7c51ede745df9cc7535b5d',
  'src/routes/query.tsx':
    'ad27b796ceea216e514e008a606361cbbefca64a522c8f0d59420edf0081a1f6',
  'src/routes/pending.tsx':
    'e2a3785864058ff952c247bca4ca691bad8a3c6b7956339e5813e5406c67e34f',
  'src/routes/streaming.tsx':
    '387e57a70d8b98266a811673e96f31b2082c6cc3bf1427613ed2393cab73f744',
  'test/examples/routes.spec.tsx':
    '46c8c4a72aaf306551d07fb7d1454d8de0eb80771e25bf8e0001cf4628ee5de5',
  'test/examples/smoke.mjs':
    'ae354a7acbdbcaeba53c169793dc0ff8c546082dc87ad15cc1e5f3059ac3509a',
  '.github/workflows/clean-examples.yml':
    '414e6e0685b422fac36072239a91583f1a45cd92635307a51d4f7c62fb45fed9',
  'README.md':
    '999a82d4fb71056408fa3ef8d3a0e1320b5c8d5bbdb3960fe1ba4d7dca5e9e8d',
  'README.zh-CN.md':
    'c903119180b7dfe444898deae57c3ec15d5379d3ea6886519ef860df149e053f',
}
// fingerprints:end
const remove = Object.keys(fingerprints).filter(
  (file) => file !== home && !docs.includes(file),
)
const blank = `import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: HomePage })

function HomePage() {
  return (
    <main>
      <h1>Hello World</h1>
    </main>
  )
}
`
const files = [...Object.keys(fingerprints), tree, 'package.json', self]
function readTargetFiles() {
  const original = new Map()
  for (const file of files) {
    if (!lstatSync(file).isFile() || realpathSync(file) !== resolve(file))
      throw new Error(`Unsafe path: ${file}`)
    original.set(file, readFileSync(file, 'utf8'))
  }
  return original
}

function computeFingerprint(file, data) {
  let text = data.replaceAll('\r\n', '\n')
  if (docs.includes(file)) {
    const markers = text.match(/^<!-- examples:(?:start|end) -->$/gm) ?? []
    const blocks = text.match(section) ?? []
    // Each README contains setup instructions and a route guide.
    if (
      blocks.length !== 2 ||
      markers.join('') !==
        '<!-- examples:start --><!-- examples:end -->'.repeat(2)
    )
      throw new Error(`Invalid example markers in ${file}`)
    text = blocks.join('')
  }
  return createHash('sha256').update(text).digest('hex')
}

function updateFingerprints(source, digests, modified) {
  if (!modified.length) {
    console.log(`All ${digests.size} fingerprints are up to date.`)
    return
  }
  const block = /^\/\/ fingerprints:start$[\s\S]+?^\/\/ fingerprints:end$/gm
  if (source.match(block)?.length !== 1)
    throw new Error('Invalid fingerprint block')
  const remaining = new Set(modified)
  const updated = source.replace(block, (content) =>
    content.replace(/'([^']+)':\s*'([a-f0-9]{64})'/g, (entry, file, hash) => {
      if (!digests.has(file)) throw new Error(`Unknown fingerprint: ${file}`)
      remaining.delete(file)
      return entry.replace(hash, digests.get(file))
    }),
  )
  if (remaining.size)
    throw new Error(`Cannot update fingerprints: ${[...remaining].join(', ')}`)
  const temp = `${self}.${process.pid}.tmp`
  writeFileSync(temp, updated, { flag: 'wx' })
  try {
    renameSync(temp, self)
  } catch (error) {
    unlinkSync(temp)
    throw error
  }
  for (const file of modified) console.log('Updated', file)
  console.log(
    `${modified.length} updated, ${digests.size - modified.length} unchanged. Review the changes before committing.`,
  )
}

function validateCleanup(modified, dryRun) {
  const conflicts = new Set(modified)
  const git = spawnSync('git', ['rev-parse', '--show-toplevel'], {
    encoding: 'utf8',
  })
  if (git.status === 0 && resolve(git.stdout.trim()) === process.cwd()) {
    const status = spawnSync('git', ['status', '--porcelain', '--', ...files], {
      encoding: 'utf8',
    })
    if (status.status !== 0) throw new Error(status.stderr)
    if (status.stdout) {
      if (dryRun)
        console.warn('Commit or stash changes before cleanup:', status.stdout)
      else conflicts.add(status.stdout.trimEnd())
    }
  }
  if (conflicts.size)
    throw new Error(
      `Missing, modified or unsafe cleanup targets:\n${[...conflicts].join('\n')}`,
    )
}

function cleanExamples(original, dryRun) {
  const pkg = JSON.parse(original.get('package.json'))
  if (pkg.scripts['clean:examples'] !== 'node scripts/clean-examples.mjs')
    throw new Error('Unexpected cleanup command')
  delete pkg.scripts['clean:examples']
  console.log('Remove:', [...remove, self].join(', '))
  console.log('Update:', [home, tree, ...docs, 'package.json'].join(', '))
  if (dryRun) return

  const changed = new Set()
  function update(file, content) {
    changed.add(file)
    if (content === undefined) unlinkSync(file)
    else writeFileSync(file, content)
  }
  try {
    for (const file of remove) update(file)
    if (!readdirSync('test/examples').length) rmdirSync('test/examples')
    update(home, blank)
    for (const file of docs)
      update(
        file,
        original.get(file).replaceAll('\r\n', '\n').replace(section, ''),
      )
    changed.add(tree)
    for (const task of ['build', 'check', 'test:smoke']) {
      const result = spawnSync(
        process.execPath,
        [process.env.npm_execpath, 'run', task],
        { stdio: 'inherit' },
      )
      if (result.status !== 0) throw new Error(`Failed: pnpm ${task}`)
    }
    update('package.json', `${JSON.stringify(pkg, null, 2)}\n`)
    update(self)
    console.log('Blank project ready. Run pnpm dev.')
  } catch (error) {
    for (const file of changed) {
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, original.get(file))
    }
    throw error
  }
}

const mode = parseArguments(process.argv.slice(2))
const original = readTargetFiles()
const digests = new Map(
  Object.keys(fingerprints).map((file) => [
    file,
    computeFingerprint(file, original.get(file)),
  ]),
)
const modified = [...digests.keys()].filter(
  (file) => digests.get(file) !== fingerprints[file],
)
if (mode === '--update-fingerprints') {
  updateFingerprints(original.get(self), digests, modified)
} else {
  const dryRun = mode === '--dry-run'
  validateCleanup(modified, dryRun)
  cleanExamples(original, dryRun)
}
