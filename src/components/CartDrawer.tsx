"use client";

import React from "react";
import { X, ShoppingBag, Trash2, Users, CheckCircle2 } from "lucide-react";
import { CartItem } from "@/lib/types";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onRemoveItem: (itemId: string) => void;
  onClearCart: () => void;
  onSendToSquadLockIn: () => void;
  onPlaceFoodMcpOrder: () => void;
  orderPlaced: boolean;
}

export default function CartDrawer({
  isOpen,
  onClose,
  items,
  onRemoveItem,
  onClearCart,
  onSendToSquadLockIn,
  onPlaceFoodMcpOrder,
  orderPlaced,
}: CartDrawerProps) {
  if (!isOpen) return null;

  const subtotal = items.reduce((s, x) => s + x.item.price * x.quantity, 0);
  const gst = Math.round(subtotal * 0.05);
  const total = subtotal + gst;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#FF5200]" />
            <h2 className="font-extrabold text-slate-900">Swiggy Squad Cart</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {orderPlaced ? (
            <div className="rounded-2xl bg-[#0EAF79]/10 border border-[#0EAF79]/30 p-6 text-center space-y-2 mt-6">
              <CheckCircle2 className="w-10 h-10 text-[#0EAF79] mx-auto" />
              <div className="text-base font-extrabold text-slate-900">
                Order Staged via Swiggy Food MCP!
              </div>
              <p className="text-xs text-slate-600">
                Delivery to IIIT Bhopal Hostel Block B · Logged in MCP Inspector.
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-14 space-y-2">
              <div className="text-sm font-bold text-slate-700">Your cart is empty</div>
              <p className="text-xs text-slate-500">
                Add items from Explore or say &ldquo;Add 2 Paneer Tikka to cart&rdquo; in Voice AI.
              </p>
            </div>
          ) : (
            items.map((c) => (
              <div
                key={c.item.id}
                className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-[10px] font-bold text-[#FF5200]">
                    {c.restaurantName}
                  </div>
                  <div className="text-xs font-bold text-slate-900">
                    {c.quantity}× {c.item.name}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    ₹{c.item.price} each · Serves {c.item.serves * c.quantity}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-slate-900">
                    ₹{c.item.price * c.quantity}
                  </span>
                  <button
                    onClick={() => onRemoveItem(c.item.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && !orderPlaced && (
          <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Item Total</span>
                <span>₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST & Packaging (5%)</span>
                <span>₹{gst}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-1 border-t border-slate-200">
                <span>To Pay</span>
                <span>₹{total}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={onSendToSquadLockIn}
                className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Squad Lock-In</span>
              </button>
              <button
                onClick={onPlaceFoodMcpOrder}
                className="py-2.5 px-3 rounded-xl bg-[#FF5200] hover:bg-[#e54900] text-white text-xs font-bold cursor-pointer"
              >
                Place via MCP
              </button>
            </div>
            <button
              onClick={onClearCart}
              className="w-full text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Clear Cart
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
