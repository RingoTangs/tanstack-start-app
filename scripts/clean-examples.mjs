import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { dirname, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const dryRun = process.argv.includes('--dry-run')
if (process.argv.slice(2).some((arg) => arg !== '--dry-run'))
  throw new Error('Usage: pnpm clean:examples [--dry-run]')

const home = 'src/routes/index.tsx'
const tree = 'src/routeTree.gen.ts'
const self = 'scripts/clean-examples.mjs'
const docs = ['README.md', 'README.zh-CN.md']
const section = /<!-- examples:start -->[\s\S]*?<!-- examples:end -->\n\n/g
// Fingerprints cover only files or sections that will be discarded.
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
    'f59c4fcaf8191801dc58b4f7505895db3c5b4081b8ad96f8437775de519f0714',
  'README.md':
    '4b8fd415a1bd8a1fbcf39bb3b9e50218d11b9195d2ee792f8a579476e8029862',
  'README.zh-CN.md':
    '48822460cf108e89d0b9a0736dfc77552eafbdd8d507c4b8c14e0169109d538e',
}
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
const original = new Map()
const conflicts = new Set()
for (const file of files) {
  try {
    if (!lstatSync(file).isFile() || realpathSync(file) !== resolve(file))
      throw new Error('Unsafe path')
    const data = readFileSync(file, 'utf8')
    original.set(file, data)
    if (file in fingerprints) {
      const text = data.replaceAll('\r\n', '\n')
      const discarded = docs.includes(file)
        ? (text.match(section) ?? []).join('')
        : text
      const digest = createHash('sha256').update(discarded).digest('hex')
      if (fingerprints[file] !== digest) conflicts.add(file)
    }
  } catch {
    conflicts.add(file)
  }
}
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
const pkg = JSON.parse(original.get('package.json'))
if (pkg.scripts['clean:examples'] !== 'node scripts/clean-examples.mjs')
  throw new Error('Unexpected cleanup command')
delete pkg.scripts['clean:examples']
console.log('Remove:', [...remove, self].join(', '))
console.log('Update:', [home, tree, ...docs, 'package.json'].join(', '))
if (!dryRun) {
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
