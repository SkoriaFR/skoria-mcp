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

import {spawnSync} from 'node:child_process'
const sample=(profile,extra={},input=[])=>{
  const child=spawnSync(process.execPath,[fileURLToPath(new URL('./skoria-mcp.mjs',import.meta.url))],{
    encoding:'utf8',timeout:4000,env:{SKORIA_MCP_DEMO:profile,...extra},
    input:input.map(x=>typeof x==='string'?x:JSON.stringify({jsonrpc:'2.0',...x})).join('\n')+'\n'
  })
  assert.ifError(child.error)
  return {status:child.status,stderr:child.stderr,results:child.stdout.trim().split('\n').filter(Boolean).map(JSON.parse)}
}
const calls=['skoria_resume','skoria_ventilation','skoria_controles','skoria_proposer'].map(
  (name,i)=>({id:i+3,method:'tools/call',params:{name,arguments:{}}}))
for(const profile of ['lmnp','micro']){
  test('Démo '+profile+' : trois lectures cohérentes sans serveur, aucune proposition',()=>{
    const {results:r,status}=sample(profile,{SKORIA_LOCAL_PORT:'0'},[
      {id:1,method:'initialize',params:{protocolVersion:'2025-11-25'}},
      {method:'notifications/initialized'},{id:2,method:'tools/list'},...calls,
      {id:7,method:'tools/call',params:{name:'skoria_resume',arguments:{bad:1}}}
    ])
    assert.equal(status,0)
    assert.equal(r[0].result.serverInfo.name,'skoria-demo')
    assert.deepEqual(r[1].result.tools.map(x=>x.name),calls.slice(0,3).map(x=>x.params.name))
    const [s,b,c]=r.slice(2,5).map(x=>JSON.parse(x.result.content[0].text))
    assert.ok([s,b,c].every(x=>x.demo && x.service===(profile==='lmnp'?'lmnp':'urssaf')))
    assert.equal(s.proposals,false)
    assert.equal(s.metrics[0].value,b.breakdown.reduce((sum,v)=>sum+v.revenue,0))
    assert.ok(c.issues.length)
    assert.ok(r[5].result.isError && r[6].result.isError)
  })
}
test('Pas de mélange entre les deux modes ni de repli sur le serveur',()=>{
  const token=[randomUUID(),randomUUID(),randomBytes(32).toString('hex')].join('.')
  for(const p of ['lmnp','inconnu']){
    const r=sample(p,{SKORIA_MCP_TOKEN:token})
    assert.equal(r.status,1)
    assert.equal(r.results.length,0)
    assert.ok(!r.stderr.includes(token))
  }
})
test('Découverte, erreurs de protocole, limite de ligne et reprise',()=>{
  const meta=v=>({_meta:{'io.modelcontextprotocol/protocolVersion':v}})
  const {results:r}=sample('micro',{},[
    '{', 'x'.repeat(65537),{id:'a',method:'server/discover',params:meta('invalide')},
    {id:'b',method:'server/discover',params:meta('2026-07-28')},
    {id:'c',method:'tools/list',params:meta('2026-07-28')},
    {id:'d',method:'tools/call',params:{...meta('2026-07-28'),arguments:[]}},
    {id:5,method:'ping'}
  ])
  assert.deepEqual(r.slice(0,3).map(x=>x.error.code),[-32700,-32600,-32022])
  assert.equal(r[3].result.resultType,'complete')
  assert.equal(r[4].result.tools.length,3)
  assert.equal(r[5].error.code,-32602)
  assert.deepEqual(r[6].result,{})
})
