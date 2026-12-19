"use client";

import React, { useState } from "react";
import { Flame, ThumbsDown, Clock, Users, ArrowRight, Sparkles } from "lucide-react";
import { IIIT_BHOPAL_CAMPUS } from "@/lib/iiit-bhopal-data";
import { Restaurant } from "@/lib/types";

interface MessSkipViewProps {
  restaurants: Restaurant[];
  onClaimDealToSquad: (restaurant: Restaurant) => void;
  onLogMcp: (toolName: string, payload: Record<string, unknown>, summary: string) => void;
}

export default function MessSkipView({
  restaurants,
  onClaimDealToSquad,
  onLogMcp,
}: MessSkipViewProps) {
  const [totalVotes, setTotalVotes] = useState(IIIT_BHOPAL_CAMPUS.messPoll.totalVotes);
  const [skipVotes, setSkipVotes] = useState(IIIT_BHOPAL_CAMPUS.messPoll.skipVotes);
  const [hasVotedSkip, setHasVotedSkip] = useState(false);

  const skipPct = Math.round((skipVotes / Math.max(1, totalVotes)) * 100);
  const dealCafes = restaurants.filter((r) => Boolean(r.messSkipDeal));

  const handleVoteSkip = () => {
    if (hasVotedSkip) return;
    setTotalVotes((v) => v + 1);
    setSkipVotes((v) => v + 1);
    setHasVotedSkip(true);
    onLogMcp(
      "campus_mess_signal_deals",
      {
        hostel: IIIT_BHOPAL_CAMPUS.hostelName,
        day: IIIT_BHOPAL_CAMPUS.messPoll.dayLabel,
        skip_rate_pct: Math.round(((skipVotes + 1) / (totalVotes + 1)) * 100),
      },
      "Student mess-skip signal pushed to IIIT Bhopal nearby partner cafes; dynamic Tue-Thu surge offers unlocked."
    );
  };

  return (
    <div className="space-y-6">
      {/* Live Hostel Mess Signal Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-[#FF5200] to-[#EA580C] text-white p-6 shadow-md">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 text-xs font-bold">
              <Flame className="w-3.5 h-3.5" />
              <span>Feature #3 · Zero-API Crowdsourced Hostel Demand Signal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              Mess-Skip Weekday Flash Deals
            </h1>
            <p className="text-sm text-[#FFEDE3]">
              Jab hostel mess me Tuesday–Thursday khana weak hota hai, Swiggy crowdsourced student polls & historical order spikes se nearby cafes ko live demand signal bhejta hai — aur cafes automatic squad flash deals kholte hain!
            </p>
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-slate-900/90 p-4 border border-white/15 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#FFB26B]">
                {IIIT_BHOPAL_CAMPUS.messPoll.dayLabel}
              </span>
              <span className="text-slate-300">{totalVotes} votes</span>
            </div>
            <div className="text-xs text-slate-200">
              Mess Menu:{" "}
              <span className="font-bold text-white">
                {IIIT_BHOPAL_CAMPUS.messPoll.menuSummary}
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Students Skipping Mess</span>
                <span className="text-[#0EAF79] text-sm">{skipPct}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-700 overflow-hidden">
                <div
                  className="h-full bg-[#0EAF79] transition-all duration-300"
                  style={{ width: `${skipPct}%` }}
                />
              </div>
            </div>

            <button
              onClick={handleVoteSkip}
              disabled={hasVotedSkip}
              className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                hasVotedSkip
                  ? "bg-[#0EAF79] text-white cursor-default"
                  : "bg-white text-slate-900 hover:bg-[#FFEDE3] cursor-pointer"
              }`}
            >
              <ThumbsDown className="w-3.5 h-3.5" />
              <span>
                {hasVotedSkip
                  ? "Marked Skipping · Campus Surge Active!"
                  : "I'm Skipping Mess Tonight (+1 Signal)"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Unlocked Deals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {dealCafes.map((rest) => {
          const deal = rest.messSkipDeal!;
          const unlocked = skipPct >= deal.triggerThresholdPct;
          return (
            <div
              key={rest.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      unlocked
                        ? "bg-[#0EAF79]/15 text-[#0EAF79]"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    {unlocked
                      ? `UNLOCKED (${skipPct}% >= ${deal.triggerThresholdPct}% threshold)`
                      : `Unlocks at ${deal.triggerThresholdPct}%`}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {rest.distanceKm} km away
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">{rest.name}</h3>
                  <p className="text-sm font-bold text-[#FF5200] mt-0.5">{deal.title}</p>
                </div>

                <div className="rounded-xl bg-[#FFEDE3]/70 border border-[#FF5200]/20 p-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-900">{deal.discountText}</div>
                    <div className="text-[11px] text-slate-600 flex items-center gap-3 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {deal.validDays}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3 h-3" /> Min {deal.minGroupSize} students
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-2">
                    <div className="text-xs line-through text-slate-400">
                      ₹{deal.originalPricePerHead}
                    </div>
                    <div className="text-lg font-black text-[#0EAF79]">
                      ₹{deal.flashPricePerHead}
                      <span className="text-[10px] font-semibold text-slate-500">/head</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs font-semibold text-rose-600">
                  Only {deal.slotsRemaining} campus slots left tonight
                </span>
                <button
                  onClick={() => onClaimDealToSquad(rest)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-[#FF5200] text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <span>Lock Deal Table</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
