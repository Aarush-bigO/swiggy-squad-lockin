import { NextRequest, NextResponse } from "next/server";
import {
  getMessPollFromSqlite,
  incrementMessSkipVoteInSqlite,
} from "@/lib/sqlite-db";

export async function GET() {
  return NextResponse.json({ messPoll: getMessPollFromSqlite() });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { type: "mess_skip" };
  if (body.type === "mess_skip") {
    return NextResponse.json({ messPoll: incrementMessSkipVoteInSqlite() });
  }
  return NextResponse.json({ error: "Invalid poll request" }, { status: 400 });
}
