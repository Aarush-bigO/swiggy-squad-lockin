"use client";

import React, { useRef, useState } from "react";
import {
  MapPin,
  Search,
  Mic,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Star,
  Sparkles,
  Users,
  Calculator,
  Flame,
  Scale,
  BadgePercent,
} from "lucide-react";
import { CAMPUS_ZONES, FOOD_MIND_ITEMS, IIIT_BHOPAL_CAMPUS } from "@/lib/iiit-bhopal-data";
import { AppTab, MenuItem, Restaurant } from "@/lib/types";
import RestaurantModal from "./RestaurantModal";

interface StorefrontViewProps {
  restaurants: Restaurant[];
  onNavigateTab: (tab: AppTab) => void;
  onStartSquadForRestaurant: (rest: Restaurant, slot?: string) => void;
  onOpenReviewsForRestaurant: (restId: string) => void;
  onAddToCart: (rest: Restaurant, item: MenuItem) => void;
  onOpenVoice: () => void;
  onSubmitVoiceQuery: (text: string) => void;
}

export default function StorefrontView({
  restaurants,
  onNavigateTab,
  onStartSquadForRestaurant,
  onOpenReviewsForRestaurant,
  onAddToCart,
  onOpenVoice,
  onSubmitVoiceQuery,
}: StorefrontViewProps) {
  const [selectedZone, setSelectedZone] = useState(IIIT_BHOPAL_CAMPUS.name);
  const [search, setSearch] = useState("");
  const [activeFoodFilter, setActiveFoodFilter] = useState<string | null>(null);
  const [modalRest, setModalRest] = useState<Restaurant | null>(null);

  const foodRailRef = useRef<HTMLDivElement>(null);
  const dineoutRailRef = useRef<HTMLDivElement>(null);

  const scrollRail = (ref: React.RefObject<HTMLDivElement | null>, dir: -1 | 1) => {
    ref.current?.scrollBy({ left: dir * 360, behavior: "smooth" });
  };

  const filteredRestaurants = restaurants.filter((r) => {
    const q = (activeFoodFilter || search).toLowerCase().trim();
    if (!q) return true;
    return (
      r.name.toLowerCase().includes(q) ||
      r.area.toLowerCase().includes(q) ||
      r.cuisines.some((c) => c.toLowerCase().includes(q)) ||
      r.menu.some((m) => m.name.toLowerCase().includes(q))
    );
  });

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && search.trim()) {
      const lower = search.toLowerCase();
      if (
        lower.includes("budget") ||
        lower.includes("friends") ||
        lower.includes("party") ||
        lower.includes("mess") ||
        lower.includes("lock")
      ) {
        onSubmitVoiceQuery(search.trim());
      }
    }
  };

  return (
    <div className="bg-white">
      {/* 1. AUTHENTIC SWIGGY #FF5200 FULL-BLEED HERO */}
      <section className="relative bg-[#FF5200] overflow-hidden pt-6 pb-12 px-4 sm:px-6">
        {/* Decorative flanking food circles (styled cleanly like Swiggy's side art) */}
        <div className="hidden xl:block pointer-events-none absolute -left-20 top-10 w-64 h-64 rounded-full overflow-hidden opacity-90 shadow-2xl border-8 border-white/15">
          <img
            src="/images/food/thali.jpg"
            alt=""
            className="w-full h-full object-cover"
          />
        </div>
        <div className="hidden xl:block pointer-events-none absolute -right-20 top-10 w-64 h-64 rounded-full overflow-hidden opacity-90 shadow-2xl border-8 border-white/15">
          <img
            src="/images/food/pizzas.jpg"
            alt=""
            className="w-full h-full object-cover"
          />
        </div>

        <div className="max-w-[1100px] mx-auto relative z-10 space-y-8">
          {/* Hero Headline */}
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-[-0.03em] leading-[1.12]">
              Order food, lock squad tables &amp; beat mess slump. Swiggy it!
            </h1>
            <p className="text-sm sm:text-base text-white/90 font-medium">
              Campus Dineout UPI Escrow · Real Portion Truth · Smart Voice MCP Concierge
            </p>
          </div>

          {/* Dual White Pill Inputs (Location + Search / Voice) */}
          <div className="max-w-[880px] mx-auto flex flex-col sm:flex-row gap-3.5">
            <div className="sm:w-[320px] h-[56px] rounded-2xl bg-white px-4 flex items-center gap-2.5 shadow-sm">
              <MapPin className="w-5 h-5 text-[#FF5200] shrink-0" />
              <select
                aria-label="Campus Delivery and Dineout Zone"
                value={selectedZone}
                onChange={(e) => setSelectedZone(e.target.value)}
                className="w-full bg-transparent text-[15px] font-semibold text-[#02060C]/75 focus:outline-none cursor-pointer truncate appearance-none"
              >
                {CAMPUS_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#02060C]/60 shrink-0" />
            </div>

            <div className="flex-1 h-[56px] rounded-2xl bg-white px-4 flex items-center gap-2.5 shadow-sm">
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setActiveFoodFilter(null);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search cafe, dish, or type '8 friends 2400 party'..."
                className="w-full bg-transparent text-[15px] font-medium text-[#02060C] placeholder:text-[#02060C]/45 focus:outline-none caret-[#FF5200]"
              />
              <button
                onClick={onOpenVoice}
                aria-label="Speak command to Swiggy Voice AI"
                className="p-2 rounded-xl bg-[#FFEDE3] hover:bg-[#FF5200] text-[#FF5200] hover:text-white transition cursor-pointer shrink-0"
                title="Tap to speak with Swiggy Voice MCP"
              >
                <Mic className="w-4 h-4" />
              </button>
              <Search className="w-5 h-5 text-[#02060C]/55 shrink-0" />
            </div>
          </div>

          {/* 3 Swiggy Rounded White Service Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-1">
            {/* Card 1: SQUAD LOCK-IN */}
            <div
              onClick={() => onNavigateTab("squad-lockin")}
              className="group bg-white rounded-[28px] p-6 relative overflow-hidden min-h-[235px] flex flex-col justify-between shadow-lg hover:-translate-y-1 transition-transform cursor-pointer"
            >
              <div className="space-y-1 relative z-10 pr-16">
                <div className="text-[22px] font-extrabold tracking-tight text-[#02060C]/90 leading-tight">
                  SQUAD LOCK-IN
                </div>
                <div className="text-sm font-semibold text-[#02060C]/50 uppercase tracking-tight">
                  UPI TABLE ESCROW
                </div>
                <span className="inline-block mt-2 px-3 py-1 rounded-full bg-gradient-to-r from-[#FFEDE3] to-white text-[#FF5200] text-xs font-extrabold">
                  ₹99 LOCK · ZERO FLAKES
                </span>
              </div>

              <div className="flex items-center justify-between pt-6 relative z-10">
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF5200] group-hover:bg-[#e54900] text-white text-xs font-bold shadow-xs">
                  <span>Explore</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>

              <div className="absolute -right-4 -bottom-4 w-32 h-32 rounded-full overflow-hidden border-4 border-[#FFEDE3] shadow-md">
                <img
                  src="/images/cafes/urban-tadka.jpg"
                  alt="Squad table"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              </div>
            </div>

            {/* Card 2: BUDGET PARTY PLANNER */}
            <div
              onClick={() => onNavigateTab("party-planner")}
              className="group bg-white rounded-[28px] p-6 relative overflow-hidden min-h-[235px] flex flex-col justify-between shadow-lg hover:-translate-y-1 transition-transform cursor-pointer"
            >
              <div className="space-y-1 relative z-10 pr-16">
                <div className="text-[22px] font-extrabold tracking-tight text-[#02060C]/90 leading-tight">
                  PARTY PLANNER
                </div>
                <div className="text-sm font-semibold text-[#02060C]/50 uppercase tracking-tight">
                  HEADCOUNT + BUDGET FIT
                </div>
                <span className="inline-block mt-2 px-3 py-1 rounded-full bg-gradient-to-r from-[#FFEDE3] to-white text-[#FF5200] text-xs font-extrabold">
                  COMBOS UNDER ₹250/HEAD
                </span>
              </div>

              <div className="flex items-center justify-between pt-6 relative z-10">
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF5200] group-hover:bg-[#e54900] text-white text-xs font-bold shadow-xs">
                  <span>Explore</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>

              <div className="absolute -right-4 -bottom-4 w-32 h-32 rounded-full overflow-hidden border-4 border-[#FFEDE3] shadow-md">
                <img
                  src="/images/food/pizzas.jpg"
                  alt="Party combos"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              </div>
            </div>

            {/* Card 3: MESS-SKIP DEALS */}
            <div
              onClick={() => onNavigateTab("mess-skip")}
              className="group bg-white rounded-[28px] p-6 relative overflow-hidden min-h-[235px] flex flex-col justify-between shadow-lg hover:-translate-y-1 transition-transform cursor-pointer"
            >
              <div className="space-y-1 relative z-10 pr-16">
                <div className="text-[22px] font-extrabold tracking-tight text-[#02060C]/90 leading-tight">
                  MESS-SKIP DEALS
                </div>
                <div className="text-sm font-semibold text-[#02060C]/50 uppercase tracking-tight">
                  TUE–THU HOSTEL SURGE
                </div>
                <span className="inline-block mt-2 px-3 py-1 rounded-full bg-gradient-to-r from-[#E6F7F0] to-white text-[#1BA672] text-xs font-extrabold">
                  74% SKIPPING · UPTO 30% OFF
                </span>
              </div>

              <div className="flex items-center justify-between pt-6 relative z-10">
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF5200] group-hover:bg-[#e54900] text-white text-xs font-bold shadow-xs">
                  <span>Explore</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>

              <div className="absolute -right-4 -bottom-4 w-32 h-32 rounded-full overflow-hidden border-4 border-[#E6F7F0] shadow-md">
                <img
                  src="/images/food/paneer.jpg"
                  alt="Mess skip deals"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT SECTIONS */}
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-12 space-y-14">
        {/* 2. "Aarush, what's on your mind?" 2-Row Circular Dish Carousel */}
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[24px] font-bold tracking-[-0.6px] text-[#02060C]/92">
              Aarush, what&apos;s on your mind?
            </h2>
            <div className="flex items-center gap-2">
              {activeFoodFilter && (
                <button
                  onClick={() => setActiveFoodFilter(null)}
                  className="text-xs font-bold text-[#FF5200] mr-2 hover:underline cursor-pointer"
                >
                  Clear filter ({activeFoodFilter})
                </button>
              )}
              <button
                onClick={() => scrollRail(foodRailRef, -1)}
                aria-label="Scroll dishes left"
                className="w-9 h-9 rounded-full bg-[#02060C]/8 hover:bg-[#02060C]/15 flex items-center justify-center text-[#02060C]/80 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => scrollRail(foodRailRef, 1)}
                aria-label="Scroll dishes right"
                className="w-9 h-9 rounded-full bg-[#02060C]/8 hover:bg-[#02060C]/15 flex items-center justify-center text-[#02060C]/80 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            ref={foodRailRef}
            className="grid grid-rows-2 grid-flow-col gap-x-8 gap-y-6 overflow-x-auto no-scrollbar pb-2"
          >
            {FOOD_MIND_ITEMS.map((dish) => {
              const selected = activeFoodFilter === dish.query;
              return (
                <button
                  key={dish.id}
                  onClick={() =>
                    setActiveFoodFilter(selected ? null : dish.query)
                  }
                  className="w-[120px] flex flex-col items-center gap-2.5 group cursor-pointer shrink-0"
                >
                  <div
                    className={`w-[106px] h-[106px] rounded-full overflow-hidden shadow-md border-4 transition-all ${
                      selected
                        ? "border-[#FF5200] scale-105"
                        : "border-[#EDE6DF] group-hover:scale-105"
                    }`}
                  >
                    <img
                      src={dish.image}
                      alt={dish.label}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span
                    className={`text-[15px] font-semibold tracking-tight ${
                      selected ? "text-[#FF5200] font-bold" : "text-[#02060C]/80"
                    }`}
                  >
                    {dish.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. "Discover best campus cafes on Dineout" Exact 328px Swiggy Dineout Cards */}
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[24px] font-bold tracking-[-0.6px] text-[#02060C]/92">
                Discover best campus cafes on Dineout
              </h2>
              <p className="text-xs text-[#02060C]/55 mt-0.5">
                Tap any cafe for verified menu portions, reviews, or 1-click Squad Lock-In
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => scrollRail(dineoutRailRef, -1)}
                aria-label="Scroll restaurants left"
                className="w-9 h-9 rounded-full bg-[#02060C]/8 hover:bg-[#02060C]/15 flex items-center justify-center text-[#02060C]/80 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => scrollRail(dineoutRailRef, 1)}
                aria-label="Scroll restaurants right"
                className="w-9 h-9 rounded-full bg-[#02060C]/8 hover:bg-[#02060C]/15 flex items-center justify-center text-[#02060C]/80 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          {filteredRestaurants.length === 0 ? (
            <div className="rounded-2xl border border-black/10 p-8 text-center space-y-2">
              <div className="text-base font-bold text-[#02060C]">
                No campus cafes match &ldquo;{activeFoodFilter || search}&rdquo;
              </div>
              <button
                onClick={() => {
                  setSearch("");
                  setActiveFoodFilter(null);
                }}
                className="px-4 py-2 rounded-xl bg-[#FF5200] text-white text-xs font-bold cursor-pointer"
              >
                Show All 5 IIIT Bhopal Cafes
              </button>
            </div>
          ) : (
            <div
              ref={dineoutRailRef}
              className="flex gap-5 overflow-x-auto no-scrollbar pb-3"
            >
              {filteredRestaurants.map((rest) => (
                <div
                  key={rest.id}
                  onClick={() => setModalRest(rest)}
                  className="w-[328px] min-w-[328px] bg-white rounded-[16px] swiggy-dineout-card overflow-hidden flex flex-col justify-between cursor-pointer hover:-translate-y-1 transition-transform"
                >
                  {/* Top Photo with Dark Scrim + White Name + Green Rating */}
                  <div className="relative h-[196px] overflow-hidden">
                    <img
                      src={rest.imagePath}
                      alt={rest.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#02060C]/90 via-[#02060C]/20 to-transparent" />

                    {/* Top-left Portion Score Badge */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenReviewsForRestaurant(rest.id);
                      }}
                      className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[#02060C] text-[11px] font-bold shadow-xs flex items-center gap-1 hover:bg-[#FFEDE3]"
                    >
                      <Scale className="w-3 h-3 text-[#FF5200]" />
                      <span>Portion {rest.portionScore}/5</span>
                    </button>

                    {/* Bottom Name + Rating */}
                    <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
                      <h3 className="text-[20px] font-extrabold text-white tracking-[-0.5px] leading-6 truncate">
                        {rest.name}
                      </h3>
                      <div className="flex items-center gap-1 text-white text-sm font-extrabold shrink-0">
                        <span className="w-5 h-5 rounded-full bg-[#1BA672] flex items-center justify-center">
                          <Star className="w-3 h-3 fill-white text-white" />
                        </span>
                        <span>{rest.rating}</span>
                      </div>
                    </div>
                  </div>

                  {/* Metadata + Signature 3-tier Offer Stack */}
                  <div className="p-3.5 space-y-2.5">
                    <div className="space-y-0.5 text-[13px] text-[#02060C]/60 tracking-[-0.33px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium">
                          {rest.cuisines.slice(0, 2).join(" • ")}
                        </span>
                        <span className="shrink-0 font-semibold text-[#02060C]/75">
                          ₹{rest.avgCostForTwo} for two
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate">{rest.area}</span>
                        <span className="shrink-0">{rest.distanceKm} km</span>
                      </div>
                    </div>

                    {/* 1. Solid #1BA672 Offer Bar */}
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        onStartSquadForRestaurant(rest);
                      }}
                      className="rounded-lg bg-[#1BA672] hover:bg-[#169162] text-white px-2.5 py-1.5 flex items-center justify-between text-xs font-bold transition"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <BadgePercent className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{rest.preBookOffer}</span>
                      </span>
                      <span className="shrink-0 ml-2 text-[11px] bg-white/20 px-1.5 py-0.5 rounded">
                        Lock ₹99
                      </span>
                    </div>

                    {/* 2. Soft Mint Green Bank / Squad Strip */}
                    <div className="rounded-lg bg-[#C8F3E2]/65 text-[#1BA672] px-2.5 py-1.5 text-xs font-semibold truncate">
                      {rest.bankOffer}
                    </div>

                    {/* 3. Purple Promo Line */}
                    <div className="text-[12px] font-semibold text-[#5134B6] truncate px-0.5">
                      {rest.couponLine}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 4. DARK CHARCOAL VOICE AI & MCP BANNER (Matching Swiggy App QR Banner) */}
        <section className="rounded-3xl bg-[#181A20] text-white p-7 sm:p-10 relative overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-8 shadow-xl">
          <div className="space-y-3 max-w-xl relative z-10">
            <div className="inline-flex items-center gap-2 text-[#FF5200] font-extrabold text-sm">
              <Sparkles className="w-4 h-4" />
              <span>Swiggy Voice MCP Concierge</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Speak your mood, budget &amp; squad size!
            </h2>
            <p className="text-sm text-white/70">
              Powered by official Swiggy MCP endpoints (<code className="text-[#FFEDE3]">mcp.swiggy.com/food</code> &amp; <code className="text-[#FFEDE3]">/dineout</code>). Tap any prompt below to watch live JSON-RPC execution:
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {[
                "8 friends ke liye 2400 mein party plan banao",
                "Sagar Gaire mein 6 log ka 8 PM table lock karo",
                "Aaj mess skip deals dikhao",
              ].map((cmd) => (
                <button
                  key={cmd}
                  onClick={() => onSubmitVoiceQuery(cmd)}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-[#FF5200] text-xs font-bold text-white transition cursor-pointer"
                >
                  &ldquo;{cmd}&rdquo;
                </button>
              ))}
            </div>
          </div>

          {/* Right Mini Phone Card inside Dark Banner */}
          <div className="w-full max-w-[270px] rounded-[28px] bg-white text-[#02060C] p-5 border-4 border-slate-700 shadow-2xl space-y-3 shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#FF5200]">HEY SWIGGY</span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#1BA672] animate-pulse" />
            </div>
            <div className="rounded-2xl bg-[#FFEDE3] p-3.5 text-center space-y-2">
              <button
                onClick={onOpenVoice}
                className="w-12 h-12 mx-auto rounded-full bg-[#FF5200] text-white flex items-center justify-center shadow-md hover:scale-105 transition cursor-pointer"
              >
                <Mic className="w-6 h-6" />
              </button>
              <div className="text-xs font-extrabold text-[#02060C]">
                Tap Mic or Type Hinglish
              </div>
              <div className="text-[11px] text-[#02060C]/65">
                Auto-routes Cart, Budget &amp; Dineout
              </div>
            </div>
          </div>
        </section>

        {/* 5. CITIES / BHOPAL CAMPUS DIRECTORY PILLS */}
        <section className="space-y-5">
          <h2 className="text-[24px] font-bold tracking-[-0.6px] text-[#02060C]/92">
            Campus hubs &amp; Dineout zones in Bhopal
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
            {CAMPUS_ZONES.map((zone) => (
              <button
                key={zone}
                onClick={() => {
                  setSelectedZone(zone);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`px-4 py-3.5 rounded-[12px] border-[1.5px] text-center text-[13px] font-semibold transition cursor-pointer ${
                  selectedZone === zone
                    ? "border-[#FF5200] text-[#FF5200] bg-[#FFEDE3]/40"
                    : "border-[#02060C]/15 text-[#02060C]/80 hover:border-[#FF5200]"
                }`}
              >
                Dineout &amp; Squad in {zone.split("·")[0].trim()}
              </button>
            ))}
          </div>
        </section>

        {/* Quick 3-Card Feature Strip */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-2">
          <button
            onClick={() => onNavigateTab("squad-lockin")}
            className="p-4 rounded-2xl border border-black/10 hover:border-[#FF5200] text-left flex items-center gap-3 transition cursor-pointer"
          >
            <Users className="w-8 h-8 text-[#FF5200] shrink-0" />
            <div>
              <div className="text-sm font-extrabold text-[#02060C]">Open Squad Lock-In Lobby</div>
              <div className="text-xs text-[#02060C]/60">₹594 pooled · ₹3,006 bill demo</div>
            </div>
          </button>
          <button
            onClick={() => onNavigateTab("party-planner")}
            className="p-4 rounded-2xl border border-black/10 hover:border-[#FF5200] text-left flex items-center gap-3 transition cursor-pointer"
          >
            <Calculator className="w-8 h-8 text-[#1BA672] shrink-0" />
            <div>
              <div className="text-sm font-extrabold text-[#02060C]">Open Party Budget Planner</div>
              <div className="text-xs text-[#02060C]/60">Sliders for headcount + ₹ limit</div>
            </div>
          </button>
          <button
            onClick={() => onNavigateTab("mess-skip")}
            className="p-4 rounded-2xl border border-black/10 hover:border-[#FF5200] text-left flex items-center gap-3 transition cursor-pointer"
          >
            <Flame className="w-8 h-8 text-rose-500 shrink-0" />
            <div>
              <div className="text-sm font-extrabold text-[#02060C]">Open Mess-Skip Pulse</div>
              <div className="text-xs text-[#02060C]/60">Vote hostel skip &amp; grab Tue–Thu drops</div>
            </div>
          </button>
        </section>
      </div>

      {/* Restaurant Menu & Reviews Modal */}
      <RestaurantModal
        restaurant={modalRest}
        onClose={() => setModalRest(null)}
        onAddToCart={onAddToCart}
        onStartSquad={(rest, slot) => onStartSquadForRestaurant(rest, slot)}
      />
    </div>
  );
}
