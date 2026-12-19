"use client";

import React, { useState } from "react";
import Image from "next/image";
import { X, Star, Users, Plus, Scale, BadgeCheck, Clock, MapPin, Navigation } from "lucide-react";
import { getGoogleMapsPlaceUrl } from "@/lib/iiit-bhopal-data";
import { MenuItem, Restaurant } from "@/lib/types";

interface RestaurantModalProps {
  restaurant: Restaurant | null;
  onClose: () => void;
  onAddToCart: (rest: Restaurant, item: MenuItem) => void;
  onStartSquad: (rest: Restaurant, slot?: string) => void;
  onOpenMap: (rest: Restaurant) => void;
}

export default function RestaurantModal({
  restaurant,
  onClose,
  onAddToCart,
  onStartSquad,
  onOpenMap,
}: RestaurantModalProps) {
  const [tabState, setTabState] = useState<{ restId: string; tab: "menu" | "reviews" }>({
    restId: "",
    tab: "menu",
  });
  const [slotState, setSlotState] = useState<{ restId: string; slot: string }>({
    restId: "",
    slot: "",
  });

  React.useEffect(() => {
    if (!restaurant) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [restaurant, onClose]);

  if (!restaurant) return null;

  const tab = tabState.restId === restaurant.id ? tabState.tab : "menu";
  const selectedSlot = slotState.restId === restaurant.id ? slotState.slot : "";
  const activeSlot = selectedSlot || restaurant.slots[1]?.time || restaurant.slots[0]?.time;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={restaurant.name}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-black/10 animate-apple-in"
      >
        {/* Top Photo Banner */}
        <div className="relative h-48 shrink-0">
          <Image
            src={restaurant.imagePath}
            alt={restaurant.name}
            fill
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/20" />
          <button
            onClick={onClose}
            aria-label="Close restaurant details"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white text-[#02060C] flex items-center justify-center shadow cursor-pointer hover:bg-[#FFEDE3]"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-4 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-white">
            <div className="min-w-0">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FF5200] text-[10px] font-bold mb-1.5">
                {restaurant.badgeText}
              </span>
              <h2 className="text-2xl font-extrabold tracking-tight truncate">{restaurant.name}</h2>
              <div className="text-xs text-white/90 flex flex-wrap items-center gap-3 mt-0.5">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate max-w-[360px]">{restaurant.fullAddress}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {restaurant.deliveryMins} mins ({restaurant.distanceKm} km)
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="px-2.5 py-1 rounded-xl bg-[#1BA672] text-white text-xs font-extrabold flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-white" />
                <span>{restaurant.rating}</span>
              </div>
              <div className="px-2.5 py-1 rounded-xl bg-white/15 backdrop-blur text-white text-xs font-bold flex items-center gap-1">
                <Scale className="w-3.5 h-3.5 text-[#FFB26B]" />
                <span>Portion {restaurant.portionScore}/5</span>
              </div>
            </div>
          </div>
        </div>

        {/* Sub-Tabs + Google Maps Pin Strip */}
        <div className="px-5 pt-3 border-b border-black/10 flex flex-wrap items-center justify-between gap-3 bg-white">
          <div className="flex gap-5">
            <button
              onClick={() => setTabState({ restId: restaurant.id, tab: "menu" })}
              className={`pb-3 text-sm font-bold border-b-2 transition cursor-pointer ${
                tab === "menu"
                  ? "border-[#FF5200] text-[#FF5200]"
                  : "border-transparent text-[#02060C]/60 hover:text-[#02060C]"
              }`}
            >
              Recommended Menu ({restaurant.menu.length})
            </button>
            <button
              onClick={() => setTabState({ restId: restaurant.id, tab: "reviews" })}
              className={`pb-3 text-sm font-bold border-b-2 transition cursor-pointer ${
                tab === "reviews"
                  ? "border-[#FF5200] text-[#FF5200]"
                  : "border-transparent text-[#02060C]/60 hover:text-[#02060C]"
              }`}
            >
              Portion Truth Reviews ({restaurant.reviews.length})
            </button>
          </div>

          <div className="flex items-center gap-2 pb-2">
            <button
              onClick={() => onOpenMap(restaurant)}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-[#FFEDE3] text-xs font-bold text-[#02060C] flex items-center gap-1.5 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#FF5200]" />
              <span>Map Pin</span>
            </button>
            <a
              href={getGoogleMapsPlaceUrl(restaurant)}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-lg bg-[#02060C] text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Navigation className="w-3.5 h-3.5 text-[#1BA672]" />
              <span>Google Maps ↗</span>
            </a>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#FAFAFA]">
          {tab === "menu" ? (
            <>
              <div className="bg-white rounded-2xl p-4 border border-black/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-extrabold text-[#02060C]">
                    Reserve Dineout Slot via Squad Lock-In
                  </div>
                  <div className="text-[11px] text-[#1BA672] font-semibold">
                    {restaurant.preBookOffer} · {restaurant.bankOffer}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {restaurant.slots.map((s) => (
                    <button
                      key={s.time}
                      onClick={() => setSlotState({ restId: restaurant.id, slot: s.time })}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition ${
                        activeSlot === s.time
                          ? "border-[#FF5200] bg-[#FFEDE3] text-[#FF5200]"
                          : "border-black/10 bg-white text-[#02060C]/75"
                      }`}
                    >
                      {s.time}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {restaurant.menu.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl p-4 border border-black/8 flex items-center justify-between gap-4 hover:shadow-xs transition"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-3.5 h-3.5 rounded-xs border-2 flex items-center justify-center shrink-0 ${
                            item.veg ? "border-[#1BA672]" : "border-rose-600"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              item.veg ? "bg-[#1BA672]" : "bg-rose-600"
                            }`}
                          />
                        </span>
                        <h4 className="font-bold text-sm text-[#02060C] truncate">
                          {item.name}
                        </h4>
                        {item.bestseller && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-[#FFEDE3] text-[#FF5200]">
                            Bestseller
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-extrabold text-[#02060C]">₹{item.price}</div>
                      <p className="text-xs text-[#02060C]/60">
                        <span className="font-semibold text-[#1BA672]">
                          Serves {item.serves}:
                        </span>{" "}
                        {item.portionNote}
                      </p>
                    </div>

                    <button
                      onClick={() => onAddToCart(restaurant, item)}
                      className="shrink-0 px-4 py-2 rounded-xl border border-[#1BA672]/40 bg-white hover:bg-[#1BA672] text-[#1BA672] hover:text-white font-extrabold text-xs shadow-2xs transition flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>ADD</span>
                    </button>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              {restaurant.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-white rounded-2xl p-4 border border-black/8 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#02060C]">{rev.author}</span>
                      {rev.verifiedOrder && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#1BA672]/10 text-[#1BA672]">
                          <BadgeCheck className="w-3 h-3" /> Verified
                        </span>
                      )}
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-[#1BA672] text-white text-xs font-extrabold">
                      ★ {rev.rating}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#FFEDE3]/70 px-3 py-2 text-xs font-bold text-[#FF5200]">
                    {rev.portionTruth} · Actual ₹{rev.actualCostPerHead}/head
                  </div>
                  <p className="text-xs text-[#02060C]/80">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Modal Footer */}
        <div className="p-4 bg-white border-t border-black/10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-[#02060C]/70">
            Slot: <span className="font-bold text-[#02060C]">{activeSlot}</span> · ~₹
            {restaurant.costPerPerson}/person · {restaurant.area}
          </div>
          <button
            onClick={() => {
              onStartSquad(restaurant, activeSlot);
              onClose();
            }}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#FF5200] hover:bg-[#e54900] text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow cursor-pointer"
          >
            <Users className="w-4 h-4" />
            <span>Lock Table with Squad (₹99/seat)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
