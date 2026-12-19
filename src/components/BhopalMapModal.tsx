"use client";

import React, { useState } from "react";
import { X, MapPin, Navigation, ExternalLink, Users, Star } from "lucide-react";
import {
  getGoogleMapsDirectionsUrl,
  getGoogleMapsEmbedUrl,
  getGoogleMapsPlaceUrl,
} from "@/lib/iiit-bhopal-data";
import { BhopalAnchor, Restaurant } from "@/lib/types";

interface BhopalMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  restaurants: Restaurant[];
  initialRestaurant?: Restaurant | null;
  anchor: BhopalAnchor;
  onStartSquad: (rest: Restaurant) => void;
}

export default function BhopalMapModal({
  isOpen,
  onClose,
  restaurants,
  initialRestaurant,
  anchor,
  onStartSquad,
}: BhopalMapModalProps) {
  const [selection, setSelection] = useState<{ sessionKey: string; id: string } | null>(null);
  const sessionKey = `${isOpen}-${initialRestaurant?.id || "all"}`;
  const pickedId = selection?.sessionKey === sessionKey ? selection.id : null;

  React.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelection(null);
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const targetId = pickedId || initialRestaurant?.id || restaurants[0]?.id;
  const active =
    restaurants.find((r) => r.id === targetId) || restaurants[0];

  const handleClose = () => {
    setSelection(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bhopal Live Google Maps"
      onClick={handleClose}
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-5xl w-full h-[86vh] overflow-hidden flex flex-col shadow-2xl border border-black/10 animate-apple-in"
      >
        {/* Top Bar */}
        <div className="px-5 py-4 border-b border-black/10 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#02060C] flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#FF5200]" />
              <span>Bhopal Live Google Maps · {restaurants.length} Partner Restaurants</span>
            </h2>
            <p className="text-xs text-[#02060C]/60 truncate">
              Origin: <span className="font-semibold text-[#02060C]">{anchor.fullAddress}</span>
            </p>
          </div>
          <button
            onClick={handleClose}
            aria-label="Close Bhopal Google Maps"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-[#FFEDE3] text-[#02060C] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Split: Left List + Right Google Map */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* Left Cafe List */}
          <div className="lg:col-span-5 border-r border-black/10 overflow-y-auto divide-y divide-black/5">
            {restaurants.map((r) => {
              const isSel = r.id === active.id;
              return (
                <button
                  key={r.id}
                  onClick={() => setSelection({ sessionKey, id: r.id })}
                  className={`w-full text-left p-3.5 transition cursor-pointer ${
                    isSel ? "bg-[#FFEDE3]/70 border-l-4 border-l-[#FF5200]" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-sm text-[#02060C]">{r.name}</div>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#1BA672] text-white text-[11px] font-bold shrink-0">
                      <Star className="w-3 h-3 fill-white" /> {r.rating}
                    </span>
                  </div>
                  <div className="text-xs text-[#02060C]/65 mt-0.5">{r.fullAddress}</div>
                  <div className="flex items-center justify-between text-[11px] font-semibold mt-1.5">
                    <span className="text-[#FF5200]">{r.distanceKm} km · {r.deliveryMins} min</span>
                    <span className="text-[#02060C]/60">~₹{r.costPerPerson}/head</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Live Google Map Embed + Action Strip */}
          <div className="lg:col-span-7 flex flex-col bg-slate-100 min-h-[280px]">
            <div className="flex-1 relative min-h-[240px]">
              <iframe
                title={`Google Map - ${active.name}`}
                src={getGoogleMapsEmbedUrl(active.lat, active.lng, active.name)}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            <div className="bg-white border-t border-black/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-extrabold text-sm text-[#02060C] truncate">
                  {active.name} ({active.lat.toFixed(4)}° N, {active.lng.toFixed(4)}° E)
                </div>
                <div className="text-xs text-[#02060C]/65 truncate">{active.fullAddress}</div>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <a
                  href={getGoogleMapsPlaceUrl(active)}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl border border-black/15 hover:border-[#FF5200] text-xs font-bold text-[#02060C] inline-flex items-center gap-1"
                >
                  <span>Place</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={getGoogleMapsDirectionsUrl(anchor, active)}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-[#02060C] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#1BA672]" />
                  <span>Directions</span>
                </a>
                <button
                  onClick={() => {
                    handleClose();
                    onStartSquad(active);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#FF5200] hover:bg-[#e54900] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Lock ₹99</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
