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
}

/**
 * Formats prices & punctuation into natural human speech (zero ₹/symbols read out aloud)
 * following DeepBhupatkar/swiggy-voice-ai-agent-videosdk-mcp instructions.py rules.
 */
export function toNaturalSpeechText(raw: string): string {
  return raw
    .replace(/₹\s?(\d+),(\d+)/g, (_, a, b) => `${a}${b} rupees`)
    .replace(/₹\s?(\d+)/g, (_, n) => `${n} rupees`)
    .replace(/&/g, " and ")
    .replace(/->|→|·|\*/g, ", ")
    .replace(/\bPM\b/g, " P M ")
    .replace(/\s+/g, " ")
    .trim();
}

export function routeVoiceCommand(
  rawTranscript: string,
  restaurants: Restaurant[],
  activeBhopalArea = "DB City Mall, MP Nagar"
): VoiceIntentResult {
  const q = rawTranscript.toLowerCase().trim();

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

  const peopleMatch = q.match(
    /(\d{1,2})\s*(?:friends|friend|log|logo|people|ppl|person|seats|seat|bande)/i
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
      (q.includes("10ds") && r.id === "ten-downing-street") ||
      (q.includes("downing") && r.id === "ten-downing-street") ||
      (q.includes("zam") && r.id === "zam-zam-hamidia") ||
      (q.includes("mango") && r.id === "under-the-mango-tree") ||
      (q.includes("chai") && r.id === "chai-sutta-bar-mp")
    );
  });

  // 1. Mess-skip weekday deals
  if (
    q.includes("mess") ||
    q.includes("lauki") ||
    q.includes("weekday") ||
    q.includes("deal") ||
    q.includes("flash")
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

  // 2. Cart & Food ordering
  if (
    q.includes("add") ||
    q.includes("cart") ||
    q.includes("paneer") ||
    q.includes("pizza") ||
    q.includes("sandwich") ||
    q.includes("biryani") ||
    q.includes("coffee") ||
    q.includes("momos")
  ) {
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
        quantity: qty,
        address_label: activeBhopalArea,
      },
      addToCartItem: { restaurantId: targetRest.id, itemId: targetItem.id, qty },
    };
  }

  // 3. Portion truth & Reviews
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

  // 4. Budget + Headcount Party Planner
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

  // 5. Squad Lock-In / Dineout Booking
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
    const seats = extractedHeadcount ?? 6;
    const slotMatch = q.match(/(7:30|8:00|8:30|9:00|9:15|9:30|7|8|9)\s*(?:pm)?/i);
    const slot = slotMatch
      ? slotMatch[1].includes(":")
        ? `${slotMatch[1]} PM`
        : `${slotMatch[1]}:00 PM`
      : "8:00 PM";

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
    replyText: `Hey! Near ${activeBhopalArea}, I can find restaurants, manage your cart, plan a group budget treat, or lock a Dineout table. What are you craving tonight?`,
    spokenText: `Hey! Near ${activeBhopalArea}, I can find restaurants, edit your cart, plan a group treat, or lock a table for your squad. What are you in the mood for tonight?`,
    workflowStep: "Ready · Waiting for food, budget, or Dineout request",
    server: "swiggy-dineout",
    toolName: "get_saved_locations",
    payload: { active_area: activeBhopalArea, city: "Bhopal" },
  };
}
