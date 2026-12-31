"use client";

import React, { useState } from "react";
import { BookmarkPlus, Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from "lucide-react";
import { formatBDT, t } from "@/lib/i18n";
import { getRealImage, resolveProductImage } from "@/lib/imageAssets";
import { useStore } from "./StoreProvider";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  onCheckout: () => void;
}

export function CartDrawer({ open, onClose, onCheckout }: CartDrawerProps) {
  const {
    lang,
    cart,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    deliveryFee,
    cartTotal,
    updateCartQty,
    removeFromCart,
    applyCouponCode,
    removeCoupon,
    addToCart,
    createSavedList,
    freeDeliveryThreshold,
    vatRatePct,
    vatAmount,
    db,
  } = useStore();
  const [couponInput, setCouponInput] = useState("");
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  if (!open) return null;

  const remainingForFree = Math.max(0, freeDeliveryThreshold - cartSubtotal);
  const progressPct = Math.min(100, (cartSubtotal / Math.max(1, freeDeliveryThreshold)) * 100);
  const cartProductIds = new Set(cart.map((i) => i.productId));
  const suggestions = db.products
    .filter((p) => p.isActive && p.stock > 0 && !cartProductIds.has(p.id) && (p.isHotDeal || p.isOffer))
    .slice(0, 4);

  const handleApply = (code?: string) => {
    const val = code ?? couponInput;
    const res = applyCouponCode(val);
    setCouponFeedback(res);
    if (res.ok) setCouponInput("");
  };

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#E31837] text-white flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-slate-900">{t("cart", lang)}</h2>
              <p className="text-xs text-slate-500">
                {cart.reduce((s, i) => s + i.qty, 0)} {lang === "bn" ? "টি পণ্য" : "items in basket"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-600"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free delivery progress bar (shown when cart has items) */}
        {cart.length > 0 && (
          <div className="px-5 py-3 bg-emerald-50 border-b border-emerald-100">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 mb-1.5">
              <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {remainingForFree === 0
                  ? t("freeDeliveryUnlocked", lang)
                  : t("freeDeliveryProgress", lang, { amount: remainingForFree.toLocaleString("en-US") })}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-emerald-200/70 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-8 px-2">
              <div className="w-full max-w-[380px] overflow-hidden flex items-center justify-center mb-1">
                <img
                  src={getRealImage("shwapno-addtocart")}
                  alt="Empty Shwapno cart"
                  className="w-full h-auto object-contain scale-[1.35] my-5"
                />
              </div>
              <p className="text-[15px] font-medium text-slate-800 leading-snug">
                {lang === "bn" ? "আপনার কার্টটি এখন খালি।" : "Looks like Your cart is empty."}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-1 text-[15px] font-medium text-slate-800 hover:text-[#EE1C25] transition-colors"
              >
                {lang === "bn" ? "কেনাকাটা শুরু করুন" : "Start shopping"}
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.key}
                className="flex gap-3 p-3 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-colors"
              >
                <img
                  src={resolveProductImage({ image: item.image, name: item.name })}
                  alt={item.name}
                  className="w-16 h-16 rounded-xl bg-slate-50 object-cover shrink-0 border border-slate-100"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900 line-clamp-1">
                        {lang === "bn" ? item.nameBn : item.name}
                      </p>
                      <p className="text-[11px] text-slate-500">{item.variantLabel}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      className="text-slate-400 hover:text-[#E31837] p-1"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-1 border border-slate-200 rounded-lg p-0.5 bg-slate-50">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.key, item.qty - 1)}
                        className="w-6 h-6 rounded flex items-center justify-center hover:bg-white text-slate-700"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-extrabold">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.key, item.qty + 1)}
                        className="w-6 h-6 rounded flex items-center justify-center hover:bg-white text-slate-700"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-black text-slate-900">{formatBDT(item.price * item.qty)}</p>
                      <p className="text-[10px] text-slate-400">{formatBDT(item.price)} / ea</p>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}

          {/* Frequently Bought Together / Smart Add-ons */}
          {cart.length > 0 && suggestions.length > 0 && (
            <div className="pt-3 border-t border-dashed border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                  {lang === "bn" ? "ভুলে যাননি তো? (দ্রুত যোগ করুন)" : "Frequently Bought Together"}
                </p>
                <button
                  type="button"
                  onClick={() => createSavedList(lang === "bn" ? `বাজার তালিকা (${new Date().toLocaleDateString()})` : `Bazar List ${new Date().toLocaleDateString()}`, true)}
                  className="text-[10px] font-bold text-[#EE1C25] hover:underline flex items-center gap-1"
                >
                  <BookmarkPlus className="w-3 h-3" />
                  {lang === "bn" ? "লিস্ট সেভ" : "Save as List"}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {suggestions.map((sp) => (
                  <div key={sp.id} className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-slate-50/70">
                    <img
                      src={resolveProductImage(sp)}
                      alt={sp.name}
                      className="w-10 h-10 rounded-lg object-cover bg-white shrink-0 border border-slate-100"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-slate-800 truncate">{lang === "bn" ? sp.nameBn : sp.name}</p>
                      <div className="flex items-center justify-between mt-0.5">
                        <span className="text-[11px] font-black text-[#EE1C25]">{formatBDT(sp.price)}</span>
                        <button
                          type="button"
                          onClick={() => addToCart(sp)}
                          className="w-5 h-5 rounded-md bg-[#EE1C25] text-white flex items-center justify-center hover:bg-[#c81018]"
                          aria-label={`Add ${sp.name}`}
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer: coupon + totals */}
        {cart.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50 p-5 space-y-3">
            {/* Coupon input */}
            <div>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder={t("couponPlaceholder", lang)}
                    className="w-full pl-9 pr-3 py-2 text-xs font-bold uppercase rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleApply()}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
                >
                  {t("applyCoupon", lang)}
                </button>
              </div>
              {appliedCoupon ? (
                <div className="mt-2 flex items-center justify-between bg-emerald-100 text-emerald-900 text-xs font-bold px-3 py-1.5 rounded-lg">
                  <span>
                    ✓ {appliedCoupon.code} ({appliedCoupon.type === "percent" ? `${appliedCoupon.value}%` : appliedCoupon.type === "flat" ? `৳${appliedCoupon.value}` : "Free Delivery"})
                  </span>
                  <button type="button" onClick={removeCoupon} className="underline text-emerald-800">
                    Remove
                  </button>
                </div>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {db.coupons
                    .filter((c) => c.isActive)
                    .slice(0, 3)
                    .map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleApply(c.code)}
                        className="text-[10px] font-extrabold px-2 py-1 rounded-md border border-dashed border-amber-500 bg-amber-50 text-amber-800 hover:bg-amber-100"
                      >
                        {c.code}
                      </button>
                    ))}
                </div>
              )}
              {couponFeedback && !appliedCoupon && (
                <p className={`text-[11px] font-semibold mt-1 ${couponFeedback.ok ? "text-emerald-700" : "text-red-600"}`}>
                  {couponFeedback.message}
                </p>
              )}
            </div>

            {/* Summary */}
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>{t("subtotal", lang)}</span>
                <span className="font-bold text-slate-900">{formatBDT(cartSubtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>{t("discount", lang)}</span>
                  <span className="font-bold">-{formatBDT(couponDiscount)}</span>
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
                <span className={`font-bold ${deliveryFee === 0 ? "text-emerald-600" : "text-slate-900"}`}>
                  {deliveryFee === 0 ? t("free", lang) : formatBDT(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-200">
                <span>{t("total", lang)}</span>
                <span className="text-[#E31837]">{formatBDT(cartTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="w-full py-3.5 rounded-xl bg-[#E31837] hover:bg-[#B91C1C] text-white font-extrabold text-sm shadow-lg shadow-red-600/20 transition-all active:scale-[0.99]"
            >
              {t("checkout", lang)} • {formatBDT(cartTotal)}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
