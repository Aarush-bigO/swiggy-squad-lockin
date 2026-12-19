import crypto from "crypto";
import fs from "fs";
import path from "path";

export const OFFICIAL_SWIGGY_MCP_SERVERS = {
  "swiggy-food": "https://mcp.swiggy.com/food",
  "swiggy-dineout": "https://mcp.swiggy.com/dineout",
  "swiggy-instamart": "https://mcp.swiggy.com/im",
} as const;

export type OfficialSwiggyServerName = keyof typeof OFFICIAL_SWIGGY_MCP_SERVERS;

const OAUTH_METADATA_URL =
  "https://mcp.swiggy.com/.well-known/oauth-authorization-server";
const OAUTH_RESOURCE_URL = "https://mcp.swiggy.com";

const TOKEN_FILE = path.join(process.cwd(), "data", ".swiggy_tokens.json");
const AGENT_TOKEN_FILE = path.join(process.cwd(), "agent", ".swiggy_tokens.json");

export interface StoredSwiggyTokens {
  access_token: string;
  token_type?: string;
  expires_in?: number;
  expires_at?: number;
  refresh_token?: string;
  scope?: string;
}

export interface StoredClientInfo {
  client_id: string;
  client_name?: string;
  redirect_uris?: string[];
  grant_types?: string[];
  response_types?: string[];
  token_endpoint_auth_method?: string;
  scope?: string;
}

interface PendingPkceAuth {
  state: string;
  code_verifier: string;
  redirect_uri: string;
  created_at: number;
}

interface TokenStorePayload {
  tokens?: StoredSwiggyTokens;
  client_info?: StoredClientInfo;
  pending_auth?: PendingPkceAuth;
  source?: string;
}

export interface McpToolDefinition {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
  server?: string;
}

interface OAuthServerMetadata {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  registration_endpoint?: string;
  scopes_supported?: string[];
}

const sessionCache = new Map<string, { sessionId?: string; initializedAt: number }>();
const toolsCache = new Map<string, { tools: McpToolDefinition[]; cachedAt: number }>();

function ensureDataDir() {
  const dir = path.dirname(TOKEN_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function readTokenFile(filePath: string): TokenStorePayload {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf-8")) as TokenStorePayload;
    }
  } catch {
    // ignore malformed json
  }
  return {};
}

function writeTokenStore(payload: TokenStorePayload): void {
  ensureDataDir();
  fs.writeFileSync(TOKEN_FILE, JSON.stringify(payload, null, 2), "utf-8");
}

function normalizeTokenExpiry(tokens: StoredSwiggyTokens): StoredSwiggyTokens {
  if (!tokens.expires_at && typeof tokens.expires_in === "number") {
    return {
      ...tokens,
      expires_at: Math.floor(Date.now() / 1000) + tokens.expires_in,
    };
  }
  return tokens;
}

export function getStoredSwiggyAuth(): TokenStorePayload {
  const local = readTokenFile(TOKEN_FILE);
  if (local.tokens?.access_token) {
    return local;
  }

  // Share login automatically if user authenticated via `python agent/swiggy_mcp.py`
  const agentData = readTokenFile(AGENT_TOKEN_FILE);
  if (agentData.tokens?.access_token) {
    const merged: TokenStorePayload = {
      ...local,
      tokens: normalizeTokenExpiry(agentData.tokens),
      client_info: agentData.client_info ?? local.client_info,
      source: "agent-oauth-sync",
    };
    writeTokenStore(merged);
    return merged;
  }

  return local;
}

export function clearStoredSwiggyAuth(): void {
  const current = readTokenFile(TOKEN_FILE);
  writeTokenStore({ client_info: current.client_info });
  sessionCache.clear();
  toolsCache.clear();
}

export function saveManualBearerToken(accessToken: string): StoredSwiggyTokens {
  const current = readTokenFile(TOKEN_FILE);
  const tokens: StoredSwiggyTokens = {
    access_token: accessToken.replace(/^Bearer\s+/i, "").trim(),
    token_type: "Bearer",
    expires_at: Math.floor(Date.now() / 1000) + 3600 * 6,
    scope: "mcp:tools mcp:resources mcp:prompts",
  };
  writeTokenStore({
    ...current,
    tokens,
    source: "manual-bearer",
  });
  sessionCache.clear();
  toolsCache.clear();
  return tokens;
}

export function getSwiggyAuthStatus() {
  const store = getStoredSwiggyAuth();
  const hasToken = Boolean(store.tokens?.access_token);
  const nowSec = Math.floor(Date.now() / 1000);
  const expiresAt = store.tokens?.expires_at;
  const expired = Boolean(expiresAt && expiresAt <= nowSec);
  return {
    connected: hasToken && (!expired || Boolean(store.tokens?.refresh_token)),
    hasAccessToken: hasToken,
    hasRefreshToken: Boolean(store.tokens?.refresh_token),
    expired,
    expiresAt: expiresAt ?? null,
    scope: store.tokens?.scope ?? null,
    source: store.source ?? (hasToken ? "web-oauth" : null),
    clientId: store.client_info?.client_id ?? null,
  };
}

async function fetchOAuthMetadata(): Promise<OAuthServerMetadata> {
  const res = await fetch(OAUTH_METADATA_URL, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch Swiggy OAuth metadata (${res.status})`);
  }
  return (await res.json()) as OAuthServerMetadata;
}

function base64Url(buf: Buffer): string {
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function normalizeCallbackOrigin(origin: string): string {
  try {
    const parsed = new URL(origin);
    if (parsed.hostname === "0.0.0.0") {
      parsed.hostname = "localhost";
    }
    return parsed.origin;
  } catch {
    return "http://localhost:3000";
  }
}

export async function startSwiggyOAuth(origin: string): Promise<{
  authorizeUrl: string;
  redirectUri: string;
  clientId: string;
}> {
  const meta = await fetchOAuthMetadata();
  const cleanOrigin = normalizeCallbackOrigin(origin);
  const redirectUri = `${cleanOrigin}/callback`;
  const store = readTokenFile(TOKEN_FILE);

  let clientInfo = store.client_info;
  const needsRegister =
    !clientInfo?.client_id ||
    !(clientInfo.redirect_uris || []).includes(redirectUri);

  if (needsRegister && meta.registration_endpoint) {
    const regRes = await fetch(meta.registration_endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_name: "Squad Lock-In Swiggy MCP",
        redirect_uris: [redirectUri],
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
        scope: "mcp:tools mcp:resources mcp:prompts",
      }),
      signal: AbortSignal.timeout(6000),
    });
    if (regRes.ok) {
      clientInfo = (await regRes.json()) as StoredClientInfo;
    }
  }

  if (!clientInfo?.client_id) {
    clientInfo = {
      client_id: "swiggy-mcp",
      client_name: "Squad Lock-In Swiggy MCP",
      redirect_uris: [redirectUri],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    };
  }

  const codeVerifier = base64Url(crypto.randomBytes(32));
  const codeChallenge = base64Url(
    crypto.createHash("sha256").update(codeVerifier).digest()
  );
  const state = base64Url(crypto.randomBytes(16));

  writeTokenStore({
    ...store,
    client_info: clientInfo,
    pending_auth: {
      state,
      code_verifier: codeVerifier,
      redirect_uri: redirectUri,
      created_at: Date.now(),
    },
  });

  const authUrl = new URL(meta.authorization_endpoint);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", clientInfo.client_id);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("scope", "mcp:tools mcp:resources mcp:prompts");
  authUrl.searchParams.set("resource", OAUTH_RESOURCE_URL);

  return {
    authorizeUrl: authUrl.toString(),
    redirectUri,
    clientId: clientInfo.client_id,
  };
}

export async function completeSwiggyOAuth(
  code: string,
  state: string
): Promise<StoredSwiggyTokens> {
  const store = readTokenFile(TOKEN_FILE);
  const pending = store.pending_auth;
  if (!pending || pending.state !== state) {
    throw new Error("OAuth state mismatch or session expired. Start login again.");
  }
  if (Date.now() - pending.created_at > 15 * 60 * 1000) {
    throw new Error("OAuth authorization session timed out. Please retry.");
  }

  const meta = await fetchOAuthMetadata();
  const clientId = store.client_info?.client_id || "swiggy-mcp";

  const form = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: pending.redirect_uri,
    client_id: clientId,
    code_verifier: pending.code_verifier,
    resource: OAUTH_RESOURCE_URL,
  });

  const tokenRes = await fetch(meta.token_endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
    signal: AbortSignal.timeout(8000),
  });

  const rawText = await tokenRes.text();
  if (!tokenRes.ok) {
    throw new Error(`Swiggy OAuth token exchange failed (${tokenRes.status}): ${rawText}`);
  }

  const parsed = normalizeTokenExpiry(JSON.parse(rawText) as StoredSwiggyTokens);
  writeTokenStore({
    client_info: store.client_info,
    tokens: parsed,
    source: "web-oauth",
  });
  sessionCache.clear();
  toolsCache.clear();
  return parsed;
}

export async function refreshSwiggyTokens(force = false): Promise<string | null> {
  const store = getStoredSwiggyAuth();
  const tokens = store.tokens;
  if (!tokens?.access_token) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const nearExpiry = tokens.expires_at ? tokens.expires_at - 60 <= nowSec : false;

  if (!force && !nearExpiry) {
    return tokens.access_token;
  }
  if (!tokens.refresh_token) {
    return nearExpiry ? null : tokens.access_token;
  }

  try {
    const meta = await fetchOAuthMetadata();
    const clientId = store.client_info?.client_id || "swiggy-mcp";
    const form = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: tokens.refresh_token,
      client_id: clientId,
      resource: OAUTH_RESOURCE_URL,
    });
    const res = await fetch(meta.token_endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const updated = normalizeTokenExpiry(
      (await res.json()) as StoredSwiggyTokens
    );
    writeTokenStore({
      ...store,
      tokens: {
        ...tokens,
        ...updated,
        refresh_token: updated.refresh_token || tokens.refresh_token,
      },
      source: store.source || "web-oauth",
    });
    return updated.access_token;
  } catch {
    return nearExpiry ? null : tokens.access_token;
  }
}

/**
 * Sanitizes MCP tool input schemas for Google Gemini compatibility
 * (mirrors DeepBhupatkar/swiggy-voice-ai-agent-videosdk-mcp `_sanitize_schema`).
 */
export function sanitizeMcpSchema(schema: unknown): Record<string, unknown> {
  if (!schema || typeof schema !== "object" || Array.isArray(schema)) {
    return {};
  }
  const input = schema as Record<string, unknown>;
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (k === "type" && Array.isArray(v)) {
      cleaned[k] = v.length === 1 ? String(v[0]) : "string";
    } else if (k === "enum" && Array.isArray(v)) {
      cleaned[k] = v.map((x) => String(x));
    } else if (v && typeof v === "object" && !Array.isArray(v)) {
      cleaned[k] = sanitizeMcpSchema(v);
    } else {
      cleaned[k] = v;
    }
  }
  if (cleaned.properties && typeof cleaned.properties === "object") {
    const props = cleaned.properties as Record<string, unknown>;
    for (const [propKey, propVal] of Object.entries(props)) {
      props[propKey] = sanitizeMcpSchema(propVal);
    }
  }
  return cleaned;
}

function parseMcpResponseBody(rawText: string, contentType: string | null, expectedId?: number): unknown {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  if (contentType?.includes("text/event-stream") || trimmed.startsWith("event:") || trimmed.startsWith("data:")) {
    const messages: Array<Record<string, unknown>> = [];
    for (const line of trimmed.split(/\r?\n/)) {
      if (line.startsWith("data:")) {
        const dataStr = line.slice(5).trim();
        if (!dataStr || dataStr === "[DONE]") continue;
        try {
          messages.push(JSON.parse(dataStr) as Record<string, unknown>);
        } catch {
          // ignore non-json SSE comment/keepalive
        }
      }
    }
    if (expectedId !== undefined) {
      const exact = messages.find((m) => m.id === expectedId);
      if (exact) return exact;
    }
    return messages[messages.length - 1] ?? { raw: trimmed };
  }

  try {
    return JSON.parse(trimmed);
  } catch {
    return { raw: trimmed };
  }
}

async function postJsonRpc(
  endpointUrl: string,
  accessToken: string,
  payload: Record<string, unknown>,
  sessionId?: string
) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    Authorization: `Bearer ${accessToken}`,
  };
  if (sessionId) {
    headers["Mcp-Session-Id"] = sessionId;
  }

  const res = await fetch(endpointUrl, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000),
  });
  const text = await res.text();
  const nextSessionId = res.headers.get("mcp-session-id") || sessionId;
  const parsed = parseMcpResponseBody(
    text,
    res.headers.get("content-type"),
    typeof payload.id === "number" ? payload.id : undefined
  );
  return { res, parsed, rawText: text, sessionId: nextSessionId };
}

async function ensureMcpSession(
  endpointUrl: string,
  accessToken: string,
  forceInit = false
): Promise<string | undefined> {
  const cached = sessionCache.get(endpointUrl);
  if (!forceInit && cached && Date.now() - cached.initializedAt < 5 * 60 * 1000) {
    return cached.sessionId;
  }

  const initRes = await postJsonRpc(endpointUrl, accessToken, {
    jsonrpc: "2.0",
    id: Date.now(),
    method: "initialize",
    params: {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "swiggy-squad-lockin", version: "1.0.0" },
    },
  });

  if (initRes.res.status === 401) {
    throw new Error("UNAUTHORIZED_401");
  }
  if (!initRes.res.ok) {
    throw new Error(`MCP initialize failed (${initRes.res.status}): ${initRes.rawText.slice(0, 300)}`);
  }

  const sid = initRes.sessionId;
  // Send notifications/initialized best-effort per MCP spec
  try {
    await postJsonRpc(
      endpointUrl,
      accessToken,
      { jsonrpc: "2.0", method: "notifications/initialized" },
      sid
    );
  } catch {
    // Some HTTP servers ignore notification responses
  }

  sessionCache.set(endpointUrl, { sessionId: sid, initializedAt: Date.now() });
  return sid;
}

export async function callOfficialSwiggyMcp(params: {
  endpointUrl: string;
  method: "tools/list" | "tools/call";
  toolName?: string;
  arguments?: Record<string, unknown>;
  overrideBearerToken?: string;
}): Promise<{
  ok: boolean;
  status: number;
  latencyMs: number;
  result?: unknown;
  error?: string;
}> {
  const start = Date.now();
  let token =
    params.overrideBearerToken?.replace(/^Bearer\s+/i, "").trim() ||
    (await refreshSwiggyTokens(false));

  if (!token) {
    return {
      ok: false,
      status: 401,
      latencyMs: Date.now() - start,
      error: "No Swiggy OAuth token available. Connect your Swiggy account first.",
    };
  }

  const execute = async (tok: string, forceInit = false) => {
    const sid = await ensureMcpSession(params.endpointUrl, tok, forceInit);
    const rpcId = Date.now();
    const rpcPayload =
      params.method === "tools/list"
        ? { jsonrpc: "2.0", id: rpcId, method: "tools/list", params: {} }
        : {
            jsonrpc: "2.0",
            id: rpcId,
            method: "tools/call",
            params: { name: params.toolName, arguments: params.arguments ?? {} },
          };
    return postJsonRpc(params.endpointUrl, tok, rpcPayload, sid);
  };

  try {
    let resp = await execute(token, false);
    if (resp.res.status === 401 && !params.overrideBearerToken) {
      const refreshed = await refreshSwiggyTokens(true);
      if (refreshed) {
        token = refreshed;
        sessionCache.delete(params.endpointUrl);
        resp = await execute(token, true);
      }
    }

    const latencyMs = Date.now() - start;
    const rpcObj = (resp.parsed ?? {}) as Record<string, unknown>;
    if (!resp.res.ok || rpcObj.error) {
      return {
        ok: false,
        status: resp.res.status,
        latencyMs,
        error:
          (rpcObj.error as { message?: string } | undefined)?.message ||
          `Upstream MCP error (${resp.res.status})`,
        result: rpcObj,
      };
    }

    return {
      ok: true,
      status: resp.res.status,
      latencyMs,
      result: rpcObj.result ?? rpcObj,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg === "UNAUTHORIZED_401" && !params.overrideBearerToken) {
      const refreshed = await refreshSwiggyTokens(true);
      if (refreshed) {
        try {
          sessionCache.delete(params.endpointUrl);
          const resp = await execute(refreshed, true);
          const rpcObj = (resp.parsed ?? {}) as Record<string, unknown>;
          return {
            ok: resp.res.ok && !rpcObj.error,
            status: resp.res.status,
            latencyMs: Date.now() - start,
            result: rpcObj.result ?? rpcObj,
          };
        } catch (retryErr) {
          return {
            ok: false,
            status: 401,
            latencyMs: Date.now() - start,
            error: retryErr instanceof Error ? retryErr.message : String(retryErr),
          };
        }
      }
    }
    return {
      ok: false,
      status: msg === "UNAUTHORIZED_401" ? 401 : 502,
      latencyMs: Date.now() - start,
      error: msg,
    };
  }
}

export async function listOfficialSwiggyTools(
  serverName?: OfficialSwiggyServerName
): Promise<{
  connected: boolean;
  tools: McpToolDefinition[];
  errors: Record<string, string>;
}> {
  const authStatus = getSwiggyAuthStatus();
  if (!authStatus.connected) {
    return { connected: false, tools: [], errors: {} };
  }

  const entries = serverName
    ? [[serverName, OFFICIAL_SWIGGY_MCP_SERVERS[serverName]] as const]
    : (Object.entries(OFFICIAL_SWIGGY_MCP_SERVERS) as Array<
        [OfficialSwiggyServerName, string]
      >);

  const seen = new Set<string>();
  const combined: McpToolDefinition[] = [];
  const errors: Record<string, string> = {};

  await Promise.all(
    entries.map(async ([name, url]) => {
      const cached = toolsCache.get(name);
      if (cached && Date.now() - cached.cachedAt < 5 * 60 * 1000) {
        for (const t of cached.tools) {
          if (!seen.has(t.name)) {
            seen.add(t.name);
            combined.push(t);
          }
        }
        return;
      }

      const res = await callOfficialSwiggyMcp({
        endpointUrl: url,
        method: "tools/list",
      });
      if (res.ok && res.result && typeof res.result === "object") {
        const rawTools = ((res.result as { tools?: McpToolDefinition[] }).tools || []).map(
          (t) => ({
            name: t.name,
            description: t.description,
            inputSchema: sanitizeMcpSchema(t.inputSchema),
            server: name,
          })
        );
        toolsCache.set(name, { tools: rawTools, cachedAt: Date.now() });
        for (const t of rawTools) {
          if (!seen.has(t.name)) {
            seen.add(t.name);
            combined.push(t);
          }
        }
      } else if (res.error) {
        errors[name] = res.error;
      }
    })
  );

  return {
    connected: combined.length > 0 || Object.keys(errors).length === 0,
    tools: combined,
    errors,
  };
}

export async function probeSwiggyEndpoints() {
  const authStatus = getSwiggyAuthStatus();
  const token = authStatus.connected ? await refreshSwiggyTokens(false) : null;

  const endpoints = await Promise.all(
    (Object.entries(OFFICIAL_SWIGGY_MCP_SERVERS) as Array<[OfficialSwiggyServerName, string]>).map(
      async ([name, url]) => {
        try {
          const headers: Record<string, string> = {
            "Content-Type": "application/json",
            Accept: "application/json, text/event-stream",
          };
          if (token) {
            headers.Authorization = `Bearer ${token}`;
          }

          const res = await fetch(url, {
            method: "POST",
            headers,
            body: JSON.stringify({
              jsonrpc: "2.0",
              id: 1,
              method: "initialize",
              params: {
                protocolVersion: "2024-11-05",
                capabilities: {},
                clientInfo: { name: "swiggy-squad-lockin", version: "1.0.0" },
              },
            }),
            signal: AbortSignal.timeout(4500),
          });

          const authRequired = res.status === 401 || res.status === 403;
          return {
            name,
            url,
            status: res.status,
            authRequired,
            authenticated: res.ok && Boolean(token),
          };
        } catch {
          return {
            name,
            url,
            status: "unreachable",
            authRequired: true,
            authenticated: false,
          };
        }
      }
    )
  );

  return {
    reachable: endpoints.some((e) => typeof e.status === "number"),
    authenticated: endpoints.some((e) => e.authenticated),
    requiresOAuth: !endpoints.some((e) => e.authenticated),
    auth: getSwiggyAuthStatus(),
    endpoints,
  };
}
