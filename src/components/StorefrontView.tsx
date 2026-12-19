"use client";

import React, { useState } from "react";
import {
  Search,
  Star,
  Clock,
  Users,
  Plus,
  Flame,
  Calculator,
  Mic,
  MessageSquareQuote,
} from "lucide-react";
import { AppTab, MenuItem, Restaurant } from "@/lib/types";

interface StorefrontViewProps {
  restaurants: Restaurant[];
  onNavigateTab: (tab: AppTab) => void;
  onStartSquadForRestaurant: (rest: Restaurant) => void;
  onOpenReviewsForRestaurant: (restId: string) => void;
  onAddToCart: (rest: Restaurant, item: MenuItem) => void;
  onOpenVoice: () => void;
}

export default function StorefrontView({
  restaurants,
  onNavigateTab,
  onStartSquadForRestaurant,
  onOpenReviewsForRestaurant,
  onAddToCart,
  onOpenVoice,
}: StorefrontViewProps) {
  const [search, setSearch] = useState("");
  const [activeCuisine, setActiveCuisine] = useState("All");
  const [expandedRestId, setExpandedRestId] = useState<string>(restaurants[0].id);

  const cuisines = ["All", "North Indian", "Fast Food", "Cafe", "Continental", "Mughlai"];

  const filtered = restaurants.filter((r) => {
    const matchText =
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.area.toLowerCase().includes(search.toLowerCase()) ||
      r.menu.some((m) => m.name.toLowerCase().includes(search.toLowerCase()));
    const matchCuisine =
      activeCuisine === "All" ||
      r.cuisines.some((c) => c.toLowerCase().includes(activeCuisine.toLowerCase()));
    return matchText && matchCuisine;
  });

  return (
    <div className="space-y-6">
      {/* Campus Quick Action Hub (All 5 Features Entry) */}
      <div className="rounded-2xl bg-gradient-to-r from-[#FF5200] via-[#FF6B2B] to-[#FFB26B] text-white p-6 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-xl">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold">
              IIIT Bhopal Pilot · Swiggy Dineout + Food MCP
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              No Flakes. Real Portions. One Squad Bill.
            </h1>
            <p className="text-sm text-[#FFEDE3]">
              Lock tables with ₹99 UPI tokens, check student portion reviews, catch Tue–Thu mess-skip deals, or plan an entire treat with Voice AI.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
            <button
              onClick={() => onNavigateTab("squad-lockin")}
              className="p-3 rounded-xl bg-white text-slate-900 text-left hover:bg-[#FFEDE3] transition shadow-xs cursor-pointer"
            >
              <Users className="w-4 h-4 text-[#FF5200] mb-1" />
              <div className="text-xs font-extrabold">Squad Lock-In</div>
              <div className="text-[10px] text-slate-500">₹99 UPI Pool</div>
            </button>
            <button
              onClick={() => onNavigateTab("party-planner")}
              className="p-3 rounded-xl bg-white text-slate-900 text-left hover:bg-[#FFEDE3] transition shadow-xs cursor-pointer"
            >
              <Calculator className="w-4 h-4 text-[#0EAF79] mb-1" />
              <div className="text-xs font-extrabold">Budget Planner</div>
              <div className="text-[10px] text-slate-500">Count + ₹ Fit</div>
            </button>
            <button
              onClick={() => onNavigateTab("mess-skip")}
              className="p-3 rounded-xl bg-white text-slate-900 text-left hover:bg-[#FFEDE3] transition shadow-xs cursor-pointer"
            >
              <Flame className="w-4 h-4 text-rose-500 mb-1" />
              <div className="text-xs font-extrabold">Mess-Skip Deals</div>
              <div className="text-[10px] text-slate-500">74% Skipping</div>
            </button>
            <button
              onClick={onOpenVoice}
              className="p-3 rounded-xl bg-slate-900 text-white text-left hover:bg-slate-800 transition shadow-xs cursor-pointer"
            >
              <Mic className="w-4 h-4 text-[#FFB26B] mb-1" />
              <div className="text-xs font-extrabold">Hey Swiggy AI</div>
              <div className="text-[10px] text-slate-300">Voice + MCP</div>
            </button>
          </div>
        </div>
      </div>

      {/* Swiggy Search & Filter Strip */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Bhopal cafes, thali, pizza, sandwiches..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5200]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {cuisines.map((c) => (
            <button
              key={c}
              onClick={() => setActiveCuisine(c)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap transition cursor-pointer ${
                activeCuisine === c
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:border-[#FF5200]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Restaurant Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((rest) => {
          const isExpanded = expandedRestId === rest.id;
          return (
            <div
              key={rest.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col justify-between hover:shadow-md transition"
            >
              <div>
                {/* Swiggy Card Visual Banner */}
                <div
                  className={`h-28 bg-gradient-to-br ${rest.heroGradient} p-4 flex flex-col justify-between text-white relative`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-black/35 backdrop-blur text-[10px] font-bold">
                      {rest.badgeText}
                    </span>
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#0EAF79] text-white text-xs font-extrabold">
                      <Star className="w-3 h-3 fill-white" />
                      {rest.rating}
                    </span>
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <h3 className="text-lg font-extrabold leading-tight">{rest.name}</h3>
                      <div className="text-[11px] text-white/90">{rest.area}</div>
                    </div>
                    <span className="text-[11px] font-bold bg-white/20 px-2 py-0.5 rounded">
                      ~₹{rest.costPerPerson}/head
                    </span>
                  </div>
                </div>

                {/* Body */}
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{rest.cuisines.slice(0, 3).join(" · ")}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                      <Clock className="w-3.5 h-3.5 text-[#FF5200]" />
                      {rest.deliveryMins} mins
                    </span>
                  </div>

                  {/* Portion & Mess Deal badges */}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => onOpenReviewsForRestaurant(rest.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#FFEDE3] text-slate-700 hover:text-[#FF5200] text-[11px] font-bold transition cursor-pointer"
                    >
                      <MessageSquareQuote className="w-3 h-3" />
                      Portion {rest.portionScore}/5 ({rest.reviews.length} reviews)
                    </button>
                    {rest.messSkipDeal && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0EAF79]/10 text-[#0EAF79] text-[11px] font-bold">
                        <Flame className="w-3 h-3" /> Mess Deal ₹{rest.messSkipDeal.flashPricePerHead}
                      </span>
                    )}
                  </div>

                  {/* Quick Menu Toggle */}
                  <button
                    onClick={() => setExpandedRestId(isExpanded ? "" : rest.id)}
                    className="text-xs font-bold text-[#FF5200] hover:underline cursor-pointer"
                  >
                    {isExpanded ? "Hide Menu Items ▲" : `Browse ${rest.menu.length} Menu Combos ▼`}
                  </button>

                  {isExpanded && (
                    <div className="space-y-2 pt-1 border-t border-slate-100">
                      {rest.menu.slice(0, 3).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{item.name}</div>
                            <div className="text-[10px] text-slate-500">
                              ₹{item.price} · Serves {item.serves}
                            </div>
                          </div>
                          <button
                            onClick={() => onAddToCart(rest, item)}
                            className="shrink-0 p-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#FF5200] text-[#FF5200] cursor-pointer"
                            title="Add to Squad Cart"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="px-4 pb-4 pt-1 flex gap-2">
                <button
                  onClick={() => onStartSquadForRestaurant(rest)}
                  className="flex-1 py-2 rounded-xl bg-[#FF5200] hover:bg-[#e54900] text-white text-xs font-bold transition cursor-pointer"
                >
                  Squad Lock-In (₹99)
                </button>
                <button
                  onClick={() => onOpenReviewsForRestaurant(rest.id)}
                  className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Reviews
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
