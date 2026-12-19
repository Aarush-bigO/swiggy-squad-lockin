import { NextRequest, NextResponse } from "next/server";
import { generatePartyPlans } from "@/lib/party-planner";
import { readDb } from "@/lib/server-db";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    headcount: number;
    totalBudget: number;
    vegOnly?: boolean;
  };
  const db = readDb();
  const plans = generatePartyPlans(db.restaurants, {
    headcount: Math.max(2, Math.min(20, Number(body.headcount) || 8)),
    totalBudget: Math.max(500, Number(body.totalBudget) || 2400),
    vegOnly: Boolean(body.vegOnly),
    vibe: "any",
  });

  return NextResponse.json({
    totalMatches: plans.length,
    plans,
  });
}
