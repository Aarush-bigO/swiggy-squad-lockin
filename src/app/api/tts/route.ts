import { NextRequest, NextResponse } from "next/server";

/**
 * Neural Human-Voice TTS endpoint.
 * Mirrors Cartesia / OpenAI neural voice pipeline when keys exist in .env.local,
 * cleanly signalling browser natural-voice fallback otherwise.
 */
export async function POST(req: NextRequest) {
  try {
    let text = "";
    try {
      const body = (await req.json()) as { text?: string };
      text = body?.text || "";
    } catch {
      return NextResponse.json({ mode: "web-neural" });
    }
    const cleanText = text.trim().slice(0, 500);
    if (!cleanText) {
      return NextResponse.json({ mode: "web-neural" });
    }

    const openaiKey = process.env.OPENAI_API_KEY;
    if (openaiKey) {
      const res = await fetch("https://api.openai.com/v1/audio/speech", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openaiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "tts-1",
          voice: "nova",
          input: cleanText,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const audioBuffer = await res.arrayBuffer();
        return new NextResponse(audioBuffer, {
          status: 200,
          headers: { "Content-Type": "audio/mpeg" },
        });
      }
    }

    const cartesiaKey = process.env.CARTESIA_API_KEY;
    if (cartesiaKey) {
      const res = await fetch("https://api.cartesia.ai/tts/bytes", {
        method: "POST",
        headers: {
          "X-API-Key": cartesiaKey,
          "Cartesia-Version": "2024-06-10",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model_id: "sonic-english",
          transcript: cleanText,
          voice: { mode: "id", id: "a0e99841-438c-4a64-b679-ae501e7d6091" },
          output_format: { container: "mp3", bit_rate: 128000, sample_rate: 44100 },
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const audioBuffer = await res.arrayBuffer();
        return new NextResponse(audioBuffer, {
          status: 200,
          headers: { "Content-Type": "audio/mpeg" },
        });
      }
    }

    return NextResponse.json({ mode: "web-neural" });
  } catch {
    return NextResponse.json({ mode: "web-neural" });
  }
}
