"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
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
  Scale,
  BadgePercent,
  Navigation,
  Flame,
} from "lucide-react";
import {
  BHOPAL_ANCHORS,
  FOOD_MIND_ITEMS,
  getGoogleMapsPlaceUrl,
} from "@/lib/iiit-bhopal-data";
import {
  AppTab,
  BhopalAnchor,
  BhopalZone,
  MenuItem,
  Restaurant,
} from "@/lib/types";
import RestaurantModal from "./RestaurantModal";

interface StorefrontViewProps {
  restaurants: Restaurant[];
  activeAnchor: BhopalAnchor;
  onChangeAnchor: (anchor: BhopalAnchor) => void;
  onNavigateTab: (tab: AppTab) => void;
  onStartSquadForRestaurant: (rest: Restaurant, slot?: string) => void;
  onOpenReviewsForRestaurant: (restId: string) => void;
  onAddToCart: (rest: Restaurant, item: MenuItem) => void;
  onOpenVoice: () => void;
  onSubmitVoiceQuery: (text: string) => void;
  onOpenMapModal: (rest?: Restaurant) => void;
}

const ZONE_TABS: Array<"All" | BhopalZone> = [
  "All",
  "MP Nagar & DB Mall",
  "10 No. & Arera Colony",
  "New Market & Lakes",
  "Kolar & Kerwa",
];

function DineoutCard({
  rest,
  fluid = false,
  onSelect,
  onOpenReviews,
  onStartSquad,
  onOpenMap,
}: {
  rest: Restaurant;
  fluid?: boolean;
  onSelect: () => void;
  onOpenReviews: () => void;
  onStartSquad: () => void;
  onOpenMap: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      className={`${fluid ? "w-full" : "w-[300px] min-w-[300px] @sm:w-[328px] @sm:min-w-[328px]"
        } bg-white rounded-[16px] swiggy-dineout-card overflow-hidden flex flex-col justify-between cursor-pointer hover:-translate-y-1 transition-transform`}
    >
      <div className="relative h-[192px] overflow-hidden">
        <Image
          src={rest.imagePath}
          alt={rest.name}
          fill
          sizes="328px"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#02060C]/92 via-[#02060C]/25 to-transparent" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenReviews();
            }}
            className="px-2.5 py-1 rounded-full bg-white/95 text-[#02060C] text-[11px] font-bold shadow-xs flex items-center gap-1 hover:bg-[#FFEDE3]"
          >
            <Scale className="w-3 h-3 text-[#FF5200]" />
            <span>Portion {rest.portionScore}/5</span>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenMap();
            }}
            className="px-2 py-1 rounded-full bg-black/60 hover:bg-[#FF5200] text-white text-[10px] font-bold backdrop-blur flex items-center gap-1"
            title="Pin on Google Maps"
          >
            <MapPin className="w-3 h-3" />
            <span>{rest.distanceKm} km</span>
          </button>
        </div>

        {/* Bottom Restaurant Name & Green Star Badge */}
        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
          <h3 className="text-[19px] font-extrabold text-white tracking-[-0.5px] leading-6 truncate">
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

      {/* Metadata + Street Address + 3-Tier Swiggy Offer Stack */}
      <div className="p-3.5 space-y-2">
        <div className="space-y-0.5 text-[13px] text-[#02060C]/65 tracking-[-0.3px]">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-semibold text-[#02060C]/80">
              {rest.cuisines.slice(0, 2).join(" • ")}
            </span>
            <span className="shrink-0 font-bold text-[#02060C]/80">
              ₹{rest.avgCostForTwo} for two
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <span className="truncate">{rest.fullAddress}</span>
          </div>
        </div>

        <div
          onClick={(e) => {
            e.stopPropagation();
            onStartSquad();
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

        <div className="rounded-lg bg-[#C8F3E2]/65 text-[#1BA672] px-2.5 py-1.5 text-xs font-semibold truncate">
          {rest.bankOffer}
        </div>

        <div className="text-[12px] font-semibold text-[#5134B6] truncate px-0.5">
          {rest.couponLine}
        </div>
      </div>
    </div>
  );
}

export default function StorefrontView({
  restaurants,
  activeAnchor,
  onChangeAnchor,
  onNavigateTab,
  onStartSquadForRestaurant,
  onOpenReviewsForRestaurant,
  onAddToCart,
  onOpenVoice,
  onSubmitVoiceQuery,
  onOpenMapModal,
}: StorefrontViewProps) {
  const [search, setSearch] = useState("");
  const [activeFoodFilter, setActiveFoodFilter] = useState<string | null>(null);
  const [activeZone, setActiveZone] = useState<"All" | BhopalZone>("All");
  const [sortBy, setSortBy] = useState<"rating" | "distance" | "portion" | "cost_asc">("rating");
  const [modalRest, setModalRest] = useState<Restaurant | null>(null);

  const foodRailRef = useRef<HTMLDivElement>(null);
  const round1Ref = useRef<HTMLDivElement>(null);
  const round2Ref = useRef<HTMLDivElement>(null);
  const round3Ref = useRef<HTMLDivElement>(null);

  const scrollRail = (ref: React.RefObject<HTMLDivElement | null>, dir: -1 | 1) => {
    ref.current?.scrollBy({ left: dir * 360, behavior: "smooth" });
  };

  // Apply search + dish filter + Bhopal Zone + sort
  const filteredDirectory = restaurants
    .filter((r) => {
      const q = (activeFoodFilter || search).toLowerCase().trim();
      const matchQuery =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.area.toLowerCase().includes(q) ||
        r.fullAddress.toLowerCase().includes(q) ||
        r.cuisines.some((c) => c.toLowerCase().includes(q)) ||
        r.menu.some((m) => m.name.toLowerCase().includes(q));
      const matchZone = activeZone === "All" || r.zone === activeZone;
      return matchQuery && matchZone;
    })
    .sort((a, b) => {
      if (sortBy === "distance") return a.distanceKm - b.distanceKm;
      if (sortBy === "portion") return b.portionScore - a.portionScore;
      if (sortBy === "cost_asc") return a.costPerPerson - b.costPerPerson;
      return b.rating - a.rating;
    });

  // Round-wise curated rails
  const round1TopDineout = [...restaurants]
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 8);
  const round2MessSkipCafes = restaurants.filter((r) => Boolean(r.messSkipDeal));
  const round3BudgetAndLate = [...restaurants]
    .filter((r) => r.costPerPerson <= 375)
    .sort((a, b) => a.costPerPerson - b.costPerPerson);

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
    <div className="bg-white w-full min-w-0 overflow-x-clip">
      {/* 1. AUTHENTIC OFFICIAL SWIGGY #FF5200 HERO */}
      <section className="relative w-full bg-[#FF5200] overflow-hidden pt-5 pb-12 px-4 @sm:px-6">
        {/* Official flanking food art from Swiggy CDN */}
        <div className="hidden @lg:block pointer-events-none absolute -left-8 top-0 bottom-0 w-44 @xl:w-56">
          <Image
            src="/images/swiggy/veggies.png"
            alt=""
            fill
            priority
            sizes="224px"
            className="object-contain object-left"
          />
        </div>
        <div className="hidden @lg:block pointer-events-none absolute -right-8 top-0 bottom-0 w-44 @xl:w-56">
          <Image
            src="/images/swiggy/sushi.png"
            alt=""
            fill
            priority
            sizes="224px"
            className="object-contain object-right"
          />
        </div>

        <div className="max-w-[1040px] mx-auto relative z-10 space-y-7">
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <h1 className="text-3xl @sm:text-[44px] font-extrabold text-white tracking-[-0.03em] leading-[1.12]">
              Lock squad tables, split treats &amp; discover Bhopal&apos;s best spots!
            </h1>
            <p className="text-sm @sm:text-base text-white/90 font-medium">
              {restaurants.length} Verified Bhopal Restaurants · Live Google Maps Pins · ₹99 UPI Squad Lock-In
            </p>
          </div>

          {/* Centered White Location Selector + Search Pill */}
          <div className="max-w-[890px] mx-auto flex flex-col @sm:flex-row gap-3.5">
            <div className="@sm:w-[330px] h-[58px] rounded-[16px] bg-white px-4 flex items-center gap-2 shadow-sm">
              <MapPin className="w-5 h-5 text-[#FF5200] shrink-0" />
              <select
                id="hero-location-select"
                name="heroLocation"
                aria-label="Select Bhopal Google Maps Location"
                value={activeAnchor.id}
                onChange={(e) => {
                  const found = BHOPAL_ANCHORS.find((a) => a.id === e.target.value);
                  if (found) onChangeAnchor(found);
                }}
                className="w-full bg-transparent text-[14px] font-semibold text-[#02060C]/75 focus:outline-none cursor-pointer truncate appearance-none"
              >
                {BHOPAL_ANCHORS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#02060C]/60 shrink-0" />
            </div>

            <div className="flex-1 h-[58px] rounded-[16px] bg-white px-4 flex items-center gap-2.5 shadow-sm">
              <input
                id="hero-search-input"
                name="heroSearch"
                aria-label="Search Bhopal cafes, dishes or speak command"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setActiveFoodFilter(null);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search Sagar Gaire, DB Mall, MP Nagar, or '8 friends 2400'..."
                className="w-full bg-transparent text-[15px] font-medium text-[#02060C] placeholder:text-[#02060C]/45 focus:outline-none caret-[#FF5200]"
              />
              <button
                onClick={onOpenVoice}
                aria-label="Voice AI Concierge"
                className="p-2 rounded-xl bg-[#FFEDE3] hover:bg-[#FF5200] text-[#FF5200] hover:text-white transition cursor-pointer shrink-0"
              >
                <Mic className="w-4 h-4" />
              </button>
              <Search className="w-5 h-5 text-[#02060C]/55 shrink-0" />
            </div>
          </div>

          {/* 3 Rounded White Hero Service Cards matching swiggy.com */}
          <div className="grid grid-cols-1 @md:grid-cols-3 gap-5 pt-1">
            {/* Card 1: SQUAD LOCK-IN */}
            <div
              onClick={() => onNavigateTab("squad-lockin")}
              className="group bg-white rounded-[28px] p-6 relative overflow-hidden min-h-[245px] flex flex-col justify-between shadow-xl hover:-translate-y-1 transition-transform cursor-pointer"
            >
              <div className="space-y-1 relative z-10 pr-20">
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
              <div className="relative z-10 pt-6">
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF5200] group-hover:bg-[#e54900] text-white text-xs font-bold">
                  <span>Explore</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="absolute right-3 bottom-3 w-28 h-28 rounded-full overflow-hidden border-4 border-[#FFEDE3] shadow-md pointer-events-none">
                <Image
                  src="/images/food/thali.jpg"
                  alt="Squad Dineout"
                  fill
                  sizes="112px"
                  className="object-cover group-hover:scale-105 transition-transform"
                />
              </div>
            </div>

            {/* Card 2: PARTY PLANNER */}
            <div
              onClick={() => onNavigateTab("party-planner")}
              className="group bg-white rounded-[28px] p-6 relative overflow-hidden min-h-[245px] flex flex-col justify-between shadow-xl hover:-translate-y-1 transition-transform cursor-pointer"
            >
              <div className="space-y-1 relative z-10 pr-20">
                <div className="text-[22px] font-extrabold tracking-tight text-[#02060C]/90 leading-tight">
                  PARTY PLANNER
                </div>
                <div className="text-sm font-semibold text-[#02060C]/50 uppercase tracking-tight">
                  BUDGET + HEADCOUNT
                </div>
                <span className="inline-block mt-2 px-3 py-1 rounded-full bg-gradient-to-r from-[#FFEDE3] to-white text-[#FF5200] text-xs font-extrabold">
                  COMBOS UNDER ₹250/HEAD
                </span>
              </div>
              <div className="relative z-10 pt-6">
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF5200] group-hover:bg-[#e54900] text-white text-xs font-bold">
                  <span>Explore</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="absolute right-2 bottom-2 w-28 h-28 rounded-full overflow-hidden border-4 border-[#FFEDE3] pointer-events-none">
                <Image
                  src="/images/food/pizzas.jpg"
                  alt="Budget combos"
                  fill
                  sizes="112px"
                  className="object-cover group-hover:scale-105 transition-transform"
                />
              </div>
            </div>

            {/* Card 3: MESS-SKIP DEALS */}
            <div
              onClick={() => onNavigateTab("mess-skip")}
              className="group bg-white rounded-[28px] p-6 relative overflow-hidden min-h-[245px] flex flex-col justify-between shadow-xl hover:-translate-y-1 transition-transform cursor-pointer"
            >
              <div className="space-y-1 relative z-10 pr-20">
                <div className="text-[22px] font-extrabold tracking-tight text-[#02060C]/90 leading-tight">
                  MESS-SKIP DEALS
                </div>
                <div className="text-sm font-semibold text-[#02060C]/50 uppercase tracking-tight">
                  TUE–THU CAMPUS SURGE
                </div>
                <span className="inline-block mt-2 px-3 py-1 rounded-full bg-gradient-to-r from-[#E6F7F0] to-white text-[#1BA672] text-xs font-extrabold">
                  74% SKIPPING · UPTO 30% OFF
                </span>
              </div>
              <div className="relative z-10 pt-6">
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF5200] group-hover:bg-[#e54900] text-white text-xs font-bold">
                  <span>Explore</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="absolute right-3 bottom-3 w-28 h-28 rounded-full overflow-hidden border-4 border-[#E6F7F0] shadow-md pointer-events-none">
                <Image
                  src="/images/food/paneer.jpg"
                  alt="Mess skip deals"
                  fill
                  sizes="112px"
                  className="object-cover group-hover:scale-105 transition-transform"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONSUMER FLOW */}
      <div className="max-w-[1140px] w-full mx-auto px-4 @sm:px-6 py-12 space-y-14 min-w-0">
        {/* 2. "Aarush, what's on your mind?" Circular Dish Plates */}
        <section className="space-y-5 min-w-0">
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
            className="w-full max-w-full grid grid-rows-2 grid-flow-col gap-x-8 gap-y-6 overflow-x-auto no-scrollbar pb-2"
          >
            {FOOD_MIND_ITEMS.map((dish) => {
              const selected = activeFoodFilter === dish.query;
              return (
                <button
                  key={dish.id}
                  onClick={() => setActiveFoodFilter(selected ? null : dish.query)}
                  className="w-[120px] flex flex-col items-center gap-2.5 group cursor-pointer shrink-0"
                >
                  <div
                    className={`relative w-[106px] h-[106px] rounded-full overflow-hidden shadow-md border-4 transition-all ${selected
                      ? "border-[#FF5200] scale-105"
                      : "border-[#EDE6DF] group-hover:scale-105"
                      }`}
                  >
                    <Image
                      src={dish.image}
                      alt={dish.label}
                      fill
                      sizes="106px"
                      className="object-cover"
                    />
                  </div>
                  <span
                    className={`text-[15px] font-semibold tracking-tight ${selected ? "text-[#FF5200] font-bold" : "text-[#02060C]/80"
                      }`}
                  >
                    {dish.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ROUND 1: Discover best restaurants on Dineout */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[24px] font-bold tracking-[-0.6px] text-[#02060C]/92">
                Round 1 · Top Rated on Dineout in Bhopal
              </h2>
              <p className="text-xs text-[#02060C]/60">
                Sorted by live Bhopal ratings · Distances live from {activeAnchor.label}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => onOpenMapModal()}
                className="hidden @sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFEDE3] hover:bg-[#FF5200] text-[#FF5200] hover:text-white text-xs font-bold transition cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Bhopal Google Map</span>
              </button>
              <button
                onClick={() => scrollRail(round1Ref, -1)}
                aria-label="Scroll round 1 left"
                className="w-9 h-9 rounded-full bg-[#02060C]/8 hover:bg-[#02060C]/15 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => scrollRail(round1Ref, 1)}
                aria-label="Scroll round 1 right"
                className="w-9 h-9 rounded-full bg-[#02060C]/8 hover:bg-[#02060C]/15 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div ref={round1Ref} className="w-full max-w-full min-w-0 flex gap-5 overflow-x-auto no-scrollbar pb-3">
            {round1TopDineout.map((rest) => (
              <DineoutCard
                key={rest.id}
                rest={rest}
                onSelect={() => setModalRest(rest)}
                onOpenReviews={() => onOpenReviewsForRestaurant(rest.id)}
                onStartSquad={() => onStartSquadForRestaurant(rest)}
                onOpenMap={() => onOpenMapModal(rest)}
              />
            ))}
          </div>
        </section>

        {/* ROUND 2: Mess-Skip Tue–Thu Flash Deals */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[24px] font-bold tracking-[-0.6px] text-[#02060C]/92 flex items-center gap-2">
                <Flame className="w-6 h-6 text-[#FF5200]" />
                <span>Round 2 · Mess-Skip Flash Deals (Tue–Thu)</span>
              </h2>
              <p className="text-xs text-[#02060C]/60">
                Student demand surge unlocked across MP Nagar, 10 No. Market, Kolar &amp; Neelbad
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => scrollRail(round2Ref, -1)}
                aria-label="Scroll round 2 left"
                className="w-9 h-9 rounded-full bg-[#02060C]/8 hover:bg-[#02060C]/15 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => scrollRail(round2Ref, 1)}
                aria-label="Scroll round 2 right"
                className="w-9 h-9 rounded-full bg-[#02060C]/8 hover:bg-[#02060C]/15 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div ref={round2Ref} className="w-full max-w-full min-w-0 flex gap-5 overflow-x-auto no-scrollbar pb-3">
            {round2MessSkipCafes.map((rest) => (
              <DineoutCard
                key={rest.id}
                rest={rest}
                onSelect={() => setModalRest(rest)}
                onOpenReviews={() => onOpenReviewsForRestaurant(rest.id)}
                onStartSquad={() => onStartSquadForRestaurant(rest)}
                onOpenMap={() => onOpenMapModal(rest)}
              />
            ))}
          </div>
        </section>

        {/* ROUND 3: Pocket-Friendly Budget Spots (Under ₹375/head) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[24px] font-bold tracking-[-0.6px] text-[#02060C]/92">
                Round 3 · Pocket-Friendly Bhopal Hangouts (₹155–₹375/head)
              </h2>
              <p className="text-xs text-[#02060C]/60">
                High portion-truth score cafes verified by Bhopal students
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => scrollRail(round3Ref, -1)}
                aria-label="Scroll round 3 left"
                className="w-9 h-9 rounded-full bg-[#02060C]/8 hover:bg-[#02060C]/15 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => scrollRail(round3Ref, 1)}
                aria-label="Scroll round 3 right"
                className="w-9 h-9 rounded-full bg-[#02060C]/8 hover:bg-[#02060C]/15 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div ref={round3Ref} className="w-full max-w-full min-w-0 flex gap-5 overflow-x-auto no-scrollbar pb-3">
            {round3BudgetAndLate.map((rest) => (
              <DineoutCard
                key={rest.id}
                rest={rest}
                onSelect={() => setModalRest(rest)}
                onOpenReviews={() => onOpenReviewsForRestaurant(rest.id)}
                onStartSquad={() => onStartSquadForRestaurant(rest)}
                onOpenMap={() => onOpenMapModal(rest)}
              />
            ))}
          </div>
        </section>

        {/* ROUND 4: FULL 20-RESTAURANT BHOPAL DIRECTORY WITH ZONE FILTER & GOOGLE MAPS */}
        <section className="space-y-5 pt-2 border-t border-black/10">
          <div className="flex flex-col @md:flex-row @md:items-center justify-between gap-4 pt-4">
            <div>
              <h2 className="text-[24px] font-bold tracking-[-0.6px] text-[#02060C]/92">
                All {restaurants.length} Partner Restaurants across Bhopal
              </h2>
              <p className="text-xs text-[#02060C]/60">
                Complete street addresses, PIN codes, and real-time GPS distance from {activeAnchor.label}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="sort-bhopal" className="text-xs font-bold text-[#02060C]/60">
                Sort:
              </label>
              <select
                id="sort-bhopal"
                name="sortBhopal"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "rating" | "distance" | "portion" | "cost_asc")
                }
                className="rounded-xl border border-black/15 px-3 py-1.5 text-xs font-bold bg-white cursor-pointer"
              >
                <option value="rating">Top Rated</option>
                <option value="distance">Nearest (Google Maps)</option>
                <option value="portion">Best Portion Truth</option>
                <option value="cost_asc">Cost: Low to High</option>
              </select>

              <button
                onClick={() => onOpenMapModal()}
                className="px-3.5 py-1.5 rounded-xl bg-[#02060C] hover:bg-[#FF5200] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Open Full Bhopal Map ({filteredDirectory.length})</span>
              </button>
            </div>
          </div>

          {/* Bhopal Zone Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {ZONE_TABS.map((z) => {
              const count =
                z === "All"
                  ? restaurants.length
                  : restaurants.filter((r) => r.zone === z).length;
              const active = activeZone === z;
              return (
                <button
                  key={z}
                  onClick={() => setActiveZone(z)}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition cursor-pointer ${active
                    ? "bg-[#FF5200] text-white border-[#FF5200]"
                    : "bg-white text-[#02060C]/75 border-black/15 hover:border-[#FF5200]"
                    }`}
                >
                  {z} ({count})
                </button>
              );
            })}
          </div>

          {filteredDirectory.length === 0 ? (
            <div className="rounded-2xl border border-black/10 p-8 text-center space-y-2">
              <div className="text-base font-bold">
                No restaurants match &ldquo;{activeFoodFilter || search}&rdquo; in {activeZone}
              </div>
              <button
                onClick={() => {
                  setSearch("");
                  setActiveFoodFilter(null);
                  setActiveZone("All");
                }}
                className="px-4 py-2 rounded-xl bg-[#FF5200] text-white text-xs font-bold cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 @md:grid-cols-2 @lg:grid-cols-3 gap-6">
              {filteredDirectory.map((rest) => (
                <div key={rest.id} className="w-full flex flex-col min-w-0">
                  <DineoutCard
                    rest={rest}
                    fluid
                    onSelect={() => setModalRest(rest)}
                    onOpenReviews={() => onOpenReviewsForRestaurant(rest.id)}
                    onStartSquad={() => onStartSquadForRestaurant(rest)}
                    onOpenMap={() => onOpenMapModal(rest)}
                  />
                  <div className="mt-1.5 px-2 flex items-center justify-between text-[11px] text-[#02060C]/60">
                    <span>{rest.area} · {rest.deliveryMins} mins</span>
                    <a
                      href={getGoogleMapsPlaceUrl(rest)}
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold text-[#FF5200] hover:underline"
                    >
                      Google Maps ↗
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 5. WARM STUDIO VOICE AI & MCP BANNER (No harsh black slab) */}
        <section className="rounded-3xl bg-gradient-to-br from-[#FFEDE3] via-[#FFF6F1] to-white border border-[#FF5200]/20 text-[#02060C] p-7 @sm:p-10 relative overflow-hidden flex flex-col @lg:flex-row items-center justify-between gap-8 shadow-sm">
          <div className="space-y-3 max-w-xl relative z-10">
            <div className="inline-flex items-center gap-2 text-[#FF5200] font-extrabold text-sm">
              <Sparkles className="w-4 h-4" />
              <span>Voice AI + Swiggy MCP Agent (VideoSDK Architecture)</span>
            </div>
            <h2 className="text-2xl @sm:text-4xl font-extrabold tracking-tight leading-tight text-[#02060C]">
              Speak your mood, Bhopal area &amp; squad budget!
            </h2>
            <p className="text-sm text-[#02060C]/70">
              Multi-turn conversational voice agent connected to <code className="px-1.5 py-0.5 rounded bg-white border border-black/10 text-[#FF5200] font-semibold">mcp.swiggy.com/food</code> &amp;{" "}
              <code className="px-1.5 py-0.5 rounded bg-white border border-black/10 text-[#FF5200] font-semibold">mcp.swiggy.com/dineout</code> across all {restaurants.length} Bhopal outlets.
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
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#FF5200] text-xs font-bold text-[#02060C] hover:text-white border border-black/10 shadow-2xs transition cursor-pointer"
                >
                  &ldquo;{cmd}&rdquo;
                </button>
              ))}
            </div>
          </div>

          <div className="w-full max-w-[260px] rounded-[28px] bg-white text-[#02060C] p-5 border-2 border-[#FF5200]/25 shadow-lg space-y-3 shrink-0 text-center">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#FF5200]">SQUAD VOICE AI</span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#1BA672] animate-pulse" />
            </div>
            <button
              onClick={onOpenVoice}
              aria-label="Open Voice Microphone"
              className="w-14 h-14 mx-auto rounded-full bg-[#FF5200] text-white flex items-center justify-center shadow-md hover:scale-105 transition cursor-pointer"
            >
              <Mic className="w-6 h-6" />
            </button>
            <div className="text-xs font-extrabold">Tap Mic or Type Hinglish</div>
          </div>
        </section>

        {/* 6. BHOPAL ZONES OUTLINED PILLS */}
        <section className="space-y-4">
          <h2 className="text-[24px] font-bold tracking-[-0.6px] text-[#02060C]/92">
            Order &amp; Squad Lock-In across Bhopal
          </h2>
          <div className="grid grid-cols-1 @sm:grid-cols-2 @md:grid-cols-3 gap-3.5">
            {BHOPAL_ANCHORS.map((a) => (
              <button
                key={a.id}
                onClick={() => {
                  onChangeAnchor(a);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`px-4 py-3.5 rounded-[12px] border-[1.5px] text-center text-[13px] font-semibold transition cursor-pointer ${activeAnchor.id === a.id
                  ? "border-[#FF5200] text-[#FF5200] bg-[#FFEDE3]/40"
                  : "border-[#02060C]/15 text-[#02060C]/80 hover:border-[#FF5200]"
                  }`}
              >
                {a.label}
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Cafe Menu, Google Map Pin & Reviews Modal */}
      <RestaurantModal
        restaurant={modalRest}
        onClose={() => setModalRest(null)}
        onAddToCart={onAddToCart}
        onStartSquad={(rest, slot) => onStartSquadForRestaurant(rest, slot)}
        onOpenMap={(rest) => {
          setModalRest(null);
          onOpenMapModal(rest);
        }}
      />
    </div>
  );
}
