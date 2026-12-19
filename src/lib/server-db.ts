import fs from "fs";
import path from "path";
import {
  INITIAL_SQUAD_SESSION,
  IIIT_BHOPAL_CAMPUS,
  RESTAURANTS,
  haversineKm,
} from "./iiit-bhopal-data";
import { Restaurant, SquadSession, StudentReview } from "./types";

export interface PlacedOrder {
  orderId: string;
  items: Array<{ restaurantName: string; name: string; qty: number; price: number }>;
  totalInr: number;
  deliveryAddress: string;
  createdAt: string;
}

export interface ServerDatabase {
  restaurants: Restaurant[];
  squad: SquadSession;
  messPoll: {
    dayLabel: string;
    menuSummary: string;
    totalVotes: number;
    skipVotes: number;
  };
  orders: PlacedOrder[];
  updatedAt: string;
}

const DB_PATH = path.join("/tmp", "swiggy-squad-bhopal-v2.json");

function createInitialDb(): ServerDatabase {
  return {
    restaurants: JSON.parse(JSON.stringify(RESTAURANTS)),
    squad: JSON.parse(JSON.stringify(INITIAL_SQUAD_SESSION)),
    messPoll: { ...IIIT_BHOPAL_CAMPUS.messPoll },
    orders: [],
    updatedAt: new Date().toISOString(),
  };
}

let memoryCache: ServerDatabase | null = null;

export function readDb(): ServerDatabase {
  if (memoryCache) return memoryCache;
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, "utf-8");
      const parsed = JSON.parse(raw) as ServerDatabase;
      if (parsed?.restaurants?.length === RESTAURANTS.length) {
        memoryCache = parsed;
        return memoryCache;
      }
    }
  } catch {
    // Fallback to initial seed
  }
  memoryCache = createInitialDb();
  writeDb(memoryCache);
  return memoryCache;
}

export function writeDb(next: ServerDatabase): ServerDatabase {
  next.updatedAt = new Date().toISOString();
  memoryCache = next;
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(next, null, 2), "utf-8");
  } catch {
    // Safe fallback if filesystem is ephemeral/read-only
  }
  return next;
}

export function enrichRestaurantsWithDistance(
  restaurants: Restaurant[],
  anchorLat: number,
  anchorLng: number
): Restaurant[] {
  return restaurants.map((r) => {
    const dist = haversineKm(anchorLat, anchorLng, r.lat, r.lng);
    const eta = Math.max(15, Math.min(48, Math.round(14 + dist * 3.1)));
    return {
      ...r,
      distanceKm: dist,
      deliveryMins: eta,
    };
  });
}

export function addVerifiedReviewToDb(
  restaurantId: string,
  review: StudentReview
): Restaurant | null {
  const db = readDb();
  const idx = db.restaurants.findIndex((r) => r.id === restaurantId);
  if (idx === -1) return null;

  const rest = db.restaurants[idx];
  const updatedReviews = [review, ...rest.reviews];
  const nextCount = rest.reviewCount + 1;
  const avg =
    (rest.rating * 10 + review.rating) / 11;

  db.restaurants[idx] = {
    ...rest,
    reviewCount: nextCount,
    rating: Number(avg.toFixed(1)),
    reviews: updatedReviews,
  };
  writeDb(db);
  return db.restaurants[idx];
}
