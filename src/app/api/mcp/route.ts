import { NextRequest, NextResponse } from "next/server";
import { executeSquadMcpTool, SQUAD_MCP_TOOLS } from "@/lib/squad-mcp-server";
import { appendMcpLogToSqlite, getMcpLogsFromSqlite } from "@/lib/sqlite-db";
import {
  callOfficialSwiggyMcp,
  listOfficialSwiggyTools,
  OFFICIAL_SWIGGY_MCP_SERVERS,
  OfficialSwiggyServerName,
  probeSwiggyEndpoints,
} from "@/lib/swiggy-mcp-client";
import { McpToolTrace, SwiggyMode } from "@/lib/types";

function extractToolSummary(result: unknown, fallback: string): string {
  if (!result || typeof result !== "object") return fallback;
  const r = result as {
    content?: Array<{ type?: string; text?: string }>;
    tools?: Array<{ name?: string }>;
    summary?: string;
  };
  if (Array.isArray(r.tools)) {
    return `Discovered ${r.tools.length} official Swiggy MCP tools.`;
  }
  if (r.summary) return r.summary;
  const firstText = r.content?.find((c) => c.type === "text")?.text;
  if (firstText) {
    return firstText.replace(/\s+/g, " ").slice(0, 180);
  }
  return fallback;
}

/**
 * Probes official Swiggy MCP HTTP endpoints (https://mcp.swiggy.com/*),
 * exposes OAuth status, discovered tools, and persisted SQLite MCP logs.
 */
export async function GET(req: NextRequest) {
  const includeTools = req.nextUrl.searchParams.get("tools") === "1";
  const includeLogs = req.nextUrl.searchParams.get("logs") !== "0";

  const probe = await probeSwiggyEndpoints();
  const official = includeTools
    ? await listOfficialSwiggyTools()
    : { connected: probe.authenticated, tools: [], errors: {} };
  const traces = includeLogs ? getMcpLogsFromSqlite(30) : [];

  return NextResponse.json({
    ...probe,
    oauthManifestUrl: "https://github.com/Swiggy/swiggy-mcp-server-manifest",
    voiceAgentRepoUrl:
      "https://github.com/DeepBhupatkar/swiggy-voice-ai-agent-videosdk-mcp",
    squadMcpEndpoint: "/api/mcp/squad",
    squadTools: SQUAD_MCP_TOOLS.map((t) => ({
      name: t.name,
      server: t.server,
      description: t.description,
      inputSchema: t.inputSchema,
    })),
    officialTools: official.tools,
    officialToolErrors: official.errors,
    traces,
  });
}

export async function POST(req: NextRequest) {
  let body: {
    server?: McpToolTrace["server"];
    endpointUrl?: string;
    method?: "tools/list" | "tools/call";
    toolName?: string;
    arguments?: Record<string, unknown>;
    bearerToken?: string;
    mode?: SwiggyMode;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const server: McpToolTrace["server"] = body.server || "swiggy-dineout";
  const toolName = body.toolName || "get_saved_locations";
  const args = body.arguments ?? {};
  const mode: SwiggyMode = body.mode || "demo";
  const rpcMethod = body.method || "tools/call";

  const resolvedEndpoint =
    body.endpointUrl ||
    (server === "squad-protocol"
      ? "/api/mcp/squad"
      : OFFICIAL_SWIGGY_MCP_SERVERS[server as OfficialSwiggyServerName]);

  const officialUrls = Object.values(OFFICIAL_SWIGGY_MCP_SERVERS) as string[];
  if (
    body.endpointUrl &&
    body.endpointUrl !== "/api/mcp/squad" &&
    !officialUrls.includes(body.endpointUrl)
  ) {
    return NextResponse.json({ error: "Invalid Swiggy MCP endpoint" }, { status: 400 });
  }

  // Try official Swiggy MCP when in Live MCP mode targeting a Swiggy service
  if (
    mode === "live-mcp" &&
    server !== "squad-protocol" &&
    officialUrls.includes(resolvedEndpoint)
  ) {
    const liveRes = await callOfficialSwiggyMcp({
      endpointUrl: resolvedEndpoint,
      method: rpcMethod,
      toolName,
      arguments: args,
      overrideBearerToken: body.bearerToken,
    });

    if (liveRes.ok) {
      const summary = extractToolSummary(
        liveRes.result,
        `Executed ${toolName} on live ${server} (${resolvedEndpoint}).`
      );
      const trace: McpToolTrace = {
        id: `mcp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleTimeString("en-IN", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        server,
        endpoint: resolvedEndpoint,
        toolName,
        mode: "live-mcp",
        requestPayload: args,
        responseSummary: summary,
        responsePreview: JSON.stringify(liveRes.result, null, 2).slice(0, 1800),
        latencyMs: liveRes.latencyMs,
        status: "success",
      };
      appendMcpLogToSqlite(trace);
      return NextResponse.json({
        mode: "live-mcp",
        status: liveRes.status,
        trace,
        result: liveRes.result,
      });
    }

    // Fallback gracefully to local Squad Lock-In MCP simulator with explicit fallback notice
    const fallbackExec =
      rpcMethod === "tools/list"
        ? {
            server,
            summary: `Live ${server} needs Swiggy OAuth (${liveRes.error}). Returned ${SQUAD_MCP_TOOLS.length} local Squad MCP tools.`,
            data: { tools: SQUAD_MCP_TOOLS },
          }
        : executeSquadMcpTool(toolName, args, "live-mcp");

    const fallbackTrace: McpToolTrace = {
      id: `mcp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString("en-IN", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      server: fallbackExec.server,
      endpoint: `${resolvedEndpoint} -> /api/mcp/squad`,
      toolName,
      mode: "live-mcp",
      requestPayload: args,
      responseSummary: `${fallbackExec.summary} [Fallback: ${liveRes.error || "OAuth required"}]`,
      responsePreview: JSON.stringify(fallbackExec.data, null, 2).slice(0, 1500),
      latencyMs: liveRes.latencyMs,
      status: "fallback",
    };
    appendMcpLogToSqlite(fallbackTrace);

    return NextResponse.json({
      mode: "demo-fallback",
      status: liveRes.status,
      error: liveRes.error,
      trace: fallbackTrace,
      result: fallbackExec.data,
    });
  }

  // Local Squad Lock-In MCP execution (persists to SQLite + logs to mcp_logs)
  const localExec =
    rpcMethod === "tools/list"
      ? {
          server,
          summary: `Listed ${SQUAD_MCP_TOOLS.length} Squad Lock-In MCP tools.`,
          data: { tools: SQUAD_MCP_TOOLS },
        }
      : executeSquadMcpTool(toolName, args, mode);

  const trace: McpToolTrace = {
    id: `mcp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toLocaleTimeString("en-IN", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
    server: localExec.server,
    endpoint: "/api/mcp/squad",
    toolName,
    mode,
    requestPayload: args,
    responseSummary: localExec.summary,
    responsePreview: JSON.stringify(localExec.data, null, 2).slice(0, 1500),
    latencyMs: 12,
    status: "success",
  };

  return NextResponse.json({
    mode: "demo",
    status: 200,
    trace,
    result: localExec.data,
  });
}
