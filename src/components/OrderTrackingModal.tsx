"use client";

import React, { useState } from "react";
import { Check, Lock, Package, Search, Truck, X } from "lucide-react";
import { Order, OrderStatus } from "@/lib/types";
import { formatBDT, t } from "@/lib/i18n";
import { useStore } from "./StoreProvider";

interface OrderTrackingModalProps {
  open: boolean;
  onClose: () => void;
  initialOrderId?: string;
}

const STEPS: Array<{ status: OrderStatus; label: string; labelBn: string }> = [
  { status: "pending", label: "Order Placed", labelBn: "অর্ডার প্রাপ্ত" },
  { status: "confirmed", label: "Confirmed", labelBn: "নিশ্চিত" },
  { status: "packed", label: "Packed", labelBn: "প্যাক করা হয়েছে" },
  { status: "out_for_delivery", label: "On the Way", labelBn: "রাইডার পথে" },
  { status: "delivered", label: "Delivered", labelBn: "ডেলিভার্ড" },
];

export function OrderTrackingModal({ open, onClose, initialOrderId }: OrderTrackingModalProps) {
  const { lang, myGuestOrders, guestProfile, resetGuestSession } = useStore();
  const [queryId, setQueryId] = useState(initialOrderId || "");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  if (!open) return null;

  // Strict guest-isolation: ONLY allow viewing orders belonging to the current guest session!
  const matchedOrder =
    selectedOrder ||
    (queryId.trim()
      ? myGuestOrders.find((o) => o.id.toLowerCase() === queryId.trim().toLowerCase()) || null
      : myGuestOrders[0] || null);

  const activeIdx = matchedOrder
    ? matchedOrder.status === "cancelled"
      ? -1
      : STEPS.findIndex((s) => s.status === matchedOrder.status)
    : -1;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-pop-in">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <Truck className="w-5 h-5 text-[#E31837]" />
            <h2 className="text-lg font-extrabold text-slate-900">{t("trackOrder", lang)}</h2>
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full hover:bg-slate-200 flex items-center justify-center">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Guest session badge */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-emerald-900">
            <div className="flex items-center gap-2 font-semibold">
              <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {lang === "bn" ? "আপনার প্রাইভেট সেশন:" : "Private Guest Session:"}{" "}
                <code className="font-bold">{guestProfile.guestId.slice(0, 14)}</code>
              </span>
            </div>
            <button type="button" onClick={resetGuestSession} className="font-bold underline hover:text-emerald-700">
              {lang === "bn" ? "নতুন গেস্ট সেশন" : "New Guest Session"}
            </button>
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryId}
              onChange={(e) => {
                setQueryId(e.target.value);
                setSelectedOrder(null);
              }}
              placeholder={lang === "bn" ? "আপনার অর্ডার আইডি লিখুন (যেমন SWP-...)" : "Search your Order ID (e.g. SWP-...)"}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* My own orders list */}
          {myGuestOrders.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
              <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">
                {lang === "bn" ? "আপনার সেশনে এখনো কোনো অর্ডার নেই" : "No orders in your session yet"}
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {lang === "bn"
                  ? "নিরাপত্তার জন্য অন্য গ্রাহকের অর্ডার এখানে দেখানো হয় না। কার্ট থেকে একটি অর্ডার করলেই তা এখানে লাইভ ট্র্যাক করতে পারবেন!"
                  : "Other customers' orders are strictly hidden for privacy. Place a checkout order to track it live right here!"}
              </p>
            </div>
          ) : (
            <>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">{t("myOrders", lang)}</p>
                <div className="flex flex-wrap gap-2">
                  {myGuestOrders.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setSelectedOrder(o)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                        matchedOrder?.id === o.id
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white border-slate-200 text-slate-700 hover:border-emerald-400"
                      }`}
                    >
                      {o.id} • {formatBDT(o.total)}
                    </button>
                  ))}
                </div>
              </div>

              {matchedOrder && (
                <div className="border border-slate-200 rounded-2xl p-5 space-y-5 bg-slate-50/50">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-lg font-black text-slate-900">{matchedOrder.id}</p>
                      <p className="text-xs text-slate-500">
                        {new Date(matchedOrder.createdAt).toLocaleString()} • {matchedOrder.deliverySlot}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase ${
                        matchedOrder.status === "delivered"
                          ? "bg-emerald-100 text-emerald-800"
                          : matchedOrder.status === "cancelled"
                          ? "bg-red-100 text-red-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {matchedOrder.status.replace(/_/g, " ")}
                    </span>
                  </div>

                  {/* 5-step timeline */}
                  {matchedOrder.status !== "cancelled" && (
                    <div className="grid grid-cols-5 gap-1 pt-2">
                      {STEPS.map((st, idx) => {
                        const done = idx <= activeIdx;
                        return (
                          <div key={st.status} className="flex flex-col items-center text-center relative">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold z-10 border-2 ${
                                done
                                  ? "bg-emerald-600 border-emerald-600 text-white"
                                  : "bg-white border-slate-300 text-slate-400"
                              }`}
                            >
                              {done ? <Check className="w-4 h-4" /> : idx + 1}
                            </div>
                            <span className={`text-[10px] font-bold mt-1.5 leading-tight ${done ? "text-emerald-800" : "text-slate-400"}`}>
                              {lang === "bn" ? st.labelBn : st.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Items */}
                  <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                    {matchedOrder.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center px-3.5 py-2.5 text-sm">
                        <div>
                          <p className="font-bold text-slate-900">{lang === "bn" ? item.nameBn : item.name}</p>
                          <p className="text-xs text-slate-500">
                            {item.variantLabel} × {item.qty}
                          </p>
                        </div>
                        <span className="font-extrabold text-slate-900">{formatBDT(item.lineTotal)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between font-black text-base pt-1">
                    <span>{t("total", lang)}</span>
                    <span className="text-[#E31837]">{formatBDT(matchedOrder.total)}</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
