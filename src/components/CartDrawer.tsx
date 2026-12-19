"use client";

import React, { useEffect } from "react";
import { X, ShoppingBag, Trash2, Users, CheckCircle2, Minus, Plus } from "lucide-react";
import { CartItem } from "@/lib/types";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
  onClearCart: () => void;
  onSendToSquadLockIn: () => void;
  onPlaceFoodMcpOrder: () => void;
  orderPlaced: boolean;
  lastOrderId?: string | null;
}

export default function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onSendToSquadLockIn,
  onPlaceFoodMcpOrder,
  orderPlaced,
  lastOrderId,
}: CartDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subtotal = items.reduce((s, x) => s + x.item.price * x.quantity, 0);
  const gst = Math.round(subtotal * 0.05);
  const total = subtotal + gst;
  const distinctRestaurants = new Set(items.map((i) => i.restaurantId)).size;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Squad Cart"
      className="fixed inset-0 z-50 bg-black/35 backdrop-blur-sm flex justify-end"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-black/8 animate-apple-in"
      >
        <div className="px-5 py-4 border-b border-black/8 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FFEDE3] text-[#FF5200] flex items-center justify-center">
              <ShoppingBag className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="font-extrabold text-sm text-[#02060C]">Squad Cart</h2>
              <p className="text-[11px] text-[#02060C]/55">
                Order directly or convert to ₹99 Squad Lock-In
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Cart"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-[#FFEDE3] text-[#02060C] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAFAFA]">
          {orderPlaced ? (
            <div className="rounded-3xl bg-white border border-[#1BA672]/25 p-6 text-center space-y-2.5 mt-6 shadow-xs">
              <CheckCircle2 className="w-11 h-11 text-[#1BA672] mx-auto" />
              <div className="text-base font-extrabold text-[#02060C]">
                Order Staged via Swiggy Food MCP!
              </div>
              {lastOrderId && (
                <div className="inline-block px-3 py-1 rounded-full bg-[#E6F7F0] text-[#1BA672] text-xs font-mono font-bold">
                  {lastOrderId}
                </div>
              )}
              <p className="text-xs text-[#02060C]/65">
                Synced to your selected Bhopal address &amp; logged in Live Swiggy Connections.
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-16 space-y-2">
              <div className="text-sm font-extrabold text-[#02060C]">Your cart is empty</div>
              <p className="text-xs text-[#02060C]/55 max-w-xs mx-auto">
                Add items from any Bhopal restaurant or say &ldquo;Add 2 Paneer Tikka to cart&rdquo; in Voice AI.
              </p>
            </div>
          ) : (
            <>
              {distinctRestaurants > 1 && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-semibold text-amber-900">
                  Items from {distinctRestaurants} outlets in cart. Squad Lock-In will reserve a table at {items[0].restaurantName}.
                </div>
              )}
              {items.map((c) => (
                <div
                  key={c.item.id}
                  className="p-3.5 rounded-2xl bg-white border border-black/8 flex items-center justify-between gap-2 shadow-2xs"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold text-[#FF5200]">
                      {c.restaurantName}
                    </div>
                    <div className="text-xs font-extrabold text-[#02060C] truncate">
                      {c.item.name}
                    </div>
                    <div className="text-[11px] text-[#02060C]/55">
                      ₹{c.item.price} each · Serves {Number((c.item.serves * c.quantity).toFixed(1))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="flex items-center rounded-lg border border-black/15 bg-[#FAFAFA]">
                      <button
                        onClick={() => onUpdateQuantity(c.item.id, -1)}
                        aria-label={`Decrease ${c.item.name}`}
                        className="p-1 text-[#02060C]/70 hover:text-[#FF5200] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-1.5 text-xs font-extrabold text-[#02060C]">
                        {c.quantity}
                      </span>
                      <button
                        onClick={() => onUpdateQuantity(c.item.id, 1)}
                        aria-label={`Increase ${c.item.name}`}
                        className="p-1 text-[#02060C]/70 hover:text-[#1BA672] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-xs font-extrabold text-[#02060C] min-w-[44px] text-right">
                      ₹{c.item.price * c.quantity}
                    </span>
                    <button
                      onClick={() => onRemoveItem(c.item.id)}
                      aria-label={`Remove ${c.item.name}`}
                      className="p-1.5 rounded-lg text-[#02060C]/45 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {items.length > 0 && !orderPlaced && (
          <div className="p-4 border-t border-black/8 bg-white space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-[#02060C]/65">
                <span>Item Total</span>
                <span className="font-semibold">₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-[#02060C]/65">
                <span>GST &amp; Packaging (5%)</span>
                <span className="font-semibold">₹{gst}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-[#02060C] pt-1.5 border-t border-black/8">
                <span>To Pay</span>
                <span className="text-[#FF5200]">₹{total}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={onSendToSquadLockIn}
                className="py-2.5 px-3 rounded-xl bg-[#FFEDE3] hover:bg-[#ffe1d1] text-[#FF5200] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Squad Lock-In</span>
              </button>
              <button
                onClick={onPlaceFoodMcpOrder}
                className="py-2.5 px-3 rounded-xl bg-[#FF5200] hover:bg-[#e54900] text-white text-xs font-extrabold cursor-pointer active:scale-[0.98]"
              >
                Place via MCP
              </button>
            </div>
            <button
              onClick={onClearCart}
              className="w-full text-[11px] font-bold text-[#02060C]/50 hover:text-[#02060C] cursor-pointer"
            >
              Clear Cart
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
