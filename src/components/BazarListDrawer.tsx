"use client";

import React, { useState } from "react";
import {
  Award,
  ClipboardList,
  History,
  MapPin,
  Plus,
  RotateCcw,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { formatBDT } from "@/lib/i18n";
import { resolveProductImage } from "@/lib/imageAssets";
import { useStore } from "./StoreProvider";

interface BazarListDrawerProps {
  open: boolean;
  initialTab?: "lists" | "orders" | "profile";
  onClose: () => void;
  onTrackOrder: (orderId: string) => void;
}

export function BazarListDrawer({ open, initialTab = "lists", onClose, onTrackOrder }: BazarListDrawerProps) {
  const {
    lang,
    db,
    cart,
    savedLists,
    createSavedList,
    deleteSavedList,
    removeItemFromSavedList,
    loadSavedListToCart,
    myGuestOrders,
    reorderOrder,
    guestPoints,
    settings,
    savedAddresses,
    addSavedAddress,
    deleteSavedAddress,
  } = useStore();

  const [tab, setTab] = useState<"lists" | "orders" | "profile">(initialTab);
  const [newListName, setNewListName] = useState("");
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrArea, setAddrArea] = useState("Dhanmondi");
  const [addrText, setAddrText] = useState("");

  if (!open) return null;

  const handleCreateList = (fromCart: boolean) => {
    const label = newListName.trim() || (fromCart ? (lang === "bn" ? "আমার কার্ট তালিকা" : "My Cart List") : (lang === "bn" ? "মাসিক বাজার" : "Monthly Bazar"));
    createSavedList(label, fromCart);
    setNewListName("");
  };

  const handleAddAddr = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrText.trim()) return;
    addSavedAddress({ label: addrLabel.trim() || "Home", area: addrArea, address: addrText.trim() });
    setAddrText("");
  };

  return (
    <div className="fixed inset-0 z-[115] flex justify-end">
      <div className="absolute inset-0 bg-slate-900/55 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="px-5 py-4 bg-[#EE1C25] text-white flex items-center justify-between">
          <div>
            <h2 className="text-base font-black tracking-tight">
              {lang === "bn" ? "আমার বাজার ও প্রোফাইল" : "My Bazar Hub"}
            </h2>
            <p className="text-[11px] text-white/85">
              {lang === "bn" ? `${guestPoints} লয়্যালটি পয়েন্ট উপলব্ধ` : `${guestPoints} Loyalty Points available (৳${Math.round(guestPoints * settings.pointValueBdt)})`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-xs font-extrabold">
          <button
            type="button"
            onClick={() => setTab("lists")}
            className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              tab === "lists" ? "border-[#EE1C25] text-[#EE1C25] bg-white" : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            {lang === "bn" ? "বাজার তালিকা" : "Bazar Lists"}
          </button>
          <button
            type="button"
            onClick={() => setTab("orders")}
            className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              tab === "orders" ? "border-[#EE1C25] text-[#EE1C25] bg-white" : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            {lang === "bn" ? "অর্ডার হিস্ট্রি" : "Order Again"}
          </button>
          <button
            type="button"
            onClick={() => setTab("profile")}
            className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              tab === "profile" ? "border-[#EE1C25] text-[#EE1C25] bg-white" : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            {lang === "bn" ? "পয়েন্ট ও ঠিকানা" : "Rewards"}
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === "lists" && (
            <>
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
                <input
                  type="text"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  placeholder={lang === "bn" ? "তালিকার নাম (যেমন: মাসিক বাজার)" : "List name (e.g., Monthly Bazar)"}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#EE1C25]/30"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleCreateList(false)}
                    className="flex-1 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-1 hover:bg-slate-800"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {lang === "bn" ? "খালি তালিকা" : "New Empty List"}
                  </button>
                  <button
                    type="button"
                    disabled={cart.length === 0}
                    onClick={() => handleCreateList(true)}
                    className="flex-1 py-2 rounded-xl bg-[#EE1C25] disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-1 hover:bg-[#c81018]"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    {lang === "bn" ? "কার্ট সেভ করুন" : `Save Cart (${cart.length})`}
                  </button>
                </div>
              </div>

              {savedLists.length === 0 ? (
                <div className="text-center py-10 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                  <ClipboardList className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-700">
                    {lang === "bn" ? "কোনো বাজার তালিকা নেই" : "No saved Bazar Lists yet"}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {lang === "bn"
                      ? "কার্টের পণ্য বা পছন্দের আইটেম দিয়ে মাসিক বাজার তালিকা তৈরি করে ১ ক্লিকে অর্ডার করুন!"
                      : "Save your monthly grocery items once and reload them to cart in a single click."}
                  </p>
                </div>
              ) : (
                savedLists.map((list) => (
                  <div key={list.id} className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-sm">
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">{list.name}</p>
                        <p className="text-[11px] text-slate-500">{list.items.length} item(s)</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => loadSavedListToCart(list.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1"
                        >
                          <ShoppingCart className="w-3 h-3" /> Add All
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSavedList(list.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {list.items.length > 0 && (
                      <div className="divide-y divide-slate-100">
                        {list.items.map((item) => {
                          const prod = db.products.find((p) => p.id === item.productId);
                          if (!prod) return null;
                          return (
                            <div key={item.productId} className="flex items-center gap-2.5 px-3.5 py-2 text-xs">
                              <img
                                src={resolveProductImage(prod)}
                                alt={prod.name}
                                className="w-9 h-9 rounded-lg object-cover border border-slate-100 shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-slate-800 truncate">{lang === "bn" ? prod.nameBn : prod.name}</p>
                                <p className="text-[11px] text-slate-500">
                                  Qty {item.qty} • {formatBDT(prod.price * item.qty)}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeItemFromSavedList(list.id, item.productId)}
                                className="text-slate-400 hover:text-red-600 p-1"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))
              )}
            </>
          )}

          {tab === "orders" && (
            <>
              {myGuestOrders.length === 0 ? (
                <div className="text-center py-10 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                  <History className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-700">
                    {lang === "bn" ? "কোনো পূর্ববর্তী অর্ডার নেই" : "No past orders yet"}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {lang === "bn"
                      ? "অর্ডার করার পর এখান থেকে এক ক্লিকে আবার অর্ডার করতে পারবেন।"
                      : "Completed orders will appear here for instant 1-click reordering."}
                  </p>
                </div>
              ) : (
                myGuestOrders.map((order) => (
                  <div key={order.id} className="border border-slate-200 rounded-2xl p-4 bg-white space-y-2.5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-black text-slate-900">{order.id}</p>
                        <p className="text-[11px] text-slate-500">
                          {new Date(order.createdAt).toLocaleDateString()} • {order.items.reduce((s, i) => s + i.qty, 0)} items
                        </p>
                      </div>
                      <span className="text-sm font-black text-[#EE1C25]">{formatBDT(order.total)}</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {order.items.slice(0, 3).map((it, idx) => (
                        <span key={idx} className="text-[10px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                          {it.name} ×{it.qty}
                        </span>
                      ))}
                      {order.items.length > 3 && (
                        <span className="text-[10px] font-semibold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md">
                          +{order.items.length - 3} more
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          reorderOrder(order);
                          onClose();
                        }}
                        className="flex-1 py-2 rounded-xl bg-[#EE1C25] hover:bg-[#c81018] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {lang === "bn" ? "আবার অর্ডার করুন" : "Buy Again"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onTrackOrder(order.id);
                        }}
                        className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50"
                      >
                        {lang === "bn" ? "ট্র্যাক" : "Track"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {tab === "profile" && (
            <>
              {/* Loyalty card */}
              <div className="rounded-2xl bg-gradient-to-br from-[#EE1C25] via-[#d9161e] to-[#991b1b] text-white p-5 shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider bg-[#FFD400] text-slate-900 px-2.5 py-0.5 rounded-full">
                    Shwapno Rewards
                  </span>
                  <Award className="w-6 h-6 text-[#FFD400]" />
                </div>
                <p className="mt-4 text-3xl font-black tabular-nums">{guestPoints} pts</p>
                <p className="text-xs text-white/85 mt-0.5">
                  Worth <strong>{formatBDT(Math.round(guestPoints * settings.pointValueBdt))}</strong> at checkout • Earn{" "}
                  {settings.pointsPer100} pts per ৳100 spent
                </p>
              </div>

              {/* Saved addresses */}
              <div className="space-y-3">
                <h3 className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#EE1C25]" />
                  {lang === "bn" ? "সংরক্ষিত ঠিকানা" : "Saved Delivery Addresses"}
                </h3>

                <form onSubmit={handleAddAddr} className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      placeholder="Label (Home / Office)"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={addrArea}
                      onChange={(e) => setAddrArea(e.target.value)}
                      placeholder="Area"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={addrText}
                      onChange={(e) => setAddrText(e.target.value)}
                      placeholder="House, road, flat..."
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <button type="submit" className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold">
                      Save
                    </button>
                  </div>
                </form>

                {savedAddresses.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-4">No saved addresses yet.</p>
                ) : (
                  savedAddresses.map((a) => (
                    <div key={a.id} className="flex items-start justify-between gap-2 p-3 rounded-xl border border-slate-200 bg-white">
                      <div>
                        <span className="text-[10px] font-black uppercase bg-red-50 text-[#EE1C25] px-2 py-0.5 rounded">
                          {a.label} • {a.area}
                        </span>
                        <p className="text-xs text-slate-700 font-medium mt-1">{a.address}</p>
                      </div>
                      <button type="button" onClick={() => deleteSavedAddress(a.id)} className="text-slate-400 hover:text-red-600 p-1">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
