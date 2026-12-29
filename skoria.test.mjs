import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer} from 'node:http'
import {randomUUID,randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

const run = async (port,token,messages) => {
  const child = spawn(process.execPath,[fileURLToPath(new URL('./skoria-mcp.mjs',import.meta.url))],{
    env:{SKORIA_LOCAL_PORT:String(port),SKORIA_MCP_TOKEN:token}
  })
  let stdout='', stderr=''
  child.stdout.on('data',x=>stdout+=x)
  child.stderr.on('data',x=>stderr+=x)
  child.stdin.end(messages.map(m=>JSON.stringify({jsonrpc:'2.0',...m})+'\n').join(''))
  const [code]=await once(child,'close')
  assert.ok(!(stdout+stderr).includes(token))
  return {code,results:stdout.trim().split('\n').filter(Boolean).map(JSON.parse)}
}

test('Un jeton invalide bloque le démarrage', async()=>{
  assert.equal((await run(3984,'invalide',[])).code,1)
})

test('Initialisation, lecture, expiration et conflit sur un serveur fictif',async t=>{
  const token=[randomUUID(),randomUUID(),randomBytes(32).toString('hex')].join('.')
  let calls=0
  const server=createServer(async(req,res)=>{
    assert.equal(req.url,'/api/local-mcp')
    assert.equal(req.method,'POST')
    assert.equal(req.headers.authorization,'Bearer '+token)
    let body=''
    for await (const chunk of req) body+=chunk
    assert.equal(JSON.parse(body).method,calls?'tools/call':'tools/list')
    res.writeHead([200,403,409][calls++])
    res.end(JSON.stringify({tools:[{name:'skoria_resume'}]}))
  })
  server.listen(0,'127.0.0.1')
  t.after(()=>server.close())
  await once(server,'listening')
  const {code,results:r}=await run(server.address().port,token,[
    {id:0,method:'tools/list'},
    {id:1,method:'initialize',params:{protocolVersion:'2025-11-25'}},
    {method:'notifications/initialized'},
    {id:2,method:'tools/list'},
    {id:3,method:'tools/call',params:{name:'skoria_resume'}},
    {id:4,method:'tools/call',params:{name:'skoria_proposer'}}
  ])
  assert.equal(code,0)
  assert.equal(calls,3)
  assert.equal(r[0].error.code,-32002)
  assert.equal(r[1].result.serverInfo.name,'skoria-local')
  assert.equal(r[2].result.tools[0].name,'skoria_resume')
  assert.equal(r[3].error.code,-32001)
  assert.equal(r[4].result.isError,true)
})
