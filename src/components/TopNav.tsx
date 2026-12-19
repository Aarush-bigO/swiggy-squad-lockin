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
  const isHome = activeTab === "discover";

  return (
    <header
      className={`${
        mobilePreview ? "relative" : "sticky top-0"
      } z-40 w-full overflow-x-clip transition-colors duration-200 ${
        isHome
          ? "bg-[#FF5200] text-white"
          : "bg-white/92 backdrop-blur-xl text-[#1D1D1F] shadow-[0_8px_28px_-16px_rgba(0,0,0,0.12)] border-b border-black/8"
      }`}
    >
      <div className="max-w-[1260px] mx-auto px-3 sm:px-6 h-[72px] flex items-center justify-between gap-2 min-w-0">
        {/* Left: Constant Brand + Constant Bhopal Location Pin (zero shift across tabs) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => onSelectTab("discover")}
            className="flex items-center cursor-pointer shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-[#FF5200]/40 rounded-xl"
            aria-label="Squad Lock-In Home"
          >
            <SwiggyLogo variant={isHome ? "white" : "orange"} size="sm" />
          </button>

          <button
            onClick={onOpenMap}
            title="Open Bhopal Google Maps Explorer"
            className={`hidden 2xl:flex items-center gap-1.5 text-xs font-semibold cursor-pointer pb-0.5 border-b transition outline-none ${
              isHome
                ? "border-white/40 text-white/90 hover:text-white hover:border-white"
                : "border-black/25 text-[#1D1D1F]/80 hover:text-[#FF5200] hover:border-[#FF5200]"
            }`}
          >
            <MapPin className={`w-3.5 h-3.5 shrink-0 ${isHome ? "text-white" : "text-[#FF5200]"}`} />
            <span className="w-[125px] truncate text-left">{activeAnchor.label}</span>
          </button>
        </div>

        {/* Center Constant Navigation */}
        <nav className="hidden lg:flex items-center gap-1 min-w-0">
          {NAV_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onSelectTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12.5px] font-bold whitespace-nowrap transition cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#FF5200]/40 ${
                  isHome
                    ? active
                      ? "bg-white/20 text-white"
                      : "text-white/90 hover:text-white hover:bg-white/12"
                    : active
                      ? "bg-[#FFEDE3] text-[#FF5200]"
                      : "text-[#1D1D1F]/75 hover:text-[#FF5200] hover:bg-black/5"
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Constant Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            onClick={onOpenVoiceDock}
            className={`flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap shadow-xs transition cursor-pointer outline-none ${
              isHome
                ? "bg-white hover:bg-white/90 text-[#FF5200]"
                : "bg-[#FF5200] hover:bg-[#e64a00] text-white"
            }`}
          >
            <Mic className={`w-3.5 h-3.5 ${isHome ? "text-[#FF5200]" : "text-white"}`} />
            <span>Voice AI</span>
            <ArrowUpRight className="w-3.5 h-3.5 hidden sm:inline" />
          </button>

          <button
            onClick={onOpenMcpDrawer}
            title="Live Swiggy Connections"
            className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap transition cursor-pointer outline-none ${
              isHome
                ? "border-white/35 text-white hover:bg-white/12"
                : "border-black/15 text-[#1D1D1F]/80 hover:border-[#FF5200]"
            }`}
          >
            <Terminal className={`w-3.5 h-3.5 ${isHome ? "text-[#6EE7B7]" : "text-[#1BA672]"}`} />
            <span className="hidden 2xl:inline">MCP</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                isHome ? "bg-white text-[#FF5200]" : "bg-[#1D1D1F] text-white"
              }`}
            >
              {mcpTraceCount}
            </span>
          </button>

          <button
            onClick={onToggleMode}
            title="Toggle Demo vs Live Swiggy MCP Mode"
            className={`hidden 2xl:flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap cursor-pointer outline-none ${
              isHome
                ? "border-white/35 text-white hover:bg-white/12"
                : "border-black/15 text-[#1D1D1F]/75 hover:bg-black/5"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                mode === "live-mcp" ? "bg-[#1BA672] animate-pulse" : "bg-amber-400"
              }`}
            />
            <span>{mode === "live-mcp" ? "Live MCP" : "Demo"}</span>
          </button>

          <button
            onClick={onToggleMobilePreview}
            title="Toggle Phone Frame Preview"
            className={`hidden xl:flex items-center gap-1 px-2.5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer outline-none ${
              isHome
                ? mobilePreview
                  ? "bg-white text-[#FF5200] border-white"
                  : "border-white/35 text-white hover:bg-white/12"
                : mobilePreview
                  ? "bg-[#FFEDE3] text-[#FF5200] border-[#FF5200]"
                  : "border-black/15 text-[#1D1D1F]/75 hover:bg-black/5"
            }`}
          >
            {mobilePreview ? <Monitor className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={onOpenCart}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border text-xs font-bold whitespace-nowrap transition cursor-pointer outline-none ${
              isHome
                ? "bg-[#02060C] hover:bg-[#1D1D1F] text-white border-transparent"
                : "border-black/15 bg-white hover:border-[#FF5200] text-[#1D1D1F]"
            }`}
          >
            <ShoppingBag className={`w-3.5 h-3.5 ${isHome ? "text-[#6EE7B7]" : "text-[#FF5200]"}`} />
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
        className={`lg:hidden px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-t ${
          isHome ? "bg-[#FF5200] border-white/15" : "bg-[#F5F5F7] border-black/6"
        }`}
      >
        {NAV_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => onSelectTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                isHome
                  ? active
                    ? "bg-white text-[#FF5200]"
                    : "bg-white/15 text-white border border-white/25"
                  : active
                    ? "bg-[#FF5200] text-white"
                    : "bg-white text-[#1D1D1F]/75 border border-black/10"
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
