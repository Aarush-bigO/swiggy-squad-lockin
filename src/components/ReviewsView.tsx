"use client";

import React, { useState } from "react";
import {
  Star,
  BadgeCheck,
  ThumbsUp,
  Scale,
  PlusCircle,
  IndianRupee,
} from "lucide-react";
import { Restaurant, StudentReview } from "@/lib/types";

interface ReviewsViewProps {
  restaurants: Restaurant[];
  selectedRestaurantId: string;
  onSelectRestaurant: (id: string) => void;
  onAddReview: (restaurantId: string, review: StudentReview) => void;
  onLogMcp: (toolName: string, payload: Record<string, unknown>, summary: string) => void;
}

export default function ReviewsView({
  restaurants,
  selectedRestaurantId,
  onSelectRestaurant,
  onAddReview,
  onLogMcp,
}: ReviewsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [author, setAuthor] = useState("Aarush (IIIT Bhopal)");
  const [orderedItem, setOrderedItem] = useState("");
  const [portionTruth, setPortionTruth] = useState("");
  const [actualCostPerHead, setActualCostPerHead] = useState(250);
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(5);
  const [helpfulVotes, setHelpfulVotes] = useState<Record<string, number>>({});

  const activeRest =
    restaurants.find((r) => r.id === selectedRestaurantId) || restaurants[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim() || !portionTruth.trim()) return;

    const newRev: StudentReview = {
      id: `rev-${Date.now()}`,
      author: author.trim() || "Campus Student",
      yearBatch: "IIIT Bhopal · Verified",
      rating,
      portionTruth: portionTruth.trim(),
      actualCostPerHead,
      comment: comment.trim(),
      orderedItem: orderedItem.trim() || activeRest.menu[0]?.name || "Group Combo",
      verifiedOrder: true,
      helpfulCount: 1,
      createdAt: "Just now",
    };

    onAddReview(activeRest.id, newRev);
    onLogMcp(
      "dineout_submit_portion_review",
      {
        restaurant_id: activeRest.id,
        actual_cost_per_head: actualCostPerHead,
        portion_truth: newRev.portionTruth,
      },
      `Published verified campus review for ${activeRest.name} (₹${actualCostPerHead}/head).`
    );

    setShowForm(false);
    setPortionTruth("");
    setComment("");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0EAF79]/10 text-[#0EAF79] text-xs font-bold mb-2">
            <Scale className="w-3.5 h-3.5" />
            <span>Feature #2 · Public Reviews & Portion Truth (Closing the Zomato Gap)</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Real Portion Truth & Campus Reviews
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Sirf 4.5★ rating kaafi nahi — dekho ek plate sach me kitne students ko bhar deti hai aur actual ₹ per person kitna padta hai.
          </p>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FF5200] hover:bg-[#e54900] text-white text-xs font-bold shadow-xs transition cursor-pointer shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{showForm ? "Close Form" : "Write Portion Review"}</span>
        </button>
      </div>

      {/* Restaurant Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {restaurants.map((r) => {
          const active = r.id === activeRest.id;
          return (
            <button
              key={r.id}
              onClick={() => onSelectRestaurant(r.id)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                active
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-200 hover:border-[#FF5200]"
              }`}
            >
              {r.name} · Portion {r.portionScore}/5
            </button>
          );
        })}
      </div>

      {/* Write Review Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border-2 border-[#FF5200]/30 p-5 shadow-xs space-y-4"
        >
          <h3 className="font-bold text-slate-900 text-sm">
            Add Verified Student Portion Review for {activeRest.name}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Your Name"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
            />
            <input
              value={orderedItem}
              onChange={(e) => setOrderedItem(e.target.value)}
              placeholder="Dish / Combo ordered"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
            />
            <input
              type="number"
              value={actualCostPerHead}
              onChange={(e) => setActualCostPerHead(Number(e.target.value))}
              placeholder="Actual ₹ per person"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
            />
          </div>
          <input
            value={portionTruth}
            onChange={(e) => setPortionTruth(e.target.value)}
            placeholder='Portion Reality (e.g. "1 Full Handi + 6 Naans fed 3 people completely")'
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
          />
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Honest feedback for fellow IIIT Bhopal students..."
            rows={2}
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span>Rating:</span>
              {[3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  onClick={() => setRating(n)}
                  className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                    rating === n
                      ? "bg-[#FF5200] text-white border-[#FF5200]"
                      : "bg-slate-50 text-slate-700"
                  }`}
                >
                  {n}★
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#0EAF79] text-white text-xs font-bold cursor-pointer"
            >
              Publish Review
            </button>
          </div>
        </form>
      )}

      {/* Restaurant Scorecards + Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 h-fit">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">{activeRest.name}</h2>
            <p className="text-xs text-slate-500">{activeRest.area}</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#FFEDE3]/70 p-3">
              <div className="text-[11px] font-semibold text-slate-600">Portion Score</div>
              <div className="text-2xl font-black text-[#FF5200]">{activeRest.portionScore}/5</div>
            </div>
            <div className="rounded-xl bg-[#0EAF79]/10 p-3">
              <div className="text-[11px] font-semibold text-slate-600">Real Cost/Person</div>
              <div className="text-2xl font-black text-[#0EAF79] flex items-center">
                <IndianRupee className="w-4 h-4" />
                {activeRest.costPerPerson}
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div className="text-xs font-bold text-slate-700">Dish Portion Guide</div>
            {activeRest.menu.slice(0, 4).map((m) => (
              <div
                key={m.id}
                className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-xs"
              >
                <div className="font-bold text-slate-900 flex justify-between gap-2">
                  <span>{m.name}</span>
                  <span className="text-[#FF5200] shrink-0">Serves {m.serves}</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">{m.portionNote}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-8 space-y-3">
          {activeRest.reviews.map((rev) => {
            const extra = helpfulVotes[rev.id] || 0;
            return (
              <div
                key={rev.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{rev.author}</span>
                      {rev.verifiedOrder && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0EAF79]/10 text-[#0EAF79] text-[10px] font-bold">
                          <BadgeCheck className="w-3 h-3" /> Verified Swiggy Order
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {rev.yearBatch} · {rev.createdAt} · Ordered:{" "}
                      <span className="font-semibold text-slate-700">{rev.orderedItem}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0EAF79] text-white text-xs font-extrabold">
                    <Star className="w-3.5 h-3.5 fill-white" />
                    <span>{rev.rating}</span>
                  </div>
                </div>

                {/* Portion Truth Highlight Pill */}
                <div className="rounded-xl bg-[#FFEDE3]/70 border border-[#FF5200]/20 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#FF5200]">
                    Portion Truth: {rev.portionTruth}
                  </span>
                  <span className="font-extrabold text-slate-900">
                    Actual Spend: ₹{rev.actualCostPerHead}/person
                  </span>
                </div>

                <p className="text-sm text-slate-700">{rev.comment}</p>

                <button
                  onClick={() =>
                    setHelpfulVotes((prev) => ({
                      ...prev,
                      [rev.id]: (prev[rev.id] || 0) + 1,
                    }))
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#FF5200] cursor-pointer"
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>Helpful ({rev.helpfulCount + extra})</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
