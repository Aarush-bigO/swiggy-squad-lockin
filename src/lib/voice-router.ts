import { AppTab, Restaurant } from "./types";

export interface VoiceIntentResult {
  replyText: string;
  switchTab?: AppTab;
  toolName: string;
  server: "swiggy-food" | "swiggy-dineout" | "swiggy-instamart" | "squad-protocol";
  payload: Record<string, unknown>;
  partyParams?: { headcount: number; totalBudget: number; vegOnly?: boolean };
  lockInRestaurantId?: string;
  lockInSeats?: number;
  lockInSlot?: string;
  addToCartItem?: { restaurantId: string; itemId: string; qty: number };
  openReviewsForRestaurantId?: string;
}

export function routeVoiceCommand(
  rawTranscript: string,
  restaurants: Restaurant[]
): VoiceIntentResult {
  const q = rawTranscript.toLowerCase().trim();

  // Extract numbers for budget and headcount
  const numbers = (q.match(/\d+/g) || []).map(Number);
  const budgetMatch =
    q.match(/(?:rs|₹|rupees|budget|under|mein|me|for)\s*(\d{3,5})/i) ||
    numbers.find((n) => n >= 400);
  const extractedBudget =
    typeof budgetMatch === "number"
      ? budgetMatch
      : budgetMatch
      ? Number(budgetMatch[1])
      : undefined;

  const peopleMatch = q.match(/(\d{1,2})\s*(?:friends|friend|log|logo|people|ppl|person|seats|seat|bande)/i);
  const extractedHeadcount = peopleMatch
    ? Number(peopleMatch[1])
    : numbers.find((n) => n >= 2 && n <= 20);

  // Match restaurant name if mentioned
  const matchedRestaurant = restaurants.find(
    (r) =>
      q.includes(r.name.toLowerCase()) ||
      q.includes(r.name.split(" ")[0].toLowerCase()) ||
      (q.includes("tea factory") && r.id === "tea-factory-bistro") ||
      (q.includes("sagar") && r.id === "sagar-gaire") ||
      (q.includes("bapu") && r.id === "bapu-ki-kutia") ||
      (q.includes("bake") && r.id === "bake-n-shake") ||
      (q.includes("urban") && r.id === "urban-tadka-lounge")
  );

  // 1. Mess-skip / hostel deals intent
  if (q.includes("mess") || q.includes("lauki") || q.includes("weekday") || q.includes("deal") || q.includes("flash")) {
    return {
      replyText:
        "Hostel mess skip rate abhi 74% hai! Maine Bapu Ki Kutia aur Sagar Gaire ke active Tue-Thu flash deals khol diye hain — ₹185/head se start ho rahe hain.",
      switchTab: "mess-skip",
      server: "squad-protocol",
      toolName: "campus_mess_signal_deals",
      payload: { campus: "IIIT Bhopal", mess_skip_pct: 74, active_deals: 4 },
    };
  }

  // 2. Add to cart intent
  if (q.includes("add") || q.includes("cart") || q.includes("paneer") || q.includes("pizza") || q.includes("sandwich") || q.includes("coffee")) {
    const qty = numbers.find((n) => n >= 1 && n <= 6) ?? 1;
    let targetRest = matchedRestaurant || restaurants[0];
    let targetItem = targetRest.menu[0];

    for (const r of restaurants) {
      const found = r.menu.find((m) =>
        m.name
          .toLowerCase()
          .split(" ")
          .some((word) => word.length > 3 && q.includes(word))
      );
      if (found) {
        targetRest = r;
        targetItem = found;
        break;
      }
    }

    return {
      replyText: `Added ${qty}x ${targetItem.name} from ${targetRest.name} to your Squad Cart via Swiggy Food MCP. Total ₹${targetItem.price * qty}.`,
      server: "swiggy-food",
      toolName: "food_update_cart",
      payload: {
        restaurant_id: targetRest.id,
        item_id: targetItem.id,
        quantity: qty,
        address_tag: "IIIT Bhopal Hostel B",
      },
      addToCartItem: { restaurantId: targetRest.id, itemId: targetItem.id, qty },
    };
  }

  // 3. Reviews & portion truth intent
  if (q.includes("review") || q.includes("portion") || q.includes("quantity") || q.includes("worth") || q.includes("zomato")) {
    const rest = matchedRestaurant || restaurants[0];
    return {
      replyText: `${rest.name} ka Portion Score ${rest.portionScore}/5 hai aur verified average cost ₹${rest.costPerPerson} per person hai. Campus student reviews dikha raha hoon.`,
      switchTab: "reviews",
      server: "swiggy-dineout",
      toolName: "dineout_get_portion_reviews",
      payload: { restaurant_id: rest.id, campus_filter: "IIIT Bhopal" },
      openReviewsForRestaurantId: rest.id,
    };
  }

  // 4. Budget + Headcount Party Planner intent
  if (
    q.includes("budget") ||
    q.includes("party") ||
    q.includes("treat") ||
    q.includes("plan") ||
    q.includes("suggest") ||
    (extractedBudget !== undefined && extractedHeadcount !== undefined)
  ) {
    const headcount = extractedHeadcount ?? 8;
    const totalBudget = extractedBudget ?? 2400;
    const vegOnly = q.includes("veg");
    return {
      replyText: `${headcount} friends aur ₹${totalBudget} total budget ke hisaab se best party combos calculate kar diye hain — Sagar Gaire (₹210/head) aur Tea Factory top match hain. Ek click me Squad Lock-In start kar sakte ho!`,
      switchTab: "party-planner",
      server: "swiggy-food",
      toolName: "food_optimize_party_budget",
      payload: { headcount, total_budget: totalBudget, veg_only: vegOnly, campus: "IIIT Bhopal" },
      partyParams: { headcount, totalBudget, vegOnly },
    };
  }

  // 5. Squad Lock-In / Table Booking intent
  if (
    q.includes("lock") ||
    q.includes("squad") ||
    q.includes("book") ||
    q.includes("table") ||
    q.includes("dineout") ||
    matchedRestaurant
  ) {
    const rest = matchedRestaurant || restaurants[4]; // Urban Tadka benchmark
    const seats = extractedHeadcount ?? 6;
    const slotMatch = q.match(/(7:30|8:00|8:30|9:00|9:15|9:30|7|8|9)\s*(?:pm)?/i);
    const slot = slotMatch
      ? slotMatch[1].includes(":")
        ? `${slotMatch[1]} PM`
        : `${slotMatch[1]}:00 PM`
      : "8:00 PM";

    return {
      replyText: `${rest.name} par ${seats} friends ke liye ${slot} ka Squad Lock-In lobby ready hai! Per student ₹99 UPI lock lagega jo final bill se 100% deduct hoga.`,
      switchTab: "squad-lockin",
      server: "swiggy-dineout",
      toolName: "dineout_create_squad_lockin",
      payload: {
        restaurant_id: rest.id,
        seats,
        slot_time: slot,
        token_per_person_inr: 99,
      },
      lockInRestaurantId: rest.id,
      lockInSeats: seats,
      lockInSlot: slot,
    };
  }

  // Default helpful greeting / browse
  return {
    replyText:
      "Boliye! Aap bol sakte ho: '8 friends ke liye 2400 mein party plan banao', 'Sagar Gaire mein 6 log ka table lock karo', ya 'Aaj mess skip deals dikhao'.",
    server: "swiggy-dineout",
    toolName: "get_saved_locations",
    payload: { active_campus: "IIIT Bhopal · Bhauri", saved_addresses: 2 },
  };
}
