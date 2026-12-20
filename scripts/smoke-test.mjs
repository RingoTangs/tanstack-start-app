import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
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
  assert.ok((await response.text()).includes(content), path)
}
async function stream() {
  const response = await request('/streaming')
  assert.equal(response.status, 200)
  let html = ''
  let shell = false
  for await (const part of response.body.pipeThrough(new TextDecoderStream())) {
    html += part
    if (html.includes('Loading overview') && !html.includes('1,284'))
      shell = true
  }
  assert.ok(shell, 'Expected placeholders before overview')
  assert.ok(
    html.includes('1,284') &&
      html.indexOf('Order #1024 completed') > html.indexOf('1,284'),
    'Expected overview before activity',
  )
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
  await Promise.all([
    check('/', 200, 'Welcome to TanStack Start'),
    check('/query', 200, 'Hello from the server'),
    check('/pending', 200, 'Ready'),
    check('/missing-page', 404, 'Page Not Found'),
    stream(),
  ])
} finally {
  server.kill()
  const timer = setTimeout(() => server.kill('SIGKILL'), 6000)
  await exited
  clearTimeout(timer)
}
