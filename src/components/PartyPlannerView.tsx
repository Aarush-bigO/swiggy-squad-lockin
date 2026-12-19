"use client";

import React, { useMemo } from "react";
import {
  Calculator,
  Users,
  Sparkles,
  Check,
  Utensils,
  ArrowRight,
  Leaf,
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
  { label: "8 Friends · ₹2,400 Treat", headcount: 8, totalBudget: 2400 },
  { label: "6 Friends · ₹3,600 Dinner", headcount: 6, totalBudget: 3600 },
  { label: "10 Hostel Wing · ₹2,800", headcount: 10, totalBudget: 2800 },
  { label: "4 Roommates · ₹1,000", headcount: 4, totalBudget: 1000 },
];

export default function PartyPlannerView({
  restaurants,
  headcount,
  totalBudget,
  vegOnly,
  onChangeParams,
  onLockPlanToSquad,
  onLogMcp,
}: PartyPlannerViewProps) {
  const plans = useMemo(
    () =>
      generatePartyPlans(restaurants, {
        headcount,
        totalBudget,
        vegOnly,
        vibe: "any",
      }),
    [restaurants, headcount, totalBudget, vegOnly]
  );

  const handleApplyPreset = (h: number, b: number) => {
    onChangeParams({ headcount: h, totalBudget: b, vegOnly });
    onLogMcp(
      "food_optimize_party_budget",
      { headcount: h, total_budget: b, veg_only: vegOnly },
      `Generated budget-fit combos for ${h} friends under ₹${b}`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFEDE3] text-[#FF5200] text-xs font-bold mb-2">
              <Calculator className="w-3.5 h-3.5" />
              <span>Feature #4 · Total Budget + Headcount Party Planner</span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Budget & Headcount Party Optimizer
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Apna total treat budget aur friends count daalo — Swiggy exact combos & portion-verified cafes suggest karega jo budget ke andar sabka pet bhar dein.
            </p>
          </div>

          <button
            onClick={() => onChangeParams({ headcount, totalBudget, vegOnly: !vegOnly })}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold transition cursor-pointer shrink-0 ${
              vegOnly
                ? "border-[#0EAF79] bg-[#0EAF79]/10 text-[#0EAF79]"
                : "border-slate-200 bg-slate-50 text-slate-700"
            }`}
          >
            <Leaf className="w-4 h-4" />
            <span>{vegOnly ? "Pure Veg Filter ON" : "All Veg & Non-Veg"}</span>
          </button>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => {
            const active = headcount === p.headcount && totalBudget === p.totalBudget;
            return (
              <button
                key={p.label}
                onClick={() => handleApplyPreset(p.headcount, p.totalBudget)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                  active
                    ? "bg-[#FF5200] text-white border-[#FF5200]"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#FF5200]"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#FF5200]" />
                Headcount (Friends)
              </span>
              <span className="text-lg font-black text-slate-900">{headcount} people</span>
            </div>
            <input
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

          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#0EAF79]" />
                Total Party Budget
              </span>
              <span className="text-lg font-black text-[#FF5200]">
                ₹{totalBudget.toLocaleString("en-IN")}{" "}
                <span className="text-xs font-semibold text-slate-500">
                  (₹{Math.round(totalBudget / headcount)}/head max)
                </span>
              </span>
            </div>
            <input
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
      </div>

      {/* Results */}
      {plans.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-2">
          <div className="text-lg font-bold text-slate-900">
            Budget slightly tight for {headcount} people!
          </div>
          <p className="text-sm text-slate-500">
            Try increasing total budget to ₹{headcount * 190}+ or reducing headcount to see full-portion combos.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {plans.map((plan, idx) => (
            <div
              key={plan.restaurant.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-[#FF5200]/50 transition"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      {idx === 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#0EAF79] text-white text-[10px] font-extrabold">
                          BEST BUDGET MATCH · {plan.fitScore}%
                        </span>
                      )}
                      <span className="text-xs font-semibold text-slate-500">
                        {plan.restaurant.area}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold text-slate-900 mt-1">
                      {plan.restaurant.name}
                    </h3>
                  </div>

                  <div className="text-right">
                    <div className="text-xl font-black text-[#FF5200]">
                      ₹{plan.totalPrice.toLocaleString("en-IN")}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      ₹{plan.perHeadPrice}/head · Saves ₹{plan.budgetRemaining}
                    </div>
                  </div>
                </div>

                {/* Portion check bar */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0EAF79]/10 text-[#0EAF79] font-bold">
                    <Utensils className="w-3.5 h-3.5" />
                    Feeds ~{plan.totalPortions} people (target {headcount})
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                    <Check className="w-3.5 h-3.5 text-[#FF5200]" />
                    Dineout Slot: {plan.recommendedSlot}
                  </span>
                </div>

                {/* Item Breakdown */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 divide-y divide-slate-200">
                  {plan.selectedItems.map(({ item, qty }) => (
                    <div
                      key={item.id}
                      className="px-3.5 py-2.5 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-900">
                          {qty}× {item.name}
                        </span>
                        <div className="text-[11px] text-slate-500">{item.portionNote}</div>
                      </div>
                      <span className="font-bold text-slate-800 ml-3 shrink-0">
                        ₹{item.price * qty}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => onLockPlanToSquad(plan)}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-[#FF5200] text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>Lock This Party on Squad Lock-In (₹99/seat)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
