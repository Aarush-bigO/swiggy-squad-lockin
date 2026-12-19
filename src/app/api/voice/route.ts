import { NextRequest, NextResponse } from "next/server";
import { queryRestaurantsFromSqlite } from "@/lib/sqlite-db";
import { routeVoiceCommand, toNaturalSpeechText } from "@/lib/voice-router";

/**
 * Conversational Voice Agent endpoint mirroring DeepBhupatkar/swiggy-voice-ai-agent-videosdk-mcp.
 * Uses Google Gemini when GEMINI_API_KEY is configured, otherwise runs our stateful Bhopal MCP router.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      transcript: string;
      activeArea?: string;
    };

    const transcript = (body.transcript || "").trim();
    if (!transcript) {
      return NextResponse.json({ error: "Empty transcript" }, { status: 400 });
    }

    const restaurants = queryRestaurantsFromSqlite();
    const intent = routeVoiceCommand(
      transcript,
      restaurants,
      body.activeArea || "DB City Mall, MP Nagar"
    );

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
      engine: geminiKey ? "gemini-2.5-flash+mcp" : "bhopal-mcp-router",
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
