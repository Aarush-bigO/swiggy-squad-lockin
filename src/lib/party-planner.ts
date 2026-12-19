import { MenuItem, PartyPlanCombo, Restaurant } from "./types";

export interface PartyPlannerInput {
  headcount: number;
  totalBudget: number;
  vegOnly: boolean;
  vibe: "any" | "dinner" | "snacks" | "treat";
}

/**
 * Computes budget-constrained group meal combos across IIIT Bhopal partner cafes.
 * Ensures portions cover headcount while staying <= totalBudget.
 */
export function generatePartyPlans(
  restaurants: Restaurant[],
  input: PartyPlannerInput
): PartyPlanCombo[] {
  const { headcount, totalBudget, vegOnly } = input;
  const results: PartyPlanCombo[] = [];

  for (const restaurant of restaurants) {
    const eligibleMenu = restaurant.menu.filter((m) => (vegOnly ? m.veg : true));
    if (eligibleMenu.length === 0) continue;

    // Sort items by cost per serving ascending for value optimization
    const rankedItems = [...eligibleMenu].sort(
      (a, b) => a.price / Math.max(1, a.serves) - b.price / Math.max(1, b.serves)
    );

    const selected: Array<{ item: MenuItem; qty: number }> = [];
    let currentPrice = 0;
    let currentPortions = 0;

    // First look for a group combo that fits budget closely
    const bestCombo = eligibleMenu
      .filter((m) => m.category === "Combo" && m.price <= totalBudget)
      .sort((a, b) => Math.abs(b.serves - headcount) - Math.abs(a.serves - headcount))[0];

    if (bestCombo) {
      const qty = Math.max(
        1,
        Math.min(
          Math.floor(totalBudget / bestCombo.price),
          Math.ceil(headcount / bestCombo.serves)
        )
      );
      if (bestCombo.price * qty <= totalBudget) {
        selected.push({ item: bestCombo, qty });
        currentPrice += bestCombo.price * qty;
        currentPortions += bestCombo.serves * qty;
      }
    }

    // Top up remaining portions or budget with starters / mains / beverages
    for (const item of rankedItems) {
      if (currentPortions >= headcount && currentPrice >= totalBudget * 0.65) break;
      if (selected.some((s) => s.item.id === item.id)) continue;

      const maxAffordableQty = Math.floor((totalBudget - currentPrice) / item.price);
      if (maxAffordableQty <= 0) continue;

      const neededPortions = Math.max(1, headcount - currentPortions);
      const desiredQty = Math.max(1, Math.min(maxAffordableQty, Math.ceil(neededPortions / item.serves)));

      if (currentPrice + item.price * desiredQty <= totalBudget) {
        selected.push({ item, qty: desiredQty });
        currentPrice += item.price * desiredQty;
        currentPortions += item.serves * desiredQty;
      }
    }

    if (selected.length === 0 || currentPrice > totalBudget) continue;

    const perHeadPrice = Math.round(currentPrice / Math.max(1, headcount));
    const portionCoverage = Math.min(1.2, currentPortions / Math.max(1, headcount));
    const budgetUtilization = currentPrice / Math.max(1, totalBudget);
    const fitScore = Math.round(
      Math.min(99, portionCoverage * 55 + budgetUtilization * 30 + restaurant.rating * 3)
    );

    results.push({
      restaurant,
      selectedItems: selected,
      totalPrice: currentPrice,
      perHeadPrice,
      totalPortions: Number(currentPortions.toFixed(1)),
      budgetRemaining: totalBudget - currentPrice,
      fitScore,
      recommendedSlot: restaurant.slots[1]?.time || restaurant.slots[0]?.time || "8:00 PM",
    });
  }

  return results.sort((a, b) => b.fitScore - a.fitScore);
}
