"use client";

import React from "react";
import {
  MapPin,
  Users,
  Calculator,
  Flame,
  MessageSquareQuote,
  Terminal,
  ShoppingBag,
  Smartphone,
  Monitor,
  Compass,
  Mic,
} from "lucide-react";
import { AppTab, SwiggyMode } from "@/lib/types";
import { IIIT_BHOPAL_CAMPUS } from "@/lib/iiit-bhopal-data";

interface TopNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  mode: SwiggyMode;
  onToggleMode: () => void;
  mcpTraceCount: number;
  onOpenMcpDrawer: () => void;
  cartCount: number;
  onOpenCart: () => void;
  mobilePreview: boolean;
  onToggleMobilePreview: () => void;
  onOpenVoiceDock: () => void;
}

const NAV_TABS: Array<{ id: AppTab; label: string; badge?: string; icon: React.ReactNode }> = [
  { id: "discover", label: "Explore", icon: <Compass className="w-4 h-4" /> },
  {
    id: "squad-lockin",
    label: "Squad Lock-In",
    badge: "HERO",
    icon: <Users className="w-4 h-4" />,
  },
  {
    id: "party-planner",
    label: "Budget Planner",
    icon: <Calculator className="w-4 h-4" />,
  },
  {
    id: "mess-skip",
    label: "Mess-Skip Deals",
    badge: "LIVE",
    icon: <Flame className="w-4 h-4" />,
  },
  {
    id: "reviews",
    label: "Portion Truth",
    icon: <MessageSquareQuote className="w-4 h-4" />,
  },
];

export default function TopNav({
  activeTab,
  onSelectTab,
  mode,
  onToggleMode,
  mcpTraceCount,
  onOpenMcpDrawer,
  cartCount,
  onOpenCart,
  mobilePreview,
  onToggleMobilePreview,
  onOpenVoiceDock,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand + Campus Selector */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => onSelectTab("discover")}
            className="flex items-center gap-2.5 text-left group shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-[#FF5200] text-white flex items-center justify-center font-black text-lg shadow-sm group-hover:scale-105 transition-transform">
              S
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="font-extrabold text-slate-900 tracking-tight text-base">
                  Swiggy
                </span>
                <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#FFEDE3] text-[#FF5200]">
                  Squad Lock-In
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-1 text-[11px] text-slate-500 whitespace-nowrap">
                <MapPin className="w-3 h-3 text-[#FF5200] shrink-0" />
                <span>{IIIT_BHOPAL_CAMPUS.name}</span>
              </div>
            </div>
          </button>
        </div>

        {/* Center Navigation Pills */}
        <nav className="hidden lg:flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl shrink-0">
          {NAV_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onSelectTab(t.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? "bg-white text-[#FF5200] shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                {t.badge && (
                  <span
                    className={`hidden 2xl:inline-block text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                      t.badge === "LIVE"
                        ? "bg-[#0EAF79]/15 text-[#0EAF79]"
                        : "bg-[#FF5200]/10 text-[#FF5200]"
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onOpenVoiceDock}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FF5200] hover:bg-[#e54900] text-white text-xs font-bold shadow-xs transition cursor-pointer"
            title="Open AI Voice Co-Pilot"
          >
            <Mic className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Voice AI</span>
          </button>

          <button
            onClick={onToggleMode}
            className={`hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
              mode === "live-mcp"
                ? "border-[#0EAF79] bg-[#0EAF79]/10 text-[#0EAF79]"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
            title="Toggle between Demo Simulator and Swiggy MCP Probe"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                mode === "live-mcp" ? "bg-[#0EAF79] animate-pulse" : "bg-[#FF5200]"
              }`}
            />
            <span>{mode === "live-mcp" ? "Live Swiggy MCP" : "Campus Demo"}</span>
          </button>

          <button
            onClick={onOpenMcpDrawer}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer"
            title="Open Live Swiggy MCP Tool Inspector"
          >
            <Terminal className="w-3.5 h-3.5 text-[#0EAF79]" />
            <span className="hidden sm:inline">MCP</span>
            <span className="px-1.5 py-0.2 rounded-full bg-slate-900 text-white text-[10px] font-bold">
              {mcpTraceCount}
            </span>
          </button>

          <button
            onClick={onToggleMobilePreview}
            className={`hidden xl:flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
              mobilePreview
                ? "border-[#FF5200] bg-[#FFEDE3] text-[#FF5200]"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
            title="Switch between Full Web View and Mobile Demo Frame (for Slide 4 screenshots)"
          >
            {mobilePreview ? <Monitor className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
            <span>{mobilePreview ? "Full View" : "Phone Frame"}</span>
          </button>

          <button
            onClick={onOpenCart}
            className="relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 transition cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#FF5200]" />
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#FF5200] text-white text-[10px]">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Bottom Sub-nav */}
      <div className="lg:hidden border-t border-slate-100 overflow-x-auto px-3 py-1.5 flex items-center gap-1.5">
        {NAV_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => onSelectTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                active
                  ? "bg-[#FF5200] text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
}
