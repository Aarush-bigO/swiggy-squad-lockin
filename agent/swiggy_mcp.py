"""
Squad Lock-In × Swiggy MCP — OAuth 2.0 + PKCE Unified Connection Layer.
Adapted from github.com/DeepBhupatkar/swiggy-voice-ai-agent-videosdk-mcp
for Swiggy Food, Instamart, and Dineout official MCP endpoints.
"""

import json
import logging
import threading
import webbrowser
from contextlib import AsyncExitStack
from datetime import timedelta
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from mcp import ClientSession
from mcp.client.auth import OAuthClientProvider, TokenStorage
from mcp.client.streamable_http import streamablehttp_client
from mcp.shared.auth import OAuthClientInformationFull, OAuthClientMetadata, OAuthToken
from videosdk.agents.mcp.mcp_server import MCPServiceProvider

logger = logging.getLogger(__name__)

TOKEN_FILE = Path(__file__).parent / ".swiggy_tokens.json"
CALLBACK_PORT = 8765
CALLBACK_PATH = "/callback"
REDIRECT_URI = f"http://localhost:{CALLBACK_PORT}{CALLBACK_PATH}"

SWIGGY_MCP_ENDPOINTS = {
    "swiggy-food": "https://mcp.swiggy.com/food",
    "swiggy-instamart": "https://mcp.swiggy.com/im",
    "swiggy-dineout": "https://mcp.swiggy.com/dineout",
}


class FileTokenStorage(TokenStorage):
    """Stores Swiggy MCP OAuth tokens locally for reuse."""

    def __init__(self, path: Path = TOKEN_FILE):
        self._path = path
        self._data = self._load()

    def _load(self) -> dict:
        if self._path.exists():
            try:
                return json.loads(self._path.read_text())
            except (json.JSONDecodeError, OSError):
                return {}
        return {}

    def _save(self):
        self._path.write_text(json.dumps(self._data, indent=2, default=str))

    async def get_tokens(self) -> OAuthToken | None:
        raw = self._data.get("tokens")
        return OAuthToken(**raw) if raw else None

    async def set_tokens(self, tokens: OAuthToken) -> None:
        self._data["tokens"] = tokens.model_dump()
        self._save()

    async def get_client_info(self) -> OAuthClientInformationFull | None:
        raw = self._data.get("client_info")
        return OAuthClientInformationFull(**raw) if raw else None

    async def set_client_info(self, client_info: OAuthClientInformationFull) -> None:
        self._data["client_info"] = client_info.model_dump()
        self._save()


def _run_oauth_callback_server() -> tuple[str | None, str | None]:
    result = {"code": None, "state": None}
    event = threading.Event()

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            parsed = urlparse(self.path)
            if parsed.path == CALLBACK_PATH:
                qs = parse_qs(parsed.query)
                result["code"] = qs.get("code", [None])[0]
                result["state"] = qs.get("state", [None])[0]
                self.send_response(200)
                self.send_header("Content-type", "text/html")
                self.end_headers()
                self.wfile.write(b"<h2>Squad Lock-In MCP Connected! You may close this tab.</h2>")
                event.set()

        def log_message(self, format, *args):
            return

    server = HTTPServer(("127.0.0.1", CALLBACK_PORT), Handler)
    server.timeout = 120
    while not event.is_set():
        server.handle_request()
    return result["code"], result["state"]


def build_swiggy_mcp_servers() -> list[MCPServiceProvider]:
    """Builds authenticated Streamable HTTP Swiggy MCP providers."""
    storage = FileTokenStorage()
    oauth = OAuthClientProvider(
        server_url=SWIGGY_MCP_ENDPOINTS["swiggy-dineout"],
        client_metadata=OAuthClientMetadata(
            client_name="Squad Lock-In Voice MCP",
            redirect_uris=[REDIRECT_URI],
            grant_types=["authorization_code", "refresh_token"],
            response_types=["code"],
        ),
        storage=storage,
        redirect_handler=lambda url: webbrowser.open(url),
        callback_handler=lambda: _run_oauth_callback_server(),
    )
    return [
        MCPServiceProvider(
            url=url,
            auth=oauth,
            connection_timeout=timedelta(seconds=30),
        )
        for url in SWIGGY_MCP_ENDPOINTS.values()
    ]
