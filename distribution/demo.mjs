// This entry point cannot open real accounts, even if a parent process provides a token.
delete process.env.SKORIA_MCP_TOKEN;
delete process.env.SKORIA_MCP_URL;
delete process.env.SKORIA_LOCAL_PORT;
const profile = (process.env.SKORIA_MCP_DEMO || "lmnp").trim().toLowerCase();
if (!["lmnp", "micro"].includes(profile)) {
  process.stderr.write("Dossier fictif attendu « lmnp » ou « micro ».\n");
  process.exit(1);
}
process.env.SKORIA_MCP_DEMO = profile;
await import("./skoria-mcp.mjs");
