import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/server-db";
import { SquadSession } from "@/lib/types";

export async function GET() {
  const db = readDb();
  return NextResponse.json({ squad: db.squad, updatedAt: db.updatedAt });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { squad: SquadSession };
  const db = readDb();
  if (!body?.squad?.restaurantId) {
    return NextResponse.json({ error: "Missing squad payload" }, { status: 400 });
  }
  db.squad = body.squad;
  writeDb(db);
  return NextResponse.json({ squad: db.squad, status: "persisted" });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as {
    action: "lock_next" | "lock_all" | "dropout_swap" | "settle_bill";
  };
  const db = readDb();
  const s = db.squad;

  if (body.action === "lock_next") {
    const idx = s.members.findIndex((m) => m.status === "pending" || m.status === "dropped");
    if (idx !== -1) {
      s.members[idx] = {
        ...s.members[idx],
        status: "locked",
        lockedAmount: s.tokenPerPerson,
        lockedAt: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        utrRef: `UTR${Math.floor(100000000 + Math.random() * 899999999)}`,
      };
    }
  } else if (body.action === "lock_all") {
    s.members = s.members.map((m) => ({
      ...m,
      status: "locked",
      lockedAmount: s.tokenPerPerson,
      lockedAt: m.lockedAt || "Just now",
      utrRef: m.utrRef || `UTR${Math.floor(100000000 + Math.random() * 899999999)}`,
    }));
  } else if (body.action === "dropout_swap") {
    const dropIdx = s.members.findIndex((m) => !m.isHost && m.status === "locked");
    if (dropIdx !== -1) {
      s.members[dropIdx] = {
        ...s.members[dropIdx],
        name: "Waitlist: Siddharth R.",
        upiHandle: "sid.bpl@okaxis",
        status: "replaced",
        lockedAmount: s.tokenPerPerson,
        lockedAt: "Replaced in 18s",
        utrRef: `UTR${Math.floor(100000000 + Math.random() * 899999999)}`,
      };
    }
  } else if (body.action === "settle_bill") {
    s.billSettled = true;
    s.settlementRef = `SWG-PAY-${Math.floor(100000 + Math.random() * 899999)}`;
  }

  const lockedCount = s.members.filter(
    (m) => m.status === "locked" || m.status === "replaced"
  ).length;
  s.tableConfirmed = lockedCount >= s.targetSeats;
  if (s.tableConfirmed && !s.bookingRef) {
    s.bookingRef = `SWG-DN-${Math.floor(10000 + Math.random() * 89999)}`;
  }

  db.squad = s;
  writeDb(db);
  return NextResponse.json({ squad: db.squad, updatedAt: db.updatedAt });
}
