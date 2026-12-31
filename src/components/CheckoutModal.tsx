"use client";

import React, { useState } from "react";
import { Award, CheckCircle2, Lock, MapPin, ShieldCheck, X } from "lucide-react";
import { Order, PaymentMethod } from "@/lib/types";
import { formatBDT, t } from "@/lib/i18n";
import { useStore } from "./StoreProvider";

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  onOrderPlaced: (order: Order) => void;
}

const DHAKA_AREAS = ["Dhanmondi", "Gulshan", "Banani", "Uttara", "Mirpur", "Bashundhara", "Mohammadpur", "Motijheel", "Chattogram", "Sylhet"];
const SLOTS = ["Express (60 min)", "Morning (9 AM – 12 PM)", "Afternoon (12 PM – 5 PM)", "Evening (5 PM – 9 PM)"];

export function CheckoutModal({ open, onClose, onOrderPlaced }: CheckoutModalProps) {
  const {
    lang,
    cart,
    cartSubtotal,
    couponDiscount,
    deliveryFee,
    vatRatePct,
    vatAmount,
    guestPoints,
    settings,
    savedAddresses,
    addSavedAddress,
    guestProfile,
    placeOrder,
  } = useStore();
  // Strictly guest-isolated: initialize only from current session's own guest profile (blank for new guests!)
  const [name, setName] = useState(guestProfile.name || "");
  const [phone, setPhone] = useState(guestProfile.phone || "");
  const [address, setAddress] = useState(guestProfile.address || "");
  const [area, setArea] = useState(guestProfile.area || "Dhanmondi");
  const [slot, setSlot] = useState(SLOTS[0]);
  const [payment, setPayment] = useState<PaymentMethod>("cod");
  const [notes, setNotes] = useState("");
  const [redeemPoints, setRedeemPoints] = useState(false);
  const [saveThisAddress, setSaveThisAddress] = useState(false);
  const [error, setError] = useState("");
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  if (!open) return null;

  const redeemablePts = redeemPoints ? guestPoints : 0;
  const loyaltyDiscount = Math.min(
    Math.round(redeemablePts * settings.pointValueBdt),
    Math.max(0, cartSubtotal - couponDiscount)
  );
  const payableTotal = Math.max(0, cartSubtotal - couponDiscount - loyaltyDiscount + vatAmount + deliveryFee);
  const willEarnPts = Math.floor(Math.max(0, cartSubtotal - couponDiscount) / 100) * settings.pointsPer100;

  const handleClose = () => {
    setPlacedOrder(null);
    setError("");
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !address.trim()) {
      setError(lang === "bn" ? "অনুগ্রহ করে নাম, ফোন ও ঠিকানা পূরণ করুন।" : "Please fill in your name, phone number, and delivery address.");
      return;
    }
    if (cart.length === 0) {
      setError("Your cart is empty.");
      return;
    }
    if (saveThisAddress) {
      addSavedAddress({ label: area, area, address: address.trim() });
    }
    const order = placeOrder({
      customerName: name,
      customerPhone: phone,
      customerAddress: address,
      area,
      deliverySlot: slot,
      paymentMethod: payment,
      notes,
      redeemPoints: redeemablePts,
    });
    setPlacedOrder(order);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]" onClick={handleClose} />
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col animate-pop-in">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h2 className="text-lg font-extrabold text-slate-900">{t("checkout", lang)}</h2>
          </div>
          <button type="button" onClick={handleClose} className="w-8 h-8 rounded-full hover:bg-slate-200 flex items-center justify-center">
            <X className="w-5 h-5" />
          </button>
        </div>

        {placedOrder ? (
          <div className="p-8 text-center space-y-4 overflow-y-auto">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h3 className="text-2xl font-black text-slate-900">
              {lang === "bn" ? "অর্ডার সফল হয়েছে!" : "Order Placed Successfully!"}
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              {lang === "bn"
                ? `আপনার অর্ডার আইডি ${placedOrder.id}। এটি শুধুমাত্র আপনার এই গেস্ট সেশনেই সংরক্ষিত আছে।`
                : `Your Order ID is ${placedOrder.id}. You can track it anytime in your private Guest Order Tracker.`}
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 max-w-sm mx-auto text-left text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Order ID</span>
                <span className="font-black text-[#E31837]">{placedOrder.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Payable</span>
                <span className="font-black text-slate-900">{formatBDT(placedOrder.total)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Delivery Slot</span>
                <span className="font-semibold text-slate-800">{placedOrder.deliverySlot}</span>
              </div>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const o = placedOrder;
                  handleClose();
                  onOrderPlaced(o);
                }}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
              >
                {t("trackOrder", lang)}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm"
              >
                {lang === "bn" ? "শপিং চালিয়ে যান" : "Continue Shopping"}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
            {/* Privacy notice */}
            <div className="flex items-center gap-2.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
              <Lock className="w-4 h-4 shrink-0" />
              <span>{t("guestNotice", lang)}</span>
            </div>

            {error && <p className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">{error}</p>}

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === "bn" ? "আপনার নাম *" : "Full Name *"}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={lang === "bn" ? "আপনার পূর্ণ নাম লিখুন" : "Enter your name"}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === "bn" ? "মোবাইল নম্বর *" : "Mobile Number *"}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  <MapPin className="w-3.5 h-3.5 inline mr-1" />
                  {lang === "bn" ? "এলাকা *" : "Area / City *"}
                </label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {DHAKA_AREAS.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === "bn" ? "ডেলিভারি সময় *" : "Delivery Slot *"}
                </label>
                <select
                  value={slot}
                  onChange={(e) => setSlot(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {SLOTS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              {savedAddresses.length > 0 && (
                <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase text-slate-500 mr-1">Saved:</span>
                  {savedAddresses.map((sa) => (
                    <button
                      key={sa.id}
                      type="button"
                      onClick={() => {
                        setArea(sa.area);
                        setAddress(sa.address);
                      }}
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold border border-slate-300 bg-white hover:border-[#EE1C25] hover:text-[#EE1C25]"
                    >
                      {sa.label}
                    </button>
                  ))}
                </div>
              )}
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === "bn" ? "সম্পূর্ণ ঠিকানা *" : "Delivery Address *"}
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={lang === "bn" ? "বাড়ি, রোড, ফ্ল্যাট নম্বর ও ল্যান্ডমার্ক" : "House, road, flat number & nearby landmark"}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <label className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveThisAddress}
                  onChange={(e) => setSaveThisAddress(e.target.checked)}
                  className="rounded border-slate-300 accent-[#EE1C25]"
                />
                {lang === "bn" ? "এই ঠিকানাটি পরবর্তীর জন্য সেভ করুন" : "Save this address for future orders"}
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                {lang === "bn" ? "পেমেন্ট পদ্ধতি" : "Payment Method"}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[
                  { id: "cod", label: "Cash on Delivery" },
                  { id: "bkash", label: "bKash" },
                  { id: "nagad", label: "Nagad" },
                  { id: "rocket", label: "Rocket" },
                  { id: "card", label: "Card / Visa" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPayment(m.id as PaymentMethod)}
                    className={`py-2.5 px-2 rounded-xl border text-xs font-extrabold transition-all ${
                      payment === m.id
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20"
                        : "border-slate-200 hover:border-slate-300 text-slate-700"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === "bn" ? "বিশেষ নির্দেশনা (ঐচ্ছিক)" : "Delivery Note (Optional)"}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={lang === "bn" ? "যেমন: কলিং বেল বাজাবেন না" : "e.g., Call upon arrival"}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Loyalty points redeem */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-amber-900">
                <Award className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  {guestPoints > 0
                    ? `You have ${guestPoints} pts (worth ৳${Math.round(guestPoints * settings.pointValueBdt)})`
                    : `Earn +${willEarnPts} loyalty pts with this order!`}
                </span>
              </div>
              {guestPoints > 0 && (
                <label className="inline-flex items-center gap-1.5 font-bold text-amber-900 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={redeemPoints}
                    onChange={(e) => setRedeemPoints(e.target.checked)}
                    className="accent-[#EE1C25]"
                  />
                  Redeem
                </label>
              )}
            </div>

            {/* Order Totals */}
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>{t("subtotal", lang)} ({cart.reduce((s, i) => s + i.qty, 0)} items)</span>
                <span className="font-bold text-slate-900">{formatBDT(cartSubtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>{t("discount", lang)}</span>
                  <span className="font-bold">-{formatBDT(couponDiscount)}</span>
                </div>
              )}
              {loyaltyDiscount > 0 && (
                <div className="flex justify-between text-amber-700">
                  <span>Loyalty Points ({redeemablePts} pts)</span>
                  <span className="font-bold">-{formatBDT(loyaltyDiscount)}</span>
                </div>
              )}
              {vatAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>VAT ({vatRatePct}%)</span>
                  <span className="font-bold text-slate-900">{formatBDT(vatAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>{t("deliveryFee", lang)}</span>
                <span className="font-bold">{deliveryFee === 0 ? t("free", lang) : formatBDT(deliveryFee)}</span>
              </div>
              <div className="flex justify-between font-black text-base text-slate-900 pt-2 border-t border-slate-200">
                <span>{t("total", lang)}</span>
                <span className="text-[#E31837]">{formatBDT(payableTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-[#E31837] hover:bg-[#B91C1C] text-white font-extrabold text-sm shadow-lg"
            >
              {t("placeOrder", lang)} • {formatBDT(payableTotal)}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
