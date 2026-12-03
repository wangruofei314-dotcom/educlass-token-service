// 课堂 token 服务（Netlify Functions v1 版）
// 凭课堂码签发 LiveKit 接入凭证，密钥只放在 Netlify 环境变量里
const { createHmac, randomUUID } = require('node:crypto')

const LIVEKIT_URL = process.env.LIVEKIT_URL || 'ws://localhost:7880'
const API_KEY = process.env.LIVEKIT_API_KEY || 'devkey'
const API_SECRET = process.env.LIVEKIT_API_SECRET || 'secret'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
  'cache-control': 'no-store'
}

function b64url(input) {
  return Buffer.from(input).toString('base64url')
}

// 手动签 HS256 JWT，避免在 Functions 里装依赖
function signJwt(payload) {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = b64url(JSON.stringify(payload))
  const data = `${header}.${body}`
  const sig = createHmac('sha256', API_SECRET).update(data).digest('base64url')
  return `${data}.${sig}`
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' }

  const params = event.queryStringParameters || {}
  const room = (params.room || '').trim()
  const role = params.role === 'student' ? 'student' : 'teacher'

  if (!/^\d{4,8}$/.test(room)) {
    return {
      statusCode: 400,
      headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ error: 'invalid room' })
    }
  }

  const identity = `${role}-${randomUUID().slice(0, 4)}`
  const now = Math.floor(Date.now() / 1000)
  const token = signJwt({
    iss: API_KEY,
    sub: identity,
    name: role,
    nbf: now - 10,
    exp: now + 6 * 3600,
    jti: identity,
    video: { roomJoin: true, room, canPublish: true, canSubscribe: true }
  })

  return {
    statusCode: 200,
    headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ url: LIVEKIT_URL, token })
  }
}
