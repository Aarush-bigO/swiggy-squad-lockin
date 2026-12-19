"use client";

import React, { useState } from "react";
import { X, Terminal, RefreshCw, ShieldCheck, ExternalLink } from "lucide-react";
import { McpToolTrace } from "@/lib/types";
import { probeLiveSwiggyMcp, SWIGGY_MCP_ENDPOINTS } from "@/lib/swiggy-mcp";

interface McpInspectorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  traces: McpToolTrace[];
}

export default function McpInspectorDrawer({
  isOpen,
  onClose,
  traces,
}: McpInspectorDrawerProps) {
  const [probing, setProbing] = useState(false);
  const [probeResult, setProbeResult] = useState<Array<{
    name: string;
    url: string;
    status: number | string;
    authRequired: boolean;
  }> | null>(null);

  if (!isOpen) return null;

  const handleProbe = async () => {
    setProbing(true);
    const res = await probeLiveSwiggyMcp();
    setProbeResult(res.endpoints);
    setProbing(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-lg bg-slate-950 text-slate-100 h-full flex flex-col shadow-2xl">
        {/* Top Bar */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-[#0EAF79]" />
            <div>
              <h2 className="font-bold text-sm text-white">
                Swiggy MCP Live Tool Inspector
              </h2>
              <p className="text-[11px] text-slate-400">
                JSON-RPC 2.0 · Official Swiggy MCP + Squad Protocol
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Endpoint Probe */}
        <div className="p-4 border-b border-slate-800 bg-slate-900/70 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0EAF79]" />
              Official Swiggy MCP Manifest Endpoints
            </span>
            <button
              onClick={handleProbe}
              disabled={probing}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FF5200] hover:bg-[#e54900] text-white text-[11px] font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${probing ? "animate-spin" : ""}`} />
              <span>{probing ? "Probing..." : "Ping Live MCP"}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-1.5 text-[11px] font-mono">
            {(probeResult ||
              Object.entries(SWIGGY_MCP_ENDPOINTS)
                .filter(([k]) => k !== "squad-protocol")
                .map(([name, url]) => ({
                  name,
                  url,
                  status: "ready (OAuth PKCE)",
                  authRequired: true,
                }))).map((ep) => (
              <div
                key={ep.name}
                className="flex items-center justify-between px-2.5 py-1.5 rounded bg-slate-950 border border-slate-800"
              >
                <span className="text-slate-300">{ep.url}</span>
                <span className="text-[#0EAF79] font-bold">
                  {typeof ep.status === "number" ? `HTTP ${ep.status}` : ep.status}
                </span>
              </div>
            ))}
          </div>

          <a
            href="https://github.com/Swiggy/swiggy-mcp-server-manifest"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[10px] text-[#FFB26B] hover:underline"
          >
            <span>Ref: Swiggy/swiggy-mcp-server-manifest (localhost/callback whitelisted)</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Trace Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {traces.length === 0 ? (
            <div className="text-xs text-slate-400 text-center py-8">
              Interact with Squad Lock-In, Budget Planner, Mess-Skip Deals, or Voice AI to observe live Swiggy MCP tool calls.
            </div>
          ) : (
            traces.map((t) => (
              <div
                key={t.id}
                className="rounded-xl bg-slate-900 border border-slate-800 p-3 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#FF5200]">{t.toolName}</span>
                  <span className="text-[10px] text-slate-400">
                    {t.timestamp} · {t.latencyMs}ms
                  </span>
                </div>
                <div className="text-[10px] font-mono text-slate-400 truncate">
                  POST {t.endpoint}
                </div>
                <pre className="text-[10px] bg-slate-950 rounded-lg p-2 overflow-x-auto text-emerald-300 font-mono">
                  {JSON.stringify(t.requestPayload, null, 2)}
                </pre>
                <div className="text-[11px] text-slate-200">{t.responseSummary}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
