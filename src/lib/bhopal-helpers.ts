import {
  BHOPAL_ANCHORS,
  INITIAL_SQUAD_SESSION,
  RESTAURANTS,
  haversineKm,
} from "./iiit-bhopal-data";
import { Restaurant } from "./types";

export { BHOPAL_ANCHORS, INITIAL_SQUAD_SESSION, RESTAURANTS };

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
