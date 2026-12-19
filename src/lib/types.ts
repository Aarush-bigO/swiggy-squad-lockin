export type AppTab =
  | "discover"
  | "squad-lockin"
  | "party-planner"
  | "mess-skip"
  | "reviews";

export type SwiggyMode = "demo" | "live-mcp";

export interface BhopalAnchor {
  id: string;
  label: string;
  fullAddress: string;
  lat: number;
  lng: number;
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  veg: boolean;
  category: "Starter" | "Main" | "Combo" | "Beverage" | "Dessert";
  serves: number;
  portionNote: string;
  prepMins: number;
  tags: string[];
  bestseller?: boolean;
}

export interface StudentReview {
  id: string;
  author: string;
  yearBatch: string;
  rating: number;
  portionTruth: string;
  actualCostPerHead: number;
  comment: string;
  orderedItem: string;
  verifiedOrder: boolean;
  helpfulCount: number;
  createdAt: string;
}

export interface MessSkipDeal {
  id: string;
  title: string;
  discountText: string;
  minGroupSize: number;
  validDays: string;
  triggerThresholdPct: number;
  flashPricePerHead: number;
  originalPricePerHead: number;
  slotsRemaining: number;
}

export interface DineoutSlot {
  time: string;
  discountLabel: string;
  seatsLeft: number;
}

export type BhopalZone =
  | "MP Nagar & DB Mall"
  | "10 No. & Arera Colony"
  | "New Market & Lakes"
  | "Kolar & Kerwa";

export interface Restaurant {
  id: string;
  name: string;
  area: string;
  zone: BhopalZone;
  fullAddress: string;
  lat: number;
  lng: number;
  distanceKm: number;
  cuisines: string[];
  rating: number;
  reviewCount: number;
  avgCostForTwo: number;
  costPerPerson: number;
  portionScore: number;
  dineoutPartner: boolean;
  imagePath: string;
  heroGradient: string;
  preBookOffer: string;
  bankOffer: string;
  couponLine: string;
  badgeText: string;
  deliveryMins: number;
  slots: DineoutSlot[];
  messSkipDeal?: MessSkipDeal;
  menu: MenuItem[];
  reviews: StudentReview[];
}

export interface CartItem {
  restaurantId: string;
  restaurantName: string;
  item: MenuItem;
  quantity: number;
}

export interface SquadMember {
  id: string;
  name: string;
  upiHandle: string;
  isHost?: boolean;
  status: "locked" | "pending" | "dropped" | "replaced";
  lockedAmount: number;
  lockedAt?: string;
  utrRef?: string;
}

export interface SquadSession {
  id: string;
  code: string;
  restaurantId: string;
  restaurantName: string;
  slotTime: string;
  dateLabel: string;
  targetSeats: number;
  tokenPerPerson: number;
  estimatedBill: number;
  members: SquadMember[];
  tableConfirmed: boolean;
  bookingRef?: string;
  autoDeductEnabled: boolean;
  billSettled: boolean;
  settlementRef?: string;
}

export interface PartyPlanCombo {
  restaurant: Restaurant;
  selectedItems: Array<{ item: MenuItem; qty: number }>;
  totalPrice: number;
  perHeadPrice: number;
  totalPortions: number;
  budgetRemaining: number;
  fitScore: number;
  recommendedSlot: string;
}

export interface McpToolTrace {
  id: string;
  timestamp: string;
  server: "swiggy-food" | "swiggy-dineout" | "swiggy-instamart" | "squad-protocol";
  endpoint: string;
  toolName: string;
  mode: SwiggyMode;
  requestPayload: Record<string, unknown>;
  responseSummary: string;
  responsePreview?: string;
  latencyMs: number;
  status: "success" | "fallback" | "error";
}

export interface VoiceMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  toolCalled?: string;
  actionTaken?: string;
}
