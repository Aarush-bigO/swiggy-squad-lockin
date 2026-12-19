import { NextRequest, NextResponse } from "next/server";
import { executeSquadMcpTool } from "@/lib/squad-mcp-server";
import { appendMcpLogToSqlite, queryRestaurantsFromSqlite } from "@/lib/sqlite-db";
import {
  callOfficialSwiggyMcp,
  OFFICIAL_SWIGGY_MCP_SERVERS,
  OfficialSwiggyServerName,
} from "@/lib/swiggy-mcp-client";
import { McpToolTrace, SwiggyMode } from "@/lib/types";
import { routeVoiceCommand, toNaturalSpeechText } from "@/lib/voice-router";

/**
 * Conversational Voice Agent endpoint mirroring DeepBhupatkar/swiggy-voice-ai-agent-videosdk-mcp.
 * Routes intent through Official Swiggy MCP (when in live-mcp mode with OAuth) or local Squad MCP,
 * and optionally enhances spoken phrasing via Gemini 2.5 Flash when GEMINI_API_KEY is configured.
 */
export async function POST(req: NextRequest) {
  try {
    let body: {
      transcript?: string;
      activeArea?: string;
      mode?: SwiggyMode;
    };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const transcript = (body.transcript || "").trim();
    if (!transcript) {
      return NextResponse.json({ error: "Empty transcript" }, { status: 400 });
    }

    const mode: SwiggyMode = body.mode || "demo";
    const restaurants = queryRestaurantsFromSqlite();
    const intent = routeVoiceCommand(
      transcript,
      restaurants,
      body.activeArea || "DB City Mall, MP Nagar"
    );

    let trace: McpToolTrace | undefined;
    let mcpOutcome: "live-mcp" | "demo-fallback" | "demo" = "demo";

    // Execute corresponding MCP tool (Official Swiggy MCP in live-mcp mode if OAuth connected, else Squad MCP)
    if (mode === "live-mcp" && intent.server !== "squad-protocol") {
      const endpointUrl =
        OFFICIAL_SWIGGY_MCP_SERVERS[intent.server as OfficialSwiggyServerName];
      const liveToolMap: Record<string, string> = {
        get_saved_locations:
          intent.server === "swiggy-dineout" ? "get_saved_locations" : "get_addresses",
        get_available_slots: "search_restaurants_dineout",
        update_food_cart: "search_menu",
        food_optimize_party_budget: "search_restaurants",
        get_restaurant_details: "search_restaurants_dineout",
        search_products: "search_products",
        flush_food_cart: "get_food_cart",
        get_food_cart: "get_food_cart",
      };
      const liveToolName = liveToolMap[intent.toolName] || intent.toolName;
      const liveRes = await callOfficialSwiggyMcp({
        endpointUrl,
        method: "tools/call",
        toolName: liveToolName,
        arguments: intent.payload,
      });

      if (liveRes.ok) {
        mcpOutcome = "live-mcp";
        trace = {
          id: `mcp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toLocaleTimeString("en-IN", {
            hour12: false,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
          server: intent.server,
          endpoint: endpointUrl,
          toolName: liveToolName,
          mode: "live-mcp",
          requestPayload: intent.payload,
          responseSummary: intent.replyText,
          responsePreview: JSON.stringify(liveRes.result, null, 2).slice(0, 1500),
          latencyMs: liveRes.latencyMs,
          status: "success",
        };
        appendMcpLogToSqlite(trace);
      } else {
        mcpOutcome = "demo-fallback";
        const localExec = executeSquadMcpTool(intent.toolName, intent.payload, "live-mcp");
        trace = {
          id: `mcp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toLocaleTimeString("en-IN", {
            hour12: false,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
          server: localExec.server,
          endpoint: `${endpointUrl} -> /api/mcp/squad`,
          toolName: intent.toolName,
          mode: "live-mcp",
          requestPayload: intent.payload,
          responseSummary: `${intent.replyText} [Fallback: ${liveRes.error || "OAuth required"}]`,
          responsePreview: JSON.stringify(localExec.data, null, 2).slice(0, 1500),
          latencyMs: liveRes.latencyMs,
          status: "fallback",
        };
        appendMcpLogToSqlite(trace);
      }
    } else {
      const localExec = executeSquadMcpTool(intent.toolName, intent.payload, mode);
      trace = {
        id: `mcp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleTimeString("en-IN", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        server: localExec.server,
        endpoint: "/api/mcp/squad",
        toolName: intent.toolName,
        mode,
        requestPayload: intent.payload,
        responseSummary: intent.replyText,
        responsePreview: JSON.stringify(localExec.data, null, 2).slice(0, 1500),
        latencyMs: 14,
        status: "success",
      };
    }

    // Optional Gemini 2.5 Flash enhancement for ultra-natural spoken phrasing if API key exists
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      try {
        const gRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `You are Squad Lock-In Voice Assistant (warm, concise friend tone, max 2 sentences, say prices in words not rupee symbols, Hinglish/English natural). User asked: "${transcript}". Action executed on Bhopal MCP: tool=${intent.toolName}, context="${intent.replyText}". Rewrite this naturally for spoken audio:`,
                    },
                  ],
                },
              ],
            }),
            signal: AbortSignal.timeout(4500),
          }
        );

        if (gRes.ok) {
          const gJson = (await gRes.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const aiLine = gJson?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (aiLine) {
            intent.replyText = aiLine;
            intent.spokenText = toNaturalSpeechText(aiLine);
          }
        }
      } catch {
        // Silent fallback to deterministic conversational phrasing
      }
    }

    return NextResponse.json({
      intent,
      trace,
      mcpOutcome,
      engine: geminiKey ? "gemini-2.5-flash+mcp" : "bhopal-mcp-router",
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
