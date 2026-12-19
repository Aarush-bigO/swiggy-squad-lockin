"""
Squad Lock-In Live Voice Agent Worker (VideoSDK + Swiggy MCP + Squad Protocol).
Aligned with github.com/DeepBhupatkar/swiggy-voice-ai-agent-videosdk-mcp.

Modes:
  python swiggy_voice_agent.py                  # Gemini Realtime Native Audio (default)
  python swiggy_voice_agent.py --mode pipeline  # Deepgram STT + Google LLM + Cartesia TTS
  python swiggy_voice_agent.py --mode phone     # SIP Telephony & WhatsApp Voice Agent
"""

import argparse
import logging
import os

import httpx
from dotenv import load_dotenv
from videosdk.agents import (
    Agent,
    AgentSession,
    JobContext,
    Options,
    Pipeline,
    RoomOptions,
    WorkerJob,
    function_tool,
)

from instructions import GOODBYE, GREETING, SWIGGY_AGENT_INSTRUCTIONS
from swiggy_mcp import build_swiggy_mcp_servers

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

SQUAD_API_BASE_URL = os.getenv("SQUAD_API_BASE_URL", "http://localhost:3000").rstrip("/")
AGENT_MODE = "realtime"


@function_tool(description="Optimize a Bhopal group meal combo for a headcount and rupee budget")
async def optimize_bhopal_party_budget(
    headcount: int,
    total_budget: int,
    veg_only: bool = False,
) -> str:
    async with httpx.AsyncClient(timeout=8.0) as client:
        res = await client.post(
            f"{SQUAD_API_BASE_URL}/api/party-plan",
            json={
                "headcount": headcount,
                "totalBudget": total_budget,
                "vegOnly": veg_only,
            },
        )
        res.raise_for_status()
        data = res.json()
        top = (data.get("plans") or [])[:3]
        return str({"totalMatches": data.get("totalMatches", 0), "topPlans": top})


@function_tool(description="Get the live hostel mess-skip poll percentage and unlocked Tue-Thu flash deals")
async def check_mess_skip_deals() -> str:
    async with httpx.AsyncClient(timeout=8.0) as client:
        res = await client.post(
            f"{SQUAD_API_BASE_URL}/api/mcp",
            json={
                "server": "squad-protocol",
                "toolName": "campus_mess_signal_deals",
                "mode": "demo",
                "arguments": {},
            },
        )
        res.raise_for_status()
        return str(res.json().get("result", {}))


@function_tool(description="Get active Squad Lock-In UPI escrow session status and locked seat count")
async def get_squad_session_status() -> str:
    async with httpx.AsyncClient(timeout=8.0) as client:
        res = await client.get(f"{SQUAD_API_BASE_URL}/api/squad")
        res.raise_for_status()
        return str(res.json())


@function_tool(description="Verify the next pending friend's 99 rupee UPI lock or lock all seats")
async def verify_squad_upi_lock(lock_all: bool = False) -> str:
    async with httpx.AsyncClient(timeout=8.0) as client:
        res = await client.patch(
            f"{SQUAD_API_BASE_URL}/api/squad",
            json={"action": "lock_all" if lock_all else "lock_next"},
        )
        res.raise_for_status()
        return str(res.json())


class SquadLockInVoiceAgent(Agent):
    def __init__(self):
        super().__init__(
            instructions=SWIGGY_AGENT_INSTRUCTIONS,
            mcp_servers=build_swiggy_mcp_servers(),
            tools=[
                optimize_bhopal_party_budget,
                check_mess_skip_deals,
                get_squad_session_status,
                verify_squad_upi_lock,
            ],
        )

    async def on_enter(self):
        await self.session.say(GREETING)

    async def on_exit(self):
        await self.session.say(GOODBYE)


def _build_pipeline(mode: str) -> Pipeline:
    if mode == "pipeline":
        from videosdk.agents.inference import TurnV2
        from videosdk.agents.plugins import CartesiaTTS, DeepgramSTT, GoogleLLM, SileroVAD

        return Pipeline(
            stt=DeepgramSTT(),
            llm=GoogleLLM(),
            tts=CartesiaTTS(),
            vad=SileroVAD(),
            turn_detector=TurnV2(),
        )

    from videosdk.plugins.google import GeminiLiveConfig, GeminiRealtime

    model = GeminiRealtime(
        model="gemini-3.1-flash-live-preview",
        config=GeminiLiveConfig(
            voice="Leda",
            response_modalities=["AUDIO"],
        ),
    )
    return Pipeline(llm=model)


async def entrypoint(ctx: JobContext):
    pipeline = _build_pipeline(AGENT_MODE)
    agent = SquadLockInVoiceAgent()
    session = AgentSession(agent=agent, pipeline=pipeline)
    await session.start(wait_for_participant=True, run_until_shutdown=True)


def make_context() -> JobContext:
    if AGENT_MODE == "phone":
        return JobContext(room_options=RoomOptions())
    return JobContext(
        room_options=RoomOptions(
            name="Squad Lock-In Voice MCP Agent",
            playground=True,
        )
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run Squad Lock-In Voice MCP Agent")
    parser.add_argument(
        "--mode",
        choices=["realtime", "pipeline", "phone"],
        default="realtime",
        help="realtime=Gemini Live, pipeline=Deepgram+Google+Cartesia, phone=SIP/WhatsApp",
    )
    args = parser.parse_args()
    AGENT_MODE = args.mode

    if AGENT_MODE == "phone":
        options = Options(
            agent_id="SwiggyVoiceAgent",
            register=True,
            max_processes=10,
            host="localhost",
            port=8081,
        )
        job = WorkerJob(entrypoint=entrypoint, jobctx=make_context, options=options)
    else:
        job = WorkerJob(entrypoint=entrypoint, jobctx=make_context)

    job.start()
