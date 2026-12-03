// 客户端崩溃/错误上报：落日志 + 可选转发 Webhook
const { appendFile, mkdir } = require('node:fs/promises')
const { join } = require('node:path')

const ERROR_WEBHOOK = process.env.ERROR_WEBHOOK || ''

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type',
  'access-control-allow-methods': 'GET,POST,OPTIONS'
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: CORS, body: 'method not allowed' }
  }

  let payload = {}
  try {
    payload = JSON.parse(event.body || '{}')
  } catch {
    return { statusCode: 400, headers: CORS, body: 'invalid body' }
  }

  const record = {
    ts: new Date().toISOString(),
    app: String(payload.app || ''),
    version: String(payload.version || ''),
    role: String(payload.role || ''),
    platform: String(payload.platform || ''),
    kind: String(payload.kind || 'error'),
    message: String(payload.message || '').slice(0, 2000),
    stack: String(payload.stack || '').slice(0, 4000)
  }

  try {
    await mkdir('/tmp/errors', { recursive: true })
    await appendFile(join('/tmp/errors', `${record.ts.slice(0, 10)}.jsonl`), JSON.stringify(record) + '\n')
  } catch {
    // ignore
  }
  console.error('[report]', JSON.stringify(record))

  if (ERROR_WEBHOOK) {
    try {
      await fetch(ERROR_WEBHOOK, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          msg_type: 'text',
          content: { text: `[${record.role}] ${record.kind}: ${record.message}` }
        })
      })
    } catch {
      // ignore
    }
  }

  return { statusCode: 204, headers: CORS, body: '' }
}
