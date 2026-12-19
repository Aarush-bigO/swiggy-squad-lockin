import { NextRequest, NextResponse } from "next/server";
import {
  clearStoredSwiggyAuth,
  getSwiggyAuthStatus,
  saveManualBearerToken,
  startSwiggyOAuth,
} from "@/lib/swiggy-mcp-client";

export async function GET(req: NextRequest) {
  const action = req.nextUrl.searchParams.get("action");
  if (action === "start") {
    try {
      const origin = req.nextUrl.origin;
      const started = await startSwiggyOAuth(origin);
      return NextResponse.json({
        ...started,
        auth: getSwiggyAuthStatus(),
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : String(err) },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ auth: getSwiggyAuthStatus() });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?: "save_token" | "disconnect";
      bearerToken?: string;
    };

    if (body.action === "disconnect") {
      clearStoredSwiggyAuth();
      return NextResponse.json({ ok: true, auth: getSwiggyAuthStatus() });
    }

    if (body.bearerToken && body.bearerToken.trim()) {
      saveManualBearerToken(body.bearerToken);
      return NextResponse.json({ ok: true, auth: getSwiggyAuthStatus() });
    }

    return NextResponse.json(
      { error: "Provide bearerToken or action='disconnect'" },
      { status: 400 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
}

export async function DELETE() {
  clearStoredSwiggyAuth();
  return NextResponse.json({ ok: true, auth: getSwiggyAuthStatus() });
}
