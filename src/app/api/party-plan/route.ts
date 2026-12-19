import { NextRequest, NextResponse } from "next/server";
import { generatePartyPlans } from "@/lib/party-planner";
import { queryRestaurantsFromSqlite } from "@/lib/sqlite-db";

export async function POST(req: NextRequest) {
  let body: {
    headcount?: number;
    totalBudget?: number;
    vegOnly?: boolean;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const restaurants = queryRestaurantsFromSqlite();
  const plans = generatePartyPlans(restaurants, {
    headcount: Math.max(2, Math.min(20, Number(body.headcount) || 8)),
    totalBudget: Math.max(500, Number(body.totalBudget) || 2400),
    vegOnly: Boolean(body.vegOnly),
    vibe: "any",
  });

  return NextResponse.json({
    source: "sqlite-relational-db",
    totalMatches: plans.length,
    plans,
  });
}
