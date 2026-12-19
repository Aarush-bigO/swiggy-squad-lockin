"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import TopNav from "@/components/TopNav";
import StorefrontView from "@/components/StorefrontView";
import SquadLockInView from "@/components/SquadLockInView";
import PartyPlannerView from "@/components/PartyPlannerView";
import MessSkipView from "@/components/MessSkipView";
import ReviewsView from "@/components/ReviewsView";
import VoiceCopilotDock, { pickBestNaturalVoice } from "@/components/VoiceCopilotDock";
import McpInspectorDrawer from "@/components/McpInspectorDrawer";
import CartDrawer from "@/components/CartDrawer";
import BhopalMapModal from "@/components/BhopalMapModal";
import SwiggyLogo from "@/components/SwiggyLogo";
import {
  BHOPAL_ANCHORS,
  INITIAL_SQUAD_SESSION,
  RESTAURANTS,
  enrichRestaurantsWithDistance,
} from "@/lib/bhopal-helpers";
import { createMcpTrace, executeMcpTool } from "@/lib/swiggy-mcp";
import { routeVoiceCommand, toNaturalSpeechText } from "@/lib/voice-router";
import {
  AppTab,
  BhopalAnchor,
  CartItem,
  McpToolTrace,
  MenuItem,
  PartyPlanCombo,
  Restaurant,
  SquadSession,
  StudentReview,
  SwiggyMode,
  VoiceMessage,
} from "@/lib/types";

const SQUAD_MEMBER_NAMES = [
  "Aarush (You · Host)",
  "Rohan Verma",
  "Ananya Tiwari",
  "Kabir Singhania",
  "Priya Nair",
  "Devansh Kulkarni",
  "Ishaan Gupta",
  "Sneha Patel",
  "Vikram Joshi",
  "Meera Nair",
  "Arjun Saxena",
  "Neha Verma",
  "Siddharth Rao",
  "Tanya Sharma",
  "Naman Tiwari",
  "Zoya Khan",
];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<AppTab>("discover");
  const [mode, setMode] = useState<SwiggyMode>("demo");
  const [activeAnchor, setActiveAnchor] = useState<BhopalAnchor>(BHOPAL_ANCHORS[0]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>(RESTAURANTS);
  const [squad, setSquad] = useState<SquadSession>(INITIAL_SQUAD_SESSION);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);

  const [mapOpen, setMapOpen] = useState(false);
  const [mapTargetRest, setMapTargetRest] = useState<Restaurant | null>(null);

  const [partyParams, setPartyParams] = useState({
    headcount: 8,
    totalBudget: 2400,
    vegOnly: false,
  });

  const [selectedReviewRestId, setSelectedReviewRestId] = useState<string>(
    RESTAURANTS[0].id
  );

  const [mobilePreview, setMobilePreview] = useState(false);
  const [mcpOpen, setMcpOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [workflowStep, setWorkflowStep] = useState("Ready · Voice MCP Agent");
  const [selectedVoiceName, setSelectedVoiceName] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeAudioUrlRef = useRef<string | null>(null);

  const [traces, setTraces] = useState<McpToolTrace[]>([
    {
      id: "mcp-init-1",
      timestamp: "18:10:00",
      server: "swiggy-dineout",
      endpoint: "https://mcp.swiggy.com/dineout",
      toolName: "get_saved_locations",
      mode: "demo",
      requestPayload: { city: "Bhopal", anchor: "DB City Mall · MP Nagar" },
      responseSummary: `Resolved Bhopal GPS grid (23.2330° N, 77.4295° E) · ${RESTAURANTS.length} Dineout cafes loaded.`,
      latencyMs: 92,
      status: "success",
    },
  ]);

  const [voiceMessages, setVoiceMessages] = useState<VoiceMessage[]>([
    {
      id: "vm-init",
      role: "assistant",
      text: "Hey! Main Swiggy Voice MCP Concierge hoon. Bolo: '8 friends ke liye 2400 mein party plan banao' ya 'Sagar Gaire mein 6 log ka table lock karo'.",
      timestamp: "Now",
    },
  ]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const appendTrace = useCallback((trace: McpToolTrace) => {
    setTraces((prev) => {
      if (prev.some((t) => t.id === trace.id)) return prev;
      return [trace, ...prev].slice(0, 30);
    });
  }, []);

  const logMcp = useCallback(
    (
      toolName: string,
      payload: Record<string, unknown>,
      summary: string,
      server: McpToolTrace["server"] = "swiggy-dineout"
    ) => {
      const localTrace = createMcpTrace({
        server,
        toolName,
        mode,
        requestPayload: payload,
        responseSummary: summary,
      });

      executeMcpTool({
        server,
        toolName,
        arguments: payload,
        mode,
      })
        .then((res) => {
          if (res?.trace) {
            appendTrace(res.trace);
          } else {
            appendTrace(localTrace);
          }
        })
        .catch(() => {
          appendTrace(localTrace);
        });
    },
    [mode, appendTrace]
  );

  // Hydrate persisted squad session and SQLite MCP logs once on mount
  useEffect(() => {
    let ignore = false;
    fetch("/api/squad")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore && data?.squad?.restaurantId) {
          setSquad(data.squad);
        }
      })
      .catch(() => {});

    fetch("/api/mcp")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore && Array.isArray(data?.traces) && data.traces.length > 0) {
          setTraces(data.traces);
        }
      })
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, []);

  // Recompute distances when Bhopal anchor changes (without overwriting active Squad state)
  useEffect(() => {
    let ignore = false;
    fetch(`/api/restaurants?lat=${activeAnchor.lat}&lng=${activeAnchor.lng}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore && data?.restaurants?.length) {
          setRestaurants(data.restaurants);
        }
      })
      .catch(() => {
        if (!ignore) {
          setRestaurants((prev) =>
            enrichRestaurantsWithDistance(prev, activeAnchor.lat, activeAnchor.lng)
          );
        }
      });

    return () => {
      ignore = true;
    };
  }, [activeAnchor]);

  const handleToggleMode = () => {
    const next = mode === "demo" ? "live-mcp" : "demo";
    setMode(next);
    showToast(
      next === "live-mcp"
        ? "Switched to Live Swiggy MCP Mode"
        : "Switched to Local Squad MCP Mode"
    );
  };

  const handleStartSquadForRestaurant = (
    rest: Restaurant,
    seats?: number,
    slot?: string,
    estBill?: number
  ) => {
    const targetSeats = Math.max(2, Math.min(16, seats ?? squad.targetSeats));
    const resolvedSlot = slot || rest.slots[1]?.time || rest.slots[0]?.time || "8:00 PM";
    const members = Array.from({ length: targetSeats }).map((_, idx) => ({
      id: `m-${idx + 1}`,
      name: SQUAD_MEMBER_NAMES[idx] || `Squad Friend ${idx + 1}`,
      upiHandle: `student${idx + 1}@okicici`,
      isHost: idx === 0,
      status: idx === 0 ? ("locked" as const) : ("pending" as const),
      lockedAmount: idx === 0 ? squad.tokenPerPerson : 0,
      lockedAt: idx === 0 ? "Just now" : undefined,
      utrRef:
        idx === 0
          ? `UTR${Math.floor(100000000 + Math.random() * 899999999)}`
          : undefined,
    }));

    const nextSquad: SquadSession = {
      ...squad,
      restaurantId: rest.id,
      restaurantName: rest.name,
      slotTime: resolvedSlot,
      dateLabel: `Tonight · ${resolvedSlot}`,
      targetSeats,
      estimatedBill: estBill ?? rest.costPerPerson * targetSeats,
      members,
      tableConfirmed: false,
      bookingRef: undefined,
      billSettled: false,
      settlementRef: undefined,
    };

    setSquad(nextSquad);
    fetch("/api/squad", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ squad: nextSquad }),
    }).catch(() => {});

    setActiveTab("squad-lockin");
    logMcp(
      "dineout_get_slots",
      { restaurant_id: rest.id, seats: targetSeats, address: rest.fullAddress },
      `Loaded Squad Lock-In configurator for ${rest.name}`
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLockPlanToSquad = (plan: PartyPlanCombo) => {
    handleStartSquadForRestaurant(
      plan.restaurant,
      partyParams.headcount,
      plan.recommendedSlot,
      plan.totalPrice
    );
    showToast(`Loaded ${plan.restaurant.name} (₹${plan.totalPrice}) into Squad Lock-In!`);
  };

  const handleClaimMessDeal = (rest: Restaurant) => {
    const deal = rest.messSkipDeal!;
    handleStartSquadForRestaurant(
      rest,
      Math.max(4, deal.minGroupSize),
      rest.slots[1]?.time || "8:00 PM",
      deal.flashPricePerHead * Math.max(4, deal.minGroupSize)
    );
    showToast(`Mess-Skip Flash Deal applied at ${rest.name}!`);
  };

  const handleAddToCart = (rest: Restaurant, item: MenuItem, qty = 1) => {
    setOrderPlaced(false);
    setLastOrderId(null);
    setCart((prev) => {
      const existing = prev.find((c) => c.item.id === item.id);
      if (existing) {
        return prev.map((c) =>
          c.item.id === item.id ? { ...c, quantity: c.quantity + qty } : c
        );
      }
      return [...prev, { restaurantId: rest.id, restaurantName: rest.name, item, quantity: qty }];
    });
    logMcp(
      "food_update_cart",
      { restaurant_id: rest.id, item_query: item.name, quantity: qty },
      `Added ${qty}x ${item.name} (₹${item.price * qty}) to Squad Cart`,
      "swiggy-food"
    );
    showToast(`Added ${qty}× ${item.name} to Cart`);
  };

  const handleUpdateCartQuantity = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.item.id === itemId ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const handleAddReview = (restaurantId: string, review: StudentReview) => {
    setRestaurants((prev) =>
      prev.map((r) =>
        r.id === restaurantId
          ? {
              ...r,
              reviewCount: r.reviewCount + 1,
              rating: Number(Math.min(5, Math.max(1, (r.rating * 12 + review.rating) / 13)).toFixed(1)),
              reviews: [review, ...r.reviews],
            }
          : r
      )
    );
    fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurantId, review }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.restaurant) {
          setRestaurants((prev) =>
            prev.map((r) =>
              r.id === restaurantId
                ? { ...data.restaurant, distanceKm: r.distanceKm, deliveryMins: r.deliveryMins }
                : r
            )
          );
        }
      })
      .catch(() => {});
    showToast("Verified student review saved to SQLite!");
  };

  const handleUpvoteHelpful = (restaurantId: string, reviewId: string) => {
    setRestaurants((prev) =>
      prev.map((r) =>
        r.id === restaurantId
          ? {
              ...r,
              reviews: r.reviews.map((rev) =>
                rev.id === reviewId
                  ? { ...rev, helpfulCount: rev.helpfulCount + 1 }
                  : rev
              ),
            }
          : r
      )
    );
    fetch("/api/reviews", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewId }),
    }).catch(() => {});
  };

  const stopCurrentSpeech = useCallback(() => {
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause();
        activeAudioRef.current.src = "";
      } catch {
        // ignore audio stop errors
      }
      activeAudioRef.current = null;
    }
    if (activeAudioUrlRef.current) {
      URL.revokeObjectURL(activeAudioUrlRef.current);
      activeAudioUrlRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore headless errors
      }
    }
    setSpeaking(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCurrentSpeech();
    };
  }, [stopCurrentSpeech]);

  const speakNaturally = useCallback(
    async (rawSpeech: string) => {
      if (!ttsEnabled || typeof window === "undefined") return;
      stopCurrentSpeech();
      const cleanSpeech = toNaturalSpeechText(rawSpeech);
      setSpeaking(true);

      // 1. Check optional studio Neural TTS endpoint (/api/tts -> OpenAI / Cartesia if configured)
      try {
        const ttsRes = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: cleanSpeech }),
        });
        const contentType = ttsRes.headers.get("content-type") || "";
        if (ttsRes.ok && contentType.includes("audio/")) {
          const blob = await ttsRes.blob();
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          activeAudioRef.current = audio;
          activeAudioUrlRef.current = url;
          audio.onended = () => stopCurrentSpeech();
          audio.onerror = () => stopCurrentSpeech();
          await audio.play();
          return;
        }
      } catch {
        stopCurrentSpeech();
      }

      // 2. Tuned Web Speech Neural Voice selection
      if ("speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(cleanSpeech);
          const chosen = pickBestNaturalVoice(
            window.speechSynthesis.getVoices(),
            selectedVoiceName
          );
          if (chosen) {
            utter.voice = chosen;
            utter.lang = chosen.lang || "en-IN";
          } else {
            utter.lang = "en-IN";
          }
          utter.rate = 0.98;
          utter.pitch = 1.02;
          utter.onend = () => setSpeaking(false);
          utter.onerror = () => setSpeaking(false);
          window.speechSynthesis.speak(utter);
          return;
        } catch {
          // Ignore headless TTS errors
        }
      }
      setSpeaking(false);
    },
    [ttsEnabled, selectedVoiceName, stopCurrentSpeech]
  );

  const handleVoiceCommand = async (transcript: string) => {
    const userMsg: VoiceMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: transcript,
      timestamp: "Now",
    };

    setVoiceMessages((prev) => [...prev, userMsg]);
    setVoiceOpen(true);

    let intent = routeVoiceCommand(transcript, restaurants, activeAnchor.label);
    let serverTrace: McpToolTrace | undefined;
    try {
      const apiRes = await fetch("/api/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript, activeArea: activeAnchor.label, mode }),
      });
      if (apiRes.ok) {
        const data = await apiRes.json();
        if (data?.intent) intent = data.intent;
        if (data?.trace) serverTrace = data.trace;
      }
    } catch {
      // Keep local intent if offline
    }

    setWorkflowStep(intent.workflowStep || "MCP Dispatched");
    if (intent.clearCart) {
      setCart([]);
      showToast("Squad Cart cleared");
    }
    if (intent.openCart) {
      setCartOpen(true);
    }
    if (intent.switchTab) setActiveTab(intent.switchTab);
    if (intent.partyParams) {
      setPartyParams((p) => ({
        headcount: intent.partyParams!.headcount,
        totalBudget: intent.partyParams!.totalBudget,
        vegOnly: intent.partyParams!.vegOnly ?? p.vegOnly,
      }));
    }
    if (intent.lockInRestaurantId) {
      const rest = restaurants.find((r) => r.id === intent.lockInRestaurantId);
      if (rest) {
        handleStartSquadForRestaurant(rest, intent.lockInSeats, intent.lockInSlot);
      }
    }
    if (intent.addToCartItem) {
      const rest = restaurants.find((r) => r.id === intent.addToCartItem!.restaurantId);
      const item = rest?.menu.find((m) => m.id === intent.addToCartItem!.itemId);
      if (rest && item) handleAddToCart(rest, item, intent.addToCartItem.qty);
    }
    if (intent.openReviewsForRestaurantId) {
      setSelectedReviewRestId(intent.openReviewsForRestaurantId);
    }

    if (serverTrace) {
      appendTrace(serverTrace);
    } else {
      logMcp(intent.toolName, intent.payload, intent.replyText, intent.server);
    }

    const botMsg: VoiceMessage = {
      id: `a-${Date.now() + 1}`,
      role: "assistant",
      text: intent.replyText,
      timestamp: "Now",
      toolCalled: intent.toolName,
    };

    setVoiceMessages((prev) => [...prev, botMsg]);
    await speakNaturally(intent.spokenText || intent.replyText);
  };

  const totalCartItems = cart.reduce((s, c) => s + c.quantity, 0);

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-white">
      <TopNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        activeAnchor={activeAnchor}
        onOpenMap={() => {
          setMapTargetRest(null);
          setMapOpen(true);
        }}
        mode={mode}
        onToggleMode={handleToggleMode}
        mcpTraceCount={traces.length}
        onOpenMcpDrawer={() => setMcpOpen(true)}
        cartCount={totalCartItems}
        onOpenCart={() => setCartOpen(true)}
        mobilePreview={mobilePreview}
        onToggleMobilePreview={() => setMobilePreview(!mobilePreview)}
        onOpenVoiceDock={() => setVoiceOpen(true)}
      />

      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#02060C] text-white text-xs font-bold shadow-xl">
          {toast}
        </div>
      )}

      <main
        className={`flex-1 w-full min-w-0 overflow-x-clip @container transition-all ${mobilePreview
          ? "max-w-[420px] mx-auto border-x-8 border-y-[14px] border-[#02060C] rounded-[2.5rem] my-6 shadow-2xl bg-[#F5F5F7] overflow-y-auto max-h-[820px]"
          : "bg-[#F5F5F7]"
          }`}
      >
        {activeTab === "discover" ? (
          <StorefrontView
            restaurants={restaurants}
            activeAnchor={activeAnchor}
            onChangeAnchor={(anchor) => {
              setActiveAnchor(anchor);
              logMcp(
                "get_saved_locations",
                { anchor: anchor.label, lat: anchor.lat, lng: anchor.lng },
                `Recalculated distances for ${restaurants.length} Bhopal restaurants from ${anchor.label}`
              );
              showToast(`Location updated: ${anchor.label}`);
            }}
            onNavigateTab={setActiveTab}
            onStartSquadForRestaurant={(r, slot) =>
              handleStartSquadForRestaurant(r, undefined, slot)
            }
            onOpenReviewsForRestaurant={(id) => {
              setSelectedReviewRestId(id);
              setActiveTab("reviews");
            }}
            onAddToCart={(r, item) => handleAddToCart(r, item, 1)}
            onOpenVoice={() => setVoiceOpen(true)}
            onSubmitVoiceQuery={handleVoiceCommand}
            onOpenMapModal={(rest) => {
              setMapTargetRest(rest || null);
              setMapOpen(true);
            }}
          />
        ) : (
          <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-8">
            {activeTab === "squad-lockin" && (
              <SquadLockInView
                restaurants={restaurants}
                squad={squad}
                onSyncSquadFromServer={setSquad}
                onUpdateSquad={(next) => {
                  setSquad(next);
                  fetch("/api/squad", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ squad: next }),
                  }).catch(() => {});
                }}
                onLogMcp={(tool, payload, summary) =>
                  logMcp(tool, payload, summary, "swiggy-dineout")
                }
              />
            )}

            {activeTab === "party-planner" && (
              <PartyPlannerView
                restaurants={restaurants}
                headcount={partyParams.headcount}
                totalBudget={partyParams.totalBudget}
                vegOnly={partyParams.vegOnly}
                onChangeParams={setPartyParams}
                onLockPlanToSquad={handleLockPlanToSquad}
                onLogMcp={(tool, payload, summary) =>
                  logMcp(tool, payload, summary, "swiggy-food")
                }
              />
            )}

            {activeTab === "mess-skip" && (
              <MessSkipView
                restaurants={restaurants}
                onClaimDealToSquad={handleClaimMessDeal}
                onLogMcp={(tool, payload, summary) =>
                  logMcp(tool, payload, summary, "squad-protocol")
                }
              />
            )}

            {activeTab === "reviews" && (
              <ReviewsView
                restaurants={restaurants}
                selectedRestaurantId={selectedReviewRestId}
                onSelectRestaurant={setSelectedReviewRestId}
                onAddReview={handleAddReview}
                onUpvoteHelpful={handleUpvoteHelpful}
                onLogMcp={(tool, payload, summary) =>
                  logMcp(tool, payload, summary, "swiggy-dineout")
                }
              />
            )}
          </div>
        )}
      </main>

      {/* Authentic Swiggy #F0F0F5 Footer */}
      <footer className="bg-[#F5F5F7] border-t border-black/8 py-12 px-4 sm:px-6">
        <div className="max-w-[1140px] mx-auto grid grid-cols-1 md:grid-cols-5 gap-8 text-sm">
          <div className="md:col-span-2 space-y-2.5">
            <SwiggyLogo variant="orange" size="md" />
            <p className="text-xs text-[#02060C]/60 max-w-xs leading-relaxed">
              © 2026 Squad Lock-In · Smart Group Dining Prototype ({restaurants.length} Bhopal Outlets · Google Maps GPS + Swiggy MCP Architecture).
            </p>
          </div>

          <div className="space-y-2">
            <div className="font-bold text-[#02060C]/92">Features</div>
            <ul className="space-y-1.5 text-xs text-[#02060C]/60">
              <li>
                <button onClick={() => setActiveTab("squad-lockin")} className="hover:text-[#FF5200] cursor-pointer">
                  Squad UPI Lock-In
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab("party-planner")} className="hover:text-[#FF5200] cursor-pointer">
                  Budget Party Planner
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab("mess-skip")} className="hover:text-[#FF5200] cursor-pointer">
                  Mess-Skip Weekday Deals
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab("reviews")} className="hover:text-[#FF5200] cursor-pointer">
                  Portion Truth Reviews
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="font-bold text-[#02060C]/92">Backend &amp; MCP APIs</div>
            <ul className="space-y-1.5 text-xs text-[#02060C]/60 font-mono">
              <li>/api/restaurants</li>
              <li>/api/squad</li>
              <li>/api/party-plan</li>
              <li>/api/mess-poll</li>
              <li>/api/reviews</li>
              <li>/api/mcp</li>
              <li>/api/mcp/squad</li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="font-bold text-[#02060C]/92">Bhopal Hubs</div>
            <ul className="space-y-1.5 text-xs text-[#02060C]/60">
              <li>MP Nagar &amp; DB City Mall</li>
              <li>10 No. Market &amp; Arera</li>
              <li>New Market &amp; Upper Lake</li>
              <li>Kolar Rd &amp; Kerwa Dam</li>
            </ul>
          </div>
        </div>
      </footer>

      <VoiceCopilotDock
        isOpen={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        messages={voiceMessages}
        onSubmitCommand={handleVoiceCommand}
        ttsEnabled={ttsEnabled}
        onToggleTts={() => {
          const next = !ttsEnabled;
          setTtsEnabled(next);
          if (!next) stopCurrentSpeech();
        }}
        workflowStep={workflowStep}
        selectedVoiceName={selectedVoiceName}
        onSelectVoiceName={setSelectedVoiceName}
        speaking={speaking}
      />

      <McpInspectorDrawer
        isOpen={mcpOpen}
        onClose={() => setMcpOpen(false)}
        traces={traces}
        mode={mode}
        onToggleMode={handleToggleMode}
        onAppendTrace={appendTrace}
        onReplaceTraces={setTraces}
      />

      <BhopalMapModal
        isOpen={mapOpen}
        onClose={() => setMapOpen(false)}
        restaurants={restaurants}
        initialRestaurant={mapTargetRest}
        anchor={activeAnchor}
        onStartSquad={(rest) => handleStartSquadForRestaurant(rest)}
      />

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={(id) => setCart((prev) => prev.filter((c) => c.item.id !== id))}
        onClearCart={() => setCart([])}
        onSendToSquadLockIn={() => {
          const subtotal = cart.reduce((s, x) => s + x.item.price * x.quantity, 0);
          const firstRest =
            restaurants.find((r) => r.id === cart[0]?.restaurantId) || restaurants[0];
          setCartOpen(false);
          handleStartSquadForRestaurant(firstRest, squad.targetSeats, undefined, subtotal);
        }}
        onPlaceFoodMcpOrder={async () => {
          const orderItems = cart.map((c) => ({
            restaurantName: c.restaurantName,
            name: c.item.name,
            qty: c.quantity,
            price: c.item.price,
          }));
          try {
            const res = await fetch("/api/orders", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                items: orderItems,
                deliveryAddress: activeAnchor.fullAddress,
              }),
            });
            const data = res.ok ? await res.json() : null;
            setLastOrderId(data?.order?.orderId || null);
          } catch {
            setLastOrderId(null);
          }
          setOrderPlaced(true);
          logMcp(
            "food_place_order",
            {
              items: orderItems,
              delivery_address: activeAnchor.fullAddress,
            },
            `Placed group food order via Swiggy Food MCP (${cart.length} line items).`,
            "swiggy-food"
          );
          setCart([]);
        }}
        orderPlaced={orderPlaced}
        lastOrderId={lastOrderId}
      />
    </div>
  );
}
