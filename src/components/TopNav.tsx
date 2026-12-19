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
  ArrowUpRight,
} from "lucide-react";
import SwiggyLogo from "./SwiggyLogo";
import { AppTab, BhopalAnchor, SwiggyMode } from "@/lib/types";

interface TopNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  activeAnchor: BhopalAnchor;
  onOpenMap: () => void;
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

const NAV_TABS: Array<{ id: AppTab; label: string; icon: React.ReactNode }> = [
  { id: "discover", label: "Home", icon: <Compass className="w-3.5 h-3.5" /> },
  { id: "squad-lockin", label: "Squad Lock-In", icon: <Users className="w-3.5 h-3.5" /> },
  { id: "party-planner", label: "Party Planner", icon: <Calculator className="w-3.5 h-3.5" /> },
  { id: "mess-skip", label: "Mess-Skip", icon: <Flame className="w-3.5 h-3.5" /> },
  { id: "reviews", label: "Portion Truth", icon: <MessageSquareQuote className="w-3.5 h-3.5" /> },
];

export default function TopNav({
  activeTab,
  onSelectTab,
  activeAnchor,
  onOpenMap,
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
  const isHomeHero = activeTab === "discover" && !mobilePreview;

  return (
    <header
      className={`${mobilePreview ? "relative" : "sticky top-0"} z-40 w-full overflow-x-clip transition-colors backdrop-blur-xl ${
        isHomeHero
          ? "bg-[#FF5200]/95 text-white border-b border-white/15"
          : "bg-white/85 text-[#1d1d1f] shadow-[0_12px_32px_-18px_rgba(0,0,0,0.12)] border-b border-black/6"
      }`}
    >
      <div className="max-w-[1260px] mx-auto px-3 sm:px-6 h-[74px] flex items-center justify-between gap-2 min-w-0">
        {/* Left: Official Swiggy Vector Logo + Compact Bhopal Pin (sub-tabs) */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => onSelectTab("discover")}
            className="flex items-center cursor-pointer shrink-0"
            aria-label="Squad Lock-In Home"
          >
            <SwiggyLogo variant={isHomeHero ? "white" : "orange"} size="sm" />
          </button>

          {!isHomeHero && (
            <button
              onClick={onOpenMap}
              title="Open Bhopal Google Maps Explorer"
              className="hidden xl:flex items-center gap-1.5 text-xs font-semibold cursor-pointer pb-0.5 border-b-2 text-[#02060C]/80 border-[#02060C]/80 hover:text-[#FF5200] hover:border-[#FF5200] transition"
            >
              <MapPin className="w-3.5 h-3.5 shrink-0 text-[#FF5200]" />
              <span className="max-w-[130px] truncate">{activeAnchor.label}</span>
            </button>
          )}
        </div>

        {/* Center Navigation (shows at xl >= 1280px; sub-strip cleanly handles < 1280px split screens!) */}
        <nav className="hidden xl:flex items-center gap-1 min-w-0">
          {NAV_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onSelectTab(t.id)}
                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-[12.5px] font-bold whitespace-nowrap transition cursor-pointer ${
                  isHomeHero
                    ? active
                      ? "bg-white text-[#FF5200] shadow-xs"
                      : "text-white/95 hover:bg-white/15"
                    : active
                    ? "bg-[#FFEDE3] text-[#FF5200]"
                    : "text-[#02060C]/75 hover:text-[#FF5200] hover:bg-black/5"
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            onClick={onOpenVoiceDock}
            className={`flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              isHomeHero
                ? "bg-white text-[#02060C] hover:bg-[#FFEDE3] shadow-xs"
                : "bg-[#FF5200] text-white hover:bg-[#e64a00]"
            }`}
          >
            <Mic className={`w-3.5 h-3.5 ${isHomeHero ? "text-[#FF5200]" : "text-white"}`} />
            <span>Voice AI</span>
            <ArrowUpRight className="w-3.5 h-3.5 hidden sm:inline" />
          </button>

          <button
            onClick={onOpenMcpDrawer}
            title="Live Swiggy MCP JSON-RPC Inspector"
            className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              isHomeHero
                ? "border-white/75 text-white hover:bg-white/15"
                : "border-black/15 text-[#02060C]/80 hover:border-[#FF5200]"
            }`}
          >
            <Terminal className={`w-3.5 h-3.5 ${isHomeHero ? "text-white" : "text-[#1BA672]"}`} />
            <span className="hidden 2xl:inline">MCP</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                isHomeHero ? "bg-white text-[#FF5200]" : "bg-[#02060C] text-white"
              }`}
            >
              {mcpTraceCount}
            </span>
          </button>

          <button
            onClick={onToggleMode}
            title="Toggle Demo vs Live Swiggy MCP Mode"
            className={`hidden 2xl:flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap cursor-pointer ${
              isHomeHero
                ? "border-white/50 text-white hover:bg-white/15"
                : "border-black/15 text-[#02060C]/75 hover:bg-black/5"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                mode === "live-mcp" ? "bg-[#1BA672] animate-pulse" : "bg-amber-300"
              }`}
            />
            <span>{mode === "live-mcp" ? "Live MCP" : "Demo"}</span>
          </button>

          <button
            onClick={onToggleMobilePreview}
            title="Toggle Phone Frame Preview"
            className={`hidden xl:flex items-center gap-1 px-2.5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
              isHomeHero
                ? mobilePreview
                  ? "bg-white text-[#FF5200] border-white"
                  : "border-white/60 text-white hover:bg-white/15"
                : mobilePreview
                ? "bg-[#FFEDE3] text-[#FF5200] border-[#FF5200]"
                : "border-black/15 text-[#02060C]/75 hover:bg-black/5"
            }`}
          >
            {mobilePreview ? <Monitor className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={onOpenCart}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              isHomeHero
                ? "bg-white text-[#FF5200] hover:bg-[#FFEDE3] shadow-xs"
                : "border border-black/15 bg-white text-[#02060C] hover:border-[#FF5200]"
            }`}
          >
            <ShoppingBag className={`w-3.5 h-3.5 ${isHomeHero ? "text-[#FF5200]" : "text-[#FF5200]"}`} />
            <span>Cart</span>
            {cartCount > 0 && (
              <span className="px-1.5 rounded-full bg-[#1BA672] text-white text-[10px]">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Split-screen / Tablet / Mobile Sub-navigation */}
      <div
        className={`xl:hidden px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar ${
          isHomeHero ? "bg-[#e84a00]" : "bg-slate-50 border-t border-black/5"
        }`}
      >
        {NAV_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => onSelectTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                isHomeHero
                  ? active
                    ? "bg-white text-[#FF5200]"
                    : "bg-white/15 text-white"
                  : active
                  ? "bg-[#FF5200] text-white"
                  : "bg-white text-[#02060C]/75 border border-black/10"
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
