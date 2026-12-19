"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  Star,
  BadgeCheck,
  ThumbsUp,
  Scale,
  PlusCircle,
  MapPin,
  Utensils,
} from "lucide-react";
import { Restaurant, StudentReview } from "@/lib/types";

interface ReviewsViewProps {
  restaurants: Restaurant[];
  selectedRestaurantId: string;
  onSelectRestaurant: (id: string) => void;
  onAddReview: (restaurantId: string, review: StudentReview) => void;
  onUpvoteHelpful: (restaurantId: string, reviewId: string) => void;
  onLogMcp: (toolName: string, payload: Record<string, unknown>, summary: string) => void;
}

function getDishImg(name: string): string {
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

export default function ReviewsView({
  restaurants,
  selectedRestaurantId,
  onSelectRestaurant,
  onAddReview,
  onUpvoteHelpful,
  onLogMcp,
}: ReviewsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [author, setAuthor] = useState("Aarush (Bhopal Student)");
  const [orderedItemState, setOrderedItemState] = useState<{ restId: string; value: string }>({
    restId: "",
    value: "",
  });
  const [portionTruth, setPortionTruth] = useState("");
  const [costState, setCostState] = useState<{ restId: string; value: number }>({
    restId: "",
    value: 250,
  });
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(5);

  const activeRest =
    restaurants.find((r) => r.id === selectedRestaurantId) || restaurants[0];

  const orderedItem =
    orderedItemState.restId === activeRest.id ? orderedItemState.value : "";
  const actualCostPerHead =
    costState.restId === activeRest.id ? costState.value : activeRest.costPerPerson;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim() || !portionTruth.trim()) return;

    const newRev: StudentReview = {
      id: `rev-${Date.now()}`,
      author: author.trim() || "Campus Student",
      yearBatch: "Bhopal · Verified Swiggy Order",
      rating,
      portionTruth: portionTruth.trim(),
      actualCostPerHead: Math.max(1, actualCostPerHead || activeRest.costPerPerson),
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
        actual_cost_per_head: newRev.actualCostPerHead,
        portion_truth: newRev.portionTruth,
      },
      `Published verified review for ${activeRest.name} (₹${newRev.actualCostPerHead}/head).`
    );

    setShowForm(false);
    setOrderedItemState({ restId: activeRest.id, value: "" });
    setPortionTruth("");
    setComment("");
  };

  return (
    <div className="space-y-7">
      {/* 1. ZOMATO-STYLE RESTAURANT PHOTO HEADER */}
      <div className="relative rounded-3xl overflow-hidden shadow-lg min-h-[210px] flex items-end">
        <Image
          src={activeRest.imagePath}
          alt={activeRest.name}
          fill
          sizes="(max-width: 1140px) 100vw, 1140px"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#02060C]/92 via-[#02060C]/75 to-black/35" />

        <div className="relative z-10 w-full p-6 @sm:p-8 flex flex-col @md:flex-row @md:items-end justify-between gap-4 text-white">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#24963F] text-white text-xs font-extrabold">
                <Scale className="w-3.5 h-3.5" />
                Portion {activeRest.portionScore}/5
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#256FEF] text-white text-xs font-extrabold">
                ₹{activeRest.costPerPerson}/head
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/15 backdrop-blur text-xs font-bold">
                {activeRest.reviewCount} reviews
              </span>
            </div>
            <h1 className="text-2xl @sm:text-4xl font-extrabold tracking-tight">
              {activeRest.name}
            </h1>
            <p className="text-xs @sm:text-sm text-white/85 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#FF5200] shrink-0" />
              <span className="truncate">{activeRest.area}</span>
            </p>
          </div>

          <button
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF5200] hover:bg-[#e54900] text-white text-xs font-extrabold shadow transition cursor-pointer shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{showForm ? "Close Form" : "Write Portion Review"}</span>
          </button>
        </div>
      </div>

      {/* 2. VISUAL PHOTO CAFE PICKER STRIP */}
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
        {restaurants.map((r) => {
          const active = r.id === activeRest.id;
          return (
            <button
              key={r.id}
              onClick={() => onSelectRestaurant(r.id)}
              className={`min-w-[190px] rounded-2xl p-2 border-2 flex items-center gap-2.5 text-left transition cursor-pointer bg-white ${active
                ? "border-[#FF5200] bg-[#FFEDE3]/40 shadow-xs"
                : "border-black/8 hover:border-[#FF5200]/50"
                }`}
            >
              <div className="relative w-11 h-11 rounded-xl overflow-hidden shrink-0">
                <Image src={r.imagePath} alt={r.name} fill sizes="44px" className="object-cover" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#02060C] truncate">{r.name}</div>
                <div className="text-[11px] font-bold text-[#24963F]">
                  Portion {r.portionScore}/5 · ₹{r.costPerPerson}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Write Review Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border-2 border-[#FF5200]/30 p-5 shadow-xs space-y-4"
        >
          <h3 className="font-extrabold text-[#02060C] text-sm">
            Add Verified Student Portion Review for {activeRest.name}
          </h3>
          <div className="grid grid-cols-1 @md:grid-cols-3 gap-3">
            <input
              id="review-author"
              name="reviewAuthor"
              aria-label="Reviewer Name"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Your Name"
              className="rounded-xl border border-black/15 px-3 py-2.5 text-xs font-semibold"
            />
            <input
              id="review-dish"
              name="reviewDish"
              aria-label="Dish Ordered"
              value={orderedItem}
              onChange={(e) =>
                setOrderedItemState({ restId: activeRest.id, value: e.target.value })
              }
              placeholder="Dish / Combo ordered"
              className="rounded-xl border border-black/15 px-3 py-2.5 text-xs font-semibold"
            />
            <input
              id="review-cost"
              name="reviewCost"
              aria-label="Actual Cost Per Head"
              type="number"
              min={1}
              value={actualCostPerHead}
              onChange={(e) =>
                setCostState({ restId: activeRest.id, value: Number(e.target.value) })
              }
              placeholder="Actual ₹ per person"
              className="rounded-xl border border-black/15 px-3 py-2.5 text-xs font-semibold"
            />
          </div>
          <input
            id="review-portion-truth"
            name="reviewPortionTruth"
            aria-label="Portion Reality"
            value={portionTruth}
            onChange={(e) => setPortionTruth(e.target.value)}
            placeholder='Portion Reality (e.g. "1 Full Handi + 6 Naans fed 3 people completely")'
            required
            className="w-full rounded-xl border border-black/15 px-3 py-2.5 text-xs font-semibold"
          />
          <textarea
            id="review-comment"
            name="reviewComment"
            aria-label="Review Comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Honest feedback for fellow Bhopal students..."
            rows={2}
            required
            className="w-full rounded-xl border border-black/15 px-3 py-2.5 text-xs"
          />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold">
              <span>Rating:</span>
              {[3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  onClick={() => setRating(n)}
                  className={`px-3 py-1 rounded-lg border cursor-pointer ${rating === n
                    ? "bg-[#24963F] text-white border-[#24963F]"
                    : "bg-slate-50 text-[#02060C]"
                    }`}
                >
                  {n}★
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#FF5200] text-white text-xs font-extrabold cursor-pointer"
            >
              Publish Review
            </button>
          </div>
        </form>
      )}

      {/* 3. VISUAL DISH PORTION GUIDE + VERIFIED REVIEWS */}
      <div className="grid grid-cols-1 @lg:grid-cols-12 gap-6">
        {/* Left: Visual Dish Photo Portion Cards */}
        <div className="@lg:col-span-5 bg-white rounded-3xl border border-black/8 p-5 shadow-xs space-y-4 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#02060C] flex items-center gap-2">
              <Utensils className="w-4 h-4 text-[#FF5200]" />
              <span>Dish-Level Portion Guide</span>
            </h2>
            <span className="text-xs font-bold text-[#24963F]">
              {activeRest.portionScore}/5 Score
            </span>
          </div>

          <div className="space-y-3">
            {activeRest.menu.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl bg-[#FAFAFA] border border-black/8 p-3 flex items-center gap-3"
              >
                <div className="relative w-14 h-14 rounded-2xl overflow-hidden shrink-0 border border-black/10">
                  <Image
                    src={getDishImg(m.name)}
                    alt={m.name}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-extrabold text-[#02060C] truncate">{m.name}</div>
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#FFEDE3] text-[#FF5200] text-[10px] font-extrabold">
                      Serves {m.serves}
                    </span>
                  </div>
                  <div className="text-[11px] font-bold text-[#02060C]/75 mt-0.5">₹{m.price}</div>
                  <div className="text-[11px] text-[#02060C]/55 truncate">{m.portionNote}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Zomato-style Verified Reviews */}
        <div className="@lg:col-span-7 space-y-3.5">
          {activeRest.reviews.map((rev) => {
            const initials = rev.author
              .split(" ")
              .map((w) => w[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
            return (
              <div
                key={rev.id}
                className="bg-white rounded-3xl border border-black/8 p-5 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#FF5200] text-white flex items-center justify-center text-xs font-extrabold shrink-0">
                      {initials}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-[#02060C] text-sm">{rev.author}</span>
                        {rev.verifiedOrder && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E6F7F0] text-[#1BA672] text-[10px] font-extrabold">
                            <BadgeCheck className="w-3 h-3" /> Verified Order
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#02060C]/55">
                        {rev.yearBatch} · {rev.createdAt}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#24963F] text-white text-xs font-extrabold shrink-0">
                    <span>{rev.rating}</span>
                    <Star className="w-3 h-3 fill-white" />
                  </div>
                </div>

                {/* Dish Tag + Portion Truth Callout */}
                <div className="rounded-2xl bg-[#FFEDE3]/70 border border-[#FF5200]/20 p-3 flex items-center gap-3">
                  <div className="relative w-11 h-11 rounded-xl overflow-hidden shrink-0">
                    <Image
                      src={getDishImg(rev.orderedItem)}
                      alt={rev.orderedItem}
                      fill
                      sizes="44px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold text-[#FF5200]">
                      Portion Truth: {rev.portionTruth}
                    </div>
                    <div className="text-[11px] font-bold text-[#02060C]/75">
                      Ordered: {rev.orderedItem} · Actual Spend: ₹{rev.actualCostPerHead}/head
                    </div>
                  </div>
                </div>

                <p className="text-sm text-[#02060C]/80 leading-relaxed">{rev.comment}</p>

                <button
                  onClick={() => onUpvoteHelpful(activeRest.id, rev.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#02060C]/55 hover:text-[#FF5200] cursor-pointer"
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>Helpful ({rev.helpfulCount})</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
