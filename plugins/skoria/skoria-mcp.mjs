import { once } from "node:events";
import { request } from "node:http";
import { request as secureRequest } from "node:https";

// A remote endpoint must be explicitly selected by the person running the client.
// Never derive its destination from MCP input or follow HTTP redirects.
const endpoint = process.env.SKORIA_MCP_URL;
const remoteHosts = new Set(["skoria.fr", "www.skoria.fr", "app.skoria.fr", "api.skoria.fr", "mcp.skoria.fr"]);
function remoteURL(value) {
    if (!/^https:\/\/[a-z0-9.-]+\/(?:api\/)?(?:v1\/)?(?:local-)?mcp\/?$/.test(value)) return null;
    try {
        const url = new URL(value);
        return remoteHosts.has(url.hostname) ? url : null;
    } catch {
        return null;
    }
}
const remote = endpoint ? remoteURL(endpoint) : null;
if (endpoint !== undefined && (!remote || process.env.SKORIA_LOCAL_PORT || process.env.SKORIA_MCP_DEMO)) {
    process.stderr.write("Vérifiez SKORIA_MCP_URL et retirez les variables de démo et de port local.\n");
    process.exit(1);
}
const port = Number(process.env.SKORIA_LOCAL_PORT || 3984);
const token = process.env.SKORIA_MCP_TOKEN;
delete process.env.SKORIA_MCP_TOKEN;
const profile = process.env.SKORIA_MCP_DEMO;
const demo = profile === "lmnp" || profile === "micro";
const validToken = /^[0-9a-f-]{36}\.[0-9a-f-]{36}\.[0-9a-f]{64}$/.test(token || "");
if (profile && !demo || demo && token) {
    process.stderr.write("Choisissez un seul mode : SKORIA_MCP_DEMO=lmnp ou micro sans jeton, ou SKORIA_MCP_TOKEN seul.\n");
    process.exit(1);
}
if (!demo && (!validToken || !Number.isInteger(port) || port < 1024 || port > 65535)) {
    process.stderr.write("Définissez SKORIA_MCP_TOKEN et le port de Skoria local, ou choisissez SKORIA_MCP_DEMO=lmnp ou micro.\n");
    process.exit(1);
}

// Standalone, read-only fixtures. This branch never opens an HTTP connection.
function preview({ method, name, arguments: args = {} }) {
    const descriptions = {
        skoria_resume: "Lire les indicateurs fictifs en centimes d’euro.",
        skoria_ventilation: "Détailler les données fictives par bien ou période.",
        skoria_controles: "Afficher les points de contrôle fictifs."
    };
    if (method === "tools/list") return { status: 200, data: {
        tools: Object.entries(descriptions).map(([name, description]) => ({
            name, description,
            annotations: { readOnlyHint: true, openWorldHint: false },
            inputSchema: { type: "object", properties: {}, additionalProperties: false }
        }))
    }};
    if (!Object.hasOwn(descriptions, name) || Object.keys(args).length) {
        return { status: 200, data: { isError: true, content: [{
            type: "text", text: "Démo en lecture seule. Utilisez un des trois outils de tools/list avec {}."
        }] }};
    }
    const rental = profile === "lmnp";
    const summary = rental ? {
        year: 2026, regime: "real", review: "draft",
        metrics: [
            { label: "Recettes", value: 1440000 },
            { label: "Charges hors amortissements", value: 320000 },
            { label: "Amortissements admis", value: 200000 },
            { label: "Base estimée", value: 920000 }
        ]
    } : {
        metrics: [
            { label: "Recettes HT saisies", value: 475000 },
            { label: "Provision estimée", value: 99750 },
            { label: "Solde estimé", value: 375250 }
        ]
    };
    const breakdown = rental ? [
        { home: 1, revenue: 840000, expenses: 192000, entries: 18 },
        { home: 2, revenue: 600000, expenses: 128000, entries: 16 }
    ] : [
        { period: "2026-01", locked: true, receipts: 3, revenue: 225000, estimated: 47250 },
        { period: "2026-02", locked: false, receipts: 4, revenue: 250000, estimated: 52500 }
    ];
    const issues = rental ? ["Mouvements à rapprocher · 2", "Charges sans justificatif lié · 1"]
                          : ["2026-02 · Brouillon à relire."];
    const field = name === "skoria_resume" ? { ...summary, proposals: false }
                : name === "skoria_ventilation" ? { breakdown } : { issues };
    const text = JSON.stringify({
        demo: true, service: rental ? "lmnp" : "urssaf", version: 1, unit: "centimes EUR", ...field
    });
    return { status: 200, data: { content: [{ type: "text", text }], isError: false } };
}
function invoke(payload) {
    if (demo) return preview(payload);
    const body = JSON.stringify(payload);
    return new Promise((resolve, reject)=>{
        const send = remote ? secureRequest : request;
        const destination = remote
            ? { hostname: remote.hostname, path: remote.pathname, port: 443, rejectUnauthorized: true }
            : { hostname: "127.0.0.1", path: "/api/local-mcp", port };
        const req = send({
            ...destination,
            method: "POST",
            agent: false,
            headers: {
                Origin: remote ? remote.origin : "http://127.0.0.1:" + port,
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
    name: demo ? "skoria-demo" : remote ? "skoria-https" : "skoria-local",
    version: "1.1.0"
}, capabilities = {
    tools: {}
};
const instructions = demo ? "Démonstration sur données fictives. Précisez cette limite dans chaque réponse. Lecture seule." : "Interrogez un seul dossier autorisé. Toute proposition reste à valider dans Skoria et aucune télétransmission n’est possible.";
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
        ttlMs: 0, cacheScope: "private",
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
        if (status === 401 || status === 403) return fail(id, -32001, "Accès expiré, révoqué ou non autorisé.");
    } catch  {}
    return fail(id, -32603, remote ? "API Skoria indisponible. Vérifiez l’adresse et la connexion." : "Skoria local indisponible. Vérifiez le port et réessayez.");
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
