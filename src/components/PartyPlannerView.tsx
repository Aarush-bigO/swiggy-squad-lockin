"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  Calculator,
  Users,
  Sparkles,
  Check,
  Utensils,
  ArrowRight,
  Leaf,
  Star,
  MapPin,
} from "lucide-react";
import { generatePartyPlans } from "@/lib/party-planner";
import { PartyPlanCombo, Restaurant } from "@/lib/types";

interface PartyPlannerViewProps {
  restaurants: Restaurant[];
  headcount: number;
  totalBudget: number;
  vegOnly: boolean;
  onChangeParams: (next: { headcount: number; totalBudget: number; vegOnly: boolean }) => void;
  onLockPlanToSquad: (plan: PartyPlanCombo) => void;
  onLogMcp: (toolName: string, payload: Record<string, unknown>, summary: string) => void;
}

const PRESETS = [
  {
    label: "8 Friends · ₹2,400 Treat",
    sub: "₹300/head",
    headcount: 8,
    totalBudget: 2400,
    image: "/images/food/pizzas.jpg",
  },
  {
    label: "6 Friends · ₹3,600 Dinner",
    sub: "₹600/head",
    headcount: 6,
    totalBudget: 3600,
    image: "/images/food/biryani.jpg",
  },
  {
    label: "10 Hostel Wing · ₹2,800",
    sub: "₹280/head",
    headcount: 10,
    totalBudget: 2800,
    image: "/images/food/thali.jpg",
  },
  {
    label: "4 Roommates · ₹1,000",
    sub: "₹250/head",
    headcount: 4,
    totalBudget: 1000,
    image: "/images/food/burgers.jpg",
  },
];

function getItemThumbnail(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("pizza")) return "/images/food/pizzas.jpg";
  if (n.includes("biryani")) return "/images/food/biryani.jpg";
  if (n.includes("burger")) return "/images/food/burgers.jpg";
  if (n.includes("sandwich")) return "/images/food/sandwich.jpg";
  if (n.includes("dosa")) return "/images/food/dosa.jpg";
  if (n.includes("momo")) return "/images/food/momos.jpg";
  if (n.includes("noodle") || n.includes("chowmein")) return "/images/food/noodles.jpg";
  if (n.includes("coffee") || n.includes("chai") || n.includes("mojito")) return "/images/food/coffee.jpg";
  if (n.includes("cake") || n.includes("tiramisu")) return "/images/food/cakes.jpg";
  if (n.includes("paneer") || n.includes("tikka")) return "/images/food/paneer.jpg";
  return "/images/food/thali.jpg";
}

export default function PartyPlannerView({
  restaurants,
  headcount,
  totalBudget,
  vegOnly,
  onChangeParams,
  onLockPlanToSquad,
  onLogMcp,
}: PartyPlannerViewProps) {
  const localPlans = useMemo(
    () =>
      generatePartyPlans(restaurants, {
        headcount,
        totalBudget,
        vegOnly,
        vibe: "any",
      }),
    [restaurants, headcount, totalBudget, vegOnly]
  );

  const [serverPlans, setServerPlans] = useState<PartyPlanCombo[] | null>(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch("/api/party-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ headcount, totalBudget, vegOnly, vibe: "any" }),
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && Array.isArray(data?.plans)) {
            setServerPlans(data.plans);
          }
        })
        .catch(() => {});
    }, 100);
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [headcount, totalBudget, vegOnly]);

  const plans = serverPlans ?? localPlans;

  const handleApplyPreset = (h: number, b: number) => {
    onChangeParams({ headcount: h, totalBudget: b, vegOnly });
    onLogMcp(
      "food_optimize_party_budget",
      { headcount: h, total_budget: b, veg_only: vegOnly },
      `Generated budget-fit combos for ${h} friends under ₹${b}`
    );
  };

  return (
    <div className="space-y-7">
      {/* 1. VISUAL HERO + CIRCULAR PRESET CHIPS */}
      <div className="rounded-3xl bg-gradient-to-br from-[#FF5200] via-[#FF6E29] to-[#FFB26B] text-white p-6 @sm:p-8 shadow-md relative overflow-hidden">
        <div className="flex flex-col @md:flex-row @md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-extrabold">
              <Calculator className="w-3.5 h-3.5" />
              <span>Party Planner</span>
            </span>
            <h1 className="text-2xl @sm:text-4xl font-extrabold tracking-tight">
              One budget. Full table.
            </h1>
            <p className="text-sm text-white/90">
              Slide headcount &amp; budget for instant combos.
            </p>
          </div>

          <button
            onClick={() => onChangeParams({ headcount, totalBudget, vegOnly: !vegOnly })}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer shrink-0 shadow-xs ${
              vegOnly
                ? "bg-[#24963F] text-white"
                : "bg-white text-[#02060C] hover:bg-[#FFEDE3]"
            }`}
          >
            <Leaf className="w-4 h-4" />
            <span>{vegOnly ? "Pure Veg ON ✓" : "All Veg & Non-Veg"}</span>
          </button>
        </div>

        {/* Circular Food Photo Presets (Zomato Inspiration Style) */}
        <div className="grid grid-cols-2 @sm:grid-cols-4 gap-3 pt-6 relative z-10">
          {PRESETS.map((p) => {
            const active = headcount === p.headcount && totalBudget === p.totalBudget;
            return (
              <button
                key={p.label}
                onClick={() => handleApplyPreset(p.headcount, p.totalBudget)}
                className={`p-3 rounded-2xl flex items-center gap-3 text-left transition cursor-pointer ${
                  active
                    ? "bg-white text-[#02060C] shadow-lg ring-2 ring-white"
                    : "bg-white/18 hover:bg-white/28 text-white backdrop-blur"
                }`}
              >
                <div className="relative w-12 h-12 rounded-full overflow-hidden shrink-0 border-2 border-white/60 shadow-xs">
                  <Image
                    src={p.image}
                    alt={p.label}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">{p.label}</div>
                  <div
                    className={`text-[11px] font-bold ${
                      active ? "text-[#FF5200]" : "text-white/85"
                    }`}
                  >
                    {p.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. INTERACTIVE CONTROLS */}
      <div className="grid grid-cols-1 @md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white p-4 border border-black/8 shadow-2xs space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-[#02060C]/70 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#FF5200]" />
              Headcount (Friends)
            </span>
            <span className="text-lg font-black text-[#02060C]">{headcount} people</span>
          </div>
          <input
            id="party-headcount-slider"
            name="partyHeadcount"
            aria-label="Friends Headcount"
            type="range"
            min={2}
            max={16}
            value={headcount}
            onChange={(e) =>
              onChangeParams({
                headcount: Number(e.target.value),
                totalBudget,
                vegOnly,
              })
            }
            className="w-full accent-[#FF5200]"
          />
        </div>

        <div className="rounded-2xl bg-white p-4 border border-black/8 shadow-2xs space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-[#02060C]/70 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#1BA672]" />
              Total Party Budget
            </span>
            <span className="text-lg font-black text-[#FF5200]">
              ₹{totalBudget.toLocaleString("en-IN")}{" "}
              <span className="text-xs font-semibold text-[#02060C]/50">
                (₹{Math.round(totalBudget / headcount)}/head max)
              </span>
            </span>
          </div>
          <input
            id="party-budget-slider"
            name="partyBudget"
            aria-label="Total Party Budget"
            type="range"
            min={600}
            max={7000}
            step={100}
            value={totalBudget}
            onChange={(e) =>
              onChangeParams({
                headcount,
                totalBudget: Number(e.target.value),
                vegOnly,
              })
            }
            className="w-full accent-[#FF5200]"
          />
        </div>
      </div>

      {/* 3. ZOMATO + SWIGGY PHOTO-FIRST COMBO CARDS GRID */}
      {plans.length === 0 ? (
        <div className="rounded-3xl bg-white border border-black/10 p-8 text-center space-y-2">
          <div className="text-lg font-bold text-[#02060C]">
            Budget slightly tight for {headcount} people!
          </div>
          <p className="text-sm text-[#02060C]/60">
            Try increasing total budget to ₹{headcount * 190}+ or reducing headcount.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 @md:grid-cols-2 @lg:grid-cols-3 gap-6">
          {plans.map((plan, idx) => (
            <div
              key={plan.restaurant.id}
              className="bg-white rounded-[20px] swiggy-dineout-card overflow-hidden flex flex-col justify-between hover:-translate-y-1 transition-transform"
            >
              <div>
                {/* Full-bleed Photo Header (Zomato Card Style) */}
                <div className="relative h-44 w-full">
                  <Image
                    src={plan.restaurant.imagePath}
                    alt={plan.restaurant.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 380px"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

                  {idx === 0 && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#FF5200] text-white text-[10px] font-extrabold shadow">
                      BEST MATCH · {plan.fitScore}% FIT
                    </span>
                  )}

                  {/* Zomato Blue Savings Ribbon */}
                  <span className="absolute bottom-3 left-0 px-3 py-1 rounded-r-md bg-[#256FEF] text-white text-[11px] font-extrabold shadow">
                    SAVES ₹{plan.budgetRemaining} · ₹{plan.perHeadPrice} FOR ONE
                  </span>

                  {/* Zomato Green Rating Badge */}
                  <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-md bg-[#24963F] text-white text-xs font-extrabold flex items-center gap-1">
                    <span>{plan.restaurant.rating}</span>
                    <Star className="w-3 h-3 fill-white" />
                  </span>
                </div>

                {/* Metadata + Dish Photo Chips */}
                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-[17px] font-extrabold text-[#02060C] truncate">
                        {plan.restaurant.name}
                      </h3>
                      <div className="text-xs text-[#02060C]/60 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-[#FF5200] shrink-0" />
                        <span className="truncate">{plan.restaurant.area}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-lg font-black text-[#FF5200]">
                        ₹{plan.totalPrice.toLocaleString("en-IN")}
                      </div>
                    </div>
                  </div>

                  {/* Portion & Slot Pills */}
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E6F7F0] text-[#1BA672] font-bold">
                      <Utensils className="w-3 h-3" />
                      Feeds ~{plan.totalPortions} (target {headcount})
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-[#02060C]/75 font-bold">
                      <Check className="w-3 h-3 text-[#FF5200]" />
                      {plan.recommendedSlot}
                    </span>
                  </div>

                  {/* Visual Dish Thumbnails */}
                  <div className="space-y-2 pt-1">
                    {plan.selectedItems.map(({ item, qty }) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-[#FAFAFA] border border-black/5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative w-9 h-9 rounded-full overflow-hidden shrink-0 border border-black/10">
                            <Image
                              src={getItemThumbnail(item.name)}
                              alt={item.name}
                              fill
                              sizes="36px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#02060C] truncate">
                              {qty}× {item.name}
                            </div>
                            <div className="text-[10px] text-[#02060C]/55 truncate">
                              Serves {item.serves * qty}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs font-extrabold text-[#02060C] shrink-0">
                          ₹{item.price * qty}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-4 pb-4">
                <button
                  onClick={() => onLockPlanToSquad(plan)}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#FF5200] hover:bg-[#e54900] text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
                >
                  <span>Lock Party on Squad Lock-In (₹99)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
