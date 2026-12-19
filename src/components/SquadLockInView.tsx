"use client";

import React, { useState } from "react";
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
  Copy,
  Check,
} from "lucide-react";
import { Restaurant, SquadSession } from "@/lib/types";

interface SquadLockInViewProps {
  restaurants: Restaurant[];
  squad: SquadSession;
  onUpdateSquad: (next: SquadSession) => void;
  onLogMcp: (toolName: string, payload: Record<string, unknown>, summary: string) => void;
}

export default function SquadLockInView({
  restaurants,
  squad,
  onUpdateSquad,
  onLogMcp,
}: SquadLockInViewProps) {
  const [copied, setCopied] = useState(false);
  const [showEconomics, setShowEconomics] = useState(true);

  const selectedRestaurant =
    restaurants.find((r) => r.id === squad.restaurantId) || restaurants[4];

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
      estimatedBill: estBill,
      tableConfirmed: false,
      billSettled: false,
    });
    onLogMcp(
      "dineout_get_slots",
      { restaurant_id: rest.id, party_size: squad.targetSeats },
      `Fetched ${rest.slots.length} live Dineout slots for ${rest.name}`
    );
  };

  const handleSeatCountChange = (seats: number) => {
    const extraNames = [
      "Ishaan Gupta",
      "Sneha Patel",
      "Vikram Joshi",
      "Meera Nair",
      "Arjun Saxena",
      "Neha Verma",
    ];
    let members = [...squad.members];
    if (seats > members.length) {
      for (let i = members.length; i < seats; i++) {
        members.push({
          id: `m-${i + 1}`,
          name: extraNames[i % extraNames.length],
          upiHandle: `friend${i + 1}@okicici`,
          status: "pending",
          lockedAmount: 0,
        });
      }
    } else if (seats < members.length) {
      members = members.slice(0, seats);
    }

    onUpdateSquad({
      ...squad,
      targetSeats: seats,
      estimatedBill: selectedRestaurant.costPerPerson * seats,
      members,
      tableConfirmed: members.filter((m) => m.status === "locked" || m.status === "replaced").length >= seats,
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
          }
        : m
    );
    const allLocked =
      nextMembers.filter((m) => m.status === "locked" || m.status === "replaced").length >=
      squad.targetSeats;

    onUpdateSquad({
      ...squad,
      members: nextMembers,
      tableConfirmed: allLocked,
      bookingRef: allLocked ? `SWG-DN-${Math.floor(10000 + Math.random() * 89999)}` : squad.bookingRef,
    });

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
    }));
    const pool = nextMembers.reduce((s, m) => s + m.lockedAmount, 0);
    onUpdateSquad({
      ...squad,
      members: nextMembers,
      tableConfirmed: true,
      bookingRef: `SWG-DN-${Math.floor(10000 + Math.random() * 89999)}`,
    });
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
    const nextMembers = squad.members.map((m, i) =>
      i === dropIdx
        ? {
            ...m,
            name: "Waitlist: Siddharth R.",
            upiHandle: "sid.iiitb@okaxis",
            status: "replaced" as const,
            lockedAmount: squad.tokenPerPerson,
            lockedAt: "Replaced in 18s",
          }
        : m
    );
    onUpdateSquad({ ...squad, members: nextMembers });
    onLogMcp(
      "squad_dropout_swap",
      {
        dropped_member: dropped.name,
        replacement: "Siddharth R.",
        forfeited_to_pool_inr: squad.tokenPerPerson,
      },
      `${dropped.name} opted out; waitlist peer filled slot seamlessly with zero cafe loss.`
    );
  };

  const handleSettleBill = () => {
    onUpdateSquad({ ...squad, billSettled: true });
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

  const handleCopyInvite = () => {
    const text = `Join my Swiggy Squad Lock-In at ${squad.restaurantName} (${squad.slotTime})! Lock ₹${squad.tokenPerPerson} on UPI -> deducts 100% from our ₹${squad.estimatedBill} bill. Code: ${squad.code}`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#FF5200] text-white p-6 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-xs font-bold text-[#FFEDE3]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0EAF79]" />
              <span>Feature #1 · Anti-Flake UPI Table Escrow</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Swiggy Squad Lock-In
            </h1>
            <p className="text-sm text-slate-200">
              Host akela ₹{squad.estimatedBill.toLocaleString("en-IN")} ka risk kyu le? Har friend ₹{squad.tokenPerPerson} UPI pe lock kare — table tabhi confirm hoga jab squad lock ho, aur 100% pooled amount bill se auto-deduct hoga.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={handleCopyInvite}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 font-bold text-xs shadow hover:bg-[#FFEDE3] transition cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-[#0EAF79]" /> : <Share2 className="w-4 h-4 text-[#FF5200]" />}
              <span>{copied ? "WhatsApp Invite Copied!" : "Copy Squad Invite Link"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Table & Lock Config */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900 text-base">1. Configure Squad Table</h2>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                {squad.code}
              </span>
            </div>

            {/* Cafe Selection */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">
                Select Dineout Partner Cafe (IIIT Bhopal)
              </label>
              <select
                value={squad.restaurantId}
                onChange={(e) => handleRestaurantChange(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-900 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#FF5200]"
              >
                {restaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.area}) · ~₹{r.costPerPerson}/head
                  </option>
                ))}
              </select>
            </div>

            {/* Time Slot Pills */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Pick Time Slot</label>
              <div className="grid grid-cols-2 gap-2">
                {selectedRestaurant.slots.map((s) => {
                  const active = squad.slotTime === s.time;
                  return (
                    <button
                      key={s.time}
                      onClick={() => onUpdateSquad({ ...squad, slotTime: s.time })}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? "border-[#FF5200] bg-[#FFEDE3]/70"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900">{s.time}</div>
                      <div className="text-[11px] font-semibold text-[#0EAF79]">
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
                <label className="text-xs font-semibold text-slate-600">
                  Squad Size ({squad.targetSeats} friends)
                </label>
                <div className="flex items-center gap-1.5">
                  {[4, 6, 8, 10].map((n) => (
                    <button
                      key={n}
                      onClick={() => handleSeatCountChange(n)}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        squad.targetSeats === n
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">
                  UPI Token / Friend
                </label>
                <div className="flex items-center gap-1.5">
                  {[49, 99, 149].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => handleTokenChange(amt)}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        squad.tokenPerPerson === amt
                          ? "bg-[#FF5200] text-white border-[#FF5200]"
                          : "bg-slate-50 text-slate-700 border-slate-200"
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
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-600">Estimated Table Bill</span>
                <span className="text-slate-900 font-bold">
                  ₹{squad.estimatedBill.toLocaleString("en-IN")} (₹
                  {Math.round(squad.estimatedBill / Math.max(1, squad.targetSeats))}/head)
                </span>
              </div>
              <input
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
          </div>

          {/* Judge Economics Proof Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <button
              onClick={() => setShowEconomics(!showEconomics)}
              className="w-full flex items-center justify-between text-left cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#0EAF79]" />
                <span className="font-bold text-slate-900 text-sm">
                  Pilot Unit Economics (₹{squad.estimatedBill.toLocaleString("en-IN")} Table)
                </span>
              </div>
              <span className="text-xs font-semibold text-[#FF5200]">
                {showEconomics ? "Hide" : "Show"}
              </span>
            </button>

            {showEconomics && (
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="rounded-xl bg-[#FFEDE3]/60 p-3">
                  <div className="text-[11px] font-semibold text-slate-600">No-Show Drop</div>
                  <div className="text-sm font-extrabold text-[#FF5200]">15% → 5%*</div>
                  <div className="text-[10px] text-slate-500">Skin in the game</div>
                </div>
                <div className="rounded-xl bg-[#0EAF79]/10 p-3">
                  <div className="text-[11px] font-semibold text-slate-600">Cafe Saves</div>
                  <div className="text-sm font-extrabold text-[#0EAF79]">
                    ₹{Math.round(squad.estimatedBill * 0.1)}/table
                  </div>
                  <div className="text-[10px] text-slate-500">Zero dead seats</div>
                </div>
                <div className="rounded-xl bg-slate-100 p-3">
                  <div className="text-[11px] font-semibold text-slate-600">Swiggy Net</div>
                  <div className="text-sm font-extrabold text-slate-900">
                    ₹{Math.round(squad.estimatedBill * 0.068)}–₹
                    {Math.round(squad.estimatedBill * 0.097)}
                  </div>
                  <div className="text-[10px] text-slate-500">Dineout + Pay fee</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Squad Escrow Lobby + Settlement */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5">
            {/* Header + Progress */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <span>2. Live Squad UPI Pool</span>
                  {isReadyToConfirm ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0EAF79]/15 text-[#0EAF79] text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Dineout Table Confirmed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                      <Clock className="w-3.5 h-3.5" />
                      Waiting for {requiredSeats - lockedMembers.length} more lock(s)
                    </span>
                  )}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {squad.restaurantName} · {squad.slotTime} ·{" "}
                  {squad.bookingRef ? `Ref: ${squad.bookingRef}` : "Unconfirmed Draft"}
                </p>
              </div>

              <div className="text-right">
                <div className="text-xs text-slate-500 font-semibold">Escrow Pooled</div>
                <div className="text-2xl font-black text-[#FF5200]">
                  ₹{pooledTotal}{" "}
                  <span className="text-xs font-semibold text-slate-400">
                    / ₹{requiredSeats * squad.tokenPerPerson}
                  </span>
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${
                    isReadyToConfirm ? "bg-[#0EAF79]" : "bg-[#FF5200]"
                  }`}
                  style={{ width: `${lockProgressPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                <span>
                  {lockedMembers.length} of {requiredSeats} seats locked via UPI
                </span>
                <span>{lockProgressPct}% pooled</span>
              </div>
            </div>

            {/* Member Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {squad.members.map((m) => {
                const isLocked = m.status === "locked" || m.status === "replaced";
                return (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between p-3 rounded-xl border transition ${
                      isLocked
                        ? "border-[#0EAF79]/40 bg-[#0EAF79]/5"
                        : "border-dashed border-slate-300 bg-slate-50"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate flex items-center gap-1.5">
                        <span>{m.name}</span>
                        {m.status === "replaced" && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-100 text-blue-700 font-bold">
                            WAITLIST
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono truncate">
                        {m.upiHandle} {m.lockedAt ? `· ${m.lockedAt}` : ""}
                      </div>
                    </div>
                    <div className="shrink-0 ml-2">
                      {isLocked ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0EAF79] text-white text-xs font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />₹{m.lockedAmount}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 text-xs font-bold">
                          Pending
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Action Simulation Buttons (Demo Controls) */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              {!isReadyToConfirm && (
                <>
                  <button
                    onClick={handleSimulateNextUpiLock}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FF5200] hover:bg-[#e54900] text-white text-xs font-bold shadow-xs transition cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Simulate Next Friend UPI Lock (₹{squad.tokenPerPerson})</span>
                  </button>
                  <button
                    onClick={handleSimulateLockAll}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-[#FFB26B]" />
                    <span>Lock All & Confirm Table Now</span>
                  </button>
                </>
              )}

              <button
                onClick={handleDropoutAndReplace}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer"
              >
                <UserMinus className="w-4 h-4 text-rose-500" />
                <span>Simulate Dropout → Waitlist Swap</span>
              </button>
            </div>
          </div>

          {/* 3. Final Bill Auto-Deduction Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-[#FF5200]" />
                <h3 className="font-bold text-slate-900 text-base">
                  3. Table Checkout · 100% Pool Deduction
                </h3>
              </div>
              {squad.billSettled && (
                <span className="px-2.5 py-1 rounded-full bg-[#0EAF79] text-white text-xs font-bold">
                  BILL PAID ✓
                </span>
              )}
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Gross Restaurant Bill ({squad.targetSeats} friends)</span>
                <span className="font-bold text-slate-900">
                  ₹{squad.estimatedBill.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between text-[#0EAF79] font-semibold">
                <span>
                  Less: 100% Squad Lock-In Pool ({lockedMembers.length} × ₹{squad.tokenPerPerson})
                </span>
                <span>− ₹{pooledTotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between items-center text-base font-extrabold text-slate-900">
                <span>Remaining Payable at Swiggy Dineout Pay</span>
                <span className="text-xl text-[#FF5200]">
                  ₹{remainingBill.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Copy className="w-3.5 h-3.5" />
                <span>
                  Balance split equally: ~₹
                  {Math.round(remainingBill / Math.max(1, squad.targetSeats))}/friend via UPI
                </span>
              </div>

              <button
                onClick={handleSettleBill}
                disabled={!isReadyToConfirm || squad.billSettled}
                className={`flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold transition ${
                  !isReadyToConfirm || squad.billSettled
                    ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                    : "bg-[#0EAF79] hover:bg-[#0c9c6b] text-white shadow-xs cursor-pointer"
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
