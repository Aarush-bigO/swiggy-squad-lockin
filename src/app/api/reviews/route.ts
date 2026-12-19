import { NextRequest, NextResponse } from "next/server";
import {
  addReviewInSqlite,
  createOrderInSqlite,
  queryRestaurantsFromSqlite,
  upvoteReviewHelpfulInSqlite,
} from "@/lib/sqlite-db";
import { StudentReview } from "@/lib/types";

export async function GET() {
  const restaurants = queryRestaurantsFromSqlite();
  return NextResponse.json({
    totalReviews: restaurants.reduce((s, r) => s + r.reviews.length, 0),
    reviewsByRestaurant: restaurants.map((r) => ({
      id: r.id,
      name: r.name,
      rating: r.rating,
      portionScore: r.portionScore,
      reviewCount: r.reviewCount,
      reviews: r.reviews,
    })),
  });
}

export async function POST(req: NextRequest) {
  let body: { restaurantId?: string; review?: Partial<StudentReview> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body?.restaurantId || !body?.review?.comment?.trim() || !body?.review?.portionTruth?.trim()) {
    return NextResponse.json({ error: "Invalid review" }, { status: 400 });
  }

  const sanitizedReview: StudentReview = {
    id: body.review.id || `rev-${Date.now()}`,
    author: (body.review.author || "Campus Student").trim(),
    yearBatch: body.review.yearBatch || "Bhopal · Verified Swiggy Order",
    rating: Math.max(1, Math.min(5, Number(body.review.rating) || 5)),
    portionTruth: body.review.portionTruth.trim(),
    actualCostPerHead: Math.max(1, Math.round(Number(body.review.actualCostPerHead) || 200)),
    comment: body.review.comment.trim(),
    orderedItem: (body.review.orderedItem || "Group Combo").trim(),
    verifiedOrder: body.review.verifiedOrder ?? true,
    helpfulCount: Math.max(1, Number(body.review.helpfulCount) || 1),
    createdAt: body.review.createdAt || "Just now",
  };

  const updated = addReviewInSqlite(body.restaurantId, sanitizedReview);
  if (!updated) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }
  return NextResponse.json({ restaurant: updated });
}

export async function PUT(req: NextRequest) {
  let body: { reviewId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body?.reviewId) {
    return NextResponse.json({ error: "Missing reviewId" }, { status: 400 });
  }
  const updated = upvoteReviewHelpfulInSqlite(body.reviewId);
  if (!updated) {
    return NextResponse.json({ error: "Review not found" }, { status: 404 });
  }
  return NextResponse.json(updated);
}

export async function PATCH(req: NextRequest) {
  let body: {
    items?: Array<{ restaurantName: string; name: string; qty: number; price: number }>;
    deliveryAddress?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const order = createOrderInSqlite(body.items || [], body.deliveryAddress || "Bhopal");
  return NextResponse.json({ order });
}
