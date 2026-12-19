import { McpToolTrace, SwiggyMode } from "./types";

/**
 * Official Swiggy MCP Server endpoints documented in:
 * https://github.com/Swiggy/swiggy-mcp-server-manifest
 */
export const SWIGGY_MCP_ENDPOINTS = {
  "swiggy-food": "https://mcp.swiggy.com/food",
  "swiggy-dineout": "https://mcp.swiggy.com/dineout",
  "swiggy-instamart": "https://mcp.swiggy.com/im",
  "squad-protocol": "/api/mcp/squad",
} as const;

export const WHITELISTED_OAUTH_CALLBACK = "http://localhost:3000/callback";

export interface McpProbeEndpointStatus {
  name: string;
  url: string;
  status: number | string;
  authRequired: boolean;
  authenticated?: boolean;
}

export interface McpAuthStatus {
  connected: boolean;
  hasAccessToken: boolean;
  hasRefreshToken: boolean;
  expired: boolean;
  expiresAt: number | null;
  scope: string | null;
  source: string | null;
  clientId: string | null;
}

export interface McpToolSchemaItem {
  name: string;
  server?: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
}

export interface McpProbeResult {
  reachable: boolean;
  authenticated: boolean;
  requiresOAuth: boolean;
  auth?: McpAuthStatus;
  endpoints: McpProbeEndpointStatus[];
  squadMcpEndpoint?: string;
  squadTools?: McpToolSchemaItem[];
  officialTools?: McpToolSchemaItem[];
  officialToolErrors?: Record<string, string>;
  traces?: McpToolTrace[];
}

export function createMcpTrace(params: {
  server: McpToolTrace["server"];
  toolName: string;
  mode: SwiggyMode;
  requestPayload: Record<string, unknown>;
  responseSummary: string;
  responsePreview?: string;
  latencyMs?: number;
  status?: McpToolTrace["status"];
}): McpToolTrace {
  return {
    id: `mcp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toLocaleTimeString("en-IN", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
    server: params.server,
    endpoint: SWIGGY_MCP_ENDPOINTS[params.server],
    toolName: params.toolName,
    mode: params.mode,
    requestPayload: params.requestPayload,
    responseSummary: params.responseSummary,
    responsePreview: params.responsePreview,
    latencyMs: params.latencyMs ?? 18,
    status: params.status ?? "success",
  };
}

export async function probeLiveSwiggyMcp(includeTools = false): Promise<McpProbeResult> {
  try {
    const res = await fetch(`/api/mcp${includeTools ? "?tools=1" : ""}`, {
      method: "GET",
      cache: "no-store",
    });
    if (!res.ok) throw new Error("Probe API failed");
    return (await res.json()) as McpProbeResult;
  } catch {
    return {
      reachable: false,
      authenticated: false,
      requiresOAuth: true,
      endpoints: Object.entries(SWIGGY_MCP_ENDPOINTS)
        .filter(([k]) => k !== "squad-protocol")
        .map(([name, url]) => ({
          name,
          url,
          status: "offline",
          authRequired: true,
          authenticated: false,
        })),
    };
  }
}

export async function executeMcpTool(params: {
  server: McpToolTrace["server"];
  toolName: string;
  arguments?: Record<string, unknown>;
  mode: SwiggyMode;
  method?: "tools/list" | "tools/call";
}): Promise<{
  mode: "live-mcp" | "demo-fallback" | "demo";
  status: number;
  trace?: McpToolTrace;
  result?: unknown;
  error?: string;
}> {
  const res = await fetch("/api/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return await res.json();
}
