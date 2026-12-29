import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const read = path => readFileSync(new URL(path, import.meta.url))
const manifest = path => JSON.parse(read(path))
const path = './plugins/skoria'
const claude = manifest(path + '/.claude-plugin/plugin.json')
const codex = manifest(path + '/.codex-plugin/plugin.json')

test('Les deux catalogues Skoria distribuent la même passerelle et la même licence', () => {
  const a = manifest('.claude-plugin/marketplace.json')
  const b = manifest('.agents/plugins/marketplace.json')
  for (const market of [a, b]) {
    assert.equal(market.name, 'skoriafr')
    assert.equal(market.plugins[0].name, 'skoria')
  }
  assert.equal(a.plugins[0].source, path)
  assert.deepEqual(b.plugins[0].source, {source:'local', path})
  assert.equal(claude.name, 'skoria')
  assert.equal(codex.name, claude.name)
  assert.equal(codex.version, claude.version)
  assert.deepEqual(read(path + '/skoria-mcp.mjs'), read('skoria-mcp.mjs'))
  assert.deepEqual(read(path + '/LICENSE'), read('LICENSE'))
  assert.deepEqual(read(path + '/' + claude.icon), read(path + '/' + codex.interface.logo))
  assert.match(read(path + '/' + codex.skills + 'revue-skoria/SKILL.md').toString(), /^name: revue-skoria$/m)
})

const root = fileURLToPath(new URL(path + '/', import.meta.url))
const servers = {
  Claude: claude.mcpServers.skoria,
  Codex: manifest(path + '/' + codex.mcpServers).mcpServers.skoria
}
for (const [client, server] of Object.entries(servers)) {
  test(client + ' · lancement du serveur embarqué et lecture de la démonstration', () => {
    assert.equal(server.command, 'node')
    if (client === 'Codex') {
      assert.equal(server.cwd, '.')
      assert.deepEqual(server.env_vars.toSorted(), ['SKORIA_LOCAL_PORT','SKORIA_MCP_DEMO','SKORIA_MCP_TOKEN','SKORIA_MCP_URL'])
    }
    const args = server.args.map(arg => arg.replace('${CLAUDE_PLUGIN_ROOT}', root))
    const _meta = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28' }
    const input = [
      {id:1, method:'server/discover', params:{_meta}},
      {id:2, method:'tools/call', params:{_meta, name:'skoria_resume', arguments:{}}}
    ].map(req => JSON.stringify({jsonrpc:'2.0',...req})+'\n').join('')
    const run = spawnSync(process.execPath, args, {
      cwd: client === 'Codex' ? root : undefined,
      env: { SKORIA_MCP_DEMO:'micro' }, input, encoding:'utf8', timeout:5000
    })
    assert.equal(run.status, 0, run.stderr)
    const [discover, summary] = run.stdout.trim().split('\n').map(line => JSON.parse(line).result)
    assert.equal(discover._meta['io.modelcontextprotocol/serverInfo'].version, claude.version)
    assert.equal(discover.ttlMs, 0)
    assert.equal(discover.cacheScope, 'private')
    assert.equal(JSON.parse(summary.content[0].text).demo, true)
  })
}
