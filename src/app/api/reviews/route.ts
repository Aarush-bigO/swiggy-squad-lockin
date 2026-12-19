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
  const body = (await req.json()) as { restaurantId: string; review: StudentReview };
  if (!body?.restaurantId || !body?.review?.comment) {
    return NextResponse.json({ error: "Invalid review" }, { status: 400 });
  }
  const updated = addReviewInSqlite(body.restaurantId, body.review);
  if (!updated) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }
  return NextResponse.json({ restaurant: updated });
}

export async function PUT(req: NextRequest) {
  const body = (await req.json()) as { reviewId: string };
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
  const body = (await req.json()) as {
    items: Array<{ restaurantName: string; name: string; qty: number; price: number }>;
    deliveryAddress: string;
  };
  const order = createOrderInSqlite(body.items || [], body.deliveryAddress || "Bhopal");
  return NextResponse.json({ order });
}
