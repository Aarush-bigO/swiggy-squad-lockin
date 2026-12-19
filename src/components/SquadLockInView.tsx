"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  Clock,
  ShieldCheck,
  Share2,
  UserPlus,
  UserMinus,
  IndianRupee,
  Sparkles,
  Receipt,
  Building2,
  Check,
  Star,
  MapPin,
  Users,
} from "lucide-react";
import { Restaurant, SquadSession } from "@/lib/types";

interface SquadLockInViewProps {
  restaurants: Restaurant[];
  squad: SquadSession;
  onUpdateSquad: (next: SquadSession) => void;
  onSyncSquadFromServer: (next: SquadSession) => void;
  onLogMcp: (toolName: string, payload: Record<string, unknown>, summary: string) => void;
}

const AVATAR_COLORS = [
  "bg-[#FF5200] text-white",
  "bg-[#1BA672] text-white",
  "bg-[#256FEF] text-white",
  "bg-[#7C3AED] text-white",
  "bg-[#D97706] text-white",
  "bg-[#0F172A] text-white",
];

function getInitials(name: string): string {
  const clean = name.replace(/\(.*?\)/g, "").replace(/Waitlist:\s*/i, "").trim();
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

const EXTRA_MEMBER_NAMES = [
  "Aarush (You · Host)",
  "Rohan Verma",
  "Ananya Tiwari",
  "Kabir Singhania",
  "Priya Nair",
  "Devansh Kulkarni",
  "Ishaan Gupta",
  "Sneha Patel",
  "Vikram Joshi",
  "Meera Nair",
  "Arjun Saxena",
  "Neha Verma",
  "Siddharth Rao",
  "Tanya Sharma",
  "Naman Tiwari",
  "Zoya Khan",
];

const WAITLIST_REPLACEMENTS = [
  { name: "Waitlist: Siddharth R.", upiHandle: "sid.bpl@okaxis" },
  { name: "Waitlist: Tanvi Kulkarni", upiHandle: "tanvi.k@okicici" },
  { name: "Waitlist: Mohit Jain", upiHandle: "mohit.j@ybl" },
  { name: "Waitlist: Ritika Sharma", upiHandle: "ritika.s@oksbi" },
  { name: "Waitlist: Aditya Mishra", upiHandle: "aditya.m@okhdfc" },
];

export default function SquadLockInView({
  restaurants,
  squad,
  onUpdateSquad,
  onSyncSquadFromServer,
  onLogMcp,
}: SquadLockInViewProps) {
  const [copied, setCopied] = useState(false);
  const [showEconomics, setShowEconomics] = useState(true);

  const selectedRestaurant =
    restaurants.find((r) => r.id === squad.restaurantId) || restaurants[0];

  const lockedMembers = squad.members.filter(
    (m) => m.status === "locked" || m.status === "replaced"
  );
  const pooledTotal = lockedMembers.reduce((sum, m) => sum + m.lockedAmount, 0);
  const requiredSeats = squad.targetSeats;
  const lockProgressPct = Math.min(
    100,
    Math.round((lockedMembers.length / Math.max(1, requiredSeats)) * 100)
  );
  const isReadyToConfirm = lockedMembers.length >= requiredSeats;
  const remainingBill = Math.max(0, squad.estimatedBill - pooledTotal);

  const handleRestaurantChange = (restaurantId: string) => {
    const rest = restaurants.find((r) => r.id === restaurantId);
    if (!rest) return;
    const nextSlot = rest.slots[1]?.time || rest.slots[0]?.time || "8:00 PM";
    const estBill = rest.costPerPerson * squad.targetSeats;
    onUpdateSquad({
      ...squad,
      restaurantId: rest.id,
      restaurantName: rest.name,
      slotTime: nextSlot,
      dateLabel: `Tonight · ${nextSlot}`,
      estimatedBill: estBill,
      tableConfirmed: false,
      bookingRef: undefined,
      billSettled: false,
      settlementRef: undefined,
    });
    onLogMcp(
      "dineout_get_slots",
      { restaurant_id: rest.id, party_size: squad.targetSeats },
      `Fetched ${rest.slots.length} live Dineout slots for ${rest.name}`
    );
  };

  const handleSeatCountChange = (seats: number) => {
    let members = [...squad.members];
    if (seats > members.length) {
      for (let i = members.length; i < seats; i++) {
        members.push({
          id: `m-${i + 1}`,
          name: EXTRA_MEMBER_NAMES[i] || `Squad Friend ${i + 1}`,
          upiHandle: `friend${i + 1}@okicici`,
          status: "pending",
          lockedAmount: 0,
        });
      }
    } else if (seats < members.length) {
      members = members.slice(0, seats);
    }

    const confirmed =
      members.filter((m) => m.status === "locked" || m.status === "replaced").length >= seats;
    onUpdateSquad({
      ...squad,
      targetSeats: seats,
      estimatedBill: selectedRestaurant.costPerPerson * seats,
      members,
      tableConfirmed: confirmed,
      bookingRef: confirmed ? squad.bookingRef : undefined,
      billSettled: false,
      settlementRef: undefined,
    });
  };

  const handleTokenChange = (token: number) => {
    const updatedMembers = squad.members.map((m) =>
      m.status === "locked" || m.status === "replaced"
        ? { ...m, lockedAmount: token }
        : m
    );
    onUpdateSquad({
      ...squad,
      tokenPerPerson: token,
      members: updatedMembers,
    });
  };

  const persistSquadPatch = (
    action: "lock_next" | "lock_all" | "dropout_swap" | "settle_bill" | "reset",
    nextSquadSnapshot?: SquadSession
  ) => {
    fetch("/api/squad", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, squad: nextSquadSnapshot ?? squad }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.squad) {
          onSyncSquadFromServer(data.squad);
        }
      })
      .catch(() => {});
  };

  const handleSimulateNextUpiLock = () => {
    const idx = squad.members.findIndex((m) => m.status === "pending" || m.status === "dropped");
    if (idx === -1) return;
    const targetMember = squad.members[idx];
    const nextMembers = squad.members.map((m, i) =>
      i === idx
        ? {
          ...m,
          status: "locked" as const,
          lockedAmount: squad.tokenPerPerson,
          lockedAt: new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          utrRef: `UTR${Math.floor(100000000 + Math.random() * 899999999)}`,
        }
        : m
    );
    const allLocked =
      nextMembers.filter((m) => m.status === "locked" || m.status === "replaced").length >=
      squad.targetSeats;

    const nextSquad: SquadSession = {
      ...squad,
      members: nextMembers,
      tableConfirmed: allLocked,
      bookingRef: allLocked
        ? squad.bookingRef || `SWG-DN-${Math.floor(10000 + Math.random() * 89999)}`
        : squad.bookingRef,
    };
    onSyncSquadFromServer(nextSquad);
    persistSquadPatch("lock_next", nextSquad);

    onLogMcp(
      "squad_verify_upi_lock",
      {
        squad_code: squad.code,
        member: targetMember.name,
        upi_handle: targetMember.upiHandle,
        amount_inr: squad.tokenPerPerson,
      },
      `UPI ₹${squad.tokenPerPerson} escrow verified for ${targetMember.name}.`
    );

    if (allLocked) {
      onLogMcp(
        "dineout_book_table",
        {
          restaurant_id: squad.restaurantId,
          slot: squad.slotTime,
          seats: squad.targetSeats,
          escrow_pool_inr: nextMembers.reduce((s, m) => s + m.lockedAmount, 0),
        },
        `Table auto-confirmed at ${squad.restaurantName} (${squad.slotTime}) for ${squad.targetSeats} seats!`
      );
    }
  };

  const handleSimulateLockAll = () => {
    const nextMembers = squad.members.map((m) => ({
      ...m,
      status: "locked" as const,
      lockedAmount: squad.tokenPerPerson,
      lockedAt: m.lockedAt || "Just now",
      utrRef: m.utrRef || `UTR${Math.floor(100000000 + Math.random() * 899999999)}`,
    }));
    const pool = nextMembers.reduce((s, m) => s + m.lockedAmount, 0);
    const nextSquad: SquadSession = {
      ...squad,
      members: nextMembers,
      tableConfirmed: true,
      bookingRef: squad.bookingRef || `SWG-DN-${Math.floor(10000 + Math.random() * 89999)}`,
    };
    onSyncSquadFromServer(nextSquad);
    persistSquadPatch("lock_all", nextSquad);
    onLogMcp(
      "dineout_book_table",
      {
        restaurant_id: squad.restaurantId,
        slot: squad.slotTime,
        seats: squad.targetSeats,
        escrow_pool_inr: pool,
      },
      `All ${squad.targetSeats} friends locked! Pooled ₹${pool} and auto-confirmed table via Dineout MCP.`
    );
  };

  const handleDropoutAndReplace = () => {
    const dropIdx = squad.members.findIndex((m) => !m.isHost && m.status === "locked");
    if (dropIdx === -1) return;
    const dropped = squad.members[dropIdx];
    const existingNames = new Set(squad.members.map((m) => m.name));
    const candidate =
      WAITLIST_REPLACEMENTS.find((w) => !existingNames.has(w.name)) ||
      WAITLIST_REPLACEMENTS[dropIdx % WAITLIST_REPLACEMENTS.length];

    const nextMembers = squad.members.map((m, i) =>
      i === dropIdx
        ? {
          ...m,
          name: candidate.name,
          upiHandle: candidate.upiHandle,
          status: "replaced" as const,
          lockedAmount: squad.tokenPerPerson,
          lockedAt: "Replaced in 18s",
          utrRef: `UTR${Math.floor(100000000 + Math.random() * 899999999)}`,
        }
        : m
    );
    const nextSquad: SquadSession = { ...squad, members: nextMembers };
    onSyncSquadFromServer(nextSquad);
    persistSquadPatch("dropout_swap", nextSquad);
    onLogMcp(
      "squad_dropout_swap",
      {
        dropped_member: dropped.name,
        replacement: candidate.name,
        forfeited_to_pool_inr: squad.tokenPerPerson,
      },
      `${dropped.name} opted out; ${candidate.name.replace("Waitlist: ", "")} filled slot seamlessly with zero cafe loss.`
    );
  };

  const handleSettleBill = () => {
    const nextSquad: SquadSession = {
      ...squad,
      billSettled: true,
      settlementRef: squad.settlementRef || `SWG-PAY-${Math.floor(100000 + Math.random() * 899999)}`,
    };
    onSyncSquadFromServer(nextSquad);
    persistSquadPatch("settle_bill", nextSquad);
    onLogMcp(
      "dineout_settle_squad_bill",
      {
        booking_ref: squad.bookingRef || "SWG-DN-84210",
        gross_bill: squad.estimatedBill,
        squad_pool_deducted: pooledTotal,
        net_payable: remainingBill,
      },
      `Settled ₹${squad.estimatedBill} bill: 100% of ₹${pooledTotal} Squad Pool auto-deducted -> ₹${remainingBill} paid.`
    );
  };

  const handleResetDemo = () => {
    persistSquadPatch("reset");
  };

  const handleCopyInvite = () => {
    const text = `Join my Squad Lock-In at ${squad.restaurantName} (${squad.slotTime})! Lock ₹${squad.tokenPerPerson} on UPI -> deducts 100% from our ₹${squad.estimatedBill} bill. Code: ${squad.code}`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-7">
      {/* 1. VISUAL PHOTO-FIRST HERO BANNER */}
      <div className="relative rounded-3xl overflow-hidden shadow-lg min-h-[220px] flex items-end">
        <Image
          src={selectedRestaurant.imagePath}
          alt={selectedRestaurant.name}
          fill
          sizes="(max-width: 1140px) 100vw, 1140px"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#02060C]/92 via-[#02060C]/75 to-[#FF5200]/65" />

        <div className="relative z-10 w-full p-6 @sm:p-8 flex flex-col @md:flex-row @md:items-end justify-between gap-5 text-white">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF5200] text-white text-xs font-extrabold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Anti-Flake UPI Escrow
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#24963F] text-white text-xs font-extrabold">
                <Star className="w-3 h-3 fill-white" />
                {selectedRestaurant.rating}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/15 backdrop-blur text-xs font-bold">
                {selectedRestaurant.area}
              </span>
            </div>
            <h1 className="text-2xl @sm:text-4xl font-extrabold tracking-tight">
              {selectedRestaurant.name}
            </h1>
            <p className="text-sm text-white/85 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#FFB26B] shrink-0" />
              <span className="truncate">{selectedRestaurant.area} · ₹99 UPI Squad Lock</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              onClick={handleCopyInvite}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#02060C] font-extrabold text-xs shadow hover:bg-[#FFEDE3] transition cursor-pointer"
            >
              {copied ? (
                <Check className="w-4 h-4 text-[#1BA672]" />
              ) : (
                <Share2 className="w-4 h-4 text-[#FF5200]" />
              )}
              <span>{copied ? "WhatsApp Invite Copied!" : "Share Squad Link"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. VISUAL CAFE PICKER RAIL (Zomato/Swiggy Style Photo Cards) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#02060C]">
            Pick Table ({restaurants.length})
          </h2>
          <span className="text-xs font-semibold text-[#02060C]/55">
            Tap to switch
          </span>
        </div>

        <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-2">
          {restaurants.map((r) => {
            const active = r.id === selectedRestaurant.id;
            return (
              <button
                key={r.id}
                onClick={() => handleRestaurantChange(r.id)}
                className={`w-[210px] min-w-[210px] rounded-2xl overflow-hidden bg-white text-left transition cursor-pointer border-2 ${active
                  ? "border-[#FF5200] shadow-md -translate-y-0.5"
                  : "border-black/8 hover:border-[#FF5200]/50"
                  }`}
              >
                <div className="relative h-24 w-full">
                  <Image
                    src={r.imagePath}
                    alt={r.name}
                    fill
                    sizes="210px"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-[#256FEF] text-white text-[10px] font-extrabold">
                    ₹{r.costPerPerson} for one
                  </span>
                  <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-[#24963F] text-white text-[10px] font-extrabold flex items-center gap-0.5">
                    {r.rating} ★
                  </span>
                </div>
                <div className="p-2.5">
                  <div className="text-xs font-extrabold text-[#02060C] truncate">{r.name}</div>
                  <div className="text-[11px] text-[#02060C]/55 truncate">{r.area}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. MAIN SPLIT GRID: CONFIG + LIVE VISUAL SQUAD POOL */}
      <div className="grid grid-cols-1 @lg:grid-cols-12 gap-6">
        {/* Left: Table & Lock Config */}
        <div className="@lg:col-span-5 space-y-4">
          <div className="bg-white rounded-3xl border border-black/8 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-[#02060C] text-base">
                1. Configure Table &amp; Token
              </h2>
              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-[#FFEDE3] text-[#FF5200] font-bold">
                {squad.code}
              </span>
            </div>

            {/* Time Slot Pills */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#02060C]/65">
                Available Dineout Slots at {selectedRestaurant.name}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {selectedRestaurant.slots.map((s) => {
                  const active = squad.slotTime === s.time;
                  return (
                    <button
                      key={s.time}
                      onClick={() =>
                        onUpdateSquad({
                          ...squad,
                          slotTime: s.time,
                          dateLabel: `Tonight · ${s.time}`,
                        })
                      }
                      className={`p-3 rounded-2xl border text-left transition cursor-pointer ${active
                        ? "border-[#FF5200] bg-[#FFEDE3]/70 shadow-2xs"
                        : "border-black/10 hover:border-[#FF5200]/40 bg-white"
                        }`}
                    >
                      <div className="text-xs font-extrabold text-[#02060C]">{s.time}</div>
                      <div className="text-[11px] font-bold text-[#1BA672]">
                        {s.discountLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Group Size & Token */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#02060C]/65">
                  Squad Size ({squad.targetSeats} seats)
                </label>
                <div className="flex items-center gap-1.5">
                  {[4, 6, 8, 10].map((n) => (
                    <button
                      key={n}
                      onClick={() => handleSeatCountChange(n)}
                      className={`flex-1 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${squad.targetSeats === n
                        ? "bg-[#02060C] text-white border-[#02060C]"
                        : "bg-slate-50 text-[#02060C]/75 border-black/10"
                        }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#02060C]/65">
                  UPI Token / Friend
                </label>
                <div className="flex items-center gap-1.5">
                  {[49, 99, 149].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => handleTokenChange(amt)}
                      className={`flex-1 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${squad.tokenPerPerson === amt
                        ? "bg-[#FF5200] text-white border-[#FF5200]"
                        : "bg-slate-50 text-[#02060C]/75 border-black/10"
                        }`}
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Estimated Bill slider */}
            <div className="space-y-1 pt-1">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-[#02060C]/65">Estimated Table Bill</span>
                <span className="text-[#02060C]">
                  ₹{squad.estimatedBill.toLocaleString("en-IN")} (₹
                  {Math.round(squad.estimatedBill / Math.max(1, squad.targetSeats))}/head)
                </span>
              </div>
              <input
                id="squad-estimated-bill"
                name="estimatedBill"
                aria-label="Estimated Table Bill"
                type="range"
                min={1200}
                max={8000}
                step={200}
                value={squad.estimatedBill}
                onChange={(e) =>
                  onUpdateSquad({
                    ...squad,
                    estimatedBill: Number(e.target.value),
                    billSettled: false,
                  })
                }
                className="w-full accent-[#FF5200]"
              />
            </div>

            {/* Popular Dish Preview for this Cafe */}
            <div className="pt-2 border-t border-black/5 space-y-2">
              <div className="text-xs font-bold text-[#02060C]/65">
                Popular Group Combos Here
              </div>
              <div className="grid grid-cols-2 gap-2">
                {selectedRestaurant.menu.slice(0, 2).map((m, i) => (
                  <div
                    key={m.id}
                    className="rounded-xl bg-[#FAFAFA] border border-black/8 p-2.5 flex items-center gap-2"
                  >
                    <div className="relative w-10 h-10 rounded-full overflow-hidden shrink-0 border border-[#FF5200]/20">
                      <Image
                        src={i === 0 ? "/images/food/paneer.jpg" : "/images/food/thali.jpg"}
                        alt={m.name}
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#02060C] truncate">
                        {m.name}
                      </div>
                      <div className="text-[10px] font-extrabold text-[#1BA672]">
                        ₹{m.price} · Serves {m.serves}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Judge Economics Proof Card */}
          <div className="bg-white rounded-3xl border border-black/8 p-5 shadow-xs space-y-3">
            <button
              onClick={() => setShowEconomics(!showEconomics)}
              className="w-full flex items-center justify-between text-left cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#1BA672]" />
                <span className="font-extrabold text-[#02060C] text-sm">
                  Pilot Unit Economics (₹{squad.estimatedBill.toLocaleString("en-IN")} Table)
                </span>
              </div>
              <span className="text-xs font-bold text-[#FF5200]">
                {showEconomics ? "Hide" : "Show"}
              </span>
            </button>

            {showEconomics && (
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="rounded-2xl bg-[#FFEDE3]/70 p-3">
                  <div className="text-[11px] font-semibold text-[#02060C]/65">No-Show Drop</div>
                  <div className="text-sm font-extrabold text-[#FF5200]">15% → 5%*</div>
                  <div className="text-[10px] text-[#02060C]/55">Skin in game</div>
                </div>
                <div className="rounded-2xl bg-[#E6F7F0] p-3">
                  <div className="text-[11px] font-semibold text-[#02060C]/65">Cafe Saves</div>
                  <div className="text-sm font-extrabold text-[#1BA672]">
                    ₹{Math.round(squad.estimatedBill * 0.1)}/table
                  </div>
                  <div className="text-[10px] text-[#02060C]/55">Zero dead seats</div>
                </div>
                <div className="rounded-2xl bg-slate-100 p-3">
                  <div className="text-[11px] font-semibold text-[#02060C]/65">Swiggy Net</div>
                  <div className="text-sm font-extrabold text-[#02060C]">
                    ₹{Math.round(squad.estimatedBill * 0.068)}–₹
                    {Math.round(squad.estimatedBill * 0.097)}
                  </div>
                  <div className="text-[10px] text-[#02060C]/55">Dineout + Pay</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Visual Squad UPI Pool + Settlement */}
        <div className="@lg:col-span-7 space-y-4">
          <div className="bg-white rounded-3xl border border-black/8 p-5 @sm:p-6 shadow-xs space-y-5">
            <div className="flex flex-col @sm:flex-row @sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-extrabold text-[#02060C] text-base flex flex-wrap items-center gap-2">
                  <Users className="w-4 h-4 text-[#FF5200]" />
                  <span>2. Live Squad UPI Pool</span>
                  {isReadyToConfirm ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6F7F0] text-[#1BA672] text-xs font-extrabold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Dineout Table Confirmed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                      <Clock className="w-3.5 h-3.5" />
                      Waiting for {requiredSeats - lockedMembers.length} more
                    </span>
                  )}
                </h2>
                <p className="text-xs text-[#02060C]/55 mt-0.5">
                  {squad.restaurantName} · {squad.slotTime} ·{" "}
                  {squad.bookingRef ? `Ref: ${squad.bookingRef}` : "Pending Confirmation"}
                </p>
              </div>

              <div className="text-right">
                <div className="text-[11px] text-[#02060C]/55 font-bold">Escrow Pooled</div>
                <div className="text-2xl font-black text-[#FF5200]">
                  ₹{pooledTotal}{" "}
                  <span className="text-xs font-semibold text-[#02060C]/40">
                    / ₹{requiredSeats * squad.tokenPerPerson}
                  </span>
                </div>
              </div>
            </div>

            {/* Visual Progress Bar */}
            <div className="space-y-1.5">
              <div className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${isReadyToConfirm ? "bg-[#1BA672]" : "bg-[#FF5200]"
                    }`}
                  style={{ width: `${lockProgressPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-bold text-[#02060C]/60">
                <span>
                  {lockedMembers.length} of {requiredSeats} seats locked via UPI
                </span>
                <span>{lockProgressPct}% pooled</span>
              </div>
            </div>

            {/* Member Avatar Cards */}
            <div className="grid grid-cols-1 @sm:grid-cols-2 gap-3">
              {squad.members.map((m, idx) => {
                const isLocked = m.status === "locked" || m.status === "replaced";
                return (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between p-3 rounded-2xl border transition ${isLocked
                      ? "border-[#1BA672]/35 bg-[#E6F7F0]/45"
                      : "border-dashed border-black/15 bg-[#FAFAFA]"
                      }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${isLocked
                          ? AVATAR_COLORS[idx % AVATAR_COLORS.length]
                          : "bg-slate-200 text-slate-600"
                          }`}
                      >
                        {getInitials(m.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#02060C] truncate flex items-center gap-1">
                          <span className="truncate">{m.name}</span>
                          {m.status === "replaced" && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-blue-100 text-blue-700 font-bold">
                              WAITLIST
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#02060C]/55 font-mono truncate">
                          {m.upiHandle}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 ml-2">
                      {isLocked ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#24963F] text-white text-xs font-extrabold">
                          <CheckCircle2 className="w-3.5 h-3.5" />₹{m.lockedAmount}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-xl bg-amber-100 text-amber-800 text-[11px] font-bold">
                          Pending
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Demo Actions */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              {!isReadyToConfirm && (
                <>
                  <button
                    onClick={handleSimulateNextUpiLock}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FF5200] hover:bg-[#e54900] text-white text-xs font-extrabold shadow-xs transition cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Simulate Next UPI Lock (₹{squad.tokenPerPerson})</span>
                  </button>
                  <button
                    onClick={handleSimulateLockAll}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#02060C] hover:bg-black/85 text-white text-xs font-extrabold transition cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-[#FFB26B]" />
                    <span>Lock All &amp; Confirm Table Now</span>
                  </button>
                </>
              )}

              <button
                onClick={handleDropoutAndReplace}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-black/15 bg-white hover:bg-[#FFEDE3] text-[#02060C] text-xs font-bold transition cursor-pointer"
              >
                <UserMinus className="w-4 h-4 text-rose-500" />
                <span>Simulate Dropout → Waitlist Swap</span>
              </button>

              <button
                onClick={handleResetDemo}
                className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-black/10 bg-slate-50 hover:bg-slate-100 text-[#02060C]/70 text-xs font-bold transition cursor-pointer"
              >
                <span>Reset Demo</span>
              </button>
            </div>
          </div>

          {/* 3. Checkout Receipt Card */}
          <div className="bg-white rounded-3xl border border-black/8 p-5 @sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-[#FF5200]" />
                <h3 className="font-extrabold text-[#02060C] text-base">
                  3. Table Checkout · 100% Pool Deduction
                </h3>
              </div>
              {squad.billSettled && (
                <span className="px-3 py-1 rounded-full bg-[#24963F] text-white text-xs font-extrabold">
                  BILL PAID ✓
                </span>
              )}
            </div>

            <div className="rounded-2xl bg-[#FAFAFA] border border-black/8 p-4 space-y-2 text-sm">
              <div className="flex justify-between text-[#02060C]/70">
                <span>Gross Restaurant Bill ({squad.targetSeats} friends)</span>
                <span className="font-bold text-[#02060C]">
                  ₹{squad.estimatedBill.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between text-[#1BA672] font-bold">
                <span>
                  Less: 100% Squad Lock-In Pool ({lockedMembers.length} × ₹{squad.tokenPerPerson})
                </span>
                <span>− ₹{pooledTotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="border-t border-black/10 pt-2 flex justify-between items-center text-base font-extrabold text-[#02060C]">
                <span>Remaining Payable at Dineout Pay</span>
                <span className="text-2xl text-[#FF5200]">
                  ₹{remainingBill.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#02060C]/60">
                Split balance equally: ~₹
                {Math.round(remainingBill / Math.max(1, squad.targetSeats))}/friend via UPI
              </span>

              <button
                onClick={handleSettleBill}
                disabled={!isReadyToConfirm || squad.billSettled}
                className={`flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-extrabold transition ${!isReadyToConfirm || squad.billSettled
                  ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                  : "bg-[#24963F] hover:bg-[#1e7d34] text-white shadow cursor-pointer"
                  }`}
              >
                <IndianRupee className="w-4 h-4" />
                <span>
                  {squad.billSettled
                    ? "Paid & Deducted"
                    : `Pay Remaining ₹${remainingBill.toLocaleString("en-IN")}`}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
