import { NextRequest, NextResponse } from "next/server";
import { completeSwiggyOAuth } from "@/lib/swiggy-mcp-client";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * OAuth 2.1 + PKCE Redirect Callback handler for Swiggy MCP (http://localhost:3000/callback).
 */
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const oauthError = searchParams.get("error");
  const errorDesc = searchParams.get("error_description");

  if (oauthError) {
    const safeErr = escapeHtml(`${oauthError}: ${errorDesc || "Authorization denied"}`);
    return new NextResponse(
      `<!doctype html><html><body style="font-family:system-ui,sans-serif;padding:48px;text-align:center;background:#fff;">
        <h2 style="color:#e11d48;">Swiggy MCP Login Failed</h2>
        <p style="color:#475569;">${safeErr}</p>
        <a href="/" style="display:inline-block;margin-top:16px;padding:10px 20px;background:#FF5200;color:#fff;border-radius:12px;text-decoration:none;font-weight:700;">Return to Squad Lock-In</a>
      </body></html>`,
      { status: 400, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  if (!code || !state) {
    return new NextResponse(
      `<!doctype html><html><body style="font-family:system-ui,sans-serif;padding:48px;text-align:center;">
        <h2>Missing OAuth authorization parameters</h2>
        <a href="/" style="color:#FF5200;font-weight:700;">Back to Squad Lock-In</a>
      </body></html>`,
      { status: 400, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  try {
    await completeSwiggyOAuth(code, state);
    return new NextResponse(
      `<!doctype html><html><body style="font-family:system-ui,sans-serif;padding:48px;text-align:center;background:#F5F5F7;">
        <div style="max-width:420px;margin:40px auto;background:#fff;padding:32px;border-radius:24px;box-shadow:0 10px 30px rgba(0,0,0,.08);">
          <div style="font-size:32px;margin-bottom:8px;">✅</div>
          <h2 style="margin:0 0 8px;color:#02060C;">Swiggy MCP Connected!</h2>
          <p style="margin:0 0 20px;color:#475569;font-size:14px;">OAuth 2.1 PKCE tokens saved locally. Food, Dineout &amp; Instamart tools are ready.</p>
          <a href="/" style="display:inline-block;padding:10px 22px;background:#FF5200;color:#fff;border-radius:12px;text-decoration:none;font-weight:700;font-size:14px;">Return to App</a>
        </div>
        <script>
          if (window.opener) {
            window.opener.postMessage({ type: "swiggy-mcp-oauth-complete" }, window.location.origin);
            setTimeout(() => window.close(), 1200);
          }
        </script>
      </body></html>`,
      { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  } catch (err) {
    const safeMsg = escapeHtml(err instanceof Error ? err.message : String(err));
    return new NextResponse(
      `<!doctype html><html><body style="font-family:system-ui,sans-serif;padding:48px;text-align:center;">
        <h2 style="color:#e11d48;">Swiggy OAuth Exchange Error</h2>
        <p>${safeMsg}</p>
        <a href="/" style="color:#FF5200;font-weight:700;">Return to App</a>
      </body></html>`,
      { status: 400, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }
}
