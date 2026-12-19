import { McpToolTrace, SwiggyMode } from "./types";

/**
 * Official Swiggy MCP Server endpoints documented in:
 * https://github.com/Swiggy/swiggy-mcp-server-manifest
 */
export const SWIGGY_MCP_ENDPOINTS = {
  "swiggy-food": "https://mcp.swiggy.com/food",
  "swiggy-dineout": "https://mcp.swiggy.com/dineout",
  "swiggy-instamart": "https://mcp.swiggy.com/im",
  "squad-protocol": "https://mcp.swiggy.com/dineout#squad-lockin-ext",
} as const;

export const WHITELISTED_OAUTH_CALLBACK = "http://localhost/callback";

export function createMcpTrace(params: {
  server: McpToolTrace["server"];
  toolName: string;
  mode: SwiggyMode;
  requestPayload: Record<string, unknown>;
  responseSummary: string;
  latencyMs?: number;
  status?: "success" | "fallback";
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
    latencyMs: params.latencyMs ?? Math.floor(85 + Math.random() * 140),
    status: params.status ?? "success",
  };
}

export async function probeLiveSwiggyMcp(): Promise<{
  reachable: boolean;
  requiresOAuth: boolean;
  endpoints: Array<{ name: string; url: string; status: number | string; authRequired: boolean }>;
}> {
  try {
    const res = await fetch("/api/mcp", { method: "GET" });
    if (!res.ok) throw new Error("Probe API failed");
    return await res.json();
  } catch {
    return {
      reachable: false,
      requiresOAuth: true,
      endpoints: Object.entries(SWIGGY_MCP_ENDPOINTS)
        .filter(([k]) => k !== "squad-protocol")
        .map(([name, url]) => ({
          name,
          url,
          status: "offline",
          authRequired: true,
        })),
    };
  }
}
