import { NextRequest, NextResponse } from "next/server";
import { createOrderInSqlite, getOrdersFromSqlite } from "@/lib/sqlite-db";

export async function GET() {
  return NextResponse.json({ orders: getOrdersFromSqlite(20) });
}

export async function POST(req: NextRequest) {
  let body: {
    items?: Array<{ restaurantName: string; name: string; qty: number; price: number }>;
    deliveryAddress?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json({ error: "Order must include at least one item" }, { status: 400 });
  }

  const order = createOrderInSqlite(body.items, body.deliveryAddress || "Bhopal");
  return NextResponse.json({ order });
}
