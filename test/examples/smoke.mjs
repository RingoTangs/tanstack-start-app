import assert from 'node:assert/strict'

export async function checkExamples({ request, check }) {
  await Promise.all([
    check('/query', 200, 'Hello from the server'),
    check('/pending', 200, 'Ready'),
    stream(request),
  ])
}

async function stream(request) {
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
