"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  X,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
  Utensils,
  CalendarCheck2,
  ShoppingBasket,
  ChevronDown,
  ChevronUp,
  Activity,
  KeyRound,
  LogOut,
  Play,
  ShieldAlert,
  Wrench,
} from "lucide-react";
import { McpToolTrace, SwiggyMode } from "@/lib/types";
import {
  executeMcpTool,
  McpAuthStatus,
  McpProbeEndpointStatus,
  McpToolSchemaItem,
  probeLiveSwiggyMcp,
  SWIGGY_MCP_ENDPOINTS,
} from "@/lib/swiggy-mcp";

interface McpInspectorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  traces: McpToolTrace[];
  mode: SwiggyMode;
  onToggleMode?: () => void;
  onAppendTrace: (trace: McpToolTrace) => void;
  onReplaceTraces?: (traces: McpToolTrace[]) => void;
}

const SERVICE_META: Record<
  string,
  { title: string; subtitle: string; icon: React.ReactNode }
> = {
  "swiggy-food": {
    title: "Swiggy Food",
    subtitle: "Menu search, cart & order staging",
    icon: <Utensils className="w-4 h-4 text-[#FF5200]" />,
  },
  "swiggy-dineout": {
    title: "Swiggy Dineout",
    subtitle: "Slot availability & Squad table lock",
    icon: <CalendarCheck2 className="w-4 h-4 text-[#1BA672]" />,
  },
  "swiggy-instamart": {
    title: "Swiggy Instamart",
    subtitle: "Quick grocery & treat add-ons",
    icon: <ShoppingBasket className="w-4 h-4 text-[#256FEF]" />,
  },
};

function formatActionLabel(toolName: string): string {
  const map: Record<string, string> = {
    get_saved_locations: "Resolved Bhopal Location",
    dineout_get_slots: "Checked Dineout Table Slots",
    get_available_slots: "Checked Dineout Table Slots",
    dineout_book_table: "Confirmed Dineout Table",
    book_table: "Confirmed Dineout Table",
    dineout_settle_squad_bill: "Settled Squad Pool Bill",
    squad_verify_upi_lock: "Verified UPI Escrow Lock",
    squad_dropout_swap: "Swapped Waitlist Member",
    squad_get_session: "Fetched Squad Session",
    food_update_cart: "Updated Squad Cart",
    update_food_cart: "Updated Squad Cart",
    get_food_cart: "Inspected Squad Cart",
    flush_food_cart: "Cleared Squad Cart",
    food_place_order: "Staged Food Order",
    food_optimize_party_budget: "Optimized Party Budget",
    campus_mess_signal_deals: "Synced Mess-Skip Surge",
    get_restaurant_details: "Loaded Portion Truth Reviews",
    search_restaurants_dineout: "Searched Bhopal Dineout",
    search_products: "Searched Instamart Groceries",
    dineout_submit_portion_review: "Published Portion Review",
  };
  return map[toolName] || toolName.replace(/_/g, " ");
}

function getEndpointBadge(ep: McpProbeEndpointStatus) {
  if (ep.authenticated) {
    return {
      label: `Connected (${ep.status})`,
      cls: "bg-[#E6F7F0] text-[#1BA672]",
      dot: "bg-[#1BA672]",
    };
  }
  if (ep.status === 401 || ep.status === 403) {
    return {
      label: `OAuth Required (${ep.status})`,
      cls: "bg-amber-100 text-amber-800",
      dot: "bg-amber-500",
    };
  }
  if (typeof ep.status === "number") {
    return {
      label: `Reachable (${ep.status})`,
      cls: "bg-blue-100 text-blue-800",
      dot: "bg-blue-500",
    };
  }
  if (ep.status === "unreachable" || ep.status === "offline") {
    return {
      label: "Offline / Timeout",
      cls: "bg-rose-100 text-rose-700",
      dot: "bg-rose-500",
    };
  }
  return {
    label: "Not Probed",
    cls: "bg-slate-100 text-slate-700",
    dot: "bg-slate-400",
  };
}

export default function McpInspectorDrawer({
  isOpen,
  onClose,
  traces,
  mode,
  onToggleMode,
  onAppendTrace,
  onReplaceTraces,
}: McpInspectorDrawerProps) {
  const [probing, setProbing] = useState(false);
  const [expandedPayloadId, setExpandedPayloadId] = useState<string | null>(null);
  const [probeResult, setProbeResult] = useState<McpProbeEndpointStatus[] | null>(null);
  const [authStatus, setAuthStatus] = useState<McpAuthStatus | null>(null);
  const [officialTools, setOfficialTools] = useState<McpToolSchemaItem[]>([]);
  const [squadTools, setSquadTools] = useState<McpToolSchemaItem[]>([]);
  const [oauthBusy, setOauthBusy] = useState(false);
  const [oauthMsg, setOauthMsg] = useState<string | null>(null);
  const [showRunner, setShowRunner] = useState(false);
  const [runnerServer, setRunnerServer] = useState<McpToolTrace["server"]>("squad-protocol");
  const [runnerTool, setRunnerTool] = useState("food_optimize_party_budget");
  const [runnerArgs, setRunnerArgs] = useState('{"headcount": 8, "total_budget": 2400}');
  const [runnerRunning, setRunnerRunning] = useState(false);
  const [runnerResult, setRunnerResult] = useState<string | null>(null);

  const applyProbeResponse = useCallback(
    (res: Awaited<ReturnType<typeof probeLiveSwiggyMcp>>) => {
      setProbeResult(res.endpoints);
      if (res.auth) setAuthStatus(res.auth);
      if (Array.isArray(res.officialTools)) setOfficialTools(res.officialTools);
      if (Array.isArray(res.squadTools)) setSquadTools(res.squadTools);
      if (Array.isArray(res.traces) && res.traces.length > 0 && onReplaceTraces) {
        onReplaceTraces(res.traces);
      }
    },
    [onReplaceTraces]
  );

  const handleProbe = useCallback(async () => {
    setProbing(true);
    const res = await probeLiveSwiggyMcp(true);
    applyProbeResponse(res);
    setProbing(false);
  }, [applyProbeResponse]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    probeLiveSwiggyMcp(true)
      .then((res) => {
        if (!cancelled) applyProbeResponse(res);
      })
      .catch(() => {});

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.type === "swiggy-mcp-oauth-complete") {
        setOauthMsg("Swiggy OAuth connected! Discovered live tools.");
        void handleProbe();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("message", onMessage);
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("message", onMessage);
    };
  }, [isOpen, onClose, applyProbeResponse, handleProbe]);

  if (!isOpen) return null;

  const handleConnectOAuth = async () => {
    setOauthBusy(true);
    setOauthMsg(null);
    try {
      const res = await fetch("/api/mcp/oauth?action=start");
      const data = (await res.json()) as { authorizeUrl?: string; error?: string };
      if (!res.ok || !data.authorizeUrl) {
        setOauthMsg(data.error || "Could not start Swiggy OAuth flow.");
      } else {
        window.open(
          data.authorizeUrl,
          "swiggy-mcp-oauth",
          "width=520,height=700,noopener=false"
        );
        setOauthMsg("Opened Swiggy login window. Complete OTP login to activate Live MCP.");
      }
    } catch {
      setOauthMsg("Network error starting Swiggy OAuth.");
    } finally {
      setOauthBusy(false);
    }
  };

  const handleDisconnectOAuth = async () => {
    setOauthBusy(true);
    await fetch("/api/mcp/oauth", { method: "DELETE" }).catch(() => {});
    setOfficialTools([]);
    setOauthMsg("Disconnected Swiggy OAuth session.");
    await handleProbe();
    setOauthBusy(false);
  };

  const handleRunTool = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunnerRunning(true);
    setRunnerResult(null);
    try {
      let parsedArgs: Record<string, unknown> = {};
      if (runnerArgs.trim()) {
        parsedArgs = JSON.parse(runnerArgs) as Record<string, unknown>;
      }
      const res = await executeMcpTool({
        server: runnerServer,
        toolName: runnerTool,
        arguments: parsedArgs,
        mode,
      });
      if (res.trace) {
        onAppendTrace(res.trace);
      }
      setRunnerResult(JSON.stringify(res.result ?? res, null, 2));
    } catch (err) {
      setRunnerResult(`Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setRunnerRunning(false);
    }
  };

  const endpoints =
    probeResult ||
    Object.entries(SWIGGY_MCP_ENDPOINTS)
      .filter(([k]) => k !== "squad-protocol")
      .map(([name, url]) => ({
        name,
        url,
        status: "unprobed",
        authRequired: true,
        authenticated: false,
      }));

  const selectableTools =
    runnerServer === "squad-protocol" || officialTools.length === 0
      ? squadTools
      : officialTools.filter((t) => !t.server || t.server === runnerServer);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Live Swiggy Connections"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/35 backdrop-blur-sm flex justify-end"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white text-[#02060C] h-full flex flex-col shadow-2xl border-l border-black/10 animate-apple-in"
      >
        {/* Clean White Header */}
        <div className="px-5 py-4 border-b border-black/8 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FFEDE3] text-[#FF5200] flex items-center justify-center">
              <Activity className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="font-extrabold text-sm text-[#02060C]">
                Live Swiggy MCP Connections
              </h2>
              <div className="flex items-center gap-2 mt-0.5">
                <p className="text-[11px] text-[#02060C]/55">
                  Mode: <span className="font-bold">{mode === "live-mcp" ? "Live Swiggy MCP" : "Local Squad MCP"}</span>
                </p>
                {onToggleMode && (
                  <button
                    onClick={onToggleMode}
                    className="px-2 py-0.5 rounded-full bg-slate-100 hover:bg-[#FFEDE3] text-[10px] font-extrabold text-[#FF5200] cursor-pointer"
                  >
                    Switch to {mode === "live-mcp" ? "Demo" : "Live MCP"}
                  </button>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Connections"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-[#FFEDE3] text-[#02060C] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Connected Services + OAuth 2.1 PKCE Controls */}
        <div className="p-4 border-b border-black/8 bg-[#F8F9FB] space-y-3 overflow-y-auto max-h-[48vh]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#02060C]/80">
              Swiggy Official &amp; Squad MCP
            </span>
            <button
              onClick={handleProbe}
              disabled={probing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF5200] hover:bg-[#e54900] text-white text-[11px] font-bold shadow-2xs transition cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${probing ? "animate-spin" : ""}`} />
              <span>{probing ? "Probing..." : "Probe Endpoints"}</span>
            </button>
          </div>

          <div className="space-y-2">
            {endpoints.map((ep) => {
              const meta = SERVICE_META[ep.name] || {
                title: ep.name,
                subtitle: ep.url,
                icon: <CheckCircle2 className="w-4 h-4 text-[#1BA672]" />,
              };
              const badge = getEndpointBadge(ep);
              return (
                <div
                  key={ep.name}
                  className="flex items-center justify-between p-3 rounded-2xl bg-white border border-black/8 shadow-2xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#FAFAFA] border border-black/5 flex items-center justify-center shrink-0">
                      {meta.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#02060C] truncate">
                        {meta.title}
                      </div>
                      <div className="text-[11px] text-[#02060C]/55 truncate">
                        {meta.subtitle}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 ml-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold ${badge.cls}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                    {badge.label}
                  </span>
                </div>
              );
            })}

            {/* Local Squad Lock-In Streamable HTTP MCP Server Card */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-white border border-[#1BA672]/25 shadow-2xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#E6F7F0] flex items-center justify-center shrink-0">
                  <Wrench className="w-4 h-4 text-[#1BA672]" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#02060C] truncate">
                    Squad Lock-In MCP (/api/mcp/squad)
                  </div>
                  <div className="text-[11px] text-[#02060C]/55 truncate">
                    {squadTools.length || 15} SQLite JSON-RPC 2.0 tools ready
                  </div>
                </div>
              </div>
              <span className="shrink-0 ml-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E6F7F0] text-[#1BA672] text-[10px] font-extrabold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1BA672]" />
                Active (200)
              </span>
            </div>
          </div>

          {/* Swiggy OAuth 2.1 + PKCE Status Bar */}
          <div className="rounded-2xl bg-white border border-black/10 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold">
                {authStatus?.connected ? (
                  <CheckCircle2 className="w-4 h-4 text-[#1BA672]" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-amber-500" />
                )}
                <span>
                  {authStatus?.connected
                    ? `Swiggy OAuth Connected (${officialTools.length} tools)`
                    : "Swiggy OAuth 2.1 + PKCE Not Connected"}
                </span>
              </div>
              {authStatus?.connected ? (
                <button
                  onClick={handleDisconnectOAuth}
                  disabled={oauthBusy}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-rose-600 text-[11px] font-bold cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Disconnect</span>
                </button>
              ) : (
                <button
                  onClick={handleConnectOAuth}
                  disabled={oauthBusy}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#02060C] hover:bg-[#FF5200] text-white text-[11px] font-bold cursor-pointer transition"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>{oauthBusy ? "Opening..." : "Connect OAuth"}</span>
                </button>
              )}
            </div>

            {oauthMsg && (
              <div className="text-[11px] text-[#02060C]/75 bg-[#FFEDE3]/60 rounded-lg px-2.5 py-1.5">
                {oauthMsg}
              </div>
            )}

            <div className="flex items-center justify-between pt-0.5">
              <button
                onClick={() => setShowRunner(!showRunner)}
                className="text-[11px] font-bold text-[#02060C]/75 hover:text-[#FF5200] inline-flex items-center gap-1 cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>{showRunner ? "Hide Tool Runner" : "Test MCP Tool Call"}</span>
              </button>

              <a
                href="https://github.com/Swiggy/swiggy-mcp-server-manifest"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF5200] hover:underline"
              >
                <span>Swiggy Manifest</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {showRunner && (
              <form onSubmit={handleRunTool} className="pt-2 border-t border-black/8 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="MCP Server"
                    value={runnerServer}
                    onChange={(e) => {
                      const nextServer = e.target.value as McpToolTrace["server"];
                      setRunnerServer(nextServer);
                      if (nextServer === "swiggy-instamart") setRunnerTool("search_products");
                      else if (nextServer === "swiggy-food") setRunnerTool("food_optimize_party_budget");
                      else if (nextServer === "swiggy-dineout") setRunnerTool("get_saved_locations");
                    }}
                    className="rounded-lg border border-black/15 px-2 py-1.5 text-[11px] font-bold bg-white"
                  >
                    <option value="squad-protocol">squad-protocol</option>
                    <option value="swiggy-dineout">swiggy-dineout</option>
                    <option value="swiggy-food">swiggy-food</option>
                    <option value="swiggy-instamart">swiggy-instamart</option>
                  </select>

                  <select
                    aria-label="MCP Tool Name"
                    value={runnerTool}
                    onChange={(e) => setRunnerTool(e.target.value)}
                    className="rounded-lg border border-black/15 px-2 py-1.5 text-[11px] font-bold bg-white"
                  >
                    {(selectableTools.length > 0
                      ? selectableTools
                      : [{ name: runnerTool }]
                    ).map((t) => (
                      <option key={t.name} value={t.name}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  aria-label="MCP Tool Arguments JSON"
                  value={runnerArgs}
                  onChange={(e) => setRunnerArgs(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-black/15 px-2.5 py-1.5 text-[11px] font-mono"
                />
                <button
                  type="submit"
                  disabled={runnerRunning}
                  className="w-full py-1.5 rounded-lg bg-[#1BA672] hover:bg-[#169162] text-white text-[11px] font-extrabold cursor-pointer"
                >
                  {runnerRunning ? "Executing..." : "Run MCP Tool"}
                </button>
                {runnerResult && (
                  <pre className="max-h-32 overflow-auto text-[10px] bg-slate-900 text-emerald-300 rounded-lg p-2 font-mono">
                    {runnerResult}
                  </pre>
                )}
              </form>
            )}
          </div>
        </div>

        {/* Clean Activity Timeline */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-white">
          <div className="text-xs font-extrabold text-[#02060C]/70 pb-1">
            Recent MCP Activity ({traces.length})
          </div>

          {traces.map((t) => {
            const expanded = expandedPayloadId === t.id;
            const statusStyle =
              t.status === "fallback"
                ? "bg-amber-100 text-amber-800"
                : t.status === "error"
                ? "bg-rose-100 text-rose-700"
                : "bg-[#E6F7F0] text-[#1BA672]";
            const statusLabel =
              t.status === "fallback"
                ? "Fallback"
                : t.status === "error"
                ? "Error"
                : t.mode === "live-mcp"
                ? "Live MCP"
                : "Done";

            return (
              <div
                key={t.id}
                className="rounded-2xl bg-[#FAFAFA] border border-black/8 p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-[#02060C]">
                      {formatActionLabel(t.toolName)}
                    </div>
                    <div className="text-[11px] text-[#02060C]/50">
                      {t.timestamp} · {t.latencyMs}ms · {t.server}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${statusStyle}`}
                  >
                    {statusLabel}
                  </span>
                </div>

                <p className="text-xs text-[#02060C]/80 leading-relaxed">
                  {t.responseSummary}
                </p>

                <button
                  onClick={() => setExpandedPayloadId(expanded ? null : t.id)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#02060C]/50 hover:text-[#FF5200] cursor-pointer"
                >
                  <span>{expanded ? "Hide technical details" : "Technical details"}</span>
                  {expanded ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>

                {expanded && (
                  <pre className="text-[10px] bg-white border border-black/10 rounded-xl p-2.5 overflow-x-auto text-[#02060C]/80 font-mono">
                    {JSON.stringify(
                      {
                        endpoint: t.endpoint,
                        tool: t.toolName,
                        mode: t.mode,
                        args: t.requestPayload,
                        ...(t.responsePreview ? { preview: t.responsePreview } : {}),
                      },
                      null,
                      2
                    )}
                  </pre>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
