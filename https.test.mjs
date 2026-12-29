import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {randomBytes, randomUUID} from 'node:crypto'
import {EventEmitter} from 'node:events'
import {writeSync} from 'node:fs'
import https from 'node:https'
import {syncBuiltinESMExports} from 'node:module'
import {Socket} from 'node:net'
import {Readable} from 'node:stream'
import {fileURLToPath} from 'node:url'

const endpoint = 'https://api.skoria.fr/api/mcp'
const privateText = 'REPONSE_PRIVEE_DU_DOUBLE'
const payload = {method:'tools/call', name:'skoria_resume', arguments:{}}
const success = {content:[{type:'text', text:'{"service":"lmnp"}'}], isError:false}

// Ce processus isolé n'hérite d'aucun identifiant du poste. Le descripteur 3
// donne au test le nombre d'appels et leurs paramètres, sans le jeton.
if (process.argv[2] === '--mock') {
  const token = process.env.SKORIA_MCP_TOKEN
  const record = data => writeSync(3, JSON.stringify(data) + '\n')
  const block = () => {
    record({network:true})
    throw new Error('Réseau désactivé pendant le test')
  }
  Socket.prototype.connect = block
  globalThis.fetch = block
  let calls = 0
  https.request = (options, respond) => {
    if (++calls > 1) return block()
    const req = new EventEmitter()
    req.end = body => {
      record({
        method: options.method,
        hostname: options.hostname,
        path: options.path,
        port: Number(options.port ?? 443),
        verifiesCertificate: options.rejectUnauthorized !== false,
        origin: options.headers.Origin,
        authenticated: options.headers.Authorization === 'Bearer ' + token,
        type: options.headers['Content-Type'],
        correctLength: Number(options.headers['Content-Length']) === Buffer.byteLength(body),
        payload: JSON.parse(body)
      })
      const status = Number(process.env.MOCK_STATUS)
      const res = Readable.from([JSON.stringify(status === 200 ? success : {error: privateText})])
      res.statusCode = status
      res.headers = status === 302 ? {location:'https://example.invalid/' + privateText} : {}
      respond(res)
    }
    return req
  }
  syncBuiltinESMExports()
  await import('./skoria-mcp.mjs')
} else {
  function run(status, extra = {}) {
    const token = [randomUUID(), randomUUID(), randomBytes(32).toString('hex')].join('.')
    const messages = [
      {id:1, method:'initialize', params:{protocolVersion:'2025-11-25'}},
      {method:'notifications/initialized'},
      {id:2, method:payload.method, params:{name:payload.name, arguments:payload.arguments}}
    ]
    const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--mock'], {
      env:{SKORIA_MCP_TOKEN:token, SKORIA_MCP_URL:endpoint, MOCK_STATUS:String(status), ...extra},
      stdio:['pipe','pipe','pipe','pipe'], encoding:'utf8', timeout:4000,
      input:messages.map(m => JSON.stringify({jsonrpc:'2.0', ...m}) + '\n').join('')
    })
    assert.ifError(child.error)
    const output = child.stdout + child.stderr
    assert.ok(!output.includes(token) && !output.includes(privateText), 'Fuite sur stdout ou stderr')
    const lines = s => s.trim().split('\n').filter(Boolean).map(JSON.parse)
    return {code:child.status, replies:lines(child.stdout), requests:lines(child.output[3])}
  }

  for (const [status, error] of [[200, null], [302, -32603], [401, -32001]]) {
    test('HTTPS ' + status + ' · un seul appel autorisé, sans redirection ni fuite', () => {
      const {code, replies, requests} = run(status)
      assert.equal(code, 0)
      assert.deepEqual(requests, [{
        method:'POST', hostname:'api.skoria.fr', path:'/api/mcp', port:443,
        verifiesCertificate:true, origin:'https://api.skoria.fr', authenticated:true,
        type:'application/json', correctLength:true, payload
      }])
      assert.deepEqual(replies.map(reply => reply.id), [1, 2])
      if (error) assert.equal(replies[1].error.code, error)
      else assert.deepEqual(replies[1].result, success)
    })
  }

  test('Refus des destinations et modes incompatibles avant tout appel', () => {
    const urls = [
      'http://api.skoria.fr/api/mcp',
      'https://api.skoria.fr.example.invalid/api/mcp',
      'https://api.skoria.fr/autre',
      endpoint + '?filtre=1',
      endpoint + '#fragment',
      'https://compte:secret@api.skoria.fr/api/mcp',
      'https://api.skoria.fr:8443/api/mcp'
    ]
    const cases = [
      ...urls.map(SKORIA_MCP_URL => ({SKORIA_MCP_URL})),
      {SKORIA_MCP_DEMO:'micro', SKORIA_MCP_TOKEN:''},
      {SKORIA_LOCAL_PORT:'3984'},
      {SKORIA_MCP_TOKEN:''}
    ]
    for (const values of cases) {
      const {code, requests, replies} = run(200, values)
      assert.deepEqual(requests, [], JSON.stringify(values))
      assert.deepEqual(replies, [], JSON.stringify(values))
      assert.equal(code, 1, JSON.stringify(values))
    }
  })
}
