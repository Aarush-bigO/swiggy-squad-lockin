import fs from "fs";
import path from "path";
import { DatabaseSync } from "node:sqlite";
import {
  IIIT_BHOPAL_CAMPUS,
  INITIAL_SQUAD_SESSION,
  RESTAURANTS,
  haversineKm,
} from "./iiit-bhopal-data";
import {
  McpToolTrace,
  MenuItem,
  Restaurant,
  SquadMember,
  SquadSession,
  StudentReview,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "squad-lockin.db");

let dbInstance: DatabaseSync | null = null;

function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_FILE);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS restaurants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      area TEXT NOT NULL,
      zone TEXT NOT NULL,
      full_address TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      cuisines_json TEXT NOT NULL,
      rating REAL NOT NULL,
      review_count INTEGER NOT NULL,
      avg_cost_for_two INTEGER NOT NULL,
      cost_per_person INTEGER NOT NULL,
      portion_score REAL NOT NULL,
      dineout_partner INTEGER NOT NULL,
      image_path TEXT NOT NULL,
      hero_gradient TEXT NOT NULL,
      pre_book_offer TEXT NOT NULL,
      bank_offer TEXT NOT NULL,
      coupon_line TEXT NOT NULL,
      badge_text TEXT NOT NULL,
      delivery_mins INTEGER NOT NULL,
      slots_json TEXT NOT NULL,
      mess_skip_deal_json TEXT
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL,
      name TEXT NOT NULL,
      price INTEGER NOT NULL,
      veg INTEGER NOT NULL,
      category TEXT NOT NULL,
      serves REAL NOT NULL,
      portion_note TEXT NOT NULL,
      prep_mins INTEGER NOT NULL,
      tags_json TEXT NOT NULL,
      bestseller INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL,
      author TEXT NOT NULL,
      year_batch TEXT NOT NULL,
      rating REAL NOT NULL,
      portion_truth TEXT NOT NULL,
      actual_cost_per_head INTEGER NOT NULL,
      comment TEXT NOT NULL,
      ordered_item TEXT NOT NULL,
      verified_order INTEGER NOT NULL DEFAULT 1,
      helpful_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      created_ts INTEGER NOT NULL,
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS squad_sessions (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      restaurant_id TEXT NOT NULL,
      restaurant_name TEXT NOT NULL,
      slot_time TEXT NOT NULL,
      date_label TEXT NOT NULL,
      target_seats INTEGER NOT NULL,
      token_per_person INTEGER NOT NULL,
      estimated_bill INTEGER NOT NULL,
      table_confirmed INTEGER NOT NULL DEFAULT 0,
      booking_ref TEXT,
      auto_deduct_enabled INTEGER NOT NULL DEFAULT 1,
      bill_settled INTEGER NOT NULL DEFAULT 0,
      settlement_ref TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS squad_members (
      id TEXT NOT NULL,
      session_id TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      name TEXT NOT NULL,
      upi_handle TEXT NOT NULL,
      is_host INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL,
      locked_amount INTEGER NOT NULL DEFAULT 0,
      locked_at TEXT,
      utr_ref TEXT,
      PRIMARY KEY (id, session_id),
      FOREIGN KEY (session_id) REFERENCES squad_sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS mess_polls (
      id TEXT PRIMARY KEY,
      day_label TEXT NOT NULL,
      menu_summary TEXT NOT NULL,
      total_votes INTEGER NOT NULL,
      skip_votes INTEGER NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      order_id TEXT PRIMARY KEY,
      items_json TEXT NOT NULL,
      total_inr INTEGER NOT NULL,
      delivery_address TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mcp_logs (
      id TEXT PRIMARY KEY,
      server TEXT NOT NULL,
      endpoint TEXT NOT NULL DEFAULT '',
      tool_name TEXT NOT NULL,
      mode TEXT NOT NULL DEFAULT 'demo',
      payload_json TEXT NOT NULL,
      summary TEXT NOT NULL,
      response_preview TEXT,
      latency_ms INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'success',
      created_at TEXT NOT NULL,
      created_ts INTEGER NOT NULL DEFAULT 0
    );
  `);

  ensureMcpLogsColumns(db);
  seedIfEmpty(db);
  dbInstance = db;
  return db;
}

function ensureMcpLogsColumns(db: DatabaseSync): void {
  const cols = db.prepare("PRAGMA table_info(mcp_logs)").all() as Array<{ name: string }>;
  const existing = new Set(cols.map((c) => c.name));
  const missing: Array<[string, string]> = [
    ["endpoint", "TEXT NOT NULL DEFAULT ''"],
    ["mode", "TEXT NOT NULL DEFAULT 'demo'"],
    ["response_preview", "TEXT"],
    ["latency_ms", "INTEGER NOT NULL DEFAULT 0"],
    ["status", "TEXT NOT NULL DEFAULT 'success'"],
    ["created_ts", "INTEGER NOT NULL DEFAULT 0"],
  ];
  for (const [col, def] of missing) {
    if (!existing.has(col)) {
      db.exec(`ALTER TABLE mcp_logs ADD COLUMN ${col} ${def};`);
    }
  }
}

function buildExpandedMenu(rest: Restaurant): MenuItem[] {
  const base = [...rest.menu];
  const extras: MenuItem[] = [
    {
      id: `${rest.id}-ext-1`,
      name: `${rest.name.split(" ")[0]} Signature Sharing Platter`,
      price: Math.max(240, Math.round(rest.costPerPerson * 1.45)),
      veg: true,
      category: "Starter",
      serves: 2.5,
      portionNote: "Chef's sharing starter tray · calibrated for 2-3 people",
      prepMins: 15,
      tags: ["Portion Verified", "Starter"],
    },
    {
      id: `${rest.id}-ext-2`,
      name: "Classic Fresh Lime Soda & Mint Mojito Pitchers (Set of 4)",
      price: 320,
      veg: true,
      category: "Beverage",
      serves: 4,
      portionNote: "4 tall chilled glasses for group tables",
      prepMins: 6,
      tags: ["Beverage"],
    },
    {
      id: `${rest.id}-ext-3`,
      name: "Sizzling Brownie / Gulab Jamun Group Dessert Box (4 pcs)",
      price: 260,
      veg: true,
      category: "Dessert",
      serves: 4,
      portionNote: "Warm shareable dessert finish for 4",
      prepMins: 10,
      tags: ["Dessert"],
    },
    {
      id: `${rest.id}-ext-4`,
      name: "4-Friend Quick Evening Combo",
      price: Math.max(580, Math.round(rest.costPerPerson * 3.6)),
      veg: true,
      category: "Combo",
      serves: 4,
      portionNote: "Balanced 4-person combo under ₹" + Math.round(rest.costPerPerson * 0.9) + "/head",
      prepMins: 18,
      tags: ["Value Combo"],
    },
  ];

  const existingIds = new Set(base.map((b) => b.id));
  for (const e of extras) {
    if (!existingIds.has(e.id) && base.length < 6) {
      base.push(e);
    }
  }
  return base;
}

function buildRichReviews(rest: Restaurant, baseTime: number): Array<StudentReview & { createdTs: number }> {
  const initial = rest.reviews.map((r, i) => ({
    ...r,
    createdTs: baseTime - i * 86400000,
  }));

  const templates: Array<Omit<StudentReview, "id" | "orderedItem"> & { createdTs: number }> = [
    {
      author: "Harshita Agrawal",
      yearBatch: "Bhopal · Verified Swiggy Order",
      rating: 5,
      portionTruth: `Ordered for 4 friends — ${Math.round(rest.costPerPerson * 0.92)}/head actual spend`,
      actualCostPerHead: Math.round(rest.costPerPerson * 0.92),
      comment: `Came to ${rest.area} via Squad Lock-In. Locking ₹99 upfront meant nobody flaked and the portion size matched the card exactly.`,
      verifiedOrder: true,
      helpfulCount: 18,
      createdAt: "3 days ago",
      createdTs: baseTime - 3 * 86400000,
    },
    {
      author: "Pranav Deshmukh",
      yearBatch: "MANIT Bhopal · Verified",
      rating: 4,
      portionTruth: `2 main bowls + starters comfortably fed 5 of us`,
      actualCostPerHead: rest.costPerPerson,
      comment: `Way better clarity than star ratings alone. Checking "Serves X" beforehand saved us ~₹500 on our group bill.`,
      verifiedOrder: true,
      helpfulCount: 14,
      createdAt: "5 days ago",
      createdTs: baseTime - 5 * 86400000,
    },
    {
      author: "Simran Kaur",
      yearBatch: "Arera Colony · Regular",
      rating: 5,
      portionTruth: `100% of our pooled Squad UPI deducted smoothly at table`,
      actualCostPerHead: Math.round(rest.costPerPerson * 0.95),
      comment: `Booked the 8:00 PM slot without any waiting line. Staff already knew our table size and pre-locked token.`,
      verifiedOrder: true,
      helpfulCount: 27,
      createdAt: "1 week ago",
      createdTs: baseTime - 7 * 86400000,
    },
    {
      author: "Yashwant Rathore",
      yearBatch: "Bhopal Hostel Squad",
      rating: 4,
      portionTruth: `True value for groups of 4-8 · zero hidden charges`,
      actualCostPerHead: Math.round(rest.costPerPerson * 0.88),
      comment: `Used Voice AI to find this spot in ${rest.zone}. Super fast service and generous portions.`,
      verifiedOrder: true,
      helpfulCount: 11,
      createdAt: "2 weeks ago",
      createdTs: baseTime - 14 * 86400000,
    },
  ];

  const out = [...initial];
  templates.forEach((t, idx) => {
    out.push({
      ...t,
      id: `${rest.id}-seed-rev-${idx + 1}`,
      orderedItem: rest.menu[idx % rest.menu.length]?.name || "Group Combo",
    });
  });
  return out;
}

function seedIfEmpty(db: DatabaseSync): void {
  const row = db.prepare("SELECT COUNT(*) as cnt FROM restaurants").get() as { cnt: number };
  if (row.cnt > 0) return;

  const now = Date.now();
  const insertRest = db.prepare(`
    INSERT INTO restaurants (
      id, name, area, zone, full_address, lat, lng, cuisines_json, rating, review_count,
      avg_cost_for_two, cost_per_person, portion_score, dineout_partner, image_path, hero_gradient,
      pre_book_offer, bank_offer, coupon_line, badge_text, delivery_mins, slots_json, mess_skip_deal_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMenu = db.prepare(`
    INSERT INTO menu_items (
      id, restaurant_id, name, price, veg, category, serves, portion_note, prep_mins, tags_json, bestseller
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertReview = db.prepare(`
    INSERT INTO reviews (
      id, restaurant_id, author, year_batch, rating, portion_truth, actual_cost_per_head,
      comment, ordered_item, verified_order, helpful_count, created_at, created_ts
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  db.exec("BEGIN");
  try {
    for (const r of RESTAURANTS) {
      const richReviews = buildRichReviews(r, now);
      insertRest.run(
        r.id,
        r.name,
        r.area,
        r.zone,
        r.fullAddress,
        r.lat,
        r.lng,
        JSON.stringify(r.cuisines),
        r.rating,
        r.reviewCount,
        r.avgCostForTwo,
        r.costPerPerson,
        r.portionScore,
        r.dineoutPartner ? 1 : 0,
        r.imagePath,
        r.heroGradient,
        r.preBookOffer,
        r.bankOffer,
        r.couponLine,
        r.badgeText,
        r.deliveryMins,
        JSON.stringify(r.slots),
        r.messSkipDeal ? JSON.stringify(r.messSkipDeal) : null
      );

      for (const m of buildExpandedMenu(r)) {
        insertMenu.run(
          m.id,
          r.id,
          m.name,
          m.price,
          m.veg ? 1 : 0,
          m.category,
          m.serves,
          m.portionNote,
          m.prepMins,
          JSON.stringify(m.tags),
          m.bestseller ? 1 : 0
        );
      }

      for (const rev of richReviews) {
        insertReview.run(
          rev.id,
          r.id,
          rev.author,
          rev.yearBatch,
          rev.rating,
          rev.portionTruth,
          rev.actualCostPerHead,
          rev.comment,
          rev.orderedItem,
          rev.verifiedOrder ? 1 : 0,
          rev.helpfulCount,
          rev.createdAt,
          rev.createdTs
        );
      }
    }

    const s = INITIAL_SQUAD_SESSION;
    db.prepare(`
      INSERT INTO squad_sessions (
        id, code, restaurant_id, restaurant_name, slot_time, date_label, target_seats,
        token_per_person, estimated_bill, table_confirmed, booking_ref, auto_deduct_enabled,
        bill_settled, settlement_ref, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      s.id,
      s.code,
      s.restaurantId,
      s.restaurantName,
      s.slotTime,
      s.dateLabel,
      s.targetSeats,
      s.tokenPerPerson,
      s.estimatedBill,
      s.tableConfirmed ? 1 : 0,
      s.bookingRef ?? null,
      s.autoDeductEnabled ? 1 : 0,
      s.billSettled ? 1 : 0,
      s.settlementRef ?? null,
      new Date().toISOString()
    );

    const insertMember = db.prepare(`
      INSERT INTO squad_members (
        id, session_id, sort_order, name, upi_handle, is_host, status, locked_amount, locked_at, utr_ref
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    s.members.forEach((m, idx) => {
      insertMember.run(
        m.id,
        s.id,
        idx,
        m.name,
        m.upiHandle,
        m.isHost ? 1 : 0,
        m.status,
        m.lockedAmount,
        m.lockedAt ?? null,
        m.utrRef ?? null
      );
    });

    db.prepare(`
      INSERT INTO mess_polls (id, day_label, menu_summary, total_votes, skip_votes, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      "active-poll",
      IIIT_BHOPAL_CAMPUS.messPoll.dayLabel,
      IIIT_BHOPAL_CAMPUS.messPoll.menuSummary,
      IIIT_BHOPAL_CAMPUS.messPoll.totalVotes,
      IIIT_BHOPAL_CAMPUS.messPoll.skipVotes,
      new Date().toISOString()
    );

    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

export function queryRestaurantsFromSqlite(anchorLat?: number, anchorLng?: number): Restaurant[] {
  const db = getDb();
  const restRows = db.prepare("SELECT * FROM restaurants").all() as Array<Record<string, unknown>>;
  const menuRows = db.prepare("SELECT * FROM menu_items").all() as Array<Record<string, unknown>>;
  const revRows = db
    .prepare("SELECT * FROM reviews ORDER BY created_ts DESC")
    .all() as Array<Record<string, unknown>>;

  const menuByRest = new Map<string, MenuItem[]>();
  for (const m of menuRows) {
    const rid = String(m.restaurant_id);
    if (!menuByRest.has(rid)) menuByRest.set(rid, []);
    menuByRest.get(rid)!.push({
      id: String(m.id),
      name: String(m.name),
      price: Number(m.price),
      veg: Boolean(m.veg),
      category: m.category as MenuItem["category"],
      serves: Number(m.serves),
      portionNote: String(m.portion_note),
      prepMins: Number(m.prep_mins),
      tags: JSON.parse(String(m.tags_json)),
      bestseller: Boolean(m.bestseller),
    });
  }

  const revByRest = new Map<string, StudentReview[]>();
  for (const rv of revRows) {
    const rid = String(rv.restaurant_id);
    if (!revByRest.has(rid)) revByRest.set(rid, []);
    revByRest.get(rid)!.push({
      id: String(rv.id),
      author: String(rv.author),
      yearBatch: String(rv.year_batch),
      rating: Number(rv.rating),
      portionTruth: String(rv.portion_truth),
      actualCostPerHead: Number(rv.actual_cost_per_head),
      comment: String(rv.comment),
      orderedItem: String(rv.ordered_item),
      verifiedOrder: Boolean(rv.verified_order),
      helpfulCount: Number(rv.helpful_count),
      createdAt: String(rv.created_at),
    });
  }

  return restRows.map((r) => {
    const lat = Number(r.lat);
    const lng = Number(r.lng);
    const dist =
      anchorLat !== undefined && anchorLng !== undefined
        ? haversineKm(anchorLat, anchorLng, lat, lng)
        : 1.5;
    const eta = Math.max(15, Math.min(48, Math.round(14 + dist * 3.1)));

    return {
      id: String(r.id),
      name: String(r.name),
      area: String(r.area),
      zone: r.zone as Restaurant["zone"],
      fullAddress: String(r.full_address),
      lat,
      lng,
      distanceKm: dist,
      cuisines: JSON.parse(String(r.cuisines_json)),
      rating: Number(r.rating),
      reviewCount: Number(r.review_count),
      avgCostForTwo: Number(r.avg_cost_for_two),
      costPerPerson: Number(r.cost_per_person),
      portionScore: Number(r.portion_score),
      dineoutPartner: Boolean(r.dineout_partner),
      imagePath: String(r.image_path),
      heroGradient: String(r.hero_gradient),
      preBookOffer: String(r.pre_book_offer),
      bankOffer: String(r.bank_offer),
      couponLine: String(r.coupon_line),
      badgeText: String(r.badge_text),
      deliveryMins: eta,
      slots: JSON.parse(String(r.slots_json)),
      messSkipDeal: r.mess_skip_deal_json
        ? JSON.parse(String(r.mess_skip_deal_json))
        : undefined,
      menu: menuByRest.get(String(r.id)) || [],
      reviews: revByRest.get(String(r.id)) || [],
    };
  });
}

export function getActiveSquadFromSqlite(): { squad: SquadSession; updatedAt: string } {
  const db = getDb();
  const s = db
    .prepare("SELECT * FROM squad_sessions WHERE id = ?")
    .get(INITIAL_SQUAD_SESSION.id) as Record<string, unknown>;
  const members = db
    .prepare("SELECT * FROM squad_members WHERE session_id = ? ORDER BY sort_order ASC")
    .all(INITIAL_SQUAD_SESSION.id) as Array<Record<string, unknown>>;

  return {
    updatedAt: String(s.updated_at),
    squad: {
      id: String(s.id),
      code: String(s.code),
      restaurantId: String(s.restaurant_id),
      restaurantName: String(s.restaurant_name),
      slotTime: String(s.slot_time),
      dateLabel: String(s.date_label),
      targetSeats: Number(s.target_seats),
      tokenPerPerson: Number(s.token_per_person),
      estimatedBill: Number(s.estimated_bill),
      tableConfirmed: Boolean(s.table_confirmed),
      bookingRef: s.booking_ref ? String(s.booking_ref) : undefined,
      autoDeductEnabled: Boolean(s.auto_deduct_enabled),
      billSettled: Boolean(s.bill_settled),
      settlementRef: s.settlement_ref ? String(s.settlement_ref) : undefined,
      members: members.map((m) => ({
        id: String(m.id),
        name: String(m.name),
        upiHandle: String(m.upi_handle),
        isHost: Boolean(m.is_host),
        status: m.status as SquadMember["status"],
        lockedAmount: Number(m.locked_amount),
        lockedAt: m.locked_at ? String(m.locked_at) : undefined,
        utrRef: m.utr_ref ? String(m.utr_ref) : undefined,
      })),
    },
  };
}

export function saveSquadToSqlite(squad: SquadSession): { squad: SquadSession; updatedAt: string } {
  const db = getDb();
  const updatedAt = new Date().toISOString();
  db.exec("BEGIN");
  try {
    db.prepare(`
      UPDATE squad_sessions
      SET code = ?, restaurant_id = ?, restaurant_name = ?, slot_time = ?, date_label = ?,
          target_seats = ?, token_per_person = ?, estimated_bill = ?, table_confirmed = ?,
          booking_ref = ?, auto_deduct_enabled = ?, bill_settled = ?, settlement_ref = ?, updated_at = ?
      WHERE id = ?
    `).run(
      squad.code,
      squad.restaurantId,
      squad.restaurantName,
      squad.slotTime,
      squad.dateLabel,
      squad.targetSeats,
      squad.tokenPerPerson,
      squad.estimatedBill,
      squad.tableConfirmed ? 1 : 0,
      squad.bookingRef ?? null,
      squad.autoDeductEnabled ? 1 : 0,
      squad.billSettled ? 1 : 0,
      squad.settlementRef ?? null,
      updatedAt,
      INITIAL_SQUAD_SESSION.id
    );

    db.prepare("DELETE FROM squad_members WHERE session_id = ?").run(INITIAL_SQUAD_SESSION.id);
    const ins = db.prepare(`
      INSERT INTO squad_members (
        id, session_id, sort_order, name, upi_handle, is_host, status, locked_amount, locked_at, utr_ref
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    squad.members.forEach((m, idx) => {
      ins.run(
        m.id,
        INITIAL_SQUAD_SESSION.id,
        idx,
        m.name,
        m.upiHandle,
        m.isHost ? 1 : 0,
        m.status,
        m.lockedAmount,
        m.lockedAt ?? null,
        m.utrRef ?? null
      );
    });
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  return getActiveSquadFromSqlite();
}

export function getMessPollFromSqlite() {
  const db = getDb();
  const row = db.prepare("SELECT * FROM mess_polls WHERE id = 'active-poll'").get() as Record<string, unknown>;
  return {
    dayLabel: String(row.day_label),
    menuSummary: String(row.menu_summary),
    totalVotes: Number(row.total_votes),
    skipVotes: Number(row.skip_votes),
    updatedAt: String(row.updated_at),
  };
}

export function incrementMessSkipVoteInSqlite() {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    "UPDATE mess_polls SET total_votes = total_votes + 1, skip_votes = skip_votes + 1, updated_at = ? WHERE id = 'active-poll'"
  ).run(now);
  return getMessPollFromSqlite();
}

export function addReviewInSqlite(restaurantId: string, review: StudentReview): Restaurant | null {
  const db = getDb();
  const exists = db.prepare("SELECT id, rating, review_count FROM restaurants WHERE id = ?").get(restaurantId) as
    | { id: string; rating: number; review_count: number }
    | undefined;
  if (!exists) return null;

  db.prepare(`
    INSERT INTO reviews (
      id, restaurant_id, author, year_batch, rating, portion_truth, actual_cost_per_head,
      comment, ordered_item, verified_order, helpful_count, created_at, created_ts
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    review.id,
    restaurantId,
    review.author,
    review.yearBatch,
    review.rating,
    review.portionTruth,
    review.actualCostPerHead,
    review.comment,
    review.orderedItem,
    review.verifiedOrder ? 1 : 0,
    review.helpfulCount,
    review.createdAt,
    Date.now()
  );

  const nextRating = Number(
    Math.min(5, Math.max(1, (exists.rating * 12 + review.rating) / 13)).toFixed(1)
  );
  db.prepare("UPDATE restaurants SET review_count = review_count + 1, rating = ? WHERE id = ?").run(
    nextRating,
    restaurantId
  );

  return queryRestaurantsFromSqlite().find((r) => r.id === restaurantId) || null;
}

export function resetSquadToDefaultInSqlite(): { squad: SquadSession; updatedAt: string } {
  const initial: SquadSession = JSON.parse(JSON.stringify(INITIAL_SQUAD_SESSION));
  return saveSquadToSqlite(initial);
}

export function appendMcpLogToSqlite(trace: McpToolTrace): void {
  const db = getDb();
  db.prepare(`
    INSERT OR REPLACE INTO mcp_logs (
      id, server, endpoint, tool_name, mode, payload_json, summary,
      response_preview, latency_ms, status, created_at, created_ts
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    trace.id,
    trace.server,
    trace.endpoint,
    trace.toolName,
    trace.mode,
    JSON.stringify(trace.requestPayload ?? {}),
    trace.responseSummary,
    trace.responsePreview ?? null,
    trace.latencyMs,
    trace.status,
    trace.timestamp,
    Date.now()
  );
}

export function getMcpLogsFromSqlite(limit = 30): McpToolTrace[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM mcp_logs ORDER BY created_ts DESC LIMIT ?")
    .all(limit) as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    id: String(row.id),
    timestamp: String(row.created_at),
    server: row.server as McpToolTrace["server"],
    endpoint: String(row.endpoint || ""),
    toolName: String(row.tool_name),
    mode: (row.mode as McpToolTrace["mode"]) || "demo",
    requestPayload: JSON.parse(String(row.payload_json || "{}")),
    responseSummary: String(row.summary),
    responsePreview: row.response_preview ? String(row.response_preview) : undefined,
    latencyMs: Number(row.latency_ms || 0),
    status: (row.status as McpToolTrace["status"]) || "success",
  }));
}

export function getOrdersFromSqlite(limit = 10) {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT ?")
    .all(limit) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    orderId: String(r.order_id),
    items: JSON.parse(String(r.items_json)),
    totalInr: Number(r.total_inr),
    deliveryAddress: String(r.delivery_address),
    createdAt: String(r.created_at),
  }));
}

export function upvoteReviewHelpfulInSqlite(reviewId: string): { reviewId: string; helpfulCount: number } | null {
  const db = getDb();
  const res = db.prepare("UPDATE reviews SET helpful_count = helpful_count + 1 WHERE id = ?").run(reviewId);
  if (res.changes === 0) return null;
  const row = db.prepare("SELECT helpful_count FROM reviews WHERE id = ?").get(reviewId) as { helpful_count: number };
  return { reviewId, helpfulCount: row.helpful_count };
}

export function createOrderInSqlite(
  items: Array<{ restaurantName: string; name: string; qty: number; price: number }>,
  deliveryAddress: string
) {
  const db = getDb();
  const orderId = `SWG-ORD-${Math.floor(100000 + Math.random() * 899999)}`;
  const totalInr = items.reduce((s, i) => s + i.price * i.qty, 0);
  const createdAt = new Date().toISOString();
  db.prepare(
    "INSERT INTO orders (order_id, items_json, total_inr, delivery_address, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run(orderId, JSON.stringify(items), totalInr, deliveryAddress, createdAt);
  return { orderId, items, totalInr, deliveryAddress, createdAt };
}

export function getBackendStats() {
  const db = getDb();
  const r = (db.prepare("SELECT COUNT(*) as c FROM restaurants").get() as { c: number }).c;
  const m = (db.prepare("SELECT COUNT(*) as c FROM menu_items").get() as { c: number }).c;
  const rv = (db.prepare("SELECT COUNT(*) as c FROM reviews").get() as { c: number }).c;
  const o = (db.prepare("SELECT COUNT(*) as c FROM orders").get() as { c: number }).c;
  return {
    engine: "Node v26 SQLite (WAL)",
    dbFile: "data/squad-lockin.db",
    restaurants: r,
    menuItems: m,
    reviews: rv,
    orders: o,
  };
}
