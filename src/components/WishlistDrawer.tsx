"use client";

import React from "react";
import { Heart, ShoppingCart, Trash2, X } from "lucide-react";
import { Product } from "@/lib/types";
import { formatBDT, t } from "@/lib/i18n";
import { resolveProductImage } from "@/lib/imageAssets";
import { useStore } from "./StoreProvider";

interface WishlistDrawerProps {
  open: boolean;
  onClose: () => void;
  onSelectProduct: (p: Product) => void;
}

export function WishlistDrawer({ open, onClose, onSelectProduct }: WishlistDrawerProps) {
  const { lang, wishlistProducts, toggleWishlist, addToCart } = useStore();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-slide-in-right">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-100 text-[#E31837] flex items-center justify-center">
              <Heart className="w-5 h-5 fill-[#E31837]" />
            </div>
            <div>
              <h2 className="font-extrabold text-slate-900">{t("wishlist", lang)}</h2>
              <p className="text-xs text-slate-500">
                {wishlistProducts.length} {lang === "bn" ? "টি সংরক্ষিত পণ্য" : "saved live items"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-600"
            aria-label="Close wishlist"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {wishlistProducts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center mb-3 text-red-300">
                <Heart className="w-8 h-8" />
              </div>
              <p className="text-sm font-semibold text-slate-600 max-w-xs">{t("emptyWishlist", lang)}</p>
            </div>
          ) : (
            wishlistProducts.map((product) => (
              <div
                key={product.id}
                className="flex gap-3 p-3 rounded-2xl border border-slate-200 bg-white hover:border-emerald-300 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectProduct(product);
                    onClose();
                  }}
                  className="shrink-0"
                >
                  <img
                    src={resolveProductImage(product)}
                    alt={product.name}
                    className="w-16 h-16 rounded-xl bg-slate-50 object-cover border border-slate-100"
                  />
                </button>
                <div className="flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectProduct(product);
                      onClose();
                    }}
                    className="text-left text-sm font-bold text-slate-900 hover:text-[#E31837] line-clamp-1"
                  >
                    {lang === "bn" ? product.nameBn : product.name}
                  </button>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-sm font-black text-emerald-700">{formatBDT(product.price)}</span>
                    {product.mrp > product.price && (
                      <span className="text-[11px] text-slate-400 line-through">{formatBDT(product.mrp)}</span>
                    )}
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                      {product.stock > 0 ? t("inStock", lang) : t("outOfStock", lang)}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={() => addToCart(product)}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      {t("addToCart", lang)}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-[#E31837] hover:bg-red-50"
                      aria-label="Remove from wishlist"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
