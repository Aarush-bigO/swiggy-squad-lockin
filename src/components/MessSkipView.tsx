"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  Flame,
  ThumbsDown,
  Clock,
  Users,
  ArrowRight,
  Sparkles,
  Star,
  MapPin,
} from "lucide-react";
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

  React.useEffect(() => {
    let ignore = false;
    fetch("/api/mess-poll")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore && data?.messPoll) {
          setTotalVotes(data.messPoll.totalVotes);
          setSkipVotes(data.messPoll.skipVotes);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  const skipPct = Math.round((skipVotes / Math.max(1, totalVotes)) * 100);
  const dealCafes = restaurants.filter((r) => Boolean(r.messSkipDeal));

  const handleVoteSkip = () => {
    if (hasVotedSkip) return;
    setTotalVotes((v) => v + 1);
    setSkipVotes((v) => v + 1);
    setHasVotedSkip(true);
    fetch("/api/mess-poll", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "mess_skip" }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.messPoll) {
          setTotalVotes(data.messPoll.totalVotes);
          setSkipVotes(data.messPoll.skipVotes);
        }
      })
      .catch(() => {});
    onLogMcp(
      "campus_mess_signal_deals",
      {
        hostel: IIIT_BHOPAL_CAMPUS.hostelName,
        day: IIIT_BHOPAL_CAMPUS.messPoll.dayLabel,
        skip_rate_pct: Math.round(((skipVotes + 1) / (totalVotes + 1)) * 100),
      },
      "Student mess-skip signal pushed to Bhopal partner cafes; Tue-Thu surge offers unlocked."
    );
  };

  return (
    <div className="space-y-7">
      {/* 1. VISUAL CAMPUS PULSE HERO WITH FOOD PLATES */}
      <div className="rounded-3xl bg-gradient-to-br from-[#FF5200] via-[#F24B00] to-[#FF8748] text-white p-6 @sm:p-8 shadow-md relative overflow-hidden">
        <div className="grid grid-cols-1 @lg:grid-cols-12 gap-6 items-center relative z-10">
          <div className="@lg:col-span-7 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-extrabold">
              <Flame className="w-3.5 h-3.5" />
              <span>Tue–Thu Crowdsourced Hostel Demand Surge</span>
            </div>
            <h1 className="text-2xl @sm:text-4xl font-extrabold tracking-tight leading-tight">
              Mess-Skip Flash Deals across Bhopal
            </h1>
            <p className="text-sm text-[#FFEDE3]">
              Jab hostel mess menu weak hota hai, Swiggy crowdsourced student polls &amp; order spikes se nearby cafes ko surge signal bhejta hai — aur instant ₹149–₹259/head squad drops unlock hote hain!
            </p>

            {/* Circular Dish Temptations */}
            <div className="flex items-center gap-3 pt-2">
              {[
                { img: "/images/food/paneer.jpg", label: "Paneer Tikka" },
                { img: "/images/food/pizzas.jpg", label: "Woodfire Pizza" },
                { img: "/images/food/noodles.jpg", label: "Hakka Combo" },
                { img: "/images/food/dosa.jpg", label: "Masala Dosa" },
              ].map((d) => (
                <div key={d.label} className="flex flex-col items-center gap-1">
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-white/80 shadow">
                    <Image src={d.img} alt={d.label} fill sizes="48px" className="object-cover" />
                  </div>
                  <span className="text-[10px] font-bold text-white/90">{d.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Live White Poll Card */}
          <div className="@lg:col-span-5 rounded-3xl bg-white text-[#02060C] p-5 shadow-xl space-y-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-[#FFEDE3] text-[#FF5200] font-extrabold">
                {IIIT_BHOPAL_CAMPUS.messPoll.dayLabel}
              </span>
              <span className="font-bold text-[#02060C]/60">{totalVotes} student votes</span>
            </div>

            <div className="text-xs text-[#02060C]/70">
              Tonight&apos;s Mess:{" "}
              <span className="font-extrabold text-[#02060C]">
                {IIIT_BHOPAL_CAMPUS.messPoll.menuSummary}
              </span>
            </div>

            <div>
              <div className="flex justify-between items-center text-xs font-extrabold mb-1.5">
                <span className="text-[#02060C]/75">Live Skip Rate</span>
                <span className="text-[#24963F] text-base">{skipPct}% Skipping</span>
              </div>
              <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-[#24963F] transition-all duration-300 rounded-full"
                  style={{ width: `${skipPct}%` }}
                />
              </div>
            </div>

            <button
              onClick={handleVoteSkip}
              disabled={hasVotedSkip}
              className={`w-full py-3 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                hasVotedSkip
                  ? "bg-[#24963F] text-white cursor-default"
                  : "bg-[#FF5200] hover:bg-[#e54900] text-white shadow cursor-pointer"
              }`}
            >
              <ThumbsDown className="w-4 h-4" />
              <span>
                {hasVotedSkip
                  ? "Marked Skipping · Surge Deals Live!"
                  : "I'm Skipping Mess Tonight (+1 Signal)"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. ZOMATO/SWIGGY PHOTO FLASH DEAL CARDS */}
      <div className="grid grid-cols-1 @md:grid-cols-2 @lg:grid-cols-3 gap-6">
        {dealCafes.map((rest) => {
          const deal = rest.messSkipDeal!;
          const unlocked = skipPct >= deal.triggerThresholdPct;
          const pctSave = Math.round(
            ((deal.originalPricePerHead - deal.flashPricePerHead) /
              Math.max(1, deal.originalPricePerHead)) *
              100
          );
          return (
            <div
              key={rest.id}
              className="bg-white rounded-[20px] swiggy-dineout-card overflow-hidden flex flex-col justify-between hover:-translate-y-1 transition-transform"
            >
              <div>
                {/* Full-bleed Photo */}
                <div className="relative h-44 w-full">
                  <Image
                    src={rest.imagePath}
                    alt={rest.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 380px"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

                  <span
                    className={`absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold shadow ${
                      unlocked ? "bg-[#24963F] text-white" : "bg-amber-400 text-slate-900"
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    {unlocked
                      ? `UNLOCKED (${skipPct}% >= ${deal.triggerThresholdPct}%)`
                      : `Unlocks at ${deal.triggerThresholdPct}%`}
                  </span>

                  {/* Zomato Blue Ribbon */}
                  <span className="absolute bottom-3 left-0 px-3 py-1 rounded-r-md bg-[#256FEF] text-white text-[11px] font-extrabold shadow">
                    {pctSave}% OFF · ₹{deal.flashPricePerHead} FOR ONE
                  </span>

                  <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-md bg-[#24963F] text-white text-xs font-extrabold flex items-center gap-1">
                    <span>{rest.rating}</span>
                    <Star className="w-3 h-3 fill-white" />
                  </span>
                </div>

                <div className="p-4 space-y-3">
                  <div>
                    <h3 className="text-[17px] font-extrabold text-[#02060C] truncate">
                      {rest.name}
                    </h3>
                    <div className="text-xs text-[#02060C]/60 flex items-center justify-between gap-2 mt-0.5">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-[#FF5200] shrink-0" />
                        {rest.area}
                      </span>
                      <span className="shrink-0 font-semibold">{rest.distanceKm} km</span>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#FFEDE3]/70 border border-[#FF5200]/20 p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#FF5200] truncate">
                        {deal.title}
                      </div>
                      <div className="text-[11px] font-semibold text-[#02060C]/75 truncate">
                        {deal.discountText}
                      </div>
                      <div className="text-[10px] text-[#02060C]/55 flex items-center gap-2.5 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {deal.validDays}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3 h-3" /> Min {deal.minGroupSize}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs line-through text-[#02060C]/40">
                        ₹{deal.originalPricePerHead}
                      </div>
                      <div className="text-lg font-black text-[#24963F]">
                        ₹{deal.flashPricePerHead}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-4 pb-4 flex items-center justify-between gap-3">
                <span className="text-[11px] font-bold text-rose-600">
                  {deal.slotsRemaining} slots left tonight
                </span>
                <button
                  onClick={() => onClaimDealToSquad(rest)}
                  className="px-4 py-2 rounded-xl bg-[#FF5200] hover:bg-[#e54900] text-white text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer"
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
