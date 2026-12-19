import { NextRequest, NextResponse } from "next/server";
import {
  getActiveSquadFromSqlite,
  resetSquadToDefaultInSqlite,
  saveSquadToSqlite,
} from "@/lib/sqlite-db";
import { SquadSession } from "@/lib/types";

const WAITLIST_POOL = [
  { name: "Waitlist: Siddharth R.", upiHandle: "sid.bpl@okaxis" },
  { name: "Waitlist: Tanvi Kulkarni", upiHandle: "tanvi.k@okicici" },
  { name: "Waitlist: Mohit Jain", upiHandle: "mohit.j@ybl" },
  { name: "Waitlist: Ritika Sharma", upiHandle: "ritika.s@oksbi" },
  { name: "Waitlist: Aditya Mishra", upiHandle: "aditya.m@okhdfc" },
];

export async function GET() {
  const data = getActiveSquadFromSqlite();
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  let body: { squad?: SquadSession };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body?.squad?.restaurantId || !Array.isArray(body.squad.members)) {
    return NextResponse.json({ error: "Missing squad payload" }, { status: 400 });
  }
  const saved = saveSquadToSqlite(body.squad);
  return NextResponse.json({ ...saved, status: "persisted" });
}

export async function PATCH(req: NextRequest) {
  let body: {
    action?: "lock_next" | "lock_all" | "dropout_swap" | "settle_bill" | "reset";
    squad?: SquadSession;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (body.action === "reset") {
    const reset = resetSquadToDefaultInSqlite();
    return NextResponse.json(reset);
  }

  // Prefer the client's current squad snapshot when provided to avoid race conditions with concurrent POSTs
  const base =
    body.squad?.restaurantId && Array.isArray(body.squad.members)
      ? body.squad
      : getActiveSquadFromSqlite().squad;

  const s: SquadSession = {
    ...base,
    members: base.members.map((m) => ({ ...m })),
  };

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
      const existingNames = new Set(s.members.map((m) => m.name));
      const candidate =
        WAITLIST_POOL.find((w) => !existingNames.has(w.name)) ||
        WAITLIST_POOL[dropIdx % WAITLIST_POOL.length];
      s.members[dropIdx] = {
        ...s.members[dropIdx],
        name: candidate.name,
        upiHandle: candidate.upiHandle,
        status: "replaced",
        lockedAmount: s.tokenPerPerson,
        lockedAt: "Replaced in 18s",
        utrRef: `UTR${Math.floor(100000000 + Math.random() * 899999999)}`,
      };
    }
  } else if (body.action === "settle_bill") {
    s.billSettled = true;
    s.settlementRef = s.settlementRef || `SWG-PAY-${Math.floor(100000 + Math.random() * 899999)}`;
  } else {
    return NextResponse.json({ error: "Unsupported squad action" }, { status: 400 });
  }

  const lockedCount = s.members.filter(
    (m) => m.status === "locked" || m.status === "replaced"
  ).length;
  s.tableConfirmed = lockedCount >= s.targetSeats;
  if (s.tableConfirmed && !s.bookingRef) {
    s.bookingRef = `SWG-DN-${Math.floor(10000 + Math.random() * 89999)}`;
  }

  const saved = saveSquadToSqlite(s);
  return NextResponse.json(saved);
}
