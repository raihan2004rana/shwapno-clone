"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ChevronRight, Minus, Plus } from "lucide-react";
import { Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";
import { useStore } from "./StoreProvider";

export interface QuickCollectionConfig {
  slug: string;
  label: string;
  labelBn: string;
  img: string;
  heroBanner?: string;
  catId: string;
  gradient: string;
  keywords: string[];
}

interface QuickCategoryViewProps {
  collection: QuickCollectionConfig;
  allProducts: Product[];
  onGoHome: () => void;
  onSelectProduct: (product: Product) => void;
  overrideProducts?: Product[];
  subcategories?: Array<{ id: string; name: string; nameBn: string }>;
  hideBanner?: boolean;
}

type SortKey = "default" | "best_sale" | "price_asc" | "price_desc" | "newest";

export function QuickCategoryView({
  collection,
  allProducts,
  onGoHome,
  onSelectProduct,
  overrideProducts,
  subcategories,
  hideBanner = false,
}: QuickCategoryViewProps) {
  const { lang } = useStore();
  const displayTitle = lang === "bn" ? collection.labelBn : collection.label;

  // Match exact products by word-boundary keyword first, then fill with sibling category items so grid feels complete
  const baseProducts = useMemo(() => {
    if (overrideProducts) return overrideProducts;
    const matchers = collection.keywords.map((raw) => {
      const kw = raw.trim().toLowerCase();
      if (/^[a-z0-9\s.&-]+$/i.test(kw)) {
        const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(`\\b${escaped}\\b`, "i");
      }
      return null;
    });
    const exact = allProducts.filter((p) => {
      const hay = `${p.name} ${p.nameBn} ${p.subcategory} ${p.brand} ${p.tags.join(" ")}`.toLowerCase();
      return collection.keywords.some((raw, idx) => {
        const rx = matchers[idx];
        return rx ? rx.test(hay) : hay.includes(raw.toLowerCase());
      });
    });
    const exactIds = new Set(exact.map((p) => p.id));
    const siblingPool =
      collection.catId === "all"
        ? allProducts.filter((p) => !exactIds.has(p.id))
        : allProducts.filter((p) => p.categoryId === collection.catId && !exactIds.has(p.id));
    return exact.length >= 10 ? exact : [...exact, ...siblingPool].slice(0, 25);
  }, [allProducts, collection, overrideProducts]);

  const priceBounds = useMemo(() => {
    if (baseProducts.length === 0) return { min: 0, max: 1000 };
    const prices = baseProducts.map((p) => p.price);
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
    };
  }, [baseProducts]);

  const [sortBy, setSortBy] = useState<SortKey>("default");
  const [maxPrice, setMaxPrice] = useState<number>(priceBounds.max);
  const [deliveryFilter, setDeliveryFilter] = useState<boolean>(false);
  const [freeShipFilter, setFreeShipFilter] = useState<"all" | "yes" | "no">("all");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedSubcat, setSelectedSubcat] = useState<string>("all");

  // Collapsible filter cards (exact screenshot `-` toggles)
  const [openPrice, setOpenPrice] = useState(true);
  const [openDelivery, setOpenDelivery] = useState(true);
  const [openShipping, setOpenShipping] = useState(true);
  const [openTags, setOpenTags] = useState(true);

  useEffect(() => {
    setSortBy("default");
    setMaxPrice(priceBounds.max);
    setDeliveryFilter(false);
    setFreeShipFilter("all");
    setSelectedTags([]);
    setSelectedSubcat("all");
  }, [collection.slug, priceBounds.max]);

  // Dynamic tag counts from baseProducts
  const tagCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of baseProducts) {
      const catLabel = p.subcategory || p.brand;
      if (catLabel) map.set(catLabel, (map.get(catLabel) || 0) + 1);
      for (const tg of p.tags || []) {
        if (tg && tg.length <= 22) {
          const clean = tg.charAt(0).toUpperCase() + tg.slice(1);
          map.set(clean, (map.get(clean) || 0) + 1);
        }
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [baseProducts]);

  const freeShipYesCount = useMemo(() => baseProducts.filter((p) => p.price >= 1000).length, [baseProducts]);
  const freeShipNoCount = baseProducts.length - freeShipYesCount;

  const filteredProducts = useMemo(() => {
    let list = baseProducts.filter((p) => p.price <= maxPrice);
    if (selectedSubcat !== "all") list = list.filter((p) => p.subcategory === selectedSubcat);
    if (freeShipFilter === "yes") list = list.filter((p) => p.price >= 1000);
    if (freeShipFilter === "no") list = list.filter((p) => p.price < 1000);
    if (selectedTags.length > 0) {
      list = list.filter((p) => {
        const hay = `${p.subcategory} ${p.brand} ${p.tags.join(" ")}`.toLowerCase();
        return selectedTags.some((tg) => hay.includes(tg.toLowerCase()));
      });
    }

    const sorted = [...list];
    if (sortBy === "best_sale") sorted.sort((a, b) => b.soldCount - a.soldCount);
    else if (sortBy === "price_asc") sorted.sort((a, b) => a.price - b.price);
    else if (sortBy === "price_desc") sorted.sort((a, b) => b.price - a.price);
    else if (sortBy === "newest") sorted.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
    return sorted;
  }, [baseProducts, maxPrice, selectedSubcat, freeShipFilter, selectedTags, sortBy]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
    );
  };

  // Split title for exact screenshot styling ("Soft" bold + "Drinks" regular)
  const titleWords = displayTitle.split(" ");
  const firstWord = titleWords[0];
  const restWords = titleWords.slice(1).join(" ");

  return (
    <div className="space-y-4 pb-8 animate-fade-in">
      {/* Breadcrumb + Centered Title Row */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 pt-1">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11.5px] text-slate-500">
          <button type="button" onClick={onGoHome} className="hover:text-[#EE1C25] transition-colors">
            {lang === "bn" ? "হোম" : "Home"}
          </button>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <span className="text-slate-400">...</span>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <span className="font-semibold text-slate-900">{displayTitle}</span>
        </nav>

        <h1 className="w-full sm:w-auto sm:absolute sm:left-1/2 sm:-translate-x-1/2 text-center text-base sm:text-lg font-extrabold text-slate-900">
          {displayTitle}
        </h1>
        <div className="hidden sm:block w-16" />
      </div>

      {/* Rounded Full-Width Category Hero Banner (Pure Official Banner Artwork!) */}
      {!hideBanner && (
        collection.heroBanner ? (
          <div className="w-full overflow-hidden bg-transparent">
            <img
              src={collection.heroBanner}
              alt={displayTitle}
              className="w-full h-auto block"
            />
          </div>
        ) : (
          <div
            className={`relative w-full rounded-2xl overflow-hidden min-h-[125px] sm:min-h-[150px] flex items-center justify-between px-6 sm:px-14 shadow-sm ${collection.gradient}`}
          >
            {/* Subtle glossy highlight */}
            <div className="pointer-events-none absolute -top-12 -left-10 w-64 h-64 rounded-full bg-white/10 blur-2xl" />

            <div className="relative z-10 py-6 max-w-[60%]">
              <p className="text-3xl sm:text-5xl text-white tracking-tight leading-none drop-shadow-sm">
                <span className="font-black">{firstWord}</span>
                {restWords && <span className="font-normal"> {restWords}</span>}
              </p>
            </div>

            {/* Right Crisp Real Photo */}
            <div className="relative z-10 h-[115px] sm:h-[145px] w-[140px] sm:w-[240px] shrink-0 flex items-center justify-end py-2">
              <div className="w-full h-full rounded-xl overflow-hidden bg-white/95 shadow-xl border-2 border-white/80">
                <img
                  src={collection.img}
                  alt={displayTitle}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        )
      )}

      {/* Main Content: Left Filter Sidebar + Right Sort Bar & 5-Col Product Grid */}
      <div className="grid lg:grid-cols-[215px_1fr] gap-4 items-start pt-1">
        {/* Left 4 Collapsible Filter Cards (sticky until products finish!) */}
        <aside className="lg:sticky lg:top-[116px] lg:self-start lg:max-h-[calc(100vh-130px)] lg:overflow-y-auto lg:pr-1 [scrollbar-width:thin] space-y-3 text-xs">
          {/* 1. PRICE RANGE */}
          <div className="border border-slate-200 rounded-md bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenPrice((v) => !v)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-[11px] font-black uppercase tracking-wide text-slate-800 border-b border-slate-100"
            >
              <span>{lang === "bn" ? "মূল্য সীমা" : "PRICE RANGE"}</span>
              {openPrice ? <Minus className="w-3.5 h-3.5 text-slate-500" /> : <Plus className="w-3.5 h-3.5 text-slate-500" />}
            </button>
            {openPrice && (
              <div className="p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-[10.5px] text-slate-600 font-semibold">
                  <span>Min:৳{priceBounds.min}</span>
                  <span>Max:৳{maxPrice}</span>
                </div>
                <input
                  type="range"
                  min={priceBounds.min}
                  max={Math.max(priceBounds.min + 1, priceBounds.max)}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  aria-label="Maximum price"
                  className="w-full h-1.5 bg-red-100 rounded-lg appearance-none cursor-pointer accent-[#EE1C25]"
                />
                <div className="flex items-center justify-between text-[11px] font-bold text-[#EE1C25]">
                  <span>{priceBounds.min}</span>
                  <span>{priceBounds.max}</span>
                </div>
              </div>
            )}
          </div>

          {/* 2. DELIVERY TIME */}
          <div className="border border-slate-200 rounded-md bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenDelivery((v) => !v)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-[11px] font-black uppercase tracking-wide text-slate-800 border-b border-slate-100"
            >
              <span>{lang === "bn" ? "ডেলিভারি সময়" : "DELIVERY TIME"}</span>
              {openDelivery ? <Minus className="w-3.5 h-3.5 text-slate-500" /> : <Plus className="w-3.5 h-3.5 text-slate-500" />}
            </button>
            {openDelivery && (
              <div className="p-3.5 space-y-2 text-[11px] text-slate-700">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={deliveryFilter}
                      onChange={(e) => setDeliveryFilter(e.target.checked)}
                      className="rounded border-slate-300 accent-[#EE1C25]"
                    />
                    <span>1-2 hours</span>
                  </span>
                  <span className="text-[10px] text-slate-400">({baseProducts.length})</span>
                </label>
              </div>
            )}
          </div>

          {/* 3. FREE SHIPPING */}
          <div className="border border-slate-200 rounded-md bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenShipping((v) => !v)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-[11px] font-black uppercase tracking-wide text-slate-800 border-b border-slate-100"
            >
              <span>{lang === "bn" ? "ফ্রি শিপিং" : "FREE SHIPPING"}</span>
              {openShipping ? <Minus className="w-3.5 h-3.5 text-slate-500" /> : <Plus className="w-3.5 h-3.5 text-slate-500" />}
            </button>
            {openShipping && (
              <div className="p-3.5 space-y-2 text-[11px] text-slate-700">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={freeShipFilter === "yes"}
                      onChange={(e) => setFreeShipFilter(e.target.checked ? "yes" : "all")}
                      className="rounded border-slate-300 accent-[#EE1C25]"
                    />
                    <span>Yes</span>
                  </span>
                  <span className="text-[10px] text-slate-400">({freeShipYesCount})</span>
                </label>
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={freeShipFilter === "no"}
                      onChange={(e) => setFreeShipFilter(e.target.checked ? "no" : "all")}
                      className="rounded border-slate-300 accent-[#EE1C25]"
                    />
                    <span>No</span>
                  </span>
                  <span className="text-[10px] text-slate-400">({freeShipNoCount})</span>
                </label>
              </div>
            )}
          </div>

          {/* 4. TAG */}
          <div className="border border-slate-200 rounded-md bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenTags((v) => !v)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-[11px] font-black uppercase tracking-wide text-slate-800 border-b border-slate-100"
            >
              <span>{lang === "bn" ? "ট্যাগ" : "TAG"}</span>
              {openTags ? <Minus className="w-3.5 h-3.5 text-slate-500" /> : <Plus className="w-3.5 h-3.5 text-slate-500" />}
            </button>
            {openTags && (
              <div className="p-3.5 space-y-2 text-[11px] text-slate-700">
                {tagCounts.map(([tag, count]) => (
                  <label key={tag} className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={selectedTags.includes(tag)}
                        onChange={() => toggleTag(tag)}
                        className="rounded border-slate-300 accent-[#EE1C25] shrink-0"
                      />
                      <span className="truncate">{tag}</span>
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0">({count})</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Right Sort Bar + 5-Column Product Grid */}
        <div className="space-y-3 min-w-0">
          {/* Sort By Pill Bar */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-semibold text-slate-700 mr-1">Sort By :</span>
            {(
              [
                { id: "default", label: "Default" },
                { id: "best_sale", label: "Best sale" },
                { id: "price_asc", label: "Price asc" },
                { id: "price_desc", label: "Price desc" },
                { id: "newest", label: "Newest" },
              ] as Array<{ id: SortKey; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={`px-3 py-1 rounded-sm border font-semibold transition-colors ${
                  sortBy === opt.id
                    ? "bg-[#FFD400] border-[#FFD400] text-slate-950"
                    : "bg-white border-slate-200 text-slate-700 hover:border-slate-400"
                }`}
              >
                {opt.label}
              </button>
            ))}
            {(selectedTags.length > 0 || selectedSubcat !== "all" || freeShipFilter !== "all" || maxPrice < priceBounds.max) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedTags([]);
                  setSelectedSubcat("all");
                  setFreeShipFilter("all");
                  setMaxPrice(priceBounds.max);
                }}
                className="ml-auto text-[11px] font-bold text-[#EE1C25] hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>

          {/* Optional Subcategory Filter Chips */}
          {subcategories && subcategories.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedSubcat("all")}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                  selectedSubcat === "all"
                    ? "bg-[#EE1C25] text-white border-[#EE1C25]"
                    : "bg-white border-slate-200 text-slate-700 hover:border-slate-400"
                }`}
              >
                All
              </button>
              {subcategories.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedSubcat(sub.name)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                    selectedSubcat === sub.name
                      ? "bg-[#EE1C25] text-white border-[#EE1C25]"
                      : "bg-white border-slate-200 text-slate-700 hover:border-slate-400"
                  }`}
                >
                  {lang === "bn" ? sub.nameBn : sub.name}
                </button>
              ))}
            </div>
          )}

          {/* 5-Column Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="py-16 text-center border border-dashed border-slate-200 rounded-md text-sm text-slate-500">
              {lang === "bn"
                ? "এই ফিল্টারে কোনো পণ্য পাওয়া যায়নি। ফিল্টার রিসেট করে আবার দেখুন।"
                : "No products match the selected filters. Try adjusting or resetting your filters."}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5">
              {filteredProducts.map((p) => (
                <ProductCard key={p.id} product={p} onSelect={onSelectProduct} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
