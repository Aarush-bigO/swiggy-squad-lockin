import { NextRequest, NextResponse } from "next/server";
import { executeSquadMcpTool, SQUAD_MCP_TOOLS } from "@/lib/squad-mcp-server";

/**
 * Standard MCP (Model Context Protocol) JSON-RPC 2.0 Streamable HTTP Server
 * exposing Squad Lock-In, Party Planner, Mess-Skip, Portion Truth & Bhopal dining tools.
 * Can be registered in Cursor/VS Code/Claude or connected by agent/swiggy_mcp.py.
 */
export async function GET() {
  return NextResponse.json({
    name: "swiggy-squad-lockin-mcp",
    version: "1.0.0",
    protocolVersion: "2024-11-05",
    transport: "streamable-http",
    toolsCount: SQUAD_MCP_TOOLS.length,
    tools: SQUAD_MCP_TOOLS.map((t) => ({
      name: t.name,
      server: t.server,
      description: t.description,
      inputSchema: t.inputSchema,
    })),
  });
}

export async function POST(req: NextRequest) {
  let body: {
    jsonrpc?: string;
    id?: string | number | null;
    method?: string;
    params?: Record<string, unknown>;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } },
      { status: 400 }
    );
  }

  const rpcId = body.id ?? null;
  const sessionId =
    req.headers.get("mcp-session-id") || `squad-sess-${Date.now()}`;
  const headers = { "Mcp-Session-Id": sessionId };

  switch (body.method) {
    case "initialize": {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id: rpcId,
          result: {
            protocolVersion: "2024-11-05",
            capabilities: { tools: { listChanged: false } },
            serverInfo: {
              name: "swiggy-squad-lockin-mcp",
              version: "1.0.0",
            },
          },
        },
        { headers }
      );
    }

    case "notifications/initialized": {
      return new NextResponse(null, { status: 202, headers });
    }

    case "ping": {
      return NextResponse.json({ jsonrpc: "2.0", id: rpcId, result: {} }, { headers });
    }

    case "tools/list": {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id: rpcId,
          result: {
            tools: SQUAD_MCP_TOOLS.map((t) => ({
              name: t.name,
              description: t.description,
              inputSchema: t.inputSchema,
            })),
          },
        },
        { headers }
      );
    }

    case "tools/call": {
      const toolName = String(body.params?.name || "");
      const args = (body.params?.arguments as Record<string, unknown>) || {};
      if (!toolName) {
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id: rpcId,
            error: { code: -32602, message: "Missing params.name" },
          },
          { status: 400, headers }
        );
      }

      const exec = executeSquadMcpTool(toolName, args, "live-mcp");
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id: rpcId,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  { summary: exec.summary, ...exec.data },
                  null,
                  2
                ),
              },
            ],
            structuredContent: exec.data,
            isError: false,
          },
        },
        { headers }
      );
    }

    default: {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id: rpcId,
          error: {
            code: -32601,
            message: `Method not found: ${String(body.method)}`,
          },
        },
        { status: 400, headers }
      );
    }
  }
}
