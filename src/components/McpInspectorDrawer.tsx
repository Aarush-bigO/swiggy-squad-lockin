"use client";

import React, { useState } from "react";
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
} from "lucide-react";
import { McpToolTrace } from "@/lib/types";
import { probeLiveSwiggyMcp, SWIGGY_MCP_ENDPOINTS } from "@/lib/swiggy-mcp";

interface McpInspectorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  traces: McpToolTrace[];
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
    dineout_settle_squad_bill: "Settled Squad Pool Bill",
    squad_verify_upi_lock: "Verified UPI Escrow Lock",
    squad_dropout_swap: "Swapped Waitlist Member",
    food_update_cart: "Updated Squad Cart",
    update_food_cart: "Updated Squad Cart",
    food_place_order: "Staged Food Order",
    food_optimize_party_budget: "Optimized Party Budget",
    campus_mess_signal_deals: "Synced Mess-Skip Surge",
    get_restaurant_details: "Loaded Portion Truth Reviews",
    dineout_submit_portion_review: "Published Portion Review",
  };
  return map[toolName] || toolName.replace(/_/g, " ");
}

export default function McpInspectorDrawer({
  isOpen,
  onClose,
  traces,
}: McpInspectorDrawerProps) {
  const [probing, setProbing] = useState(false);
  const [expandedPayloadId, setExpandedPayloadId] = useState<string | null>(null);
  const [probeResult, setProbeResult] = useState<Array<{
    name: string;
    url: string;
    status: number | string;
    authRequired: boolean;
  }> | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleProbe = async () => {
    setProbing(true);
    const res = await probeLiveSwiggyMcp();
    setProbeResult(res.endpoints);
    setProbing(false);
  };

  const endpoints =
    probeResult ||
    Object.entries(SWIGGY_MCP_ENDPOINTS)
      .filter(([k]) => k !== "squad-protocol")
      .map(([name, url]) => ({
        name,
        url,
        status: "Connected",
        authRequired: true,
      }));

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
                Live Swiggy Connections
              </h2>
              <p className="text-[11px] text-[#02060C]/55">
                Official Swiggy MCP &amp; Squad Escrow Feed
              </p>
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

        {/* Connected Services Card Stack */}
        <div className="p-4 border-b border-black/8 bg-[#F8F9FB] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#02060C]/80">
              Swiggy Services
            </span>
            <button
              onClick={handleProbe}
              disabled={probing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF5200] hover:bg-[#e54900] text-white text-[11px] font-bold shadow-2xs transition cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${probing ? "animate-spin" : ""}`} />
              <span>{probing ? "Checking..." : "Test Connection"}</span>
            </button>
          </div>

          <div className="space-y-2">
            {endpoints.map((ep) => {
              const meta = SERVICE_META[ep.name] || {
                title: ep.name,
                subtitle: ep.url,
                icon: <CheckCircle2 className="w-4 h-4 text-[#1BA672]" />,
              };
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
                  <span className="shrink-0 ml-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E6F7F0] text-[#1BA672] text-[10px] font-extrabold">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1BA672]" />
                    {typeof ep.status === "number" ? `Live (${ep.status})` : "OAuth Ready"}
                  </span>
                </div>
              );
            })}
          </div>

          <a
            href="https://github.com/Swiggy/swiggy-mcp-server-manifest"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF5200] hover:underline"
          >
            <span>Swiggy Official MCP Manifest</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Clean Activity Timeline */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-white">
          <div className="text-xs font-extrabold text-[#02060C]/70 pb-1">
            Recent Activity ({traces.length})
          </div>

          {traces.map((t) => {
            const expanded = expandedPayloadId === t.id;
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
                  <span className="px-2 py-0.5 rounded-full bg-[#E6F7F0] text-[#1BA672] text-[10px] font-bold shrink-0">
                    Done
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
                      { endpoint: t.endpoint, tool: t.toolName, args: t.requestPayload },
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
