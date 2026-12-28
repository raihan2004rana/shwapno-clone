"use client";

import React, { useEffect, useState } from "react";
import { Check, Heart, Minus, Plus, ShieldCheck, ShoppingCart, Star, Truck, X } from "lucide-react";
import { Product } from "@/lib/types";
import { formatBDT, t } from "@/lib/i18n";
import { resolveProductImage } from "@/lib/imageAssets";
import { useStore } from "./StoreProvider";

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductDetailModal({ product, onClose }: ProductDetailModalProps) {
  const { lang, db, addToCart, toggleWishlist, isWishlisted, submitReview } = useStore();
  const [variantId, setVariantId] = useState<string>("");
  const [qty, setQty] = useState(1);
  const [reviewName, setReviewName] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [showReviewForm, setShowReviewForm] = useState(false);

  useEffect(() => {
    if (product) {
      setVariantId(product.variants[0]?.id || "");
      setQty(1);
      setShowReviewForm(false);
    }
  }, [product]);

  if (!product) return null;

  const activeVariant = product.variants.find((v) => v.id === variantId) || product.variants[0];
  const price = activeVariant ? activeVariant.price : product.price;
  const mrp = activeVariant ? activeVariant.mrp : product.mrp;
  const stock = activeVariant ? activeVariant.stock : product.stock;
  const discountPct = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const wish = isWishlisted(product.id);
  const productReviews = db.reviews.filter((r) => r.productId === product.id && r.status === "approved");

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    submitReview({
      productId: product.id,
      authorName: reviewName || (lang === "bn" ? "সম্মানিত গ্রাহক" : "Verified Guest"),
      rating: reviewRating,
      title: reviewTitle || (lang === "bn" ? "চমৎকার পণ্য" : "Great quality"),
      comment: reviewComment,
    });
    setReviewName("");
    setReviewTitle("");
    setReviewComment("");
    setReviewRating(5);
    setShowReviewForm(false);
  };

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col animate-pop-in">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-slate-100 border border-slate-200 flex items-center justify-center shadow-sm"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="overflow-y-auto p-6 sm:p-8 space-y-8">
          <div className="grid md:grid-cols-2 gap-8 items-start">
            {/* Image box */}
            <div className="relative bg-slate-50 rounded-3xl border border-slate-200 p-6 flex items-center justify-center aspect-square">
              {discountPct > 0 && (
                <span className="absolute top-4 left-4 bg-[#E31837] text-white text-xs font-extrabold px-3 py-1 rounded-full">
                  -{discountPct}% {t("save", lang)}
                </span>
              )}
              <img
                src={resolveProductImage(product)}
                alt={product.name}
                className="w-full h-full object-cover rounded-2xl"
              />
            </div>

            {/* Info */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  {product.brand}
                </span>
                <span className="text-xs text-slate-500 font-semibold">SKU: {activeVariant?.sku || product.sku}</span>
              </div>

              <h2 className="text-2xl font-black text-slate-900 leading-tight">
                {lang === "bn" ? product.nameBn : product.name}
              </h2>

              <div className="flex items-center gap-3 text-sm">
                <span className="flex items-center gap-1 font-bold text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-full">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  {product.rating.toFixed(1)}
                </span>
                <span className="text-slate-500">{product.reviewCount} reviews</span>
                <span className={`font-bold ${stock > 0 ? "text-emerald-600" : "text-red-600"}`}>
                  {stock > 0 ? `${t("inStock", lang)} (${stock})` : t("outOfStock", lang)}
                </span>
              </div>

              <div className="flex items-baseline gap-3 py-2 border-y border-slate-100">
                <span className="text-3xl font-black text-[#E31837]">{formatBDT(price)}</span>
                {mrp > price && (
                  <>
                    <span className="text-lg text-slate-400 line-through font-semibold">{formatBDT(mrp)}</span>
                    <span className="text-xs font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                      {t("save", lang)} {formatBDT(mrp - price)}
                    </span>
                  </>
                )}
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === "bn" ? product.descriptionBn : product.description}
              </p>

              {/* Variants */}
              {product.variants.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    {lang === "bn" ? "প্যাক সাইজ / ভ্যারিয়েন্ট" : "Pack Size / Variant"}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setVariantId(v.id)}
                        className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                          activeVariant?.id === v.id
                            ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20"
                            : "border-slate-200 hover:border-slate-400 text-slate-700"
                        }`}
                      >
                        {lang === "bn" ? v.labelBn : v.label} • {formatBDT(v.price)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Qty & CTA */}
              <div className="flex items-center gap-3 pt-2">
                <div className="flex items-center border border-slate-300 rounded-xl bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 rounded-lg hover:bg-white flex items-center justify-center"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center font-black">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(Math.max(1, stock), q + 1))}
                    className="w-9 h-9 rounded-lg hover:bg-white flex items-center justify-center"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={stock <= 0}
                  onClick={() => {
                    addToCart(product, activeVariant?.id, qty);
                    onClose();
                  }}
                  className="flex-1 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20"
                >
                  <ShoppingCart className="w-4 h-4" />
                  {t("addToCart", lang)} • {formatBDT(price * qty)}
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className={`p-3.5 rounded-xl border transition-all ${
                    wish ? "border-red-200 bg-red-50 text-[#E31837]" : "border-slate-200 text-slate-500 hover:text-[#E31837]"
                  }`}
                  aria-label="Toggle wishlist"
                >
                  <Heart className="w-5 h-5" fill={wish ? "currentColor" : "none"} />
                </button>
              </div>

              {/* Trust badges */}
              <div className="grid grid-cols-2 gap-2 pt-2 text-xs text-slate-600">
                <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2">
                  <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{lang === "bn" ? "ঢাকায় ৬০ মিনিটে ডেলিভারি" : "60-min Express Delivery"}</span>
                </div>
                <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2">
                  <ShieldCheck className="w-4 h-4 text-[#E31837] shrink-0" />
                  <span>{lang === "bn" ? "১০০% আসল ও তাজা নিশ্চয়তা" : "100% Freshness Guarantee"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Specifications */}
          {product.specs.length > 0 && (
            <div>
              <h3 className="text-base font-extrabold text-slate-900 mb-3">{t("specifications", lang)}</h3>
              <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
                {product.specs.map((spec, idx) => (
                  <div key={idx} className="grid grid-cols-2 text-sm px-4 py-2.5 odd:bg-slate-50/70">
                    <span className="font-bold text-slate-600">{lang === "bn" ? spec.keyBn : spec.key}</span>
                    <span className="font-semibold text-slate-900">{lang === "bn" ? spec.valueBn : spec.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reviews */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {t("reviews", lang)} ({productReviews.length})
              </h3>
              <button
                type="button"
                onClick={() => setShowReviewForm((v) => !v)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
              >
                {t("writeReview", lang)}
              </button>
            </div>

            {showReviewForm && (
              <form onSubmit={handleReviewSubmit} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder={lang === "bn" ? "আপনার নাম (ঐচ্ছিক)" : "Your name (optional)"}
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-1"
                      >
                        <Star className={`w-5 h-5 ${star <= reviewRating ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder={lang === "bn" ? "সংক্ষিপ্ত শিরোনাম" : "Review headline"}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                />
                <textarea
                  rows={2}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={lang === "bn" ? "আপনার অভিজ্ঞতা লিখুন..." : "Share your experience with this product..."}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                />
                <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                  {t("submitReview", lang)}
                </button>
              </form>
            )}

            <div className="space-y-3">
              {productReviews.length === 0 ? (
                <p className="text-sm text-slate-500">
                  {lang === "bn" ? "এখনো কোনো রিভিউ নেই। প্রথম রিভিউটি আপনিই লিখুন!" : "No reviews yet. Be the first to review!"}
                </p>
              ) : (
                productReviews.map((rev) => (
                  <div key={rev.id} className="border border-slate-200 rounded-2xl p-4 bg-white">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{rev.authorName}</span>
                        {rev.verifiedPurchase && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 flex items-center gap-0.5">
                            <Check className="w-3 h-3" /> Verified
                          </span>
                        )}
                      </div>
                      <span className="flex items-center gap-0.5 text-amber-500">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        ))}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-800">{rev.title}</p>
                    <p className="text-sm text-slate-600 mt-0.5">{rev.comment}</p>
                    {rev.adminReply && (
                      <div className="mt-2.5 pl-3 border-l-2 border-emerald-500 bg-emerald-50/60 py-1.5 px-3 rounded-r-lg text-xs text-emerald-900">
                        <span className="font-extrabold">Shwapno Care:</span> {rev.adminReply}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
