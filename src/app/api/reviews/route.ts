import { NextRequest, NextResponse } from "next/server";
import { addVerifiedReviewToDb, readDb, writeDb } from "@/lib/server-db";
import { StudentReview } from "@/lib/types";

export async function GET() {
  const db = readDb();
  return NextResponse.json({
    reviewsByRestaurant: db.restaurants.map((r) => ({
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
  const updated = addVerifiedReviewToDb(body.restaurantId, body.review);
  if (!updated) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }
  return NextResponse.json({ restaurant: updated });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as {
    items: Array<{ restaurantName: string; name: string; qty: number; price: number }>;
    deliveryAddress: string;
  };
  const db = readDb();
  const totalInr = body.items.reduce((s, i) => s + i.price * i.qty, 0);
  const order = {
    orderId: `SWG-ORD-${Math.floor(100000 + Math.random() * 899999)}`,
    items: body.items,
    totalInr,
    deliveryAddress: body.deliveryAddress,
    createdAt: new Date().toISOString(),
  };
  db.orders = [order, ...db.orders].slice(0, 20);
  writeDb(db);
  return NextResponse.json({ order });
}
