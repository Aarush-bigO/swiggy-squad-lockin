import { NextRequest, NextResponse } from "next/server";
import { BHOPAL_ANCHORS } from "@/lib/iiit-bhopal-data";
import { enrichRestaurantsWithDistance, readDb } from "@/lib/server-db";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const q = (searchParams.get("q") || "").toLowerCase().trim();
  const zone = searchParams.get("zone") || "All";
  const sort = searchParams.get("sort") || "rating";
  const lat = Number(searchParams.get("lat") || BHOPAL_ANCHORS[0].lat);
  const lng = Number(searchParams.get("lng") || BHOPAL_ANCHORS[0].lng);

  const db = readDb();
  let list = enrichRestaurantsWithDistance(db.restaurants, lat, lng);

  if (zone && zone !== "All") {
    list = list.filter((r) => r.zone === zone);
  }

  if (q) {
    list = list.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.area.toLowerCase().includes(q) ||
        r.fullAddress.toLowerCase().includes(q) ||
        r.cuisines.some((c) => c.toLowerCase().includes(q)) ||
        r.menu.some((m) => m.name.toLowerCase().includes(q))
    );
  }

  if (sort === "distance") {
    list.sort((a, b) => a.distanceKm - b.distanceKm);
  } else if (sort === "portion") {
    list.sort((a, b) => b.portionScore - a.portionScore);
  } else if (sort === "cost_asc") {
    list.sort((a, b) => a.costPerPerson - b.costPerPerson);
  } else {
    list.sort((a, b) => b.rating - a.rating);
  }

  return NextResponse.json({
    count: list.length,
    anchor: { lat, lng },
    restaurants: list,
    updatedAt: db.updatedAt,
  });
}
