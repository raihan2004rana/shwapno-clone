"use client";

import React, { useState } from "react";
import { Heart, Plus } from "lucide-react";
import { Product } from "@/lib/types";
import { formatBDT, t } from "@/lib/i18n";
import { resolveProductImage } from "@/lib/imageAssets";
import { useStore } from "./StoreProvider";

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  compact?: boolean;
  badgeLabel?: "Most Picked" | "Top Seller" | "Buy & Save" | "B1G1" | "B2G1" | "B3G1" | "New";
}

export function ProductCard({ product, onSelect, badgeLabel }: ProductCardProps) {
  const { lang, addToCart, toggleWishlist, isWishlisted } = useStore();
  const [selectedVariantId, setSelectedVariantId] = useState(product.variants[0]?.id || "");
  const wish = isWishlisted(product.id);
  const activeVariant = product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const price = activeVariant ? activeVariant.price : product.price;
  const mrp = activeVariant ? activeVariant.mrp : product.mrp;
  const stock = activeVariant ? activeVariant.stock : product.stock;
  const discountAmount = mrp > price ? mrp - price : 0;
  const imgSrc = resolveProductImage(product);

  const computedBadge =
    badgeLabel ?? (product.soldCount >= 500 ? "Top Seller" : product.rating >= 4.7 ? "Most Picked" : undefined);

  const badgeClass =
    computedBadge === "Top Seller"
      ? "bg-[#0D9488] text-white"
      : computedBadge === "Buy & Save"
      ? "bg-[#6D28D9] text-white"
      : computedBadge === "B1G1"
      ? "bg-[#DC2626] text-white"
      : computedBadge === "B2G1"
      ? "bg-[#7C3AED] text-white"
      : computedBadge === "B3G1"
      ? "bg-[#2563EB] text-white"
      : computedBadge === "New"
      ? "bg-[#16A34A] text-white"
      : "bg-[#FFD400] text-slate-900";

  return (
    <div className="group bg-white rounded-md border border-slate-200/90 hover:border-[#EE1C25]/45 hover:shadow-[0_6px_18px_rgba(15,23,42,0.08)] transition-all duration-200 flex flex-col overflow-hidden relative">
      {/* Top-left exact Shwapno sawtooth RED ribbon discount tag */}
      {discountAmount > 0 && (
        <div className="absolute top-0 left-2.5 z-10 bg-[#E60000] text-white font-black leading-[1.05] px-1.5 pt-1 pb-2.5 text-center min-w-[30px] shwapno-off-ribbon">
          <div className="text-[10.5px] tracking-tight">৳{discountAmount}</div>
          <div className="text-[8.5px] tracking-wide font-extrabold">OFF</div>
        </div>
      )}

      {/* Top-right pill badge */}
      {computedBadge && (
        <span
          className={`absolute top-1.5 right-1.5 z-10 text-[9px] font-extrabold px-1.5 py-0.5 rounded-sm leading-none shadow-sm ${badgeClass}`}
        >
          {computedBadge}
        </span>
      )}

      {/* Wishlist heart (subtle on hover or active) */}
      <button
        type="button"
        aria-label="Toggle wishlist"
        onClick={(e) => {
          e.stopPropagation();
          toggleWishlist(product.id);
        }}
        className={`absolute top-7 right-1.5 z-10 w-6 h-6 rounded-full flex items-center justify-center transition-all border ${
          wish
            ? "bg-red-50 border-red-200 text-[#E31837] opacity-100"
            : "bg-white/95 border-slate-200 text-slate-400 hover:text-[#E31837] opacity-0 group-hover:opacity-100 focus:opacity-100"
        }`}
      >
        <Heart className="w-3 h-3" fill={wish ? "currentColor" : "none"} />
      </button>

      {/* Clean Studio Real Product Photo */}
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="w-full h-[138px] bg-white p-2.5 flex items-center justify-center overflow-hidden"
      >
        <img
          src={imgSrc}
          alt={product.name}
          className="w-full h-full object-contain rounded-sm group-hover:scale-105 transition-transform duration-300"
        />
      </button>

      {/* Body — crisp airy centered typography matching Screenshot 2 */}
      <div className="px-2.5 pb-3 pt-0.5 flex flex-col flex-1 text-center">
        <p className="text-[9px] font-medium text-slate-400 mb-0.5">
          {lang === "bn" ? "ডেলিভারি ১-২ ঘণ্টা" : "Delivery 1-2 hours"}
        </p>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="text-[11px] font-semibold text-slate-800 hover:text-[#E31837] line-clamp-2 min-h-[2rem] leading-[1.35] transition-colors"
        >
          {lang === "bn" ? product.nameBn : product.name}
        </button>

        {/* Price row: struck MRP + red bold price + "Per Piece" / unit */}
        <div className="mt-1.5 flex items-baseline justify-center gap-1 flex-wrap">
          {mrp > price && (
            <span className="text-[10px] text-slate-400 line-through">{formatBDT(mrp)}</span>
          )}
          <span className="text-[13px] font-black text-[#E31837]">{formatBDT(price)}</span>
          <span className="text-[9px] text-slate-500">
            {lang === "bn" ? activeVariant?.labelBn || product.unitBn : `Per ${activeVariant?.label || product.unit}`}
          </span>
        </div>

        {/* Low stock urgency pill */}
        {stock > 0 && stock <= 8 && (
          <p className="mt-1 text-[9.5px] font-extrabold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5 self-center">
            {lang === "bn" ? `মাত্র ${stock}টি বাকি!` : `Only ${stock} left!`}
          </p>
        )}

        {/* Optional compact variant selector pill (matches Screenshot 2 Dal / Chili cards) */}
        <div className="mt-1.5 min-h-[22px] flex items-center justify-center">
          {product.variants.length > 1 && (
            <select
              aria-label={`Select variant for ${product.name}`}
              value={activeVariant?.id || ""}
              onChange={(e) => setSelectedVariantId(e.target.value)}
              className="text-[10px] font-semibold text-slate-700 border border-slate-200 rounded px-1.5 py-0.5 bg-white focus:outline-none focus:border-[#E31837] max-w-[115px]"
            >
              {product.variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {lang === "bn" ? v.labelBn : v.label}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Sleek Centered Red Pill "+ Add to Bag" button (matches Screenshot 2) */}
        <div className="mt-auto pt-2 flex justify-center">
          <button
            type="button"
            disabled={stock <= 0}
            onClick={() => addToCart(product, activeVariant?.id, 1)}
            className={`px-4 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-all active:scale-95 ${
              stock <= 0
                ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                : "bg-[#E31837] hover:bg-[#B91C1C] text-white shadow-sm"
            }`}
          >
            {stock <= 0 ? (
              t("outOfStock", lang)
            ) : (
              <>
                <Plus className="w-3 h-3 stroke-[3]" />
                <span>{lang === "bn" ? "ব্যাগে যোগ করুন" : "Add to Bag"}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
