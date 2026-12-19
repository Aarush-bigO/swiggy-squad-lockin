import { NextRequest, NextResponse } from "next/server";
import {
  getMessPollFromSqlite,
  incrementMessSkipVoteInSqlite,
} from "@/lib/sqlite-db";

export async function GET() {
  return NextResponse.json({ messPoll: getMessPollFromSqlite() });
}

export async function POST(req: NextRequest) {
  let body: { type?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (body.type === "mess_skip") {
    return NextResponse.json({ messPoll: incrementMessSkipVoteInSqlite() });
  }
  return NextResponse.json({ error: "Invalid poll request" }, { status: 400 });
}
