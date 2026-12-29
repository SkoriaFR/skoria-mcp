import { once } from "node:events";
import { request } from "node:http";
const port = Number(process.env.SKORIA_LOCAL_PORT || 3984);
const token = process.env.SKORIA_MCP_TOKEN;
delete process.env.SKORIA_MCP_TOKEN;
if (!Number.isInteger(port) || port < 1024 || port > 65535 || !token || !/^[0-9a-f-]{36}\.[0-9a-f-]{36}\.[0-9a-f]{64}$/.test(token)) {
    process.stderr.write("Définissez SKORIA_MCP_TOKEN et le port de Skoria local.\n");
    process.exit(1);
}
function invoke(payload) {
    const body = JSON.stringify(payload);
    return new Promise((resolve, reject)=>{
        const req = request({
            host: "127.0.0.1",
            path: "/api/local-mcp",
            port,
            method: "POST",
            agent: false,
            headers: {
                Origin: "http://127.0.0.1:" + port,
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(body),
                Authorization: "Bearer " + token
            },
            signal: AbortSignal.timeout(10000)
        }, (res)=>{
            let data = "";
            res.setEncoding("utf8");
            res.on("data", (part)=>{
                if (data.length + part.length > 1_000_000) res.destroy(new Error());
                else data += part;
            });
            res.on("error", reject);
            res.on("end", ()=>{
                try {
                    resolve({
                        status: res.statusCode ?? 500,
                        data: res.statusCode === 200 ? JSON.parse(data) : null
                    });
                } catch  {
                    reject();
                }
            });
        });
        req.on("error", reject);
        req.end(body);
    });
}
const modern = "2026-07-28", legacy = [
    "2025-11-25",
    "2025-06-18",
    "2025-03-26",
    "2024-11-05"
];
const serverInfo = {
    name: "skoria-local",
    version: "1.0.0"
}, capabilities = {
    tools: {}
};
const instructions = "Interrogez un seul dossier autorisé. Toute proposition reste à valider dans Skoria et aucune télétransmission n’est possible.";
const metaVersion = "io.modelcontextprotocol/protocolVersion";
const obj = (v)=>!!v && typeof v === "object" && !Array.isArray(v);
const fail = (id, code, message, data)=>({
        jsonrpc: "2.0",
        id,
        error: {
            code,
            message,
            data
        }
    });
let state = "new";
async function answer(line) {
    let req;
    try {
        req = JSON.parse(line);
    } catch  {
        return fail(null, -32700, "Parse error");
    }
    if (!obj(req) || req.jsonrpc !== "2.0" || typeof req.method !== "string") return fail(null, -32600, "Invalid request");
    const { id, method, params = {} } = req;
    if (id === undefined) {
        if (method === "notifications/initialized" && state === "initializing") state = "ready";
        return;
    }
    if (typeof id !== "string" && !Number.isSafeInteger(id)) return fail(null, -32600, "Invalid request");
    if (!obj(params)) return fail(id, -32602, "Invalid params");
    const requested = obj(params._meta) ? params._meta[metaVersion] : undefined;
    const modernRequest = requested !== undefined || method === "server/discover";
    const ok = (value)=>({
            jsonrpc: "2.0",
            id,
            result: modernRequest ? {
                resultType: "complete",
                ...value
            } : value
        });
    if (modernRequest && requested !== modern) return fail(id, -32022, "Unsupported protocol version", {
        supported: [
            modern
        ],
        requested: requested ?? null
    });
    if (method === "server/discover") return ok({
        supportedVersions: [
            modern
        ],
        capabilities,
        instructions,
        _meta: {
            "io.modelcontextprotocol/serverInfo": serverInfo
        }
    });
    if (method === "initialize" && !modernRequest) {
        if (state !== "new" || typeof params.protocolVersion !== "string") return fail(id, -32602, "Invalid params");
        state = "initializing";
        return ok({
            protocolVersion: legacy.includes(params.protocolVersion) ? params.protocolVersion : legacy[0],
            capabilities,
            serverInfo,
            instructions
        });
    }
    if (method === "ping") return ok({});
    if (!modernRequest && state !== "ready") return fail(id, -32002, "Server not initialized");
    if (method !== "tools/list" && method !== "tools/call") return fail(id, -32601, "Method not found");
    if (method === "tools/call" && (typeof params.name !== "string" || params.arguments !== undefined && !obj(params.arguments))) return fail(id, -32602, "Invalid params");
    try {
        const { status, data } = await invoke({
            method,
            name: params.name,
            arguments: params.arguments
        });
        if (status === 200 && obj(data)) return ok(data);
        if (status === 409) return ok({
            isError: true,
            content: [
                {
                    type: "text",
                    text: "Proposition refusée. Vérifiez la version, les champs et les doublons."
                }
            ]
        });
        if (status === 403) return fail(id, -32001, "Accès expiré, révoqué ou non autorisé.");
    } catch  {}
    return fail(id, -32603, "Skoria local indisponible. Vérifiez le port et réessayez.");
}
async function run() {
    process.stdin.setEncoding("utf8");
    let pending = "", discard = false;
    for await (const chunk of process.stdin){
        const parts = String(chunk).split("\n");
        for (const [i, part] of parts.entries()){
            if (pending.length + part.length > 65536) {
                discard = true;
                pending = "";
            }
            if (!discard) pending += part;
            if (i === parts.length - 1) break;
            const result = discard ? fail(null, -32600, "Request too large") : await answer(pending);
            if (result && !process.stdout.write(JSON.stringify(result) + "\n")) await once(process.stdout, "drain");
            pending = "";
            discard = false;
        }
    }
}
void run().catch(()=>{
    process.exitCode = 1;
});
