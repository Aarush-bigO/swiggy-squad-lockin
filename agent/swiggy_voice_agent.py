"""
Squad Lock-In Live Voice Agent Worker (VideoSDK + Gemini Realtime Native Audio + Swiggy MCP).
Based on github.com/DeepBhupatkar/swiggy-voice-ai-agent-videosdk-mcp.

Run:
  pip install -r requirements.txt
  python swiggy_voice_agent.py
Then connect in VideoSDK Playground: https://playground.videosdk.live
"""

import logging
from dotenv import load_dotenv
from videosdk.agents import Agent, AgentSession, JobContext, Pipeline, RoomOptions, WorkerJob
from videosdk.plugins.google import GeminiLiveConfig, GeminiRealtime

from instructions import GOODBYE, GREETING, SWIGGY_AGENT_INSTRUCTIONS
from swiggy_mcp import build_swiggy_mcp_servers

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)


class SquadLockInVoiceAgent(Agent):
    def __init__(self):
        super().__init__(
            instructions=SWIGGY_AGENT_INSTRUCTIONS,
            mcp_servers=build_swiggy_mcp_servers(),
        )

    async def on_enter(self):
        await self.session.say(GREETING)

    async def on_exit(self):
        await self.session.say(GOODBYE)


async def entrypoint(ctx: JobContext):
    # Gemini Realtime Native Audio for human-like low-latency speech (no robotic TTS)
    model = GeminiRealtime(
        model="gemini-3.1-flash-live-preview",
        config=GeminiLiveConfig(
            voice="Leda",
            response_modalities=["AUDIO"],
        ),
    )

    pipeline = Pipeline(llm=model)
    agent = SquadLockInVoiceAgent()

    session = AgentSession(agent=agent, pipeline=pipeline)
    await session.start(wait_for_participant=True, run_until_shutdown=True)


def make_context() -> JobContext:
    return JobContext(
        room_options=RoomOptions(
            name="Squad Lock-In Voice MCP Agent",
            playground=True,
        )
    )


if __name__ == "__main__":
    job = WorkerJob(entrypoint=entrypoint, jobctx=make_context)
    job.start()
