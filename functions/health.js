const CORS = { 'access-control-allow-origin': '*', 'cache-control': 'no-store' }

exports.handler = async () => ({
  statusCode: 200,
  headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ ok: true })
})
