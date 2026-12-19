import { BHOPAL_ANCHORS } from "./iiit-bhopal-data";
import { generatePartyPlans } from "./party-planner";
import {
  addReviewInSqlite,
  appendMcpLogToSqlite,
  createOrderInSqlite,
  getActiveSquadFromSqlite,
  getMessPollFromSqlite,
  incrementMessSkipVoteInSqlite,
  queryRestaurantsFromSqlite,
  saveSquadToSqlite,
} from "./sqlite-db";
import { McpToolTrace, SquadSession, StudentReview } from "./types";

export interface SquadMcpToolDef {
  name: string;
  server: McpToolTrace["server"];
  description: string;
  inputSchema: Record<string, unknown>;
}

const INSTAMART_BHOPAL_CATALOG = [
  {
    id: "im-coke-pack",
    name: "Coca-Cola Zero / Classic Party Pack (2.25L x 2)",
    brand: "Coca-Cola",
    size: "4.5 L",
    price: 190,
    category: "Beverages",
  },
  {
    id: "im-amul-milk",
    name: "Amul Taaza Toned Milk",
    brand: "Amul",
    size: "1 L",
    price: 56,
    category: "Dairy",
  },
  {
    id: "im-maggi-8",
    name: "Maggi 2-Minute Masala Noodles Hostel Pack",
    brand: "Nestle",
    size: "560 g (8-pack)",
    price: 112,
    category: "Instant Food",
  },
  {
    id: "im-lays-party",
    name: "Lay's India's Magic Masala & Doritos Combo",
    brand: "PepsiCo",
    size: "3 Packs",
    price: 135,
    category: "Snacks",
  },
  {
    id: "im-bread-eggs",
    name: "Harvest Gold Bread + Farm Fresh Eggs (12 pcs)",
    brand: "Harvest / FarmFresh",
    size: "Combo",
    price: 148,
    category: "Hostel Breakfast",
  },
  {
    id: "im-party-plates",
    name: "Biodegradable Party Plates, Cups & Napkins Set (25)",
    brand: "EcoParty",
    size: "25 Guests",
    price: 165,
    category: "Party Essentials",
  },
];

export const SQUAD_MCP_TOOLS: SquadMcpToolDef[] = [
  {
    name: "get_saved_locations",
    server: "swiggy-dineout",
    description: "Resolve saved Bhopal GPS anchor coordinates (DB City Mall, 10 No. Market, MANIT/IIIT, New Market, Kolar, Bhauri).",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Optional Bhopal area filter" },
      },
    },
  },
  {
    name: "search_restaurants_dineout",
    server: "swiggy-dineout",
    description: "Search Bhopal Dineout partner restaurants by cuisine, name, zone, or distance from coordinates.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Cuisine, dish, or cafe name" },
        zone: { type: "string", description: "Bhopal zone filter" },
        lat: { type: "number", description: "Origin latitude" },
        lng: { type: "number", description: "Origin longitude" },
        limit: { type: "number", description: "Max results (default 6)" },
      },
    },
  },
  {
    name: "get_restaurant_details",
    server: "swiggy-dineout",
    description: "Fetch full menu, portion-truth scores, and verified campus reviews for a restaurant.",
    inputSchema: {
      type: "object",
      properties: {
        restaurant_id: { type: "string", description: "Restaurant ID or name" },
      },
      required: ["restaurant_id"],
    },
  },
  {
    name: "get_available_slots",
    server: "swiggy-dineout",
    description: "Check live Dineout booking slots and Squad Lock-In ₹99 UPI seat availability.",
    inputSchema: {
      type: "object",
      properties: {
        restaurant_id: { type: "string", description: "Restaurant ID or name" },
        seats: { type: "number", description: "Party size" },
      },
      required: ["restaurant_id"],
    },
  },
  {
    name: "book_table",
    server: "swiggy-dineout",
    description: "Start or confirm a Squad Lock-In UPI escrow table session at a Bhopal Dineout restaurant.",
    inputSchema: {
      type: "object",
      properties: {
        restaurant_id: { type: "string" },
        slot_time: { type: "string" },
        seats: { type: "number" },
        token_per_person: { type: "number" },
      },
      required: ["restaurant_id"],
    },
  },
  {
    name: "squad_get_session",
    server: "squad-protocol",
    description: "Get the active Squad Lock-In UPI escrow session, member lock statuses, and pooled total.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "squad_verify_upi_lock",
    server: "squad-protocol",
    description: "Verify the next pending friend's ₹99 UPI token lock and auto-confirm the Dineout table if all seats lock.",
    inputSchema: {
      type: "object",
      properties: {
        lock_all: { type: "boolean", description: "Lock all remaining seats at once" },
      },
    },
  },
  {
    name: "squad_dropout_swap",
    server: "squad-protocol",
    description: "Handle a squad member opt-out by swapping in a waitlist peer seamlessly with zero restaurant seat loss.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "dineout_settle_squad_bill",
    server: "swiggy-dineout",
    description: "Deduct 100% of pooled Squad UPI funds from the gross restaurant bill and mark Dineout Pay settled.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "food_optimize_party_budget",
    server: "swiggy-food",
    description: "Optimize group meal combos across Bhopal cafes to cover headcount within a fixed rupee budget.",
    inputSchema: {
      type: "object",
      properties: {
        headcount: { type: "number", description: "Number of friends (2-20)" },
        total_budget: { type: "number", description: "Total party budget in INR" },
        veg_only: { type: "boolean", description: "Restrict to pure veg items" },
      },
      required: ["headcount", "total_budget"],
    },
  },
  {
    name: "campus_mess_signal_deals",
    server: "squad-protocol",
    description: "Read or increment live hostel mess-skip demand and return unlocked Tue-Thu flash cafe deals.",
    inputSchema: {
      type: "object",
      properties: {
        vote_skip: { type: "boolean", description: "Record an additional mess-skip vote" },
      },
    },
  },
  {
    name: "dineout_submit_portion_review",
    server: "swiggy-dineout",
    description: "Publish a verified portion-truth review with real serving size and actual per-head spend.",
    inputSchema: {
      type: "object",
      properties: {
        restaurant_id: { type: "string" },
        author: { type: "string" },
        ordered_item: { type: "string" },
        portion_truth: { type: "string" },
        actual_cost_per_head: { type: "number" },
        rating: { type: "number" },
        comment: { type: "string" },
      },
      required: ["restaurant_id", "portion_truth", "comment"],
    },
  },
  {
    name: "food_update_cart",
    server: "swiggy-food",
    description: "Look up menu items and stage a food cart addition with portion serving details.",
    inputSchema: {
      type: "object",
      properties: {
        restaurant_id: { type: "string" },
        item_query: { type: "string" },
        quantity: { type: "number" },
      },
    },
  },
  {
    name: "food_place_order",
    server: "swiggy-food",
    description: "Persist and confirm a food order into SQLite for the active Bhopal address.",
    inputSchema: {
      type: "object",
      properties: {
        items: {
          type: "array",
          items: { type: "object" },
        },
        delivery_address: { type: "string" },
      },
    },
  },
  {
    name: "search_products",
    server: "swiggy-instamart",
    description: "Search Bhopal Instamart quick-commerce snacks, drinks, milk, Maggi, and party supplies.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Product or category keyword" },
      },
    },
  },
];

function findRestaurant(restaurants: ReturnType<typeof queryRestaurantsFromSqlite>, queryOrId: string) {
  const q = queryOrId.toLowerCase().trim();
  return (
    restaurants.find((r) => r.id.toLowerCase() === q) ||
    restaurants.find((r) => r.name.toLowerCase().includes(q)) ||
    restaurants[0]
  );
}

export function executeSquadMcpTool(
  toolName: string,
  rawArgs: Record<string, unknown> = {},
  mode: McpToolTrace["mode"] = "demo"
): {
  server: McpToolTrace["server"];
  summary: string;
  data: Record<string, unknown>;
} {
  const start = Date.now();
  const restaurants = queryRestaurantsFromSqlite(
    typeof rawArgs.lat === "number" ? rawArgs.lat : BHOPAL_ANCHORS[0].lat,
    typeof rawArgs.lng === "number" ? rawArgs.lng : BHOPAL_ANCHORS[0].lng
  );

  let server: McpToolTrace["server"] =
    SQUAD_MCP_TOOLS.find((t) => t.name === toolName)?.server || "squad-protocol";
  let summary = "";
  let data: Record<string, unknown> = {};

  switch (toolName) {
    case "get_saved_locations": {
      const q = String(rawArgs.query || "").toLowerCase().trim();
      const anchors = q
        ? BHOPAL_ANCHORS.filter(
            (a) =>
              a.label.toLowerCase().includes(q) ||
              a.fullAddress.toLowerCase().includes(q)
          )
        : BHOPAL_ANCHORS;
      data = { city: "Bhopal", anchors: anchors.length ? anchors : BHOPAL_ANCHORS };
      summary = `Resolved ${(data.anchors as unknown[]).length} saved Bhopal GPS anchors.`;
      break;
    }

    case "search_restaurants":
    case "search_restaurants_dineout": {
      const q = String(rawArgs.query || "").toLowerCase().trim();
      const zone = String(rawArgs.zone || "All");
      const limit = Math.max(1, Math.min(23, Number(rawArgs.limit || 6)));
      const matches = restaurants
        .filter((r) => {
          const zOk = zone === "All" || r.zone === zone;
          const qOk =
            !q ||
            r.name.toLowerCase().includes(q) ||
            r.area.toLowerCase().includes(q) ||
            r.cuisines.some((c) => c.toLowerCase().includes(q)) ||
            r.menu.some((m) => m.name.toLowerCase().includes(q));
          return zOk && qOk;
        })
        .slice(0, limit)
        .map((r) => ({
          id: r.id,
          name: r.name,
          area: r.area,
          zone: r.zone,
          rating: r.rating,
          portionScore: r.portionScore,
          costPerPerson: r.costPerPerson,
          distanceKm: r.distanceKm,
          preBookOffer: r.preBookOffer,
          slots: r.slots,
        }));
      data = { count: matches.length, restaurants: matches };
      summary = `Found ${matches.length} Bhopal Dineout matches${q ? ` for "${q}"` : ""}.`;
      break;
    }

    case "get_restaurant_details":
    case "get_restaurant_menu": {
      const rest = findRestaurant(restaurants, String(rawArgs.restaurant_id || ""));
      data = {
        id: rest.id,
        name: rest.name,
        area: rest.area,
        fullAddress: rest.fullAddress,
        rating: rest.rating,
        portionScore: rest.portionScore,
        costPerPerson: rest.costPerPerson,
        menu: rest.menu,
        reviews: rest.reviews.slice(0, 5),
      };
      summary = `Loaded ${rest.name} (${rest.menu.length} menu items, Portion ${rest.portionScore}/5).`;
      break;
    }

    case "get_available_slots":
    case "dineout_get_slots": {
      const rest = findRestaurant(restaurants, String(rawArgs.restaurant_id || ""));
      const seats = Number(rawArgs.seats || 6);
      data = {
        restaurantId: rest.id,
        restaurantName: rest.name,
        seats,
        tokenPerPersonInr: 99,
        slots: rest.slots,
      };
      summary = `Loaded ${rest.slots.length} Dineout slots for ${rest.name} (${seats} seats).`;
      break;
    }

    case "book_table":
    case "dineout_book_table": {
      const rest = findRestaurant(restaurants, String(rawArgs.restaurant_id || ""));
      const current = getActiveSquadFromSqlite().squad;
      const seats = Math.max(2, Math.min(16, Number(rawArgs.seats || current.targetSeats || 6)));
      const token = Math.max(49, Number(rawArgs.token_per_person || current.tokenPerPerson || 99));
      const slot = String(
        rawArgs.slot_time || rest.slots[1]?.time || rest.slots[0]?.time || "8:00 PM"
      );
      const next: SquadSession = {
        ...current,
        restaurantId: rest.id,
        restaurantName: rest.name,
        slotTime: slot,
        dateLabel: `Tonight · ${slot}`,
        targetSeats: seats,
        tokenPerPerson: token,
        estimatedBill: rest.costPerPerson * seats,
        tableConfirmed: current.members.filter((m) => m.status === "locked" || m.status === "replaced").length >= seats,
      };
      const saved = saveSquadToSqlite(next);
      data = saved;
      summary = `Prepared Squad Lock-In table at ${rest.name} (${slot}, ${seats} seats, ₹${token}/seat).`;
      break;
    }

    case "squad_get_session": {
      data = getActiveSquadFromSqlite();
      const s = data.squad as SquadSession;
      const locked = s.members.filter((m) => m.status === "locked" || m.status === "replaced").length;
      summary = `Squad ${s.code} at ${s.restaurantName}: ${locked}/${s.targetSeats} locked.`;
      break;
    }

    case "squad_verify_upi_lock": {
      const { squad } = getActiveSquadFromSqlite();
      if (rawArgs.lock_all) {
        squad.members = squad.members.map((m) => ({
          ...m,
          status: "locked",
          lockedAmount: squad.tokenPerPerson,
          lockedAt: m.lockedAt || "Just now",
          utrRef: m.utrRef || `UTR${Math.floor(100000000 + Math.random() * 899999999)}`,
        }));
      } else {
        const idx = squad.members.findIndex((m) => m.status === "pending" || m.status === "dropped");
        if (idx !== -1) {
          squad.members[idx] = {
            ...squad.members[idx],
            status: "locked",
            lockedAmount: squad.tokenPerPerson,
            lockedAt: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
            utrRef: `UTR${Math.floor(100000000 + Math.random() * 899999999)}`,
          };
        }
      }
      const lockedCount = squad.members.filter(
        (m) => m.status === "locked" || m.status === "replaced"
      ).length;
      squad.tableConfirmed = lockedCount >= squad.targetSeats;
      if (squad.tableConfirmed && !squad.bookingRef) {
        squad.bookingRef = `SWG-DN-${Math.floor(10000 + Math.random() * 89999)}`;
      }
      const saved = saveSquadToSqlite(squad);
      data = saved;
      summary = `Verified UPI lock (${lockedCount}/${squad.targetSeats} seats locked at ${squad.restaurantName}).`;
      break;
    }

    case "squad_dropout_swap": {
      const { squad } = getActiveSquadFromSqlite();
      const dropIdx = squad.members.findIndex((m) => !m.isHost && m.status === "locked");
      if (dropIdx !== -1) {
        const waitlist = [
          { name: "Waitlist: Siddharth R.", handle: "sid.bpl@okaxis" },
          { name: "Waitlist: Tanvi K.", handle: "tanvi.k@okicici" },
          { name: "Waitlist: Mohit J.", handle: "mohit.j@ybl" },
        ];
        const existingNames = new Set(squad.members.map((m) => m.name));
        const pick = waitlist.find((w) => !existingNames.has(w.name)) || waitlist[0];
        squad.members[dropIdx] = {
          ...squad.members[dropIdx],
          name: pick.name,
          upiHandle: pick.handle,
          status: "replaced",
          lockedAmount: squad.tokenPerPerson,
          lockedAt: "Replaced in 18s",
          utrRef: `UTR${Math.floor(100000000 + Math.random() * 899999999)}`,
        };
      }
      const saved = saveSquadToSqlite(squad);
      data = saved;
      summary = `Swapped dropped member with waitlist peer; zero seat loss.`;
      break;
    }

    case "dineout_settle_squad_bill": {
      const { squad } = getActiveSquadFromSqlite();
      const locked = squad.members.filter((m) => m.status === "locked" || m.status === "replaced");
      const pool = locked.reduce((acc, m) => acc + m.lockedAmount, 0);
      squad.billSettled = true;
      squad.settlementRef = `SWG-PAY-${Math.floor(100000 + Math.random() * 899999)}`;
      const saved = saveSquadToSqlite(squad);
      data = { ...saved, pooledDeductedInr: pool, netPayableInr: Math.max(0, squad.estimatedBill - pool) };
      summary = `Settled ₹${squad.estimatedBill} bill after deducting ₹${pool} Squad Pool.`;
      break;
    }

    case "food_optimize_party_budget": {
      const headcount = Math.max(2, Math.min(20, Number(rawArgs.headcount || 8)));
      const totalBudget = Math.max(500, Number(rawArgs.total_budget || 2400));
      const vegOnly = Boolean(rawArgs.veg_only);
      const plans = generatePartyPlans(restaurants, {
        headcount,
        totalBudget,
        vegOnly,
        vibe: "any",
      });
      data = {
        headcount,
        totalBudget,
        vegOnly,
        totalMatches: plans.length,
        topPlans: plans.slice(0, 5).map((p) => ({
          restaurantId: p.restaurant.id,
          restaurantName: p.restaurant.name,
          totalPrice: p.totalPrice,
          perHeadPrice: p.perHeadPrice,
          totalPortions: p.totalPortions,
          budgetRemaining: p.budgetRemaining,
          fitScore: p.fitScore,
          recommendedSlot: p.recommendedSlot,
          items: p.selectedItems.map((si) => `${si.qty}x ${si.item.name}`),
        })),
      };
      summary = `Optimized ${plans.length} party combos for ${headcount} friends within ₹${totalBudget}.`;
      break;
    }

    case "campus_mess_signal_deals": {
      const poll = rawArgs.vote_skip
        ? incrementMessSkipVoteInSqlite()
        : getMessPollFromSqlite();
      const skipPct = Math.round((poll.skipVotes / Math.max(1, poll.totalVotes)) * 100);
      const deals = restaurants
        .filter((r) => Boolean(r.messSkipDeal))
        .map((r) => ({
          restaurantId: r.id,
          restaurantName: r.name,
          area: r.area,
          deal: r.messSkipDeal,
          unlocked: skipPct >= r.messSkipDeal!.triggerThresholdPct,
        }));
      data = { messPoll: poll, skipPct, deals };
      summary = `Mess-skip rate at ${skipPct}% (${deals.filter((d) => d.unlocked).length} flash deals live).`;
      break;
    }

    case "dineout_submit_portion_review": {
      const rest = findRestaurant(restaurants, String(rawArgs.restaurant_id || ""));
      const review: StudentReview = {
        id: `rev-mcp-${Date.now()}`,
        author: String(rawArgs.author || "Bhopal Student"),
        yearBatch: "Bhopal · Verified via MCP",
        rating: Math.max(1, Math.min(5, Number(rawArgs.rating || 5))),
        portionTruth: String(rawArgs.portion_truth || "Verified generous group portions"),
        actualCostPerHead: Math.max(50, Number(rawArgs.actual_cost_per_head || rest.costPerPerson)),
        comment: String(rawArgs.comment || "Submitted via Squad Lock-In MCP"),
        orderedItem: String(rawArgs.ordered_item || rest.menu[0]?.name || "Group Combo"),
        verifiedOrder: true,
        helpfulCount: 1,
        createdAt: "Just now",
      };
      const updated = addReviewInSqlite(rest.id, review);
      data = { restaurantId: rest.id, review, updatedRating: updated?.rating };
      summary = `Published portion-truth review for ${rest.name} (₹${review.actualCostPerHead}/head).`;
      break;
    }

    case "food_update_cart":
    case "update_food_cart": {
      const rest = findRestaurant(restaurants, String(rawArgs.restaurant_id || ""));
      const itemQuery = String(rawArgs.item_query || rawArgs.item || "").toLowerCase().trim();
      const item =
        (itemQuery
          ? rest.menu.find((m) => m.name.toLowerCase().includes(itemQuery))
          : undefined) || rest.menu[0];
      const qty = Math.max(1, Math.min(10, Number(rawArgs.quantity || rawArgs.qty || 1)));
      data = {
        restaurantId: rest.id,
        restaurantName: rest.name,
        item,
        quantity: qty,
        subtotalInr: item.price * qty,
      };
      summary = `Staged ${qty}x ${item.name} from ${rest.name} (₹${item.price * qty}).`;
      break;
    }

    case "food_place_order":
    case "place_food_order": {
      const items = Array.isArray(rawArgs.items)
        ? (rawArgs.items as Array<{ restaurantName: string; name: string; qty: number; price: number }>)
        : [];
      const address = String(rawArgs.delivery_address || BHOPAL_ANCHORS[0].fullAddress);
      const order = createOrderInSqlite(items, address);
      data = { order };
      summary = `Persisted order ${order.orderId} (₹${order.totalInr}) to SQLite.`;
      break;
    }

    case "search_products":
    case "instamart_search_products": {
      const q = String(rawArgs.query || "").toLowerCase().trim();
      const matches = q
        ? INSTAMART_BHOPAL_CATALOG.filter(
            (p) =>
              p.name.toLowerCase().includes(q) ||
              p.brand.toLowerCase().includes(q) ||
              p.category.toLowerCase().includes(q)
          )
        : INSTAMART_BHOPAL_CATALOG;
      data = {
        city: "Bhopal",
        deliveryEtaMins: 11,
        products: matches.length ? matches : INSTAMART_BHOPAL_CATALOG,
      };
      summary = `Found ${(data.products as unknown[]).length} Instamart quick-commerce items (11 min ETA).`;
      server = "swiggy-instamart";
      break;
    }

    default: {
      data = { toolName, arguments: rawArgs, status: "acknowledged" };
      summary = `Executed ${toolName} on local Squad Lock-In MCP server.`;
    }
  }

  const latencyMs = Math.max(4, Date.now() - start);
  const trace: McpToolTrace = {
    id: `mcp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toLocaleTimeString("en-IN", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
    server,
    endpoint: "/api/mcp/squad",
    toolName,
    mode,
    requestPayload: rawArgs,
    responseSummary: summary,
    responsePreview: JSON.stringify(data, null, 2).slice(0, 1500),
    latencyMs,
    status: "success",
  };

  try {
    appendMcpLogToSqlite(trace);
  } catch {
    // non-fatal logging failure
  }

  return { server, summary, data };
}
