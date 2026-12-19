import { AppTab, Restaurant } from "./types";

export interface VoiceIntentResult {
  replyText: string;
  spokenText: string;
  workflowStep: string;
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
  openCart?: boolean;
  clearCart?: boolean;
}

const DISH_STOP_WORDS = new Set([
  "from",
  "with",
  "pack",
  "cafe",
  "combo",
  "bowl",
  "special",
  "friend",
  "friends",
  "cart",
  "table",
  "bhopal",
  "extra",
  "order",
  "please",
  "platter",
  "style",
  "house",
  "serves",
]);

/**
 * Formats prices & punctuation into natural human speech (zero ₹/symbols read out aloud)
 * following DeepBhupatkar/swiggy-voice-ai-agent-videosdk-mcp instructions.py rules.
 */
export function toNaturalSpeechText(raw: string): string {
  return raw
    .replace(/₹\s?([\d,]+)/g, (_, n: string) => `${n.replace(/,/g, "")} rupees`)
    .replace(/(\d+(?:\.\d+)?)\s*\/\s*5\b/g, "$1 out of 5")
    .replace(/(\d+)%/g, "$1 percent")
    .replace(/Tue\s*[–-]\s*Thu/gi, "Tuesday to Thursday")
    .replace(/&/g, " and ")
    .replace(/->|→|·|\*/g, ", ")
    .replace(/\bPM\b/g, " P M ")
    .replace(/\bAM\b/g, " A M ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripStreetAndOutletNumbers(q: string): string {
  return q
    .replace(/\b10\s*(?:downing|ds|no\.?|number)\b/gi, "ten_ref")
    .replace(/\bzone[-\s]?[12]\b/gi, "zone_ref")
    .replace(/\b(?:7:30|8:00|8:30|9:00|9:15|9:30|6:30)\s*(?:pm|am)?\b/gi, "time_ref");
}

function findBestMenuMatch(menu: Restaurant["menu"], q: string) {
  const exact = menu.find((m) => q.includes(m.name.toLowerCase()));
  if (exact) return exact;

  let bestItem: Restaurant["menu"][number] | null = null;
  let bestScore = 0;
  for (const m of menu) {
    const tokens = m.name
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3 && !DISH_STOP_WORDS.has(w));
    const score = tokens.reduce((acc, word) => acc + (q.includes(word) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      bestItem = m;
    }
  }
  return bestScore > 0 ? bestItem : null;
}

export function routeVoiceCommand(
  rawTranscript: string,
  restaurants: Restaurant[],
  activeBhopalArea = "DB City Mall, MP Nagar"
): VoiceIntentResult {
  const q = rawTranscript.toLowerCase().trim();
  const qForNumbers = stripStreetAndOutletNumbers(q);
  const numbers = (qForNumbers.match(/\d+/g) || []).map(Number);

  const budgetMatch =
    q.match(/(?:rs\.?|₹|rupees|budget|under)\s*(\d{3,5})/i) ||
    q.match(/(\d{3,5})\s*(?:rs\.?|rupees|mein|me|budget)/i) ||
    numbers.find((n) => n >= 400);
  const extractedBudget =
    typeof budgetMatch === "number"
      ? budgetMatch
      : budgetMatch
      ? Number(budgetMatch[1])
      : undefined;

  const peopleMatch = q.match(
    /(\d{1,2})\s*(?:friends|friend|log|logo|people|ppl|person|persons|seats|seat|bande)/i
  );
  const extractedHeadcount = peopleMatch
    ? Number(peopleMatch[1])
    : numbers.find((n) => n >= 2 && n <= 20);

  const matchedRestaurant = restaurants.find((r) => {
    const firstWord = r.name.split(" ")[0].toLowerCase();
    return (
      q.includes(r.name.toLowerCase()) ||
      (firstWord.length >= 4 && q.includes(firstWord)) ||
      (q.includes("sagar") && r.id === "sagar-gaire") ||
      (q.includes("bapu") && r.id === "bapu-ki-kutia") ||
      (q.includes("manohar") && r.id === "manohar-dairy") ||
      ((q.includes("10ds") || q.includes("downing")) && r.id === "ten-downing-street") ||
      (q.includes("zam") && r.id === "zam-zam-hamidia") ||
      (q.includes("mango") && r.id === "under-the-mango-tree") ||
      (q.includes("chai") && r.id === "chai-sutta-bar-mp") ||
      (q.includes("bake") && r.id === "bake-n-shake") ||
      (q.includes("echoes") && r.id === "echoes-arera") ||
      (q.includes("ich") && r.id === "indian-coffee-house")
    );
  });

  // 0. Clear or open cart
  if (q.includes("clear cart") || q.includes("flush cart") || q.includes("empty cart")) {
    return {
      replyText: "Cleared your Squad Cart cleanly. Ready whenever you want to add new dishes!",
      spokenText: "I cleared your Squad Cart. Tell me what you want to add next!",
      workflowStep: "1. flush_food_cart -> 2. Cart Emptied",
      server: "swiggy-food",
      toolName: "flush_food_cart",
      payload: { area: activeBhopalArea },
      clearCart: true,
    };
  }

  if (q.includes("show cart") || q.includes("open cart") || q.includes("view cart") || q.includes("my cart")) {
    return {
      replyText: `Opening your Squad Cart for ${activeBhopalArea}. You can place the order via Swiggy Food MCP or send it to ₹99 Squad Lock-In.`,
      spokenText: `Opening your Squad Cart now. You can checkout directly or move it to Squad Lock-In.`,
      workflowStep: "1. get_food_cart -> 2. Cart Opened",
      server: "swiggy-food",
      toolName: "get_food_cart",
      payload: { area: activeBhopalArea },
      openCart: true,
    };
  }

  // 1. Instamart grocery queries
  if (
    q.includes("instamart") ||
    q.includes("grocery") ||
    q.includes("groceries") ||
    q.includes("milk") ||
    q.includes("eggs") ||
    q.includes("maggi") ||
    q.includes("chips") ||
    q.includes("coke") ||
    q.includes("cold drink") ||
    q.includes("party plates")
  ) {
    return {
      replyText: `Checked Swiggy Instamart near ${activeBhopalArea} (11 min delivery). Found party packs, cold drinks, Maggi hostel packs, milk, eggs, and eco plates ready via Instamart MCP.`,
      spokenText: `I checked Swiggy Instamart near ${activeBhopalArea}. Groceries and party snacks can arrive in eleven minutes.`,
      workflowStep: "1. get_addresses -> 2. search_products (Instamart)",
      server: "swiggy-instamart",
      toolName: "search_products",
      payload: { query: rawTranscript, area: activeBhopalArea },
    };
  }

  // 2. Mess-skip weekday deals
  if (
    q.includes("mess") ||
    q.includes("lauki") ||
    q.includes("weekday") ||
    q.includes("flash") ||
    (q.includes("deal") && !q.includes("lock"))
  ) {
    const replyText = `Great timing! Near ${activeBhopalArea}, student mess-skip demand is at 74% tonight. I've opened the live Tuesday to Thursday deals starting at ₹149 per person.`;
    return {
      replyText,
      spokenText: `Great timing! Near ${activeBhopalArea}, student mess skip demand is at seventy-four percent tonight. I opened the live flash deals starting at one hundred and forty-nine rupees per person.`,
      workflowStep: "1. Address -> 2. Campus Signal -> 3. Deals Unlocked",
      switchTab: "mess-skip",
      server: "squad-protocol",
      toolName: "campus_mess_signal_deals",
      payload: { area: activeBhopalArea, mess_skip_pct: 74, unlocked_outlets: 6 },
    };
  }

  // 3. Cart & Food ordering
  const hasFoodOrderKeyword =
    q.includes("add") ||
    q.includes("cart") ||
    q.includes("paneer") ||
    q.includes("pizza") ||
    q.includes("sandwich") ||
    q.includes("biryani") ||
    q.includes("coffee") ||
    q.includes("momos") ||
    q.includes("dosa") ||
    q.includes("burger");

  if (hasFoodOrderKeyword && !q.includes("review") && !q.includes("portion") && !q.includes("lock")) {
    const qtyMatch = qForNumbers.match(/\b([1-6])\s*(?:x|×|plates?|pcs?|pieces?)?\b/);
    const qty = qtyMatch ? Number(qtyMatch[1]) : 1;

    let targetRest = matchedRestaurant || restaurants[0];
    let targetItem = matchedRestaurant
      ? findBestMenuMatch(matchedRestaurant.menu, q) || matchedRestaurant.menu[0]
      : undefined;

    if (!targetItem) {
      for (const r of restaurants) {
        const found = findBestMenuMatch(r.menu, q);
        if (found) {
          targetRest = r;
          targetItem = found;
          break;
        }
      }
    }

    if (!targetItem) {
      targetItem = targetRest.menu[0];
    }

    const totalCost = targetItem.price * qty;
    const replyText = `Done! Added ${qty}× ${targetItem.name} from ${targetRest.name} for delivery near ${activeBhopalArea}. Your subtotal is ₹${totalCost}. Would you like me to fetch coupons or send this to Squad Lock-In?`;
    return {
      replyText,
      spokenText: `Done! I added ${qty} of ${targetItem.name} from ${targetRest.name} near ${activeBhopalArea}. That comes to ${totalCost} rupees. Want me to apply coupons or move this to Squad Lock-In?`,
      workflowStep: "1. get_addresses -> 2. search_menu -> 3. update_food_cart",
      server: "swiggy-food",
      toolName: "update_food_cart",
      payload: {
        restaurant_id: targetRest.id,
        item_id: targetItem.id,
        item_name: targetItem.name,
        quantity: qty,
        address_label: activeBhopalArea,
      },
      addToCartItem: { restaurantId: targetRest.id, itemId: targetItem.id, qty },
    };
  }

  // 4. Portion truth & Reviews
  if (
    q.includes("review") ||
    q.includes("portion") ||
    q.includes("quantity") ||
    q.includes("worth")
  ) {
    const rest = matchedRestaurant || restaurants[0];
    const replyText = `${rest.name} in ${rest.area} has a ${rest.portionScore}/5 Portion Score and averages ₹${rest.costPerPerson} per head. Opening verified campus reviews now.`;
    return {
      replyText,
      spokenText: `${rest.name} in ${rest.area} has a ${rest.portionScore} out of 5 portion score and costs around ${rest.costPerPerson} rupees per person. Let me pull up verified reviews for you.`,
      workflowStep: "1. get_restaurant_details -> 2. Portion Truth Loaded",
      switchTab: "reviews",
      server: "swiggy-dineout",
      toolName: "get_restaurant_details",
      payload: { restaurant_id: rest.id, area: rest.area },
      openReviewsForRestaurantId: rest.id,
    };
  }

  // 5. Budget + Headcount Party Planner
  if (
    q.includes("budget") ||
    q.includes("party") ||
    q.includes("treat") ||
    q.includes("plan") ||
    q.includes("suggest") ||
    (extractedBudget !== undefined && extractedHeadcount !== undefined)
  ) {
    const headcount = Math.max(2, Math.min(16, extractedHeadcount ?? 8));
    const totalBudget = Math.max(600, Math.min(7000, extractedBudget ?? 2400));
    const vegOnly = q.includes("veg") && !q.includes("non-veg") && !q.includes("non veg");
    const replyText = `I checked saved locations around ${activeBhopalArea} and optimized meals for ${headcount} friends within ₹${totalBudget}. Sagar Gaire and Chai Sutta Bar easily keep everyone full under budget — want to lock a table?`;
    return {
      replyText,
      spokenText: `I checked restaurants around ${activeBhopalArea} and found great combos for ${headcount} friends under ${totalBudget} rupees. Sagar Gaire and Chai Sutta Bar fit easily with extra savings left. Should we lock one on Squad Lock-In?`,
      workflowStep: "1. get_saved_locations -> 2. search_menu -> 3. Budget Combos Ready",
      switchTab: "party-planner",
      server: "swiggy-food",
      toolName: "food_optimize_party_budget",
      payload: {
        headcount,
        total_budget: totalBudget,
        veg_only: vegOnly,
        origin_area: activeBhopalArea,
      },
      partyParams: { headcount, totalBudget, vegOnly },
    };
  }

  // 6. Squad Lock-In / Dineout Booking
  if (
    q.includes("lock") ||
    q.includes("squad") ||
    q.includes("book") ||
    q.includes("table") ||
    q.includes("dineout") ||
    matchedRestaurant
  ) {
    const rest =
      matchedRestaurant ||
      restaurants.find((r) => r.id === "ten-downing-street") ||
      restaurants[0];
    const seats = Math.max(2, Math.min(16, extractedHeadcount ?? 6));
    const slotMatch = q.match(/(6:30|7:30|8:00|8:30|9:00|9:15|9:30|6|7|8|9)\s*(?:pm)?/i);
    const slot = slotMatch
      ? slotMatch[1].includes(":")
        ? `${slotMatch[1]} PM`
        : `${slotMatch[1]}:00 PM`
      : rest.slots[1]?.time || rest.slots[0]?.time || "8:00 PM";

    const replyText = `Found open Dineout slots at ${rest.name} in ${rest.area} for ${seats} friends at ${slot}. Each friend only locks ₹99 on UPI, which deducts 100% from your final bill.`;
    return {
      replyText,
      spokenText: `Ooh great pick! I checked Dineout slots at ${rest.name} for ${seats} friends at ${slot}. Everyone only puts ninety-nine rupees on UPI to confirm the table, and it all comes straight off your bill.`,
      workflowStep: "1. get_saved_locations -> 2. get_available_slots -> 3. Squad Escrow Ready",
      switchTab: "squad-lockin",
      server: "swiggy-dineout",
      toolName: "get_available_slots",
      payload: {
        restaurant_id: rest.id,
        address: rest.fullAddress,
        seats,
        slot_time: slot,
        token_per_person_inr: 99,
      },
      lockInRestaurantId: rest.id,
      lockInSeats: seats,
      lockInSlot: slot,
    };
  }

  return {
    replyText: `Hey! Near ${activeBhopalArea}, I can find restaurants, check Instamart groceries, manage your cart, plan a group budget treat, or lock a Dineout table. What are you craving tonight?`,
    spokenText: `Hey! Near ${activeBhopalArea}, I can find restaurants, check Instamart groceries, edit your cart, plan a group treat, or lock a table for your squad. What are you in the mood for tonight?`,
    workflowStep: "Ready · Waiting for food, Instamart, budget, or Dineout request",
    server: "swiggy-dineout",
    toolName: "get_saved_locations",
    payload: { active_area: activeBhopalArea, city: "Bhopal" },
  };
}
