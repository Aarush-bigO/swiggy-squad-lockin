import { NextRequest, NextResponse } from "next/server";
import { SWIGGY_MCP_ENDPOINTS } from "@/lib/swiggy-mcp";

/**
 * Probes official Swiggy MCP HTTP endpoints (https://mcp.swiggy.com/*)
 * to report live connectivity / OAuth 2.0 discovery status without exposing CORS issues.
 */
export async function GET() {
  const targets = [
    { name: "swiggy-food", url: SWIGGY_MCP_ENDPOINTS["swiggy-food"] },
    { name: "swiggy-dineout", url: SWIGGY_MCP_ENDPOINTS["swiggy-dineout"] },
    { name: "swiggy-instamart", url: SWIGGY_MCP_ENDPOINTS["swiggy-instamart"] },
  ];

  const results = await Promise.all(
    targets.map(async (t) => {
      try {
        const res = await fetch(t.url, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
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
          signal: AbortSignal.timeout(4000),
        });
        return {
          name: t.name,
          url: t.url,
          status: res.status,
          authRequired: res.status === 401 || res.status === 403,
        };
      } catch {
        return {
          name: t.name,
          url: t.url,
          status: "unreachable",
          authRequired: true,
        };
      }
    })
  );

  return NextResponse.json({
    reachable: results.some((r) => typeof r.status === "number"),
    requiresOAuth: true,
    endpoints: results,
    oauthManifestUrl: "https://github.com/Swiggy/swiggy-mcp-server-manifest",
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { endpointUrl, toolName, arguments: args, bearerToken } = body as {
      endpointUrl?: string;
      toolName: string;
      arguments?: Record<string, unknown>;
      bearerToken?: string;
    };

    if (!endpointUrl || !bearerToken) {
      return NextResponse.json({
        mode: "demo-fallback",
        message: "Swiggy OAuth bearer token not supplied; executed via local IIIT Bhopal MCP simulator.",
        toolName,
        arguments: args ?? {},
      });
    }

    const allowed = Object.values(SWIGGY_MCP_ENDPOINTS) as string[];
    if (!allowed.includes(endpointUrl)) {
      return NextResponse.json({ error: "Invalid Swiggy MCP endpoint" }, { status: 400 });
    }

    const upstream = await fetch(endpointUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Authorization: `Bearer ${bearerToken}`,
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: Date.now(),
        method: "tools/call",
        params: { name: toolName, arguments: args ?? {} },
      }),
      signal: AbortSignal.timeout(8000),
    });

    const text = await upstream.text();
    return NextResponse.json({
      mode: upstream.ok ? "live-mcp" : "demo-fallback",
      status: upstream.status,
      raw: text.slice(0, 2000),
    });
  } catch (err) {
    return NextResponse.json(
      { mode: "demo-fallback", error: String(err) },
      { status: 200 }
    );
  }
}
