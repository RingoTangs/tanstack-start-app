import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { createServer } from 'node:net'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'

const host = '127.0.0.1'
const socket = createServer()
socket.listen(0, host)
await once(socket, 'listening')
const { port } = socket.address()
socket.close()
await once(socket, 'close')
const server = spawn(process.execPath, ['.output/server/index.mjs'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    NITRO_HOST: host,
    NITRO_PORT: String(port),
    HOST: host,
    PORT: String(port),
  },
})
const exited = once(server, 'exit')
const url = `http://${host}:${port}`
function request(path) {
  // Browser requests stream progressively. Bot responses can be buffered.
  return fetch(url + path, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36',
    },
    signal: AbortSignal.timeout(15000),
  })
}
async function check(path, status, content) {
  const response = await request(path)
  assert.equal(response.status, status, path)
  assert.match(response.headers.get('content-type') ?? '', /^text\/html/i)
  const html = await response.text()
  assert.match(html, /<html[\s>]/i)
  assert.match(html, /<body[\s>]/i)
  if (content) assert.ok(html.includes(content), path)
}
try {
  const deadline = Date.now() + 15000
  while (true) {
    assert.equal(server.exitCode, null)
    try {
      await (await request('/')).text()
      break
    } catch (error) {
      if (Date.now() > deadline) throw error
      await delay(100)
    }
  }
  await Promise.all([check('/', 200), check('/missing-page', 404)])
  const extra = new URL('../test/examples/smoke.mjs', import.meta.url)
  if (existsSync(extra)) {
    const { checkExamples } = await import(extra.href)
    await checkExamples({ request, check })
  }
} finally {
  server.kill()
  const timer = setTimeout(() => server.kill('SIGKILL'), 6000)
  await exited
  clearTimeout(timer)
}
