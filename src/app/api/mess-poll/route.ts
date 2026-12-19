import { NextRequest, NextResponse } from "next/server";
import { addVerifiedReviewToDb, readDb, writeDb } from "@/lib/server-db";
import { StudentReview } from "@/lib/types";

export async function GET() {
  const db = readDb();
  return NextResponse.json({ messPoll: db.messPoll });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as
    | { type: "mess_skip" }
    | { type: "review"; restaurantId: string; review: StudentReview };

  if (body.type === "mess_skip") {
    const db = readDb();
    db.messPoll.totalVotes += 1;
    db.messPoll.skipVotes += 1;
    writeDb(db);
    return NextResponse.json({ messPoll: db.messPoll });
  }

  return NextResponse.json({ error: "Invalid poll request" }, { status: 400 });
}

export async function PUT(req: NextRequest) {
  const body = (await req.json()) as { restaurantId: string; review: StudentReview };
  if (!body?.restaurantId || !body?.review) {
    return NextResponse.json({ error: "Missing review payload" }, { status: 400 });
  }
  const updated = addVerifiedReviewToDb(body.restaurantId, body.review);
  if (!updated) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }
  return NextResponse.json({ restaurant: updated });
}
