"""
Squad Lock-In × Swiggy MCP — OAuth 2.1 + PKCE Unified Connection Layer.
Adapted from github.com/DeepBhupatkar/swiggy-voice-ai-agent-videosdk-mcp
and github.com/Swiggy/swiggy-mcp-server-manifest.

Connects to Swiggy Food, Instamart, and Dineout official MCP endpoints
(plus the local Squad Lock-In MCP server when running) using a single
unified MCPServiceProvider with tool deduplication and Gemini schema sanitization.

Usage:
  - Standalone OAuth login: python swiggy_mcp.py
  - Import in agent:        from swiggy_mcp import build_swiggy_mcp_servers
"""

import asyncio
import json
import logging
import os
import threading
import webbrowser
from contextlib import AsyncExitStack
from datetime import timedelta
from functools import partial
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from mcp import ClientSession
from mcp.client.auth import OAuthClientProvider, TokenStorage
from mcp.client.streamable_http import streamablehttp_client
from mcp.shared.auth import OAuthClientInformationFull, OAuthClientMetadata, OAuthToken

from videosdk.agents.mcp.mcp_server import MCPServiceProvider
from videosdk.agents.utils import ToolError, create_generic_mcp_adapter

logger = logging.getLogger(__name__)

TOKEN_FILE = Path(__file__).parent / ".swiggy_tokens.json"
WEB_TOKEN_FILE = Path(__file__).resolve().parent.parent / "data" / ".swiggy_tokens.json"
CALLBACK_PORT = 8765
CALLBACK_PATH = "/callback"
REDIRECT_URI = f"http://localhost:{CALLBACK_PORT}{CALLBACK_PATH}"

SWIGGY_MCP_ENDPOINTS = {
    "swiggy-food": "https://mcp.swiggy.com/food",
    "swiggy-instamart": "https://mcp.swiggy.com/im",
    "swiggy-dineout": "https://mcp.swiggy.com/dineout",
}
SQUAD_MCP_URL = os.getenv("SQUAD_MCP_URL", "http://localhost:3000/api/mcp/squad")


class FileTokenStorage(TokenStorage):
    """Stores Swiggy MCP OAuth tokens locally and syncs with the web app token file."""

    def __init__(self, path: Path = TOKEN_FILE):
        self._path = path
        self._data = self._load()

    def _load(self) -> dict:
        for candidate in (self._path, WEB_TOKEN_FILE):
            if candidate.exists():
                try:
                    data = json.loads(candidate.read_text(encoding="utf-8"))
                    if data.get("tokens"):
                        return data
                except (json.JSONDecodeError, OSError):
                    continue
        if self._path.exists():
            try:
                return json.loads(self._path.read_text(encoding="utf-8"))
            except (json.JSONDecodeError, OSError):
                return {}
        return {}

    def _save(self):
        serialized = json.dumps(self._data, indent=2, default=str)
        self._path.write_text(serialized, encoding="utf-8")
        try:
            WEB_TOKEN_FILE.parent.mkdir(parents=True, exist_ok=True)
            WEB_TOKEN_FILE.write_text(serialized, encoding="utf-8")
        except OSError:
            pass

    async def get_tokens(self) -> OAuthToken | None:
        raw = self._data.get("tokens")
        if not raw:
            return None
        allowed = {k: v for k, v in raw.items() if k in OAuthToken.model_fields}
        return OAuthToken(**allowed)

    async def set_tokens(self, tokens: OAuthToken) -> None:
        self._data["tokens"] = tokens.model_dump()
        self._save()
        logger.info("Swiggy MCP tokens saved successfully")

    async def get_client_info(self) -> OAuthClientInformationFull | None:
        raw = self._data.get("client_info")
        if not raw:
            return None
        allowed = {
            k: v for k, v in raw.items() if k in OAuthClientInformationFull.model_fields
        }
        return OAuthClientInformationFull(**allowed)

    async def set_client_info(self, client_info: OAuthClientInformationFull) -> None:
        self._data["client_info"] = client_info.model_dump()
        self._save()
        logger.info("Swiggy OAuth client info saved")


_auth_result = {"code": None, "state": None, "event": threading.Event()}


class _CallbackHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path != CALLBACK_PATH:
            self.send_response(404)
            self.end_headers()
            return

        params = parse_qs(parsed.query)
        code = params.get("code", [None])[0]
        state = params.get("state", [None])[0]

        if code:
            _auth_result["code"] = code
            _auth_result["state"] = state
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(
                b"<html><body style='font-family:sans-serif;text-align:center;padding:60px'>"
                b"<h2>Squad Lock-In Swiggy MCP Connected!</h2>"
                b"<p>You may close this tab and return to your terminal.</p></body></html>"
            )
        else:
            error = params.get("error", ["unknown"])[0]
            self.send_response(400)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(
                f"<html><body><h2>Swiggy Login Failed: {error}</h2></body></html>".encode(
                    "utf-8"
                )
            )
        _auth_result["event"].set()

    def log_message(self, format, *args):
        return


async def _redirect_handler(auth_url: str) -> None:
    """Async OAuth redirect handler that opens the Swiggy login URL."""
    logger.info("Opening browser for Swiggy OAuth login...")
    print(f"\nOpening browser for Swiggy login...\n{auth_url}\n")
    webbrowser.open(auth_url)


async def _callback_handler() -> tuple[str, str | None]:
    """Async local HTTP server waiting up to 180s for the OAuth callback."""
    _auth_result["code"] = None
    _auth_result["state"] = None
    _auth_result["event"].clear()

    server = HTTPServer(("localhost", CALLBACK_PORT), _CallbackHandler)
    server_thread = threading.Thread(target=server.serve_forever, daemon=True)
    server_thread.start()

    try:
        loop = asyncio.get_running_loop()
        completed = await loop.run_in_executor(
            None, lambda: _auth_result["event"].wait(timeout=180)
        )
        if not completed or not _auth_result["code"]:
            raise RuntimeError("OAuth callback timed out or did not receive authorization code")
        return str(_auth_result["code"]), _auth_result["state"]
    finally:
        server.shutdown()
        server.server_close()


def create_oauth_provider(server_url: str = "https://mcp.swiggy.com") -> OAuthClientProvider:
    """Create an OAuth 2.1 + PKCE client provider for Swiggy MCP."""
    storage = FileTokenStorage()
    client_metadata = OAuthClientMetadata(
        redirect_uris=[REDIRECT_URI],
        token_endpoint_auth_method="none",
        grant_types=["authorization_code", "refresh_token"],
        response_types=["code"],
        client_name="Squad Lock-In Voice MCP",
        scope="mcp:tools mcp:resources mcp:prompts",
    )
    return OAuthClientProvider(
        server_url=server_url,
        client_metadata=client_metadata,
        storage=storage,
        redirect_handler=_redirect_handler,
        callback_handler=_callback_handler,
        timeout=120.0,
    )


def _sanitize_schema(schema: dict) -> dict:
    """Recursively normalize JSON schemas for Google Gemini tool calling."""
    if not isinstance(schema, dict):
        return {}
    cleaned = {}
    for k, v in schema.items():
        if isinstance(v, dict):
            cleaned[k] = _sanitize_schema(v)
        elif isinstance(v, list) and k == "type":
            cleaned[k] = v[0] if len(v) == 1 else "string"
        elif isinstance(v, list) and k == "enum":
            cleaned[k] = [str(x) for x in v]
        else:
            cleaned[k] = v
    if "properties" in cleaned and isinstance(cleaned["properties"], dict):
        for prop_name, prop_val in cleaned["properties"].items():
            cleaned["properties"][prop_name] = _sanitize_schema(prop_val)
    return cleaned


async def _route_tool_call(tool_executor, session: ClientSession, tool_name: str, parameters: dict):
    """Execute a tool call on its owning MCP ClientSession."""
    try:
        result = await session.call_tool(tool_name, parameters)
        return tool_executor._process_tool_result(tool_name, result)
    except ToolError:
        raise
    except Exception as exc:
        raise ToolError(f"Tool execution failed for '{tool_name}': {exc}") from exc


class SwiggyMCPServer(MCPServiceProvider):
    """Unified MCP provider for Swiggy Food, Instamart, Dineout, and Squad Lock-In MCP."""

    def __init__(self, include_squad_server: bool = True):
        super().__init__(connection_timeout=300.0)
        self.auth = create_oauth_provider()
        self.include_squad_server = include_squad_server
        self._extra_sessions: dict[str, ClientSession] = {}
        self._extra_stacks: list[AsyncExitStack] = []

    def get_stream_provider(self):
        return streamablehttp_client(
            url=SWIGGY_MCP_ENDPOINTS["swiggy-food"],
            timeout=timedelta(seconds=30),
            sse_read_timeout=timedelta(seconds=300),
            auth=self.auth,
        )

    async def connect(self):
        await super().connect()
        logger.info("Connected to swiggy-food (primary)")

        for name, url in SWIGGY_MCP_ENDPOINTS.items():
            if name == "swiggy-food":
                continue
            stack = AsyncExitStack()
            try:
                streams = await stack.enter_async_context(
                    streamablehttp_client(
                        url=url,
                        timeout=timedelta(seconds=30),
                        sse_read_timeout=timedelta(seconds=300),
                        auth=self.auth,
                    )
                )
                session = await stack.enter_async_context(
                    ClientSession(
                        streams[0],
                        streams[1],
                        read_timeout_seconds=timedelta(seconds=300),
                    )
                )
                await session.initialize()
                self._extra_stacks.append(stack)
                self._extra_sessions[name] = session
                logger.info("Connected to %s (%s)", name, url)
            except Exception as exc:
                await stack.aclose()
                logger.warning("Failed to connect optional endpoint %s: %s", name, exc)

        if self.include_squad_server and SQUAD_MCP_URL:
            stack = AsyncExitStack()
            try:
                streams = await stack.enter_async_context(
                    streamablehttp_client(
                        url=SQUAD_MCP_URL,
                        timeout=timedelta(seconds=10),
                        sse_read_timeout=timedelta(seconds=60),
                    )
                )
                session = await stack.enter_async_context(
                    ClientSession(
                        streams[0],
                        streams[1],
                        read_timeout_seconds=timedelta(seconds=60),
                    )
                )
                await session.initialize()
                self._extra_stacks.append(stack)
                self._extra_sessions["squad-lockin"] = session
                logger.info("Connected to Squad Lock-In MCP (%s)", SQUAD_MCP_URL)
            except Exception as exc:
                await stack.aclose()
                logger.info("Local Squad MCP not running (%s): %s", SQUAD_MCP_URL, exc)

    async def get_available_tools(self):
        if not self.is_ready:
            raise RuntimeError("SwiggyMCPServer is not connected")

        if self.tool_registry.has_valid_cache():
            return self.tool_registry.get_cached_tools()

        all_sessions: dict[str, ClientSession] = {"swiggy-food": self.connection_mgr.session}
        all_sessions.update(self._extra_sessions)

        seen_names: set[str] = set()
        framework_tools = []

        for svc_name, session in all_sessions.items():
            mcp_tools = await session.list_tools()
            for tool in mcp_tools.tools:
                if tool.name in seen_names:
                    logger.debug("Skipping duplicate tool '%s' from %s", tool.name, svc_name)
                    continue
                seen_names.add(tool.name)

                schema = _sanitize_schema(tool.inputSchema or {})
                executor = partial(_route_tool_call, self.tool_executor, session, tool.name)
                adapted = create_generic_mcp_adapter(
                    tool_name=tool.name,
                    tool_description=tool.description or tool.name,
                    input_schema=schema,
                    client_call_function=executor,
                )
                framework_tools.append(adapted)

        self.tool_registry.update_cache(framework_tools)
        logger.info(
            "Registered %d unique tools across %d MCP servers",
            len(framework_tools),
            len(all_sessions),
        )
        return framework_tools

    async def disconnect(self):
        for stack in self._extra_stacks:
            try:
                await stack.aclose()
            except Exception as exc:
                logger.warning("Error closing extra MCP session: %s", exc)
        self._extra_sessions.clear()
        self._extra_stacks.clear()
        await super().disconnect()

    def __repr__(self):
        return f"SwiggyMCPServer(services={list(SWIGGY_MCP_ENDPOINTS.keys())})"


def build_swiggy_mcp_servers() -> list[SwiggyMCPServer]:
    """Build the unified Swiggy + Squad Lock-In MCP provider."""
    server = SwiggyMCPServer()
    logger.info("Configured unified Swiggy MCP: %s", list(SWIGGY_MCP_ENDPOINTS.keys()))
    return [server]


async def _test_login():
    """Standalone OAuth login verifier mirroring DeepBhupatkar/swiggy-voice-ai-agent-videosdk-mcp."""
    print("=" * 52)
    print("  SWIGGY MCP OAUTH 2.1 + PKCE LOGIN")
    print("=" * 52)

    auth = create_oauth_provider()
    for name, url in SWIGGY_MCP_ENDPOINTS.items():
        print(f"\nConnecting to {name} ({url})...")
        async with streamablehttp_client(
            url=url,
            timeout=timedelta(seconds=30),
            sse_read_timeout=timedelta(seconds=60),
            auth=auth,
        ) as streams:
            async with ClientSession(streams[0], streams[1]) as session:
                await session.initialize()
                tools = await session.list_tools()
                print(f"Connected {name}! Found {len(tools.tools)} tools:")
                for tool in tools.tools:
                    print(f"  - {tool.name}: {(tool.description or '')[:60]}")

    print(f"\nTokens saved to: {TOKEN_FILE}")
    print("You can now run `python swiggy_voice_agent.py` or use Live MCP in the web app.")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(_test_login())
