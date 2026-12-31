"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  MapPin,
  MessageCircle,
  Share2,
  Star,
  Truck,
  X,
  ZoomIn,
} from "lucide-react";
import { Product } from "@/lib/types";
import { formatBDT } from "@/lib/i18n";
import { resolveProductImage } from "@/lib/imageAssets";
import { ProductCard } from "./ProductCard";
import { useStore } from "./StoreProvider";

interface ProductDetailViewProps {
  product: Product;
  allProducts: Product[];
  countdown: { d: number; h: number; m: number; s: number };
  deliveryLocation: string;
  deliveryAreas: string[];
  onLocationChange: (loc: string) => void;
  onGoHome: () => void;
  onOpenCategory: (catId: string) => void;
  onSearchTag: (tag: string) => void;
  onSelectProduct: (product: Product) => void;
}

function pad2(n: number): string {
  return String(Math.max(0, n)).padStart(2, "0");
}

type CategoryContent = {
  summary: string;
  specs: Array<{ key: string; value: string }>;
  benefits: string[];
  ingredientsTitle: string;
  ingredients: Array<{ label: string; desc: string }>;
  whyChoose: string[];
  howToUseTitle: string;
  howToUse: string[];
};

function buildOverviewContent(product: Product, categoryName: string): CategoryContent {
  const name = product.name;
  const brand = product.brand || "Shwapno";
  const cat = product.categoryId;
  const unit = product.unit || "Per Piece";
  const lower = `${name} ${product.subcategory} ${product.tags.join(" ")}`.toLowerCase();

  // Base specs combining real product specs
  const baseSpecs: Array<{ key: string; value: string }> = [
    { key: "Product Type", value: product.subcategory || categoryName },
    { key: "Brand", value: brand },
    { key: "Pack Size / Unit", value: unit },
    { key: "Category", value: categoryName },
  ];
  for (const sp of product.specs || []) {
    if (!baseSpecs.some((x) => x.key.toLowerCase() === sp.key.toLowerCase())) {
      baseSpecs.push({ key: sp.key, value: sp.value });
    }
  }

  if (cat === "personal-care") {
    const isWomen = /sanitary|napkin|pad|whisper|freedom|senora|sofy|veet|hair removal/.test(lower);
    const isHair = /shampoo|conditioner|hair oil|serum/.test(lower);
    const isOral = /tooth|pepsodent|closeup|colgate|sensodyne|oral/.test(lower);
    const isSoap = /soap|body wash|lifebuoy|lux|dove|hand wash/.test(lower);

    if (isWomen) {
      return {
        summary: "Comfort, Protection, Gentle Care, Everyday Confidence.",
        specs: baseSpecs,
        benefits: [
          "Designed for reliable everyday comfort and freshness",
          "Soft, breathable surface helps minimize irritation",
          "Quick-lock absorption keeps you feeling dry and confident",
          "Hygienically sealed packaging for safe storage",
          "Dermatologically tested for gentle skin compatibility",
          "Easy to carry individually wrapped format for travel or work",
        ],
        ingredientsTitle: "Key Features & Materials",
        ingredients: [
          { label: "Soft Top Sheet", desc: "Gentle cotton-feel layer crafted to stay comfortable against sensitive skin." },
          { label: "Absorbent Core", desc: "Rapid absorption channel helps prevent leakage and locks in odor." },
        ],
        whyChoose: [
          "Trusted authentic brand sourced directly from authorized distributors",
          "Hygienic sealed pack with verified batch integrity",
          "Designed for all-day active movement and peace of mind",
          "Gentle on delicate skin for comfortable repeated use",
          "Fast discreet 1-2 hour delivery from your nearest Shwapno outlet",
        ],
        howToUseTitle: "Usage & Care Tips",
        howToUse: [
          "Follow the package instructions before first use.",
          "Store in a cool, dry place away from direct moisture.",
          "Dispose of used products responsibly in a waste bin; do not flush.",
          "Keep out of reach of small children.",
          "Change regularly to maintain optimal hygiene and freshness.",
        ],
      };
    }

    if (isOral) {
      return {
        summary: "Deep Clean, Fresh Breath, Strong Enamel, Daily Oral Care.",
        specs: baseSpecs,
        benefits: [
          "Helps fight plaque, cavities, and gum problems effectively",
          "Promotes long-lasting fresh breath throughout the day",
          "Supports stronger enamel and cleaner, brighter teeth",
          "Gentle foam reaches hard-to-brush corners of the mouth",
          "Ideal for daily morning and bedtime brushing routines",
        ],
        ingredientsTitle: "Key Active Ingredients",
        ingredients: [
          { label: "Mineral Cleaning Agents", desc: "Gently polish tooth surfaces and help lift daily stains without harsh abrasion." },
          { label: "Fresh Mint Extracts", desc: "Deliver a cooling sensation that leaves your breath noticeably fresher." },
        ],
        whyChoose: [
          `Genuine ${brand} oral care formulation with sealed packaging`,
          "Recommended for everyday family dental hygiene",
          "Balanced formula suitable for regular twice-daily brushing",
          "Trusted across millions of Bangladeshi households",
          "Quick 1-2 hour home delivery with freshness guarantee",
        ],
        howToUseTitle: "How to Use",
        howToUse: [
          "Squeeze a pea-sized amount onto a soft-bristled toothbrush.",
          "Brush thoroughly for at least 2 minutes using gentle circular motions.",
          "Cover outer, inner, and chewing surfaces evenly.",
          "Rinse thoroughly with clean water and do not swallow.",
          "Brush twice daily — morning and before bedtime — for best results.",
        ],
      };
    }

    if (isHair || isSoap) {
      return {
        summary: "Cleanse, Refresh, Nourish, Everyday Personal Hygiene.",
        specs: baseSpecs,
        benefits: [
          "Gently cleanses away dirt, sweat, oil, and everyday impurities",
          "Leaves skin or hair feeling soft, fresh, and lightly fragrant",
          "Balanced formula helps maintain natural moisture levels",
          "Rich lather rinses off easily without sticky residue",
          "Suitable for regular daily use by the whole family",
        ],
        ingredientsTitle: "Main Ingredients",
        ingredients: [
          { label: "Gentle Cleansers", desc: "Lift oil and buildup smoothly while keeping your natural barrier cared for." },
          { label: "Conditioning Moisturizers", desc: "Help maintain smoothness, softness, and healthy everyday shine." },
        ],
        whyChoose: [
          `100% authentic ${brand} product sourced from official channels`,
          "Quality-tested formula crafted for humid tropical climates",
          "Refreshing scent that stays pleasantly subtle after rinsing",
          "Sealed pack ensures full volume and uncompromised hygiene",
          "Delivered fast within 1-2 hours from Shwapno",
        ],
        howToUseTitle: "How to Use",
        howToUse: [
          "Apply to wet skin or hair as directed on the pack.",
          "Massage gently into a rich, soft lather.",
          "Rinse thoroughly with clean water.",
          "Pat dry gently with a clean towel.",
          "Store upright in a cool place away from direct sunlight.",
        ],
      };
    }

    return {
      summary: "Cleanse, Refresh, Natural Ingredients, Healthy Skin.",
      specs: baseSpecs,
      benefits: [
        "Deeply cleanses dirt, impurities, and excess oil",
        "Helps keep skin feeling fresh, smooth, and revitalized",
        "Maintains the skin's natural moisture balance without over-drying",
        "Supports a clearer, healthier-looking complexion with regular use",
        "Gentle everyday formula suited for morning and evening routines",
        "Leaves skin clean, refreshed, and soft after every use",
      ],
      ingredientsTitle: "Main Ingredients",
      ingredients: [
        { label: "Botanical Extracts", desc: "Help purify, soothe, and support naturally clear, balanced skin." },
        { label: "Hydrating Agents", desc: "Lock in comfortable moisture so skin stays soft and supple all day." },
      ],
      whyChoose: [
        "Gentle soap-free / skin-friendly formulation for daily care",
        "Dermatologically tested for trusted everyday use",
        `100% genuine ${brand} product with sealed batch packaging`,
        "Suitable for regular morning and evening skincare routines",
        "Delivered fresh and safe straight from Shwapno outlets",
      ],
      howToUseTitle: "How to Use",
      howToUse: [
        "Moisten skin with clean water before applying.",
        `Apply a small amount of ${name} evenly.`,
        "Gently massage using circular motions until absorbed or lathered.",
        "Rinse thoroughly if using a cleanser, or leave on if a moisturizer/serum.",
        "Pat dry with a clean towel and follow with your daily skincare routine.",
        "For best results, use consistently twice daily.",
      ],
    };
  }

  if (cat === "fresh-produce") {
    return {
      summary: "Farm Fresh, Handpicked Daily, Naturally Nutritious.",
      specs: baseSpecs,
      benefits: [
        "Handpicked daily from trusted local farms and partner growers",
        "Naturally rich in essential vitamins, fiber, and antioxidants",
        "Carefully graded and cleaned for peak taste and texture",
        "Versatile ingredient for curries, salads, snacks, and juices",
        "Packed hygienically to preserve crispness during delivery",
      ],
      ingredientsTitle: "Nutritional Highlights",
      ingredients: [
        { label: "100% Natural Produce", desc: "No artificial wax, color, or synthetic preservatives added." },
        { label: "Daily Farm Harvest", desc: "Sourced through Shwapno's cold-chain partner network for peak freshness." },
      ],
      whyChoose: [
        "Direct farm-to-store freshness checked by trained quality teams",
        "Fair weight measurement and hygienic breathable packaging",
        "Fast 1-2 hour delivery to keep produce crisp on arrival",
        "Easy replacement guarantee if quality doesn't meet expectations",
      ],
      howToUseTitle: "Prep & Storage Tips",
      howToUse: [
        "Rinse thoroughly under clean running water before cutting or cooking.",
        "Store leafy items and soft produce in the refrigerator crisper drawer.",
        "Keep potatoes, onions, and garlic in a cool, dark, ventilated basket.",
        "Consume ripe fruits early for peak natural sweetness and nutrition.",
      ],
    };
  }

  if (cat === "meat-fish") {
    return {
      summary: "Fresh Cut, Hygienic Processing, Protein Rich, Kitchen Ready.",
      specs: baseSpecs,
      benefits: [
        "Freshly processed under strict hygiene and cold-chain standards",
        "High-quality natural source of protein and essential minerals",
        "Cleanly trimmed and portioned for convenient home cooking",
        "Ideal for traditional Bangladeshi curries, grills, and fries",
        "Sealed food-grade packaging keeps odor locked and meat/fish tender",
      ],
      ingredientsTitle: "Quality & Sourcing",
      ingredients: [
        { label: "Cold-Chain Handled", desc: "Maintained at optimal chilled temperature from source to doorstep." },
        { label: "100% Pure & Untreated", desc: "Free from harmful preservatives or artificial tenderizers." },
      ],
      whyChoose: [
        "Strict outlet hygiene checks and veterinarian-approved sourcing",
        "Accurate weight verification before dispatch",
        "Quick chilled delivery within 1-2 hours inside city zones",
        "Ready to marinate, cook, or freeze straight out of the pack",
      ],
      howToUseTitle: "Storage & Cooking Tips",
      howToUse: [
        "Keep refrigerated immediately upon delivery if cooking within 24 hours.",
        "Store in the deep freezer at -18°C for longer shelf life.",
        "Thaw frozen packs safely in the refrigerator before cooking.",
        "Wash hands and utensils thoroughly after handling raw meat or fish.",
      ],
    };
  }

  if (cat === "household") {
    return {
      summary: "Powerful Clean, Fresh Fragrance, Germ Protection, Easy Care.",
      specs: baseSpecs,
      benefits: [
        "Cuts through tough grease, stains, and everyday household dirt",
        "Leaves surfaces, dishes, or laundry visibly bright and fresh",
        "Concentrated formula delivers effective cleaning per use",
        "Pleasant lingering fragrance keeps your home feeling clean",
        "Convenient easy-pour packaging reduces spills and waste",
      ],
      ingredientsTitle: "Key Cleaning Action",
      ingredients: [
        { label: "Active Surfactants", desc: "Break down stubborn grease, soap scum, and food residue effortlessly." },
        { label: "Freshness Boosters", desc: "Neutralize odors and leave behind a crisp, welcoming scent." },
      ],
      whyChoose: [
        `Genuine ${brand} household essential with sealed factory cap`,
        "Dependable performance trusted for everyday home hygiene",
        "Value-packed size ideal for monthly family stocking",
        "Delivered securely with leak-proof bagging within 1-2 hours",
      ],
      howToUseTitle: "How to Use & Safety",
      howToUse: [
        "Read the pack instructions carefully for dilution or direct application.",
        "Apply to the target surface, rinse or wipe clean as instructed.",
        "Wear gloves if you have sensitive skin during extended cleaning.",
        "Keep tightly closed and stored away from children and food items.",
      ],
    };
  }

  // Default: Grocery / Rice / Oil / Spices / Dairy / Beverages / Snacks / Baby Care
  return {
    summary: "Authentic Quality, Freshly Packed, Trusted Everyday Essential.",
    specs: baseSpecs,
    benefits: [
      "Carefully sourced and quality-checked for consistent everyday taste",
      "Sealed food-grade packaging locks in natural aroma and freshness",
      "Saves prep time and pairs seamlessly with Bangladeshi family meals",
      "Authentic brand integrity backed by Shwapno's quality promise",
      "Convenient pack size for daily cooking or monthly grocery stocking",
    ],
    ingredientsTitle: "Product Highlights",
    ingredients: [
      { label: "Verified Authenticity", desc: `100% genuine ${brand} product sourced directly from authorized suppliers.` },
      { label: "Fresh Batch Stock", desc: "Rotated regularly across Shwapno outlets for long remaining shelf life." },
    ],
    whyChoose: [
      "Competitive everyday price with frequent deals and bundle savings",
      "Hygienic warehouse and outlet storage conditions",
      "Fast 1-2 hour doorstep delivery across Dhaka and major cities",
      "Easy customer support via 16469 for any order assistance",
    ],
    howToUseTitle: "Storage & Usage Tips",
    howToUse: [
      "Check the manufacturing and expiry dates printed on the package.",
      "Store in a cool, dry place away from direct sunlight and moisture.",
      "Reseal tightly or transfer to an airtight container after opening.",
      "Keep chilled in the refrigerator if the product is dairy or perishable.",
    ],
  };
}

export function ProductDetailView({
  product,
  allProducts,
  countdown,
  deliveryLocation,
  deliveryAreas,
  onLocationChange,
  onGoHome,
  onOpenCategory,
  onSearchTag,
  onSelectProduct,
}: ProductDetailViewProps) {
  const {
    db,
    lang,
    cart,
    addToCart,
    toggleWishlist,
    isWishlisted,
    submitReview,
    showToast,
    trackProductView,
    savedLists,
    addItemToSavedList,
    createSavedList,
  } = useStore();
  const [variantId, setVariantId] = useState<string>(product.variants[0]?.id || "");
  const [activeThumb, setActiveThumb] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "reviews">("overview");
  const [reviewName, setReviewName] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const fbtScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVariantId(product.variants[0]?.id || "");
    setActiveThumb(0);
    setActiveTab("overview");
    setZoomOpen(false);
    trackProductView(product.id);
  }, [product.id, product.variants, trackProductView]);

  const activeVariant = product.variants.find((v) => v.id === variantId) || product.variants[0];
  const price = activeVariant ? activeVariant.price : product.price;
  const mrp = activeVariant ? activeVariant.mrp : product.mrp;
  const stock = activeVariant ? activeVariant.stock : product.stock;
  const unitLabel = activeVariant ? (lang === "bn" ? activeVariant.labelBn : activeVariant.label) : product.unit;
  const discountAmount = mrp > price ? mrp - price : 0;
  const wish = isWishlisted(product.id);
  const imgSrc = resolveProductImage(product);

  const categoryObj = db.categories.find((c) => c.id === product.categoryId);
  const categoryName = categoryObj ? (lang === "bn" ? categoryObj.nameBn : categoryObj.name) : "Products";

  const cartItem = cart.find(
    (c) => c.productId === product.id && (c.variantId || "") === (activeVariant?.id || "")
  );

  const productReviews = useMemo(
    () => db.reviews.filter((r) => r.productId === product.id && r.status === "approved"),
    [db.reviews, product.id]
  );

  const content = useMemo(() => buildOverviewContent(product, categoryName), [product, categoryName]);

  // Related carousels
  const similarProducts = useMemo(() => {
    return allProducts
      .filter((p) => p.id !== product.id && p.categoryId === product.categoryId)
      .sort((a, b) => b.soldCount - a.soldCount)
      .slice(0, 6);
  }, [allProducts, product.id, product.categoryId]);

  const frequentlyBought = useMemo(() => {
    const others = allProducts
      .filter((p) => p.id !== product.id && p.categoryId !== product.categoryId)
      .sort((a, b) => b.soldCount - a.soldCount);
    return others.slice(0, 10);
  }, [allProducts, product.id, product.categoryId]);

  const relatedProducts = useMemo(() => {
    const sameBrand = allProducts.filter(
      (p) =>
        p.id !== product.id &&
        !similarProducts.some((s) => s.id === p.id) &&
        p.brand.toLowerCase() === product.brand.toLowerCase()
    );
    const sameCatExtra = allProducts.filter(
      (p) =>
        p.id !== product.id &&
        !similarProducts.some((s) => s.id === p.id) &&
        !sameBrand.some((b) => b.id === p.id) &&
        p.categoryId === product.categoryId
    );
    const fallback = allProducts.filter(
      (p) =>
        p.id !== product.id &&
        !similarProducts.some((s) => s.id === p.id) &&
        !sameBrand.some((b) => b.id === p.id) &&
        !sameCatExtra.some((c) => c.id === p.id)
    );
    return [...sameBrand, ...sameCatExtra, ...fallback].slice(0, 6);
  }, [allProducts, product.id, product.brand, product.categoryId, similarProducts]);

  const tags = useMemo(() => {
    const list = new Set<string>();
    if (product.brand) list.add(product.brand);
    for (const tg of product.tags || []) {
      if (tg && tg.length <= 24) list.add(tg);
    }
    if (product.subcategory) list.add(product.subcategory);
    return Array.from(list).slice(0, 5);
  }, [product]);

  const handleShare = (channel: string) => {
    const shareText = `${product.name} — ${formatBDT(price)} on Shwapno`;
    try {
      void navigator.clipboard?.writeText(window.location.href || shareText);
    } catch {}
    showToast(
      lang === "bn" ? `${channel} লিংক কপি হয়েছে!` : `Share link ready for ${channel}!`,
      "success"
    );
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    submitReview({
      productId: product.id,
      authorName: reviewName.trim() || (lang === "bn" ? "সম্মানিত গ্রাহক" : "Verified Guest"),
      rating: reviewRating,
      title: reviewTitle.trim() || (lang === "bn" ? "চমৎকার পণ্য" : "Great quality"),
      comment: reviewComment.trim(),
    });
    setReviewName("");
    setReviewTitle("");
    setReviewComment("");
    setReviewRating(5);
  };

  return (
    <div className="space-y-8 pb-8 animate-fade-in">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-[11.5px] text-slate-500">
        <button type="button" onClick={onGoHome} className="hover:text-[#EE1C25] transition-colors">
          {lang === "bn" ? "হোম" : "Home"}
        </button>
        <ChevronRight className="w-3 h-3 text-slate-400" />
        <button type="button" onClick={() => onOpenCategory(product.categoryId)} className="hover:text-[#EE1C25] transition-colors">
          {categoryName}
        </button>
        <ChevronRight className="w-3 h-3 text-slate-400" />
        <span className="font-semibold text-slate-900 truncate max-w-[320px] sm:max-w-none">
          {lang === "bn" ? product.nameBn : product.name}
        </span>
      </nav>

      {/* Main 3-Column Product Hero */}
      <section className="grid lg:grid-cols-[minmax(0,390px)_1fr_290px] gap-6 items-start">
        {/* Column 1: Image Gallery */}
        <div className="space-y-3">
          <div className="relative bg-white border border-slate-200 rounded-md aspect-square flex items-center justify-center p-4 overflow-hidden">
            {/* Exact Shwapno sawtooth RED ribbon discount tag */}
            {discountAmount > 0 && (
              <div className="absolute top-0 left-3.5 z-10 bg-[#E60000] text-white font-black leading-[1.05] px-2 pt-1.5 pb-3 text-center min-w-[38px] shwapno-off-ribbon">
                <div className="text-[12px] tracking-tight">{formatBDT(discountAmount)}</div>
                <div className="text-[9.5px] tracking-wide font-extrabold">OFF</div>
              </div>
            )}

            <img
              src={imgSrc}
              alt={product.name}
              onClick={() => setZoomOpen(true)}
              className={`max-h-full max-w-full object-contain cursor-zoom-in transition-transform duration-300 ${
                activeThumb === 1 ? "scale-125" : "hover:scale-105"
              }`}
            />

            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom product image"
              className="absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 border border-slate-200 text-slate-600 hover:text-[#EE1C25] flex items-center justify-center shadow-sm"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          {/* Thumbnail strip */}
          <div className="flex items-center gap-2">
            {[0, 1].map((idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveThumb(idx)}
                className={`w-14 h-14 rounded border p-1 bg-white overflow-hidden transition-all ${
                  activeThumb === idx ? "border-[#EE1C25] ring-1 ring-[#EE1C25]/40" : "border-slate-200 hover:border-slate-400"
                }`}
              >
                <img
                  src={imgSrc}
                  alt={`${product.name} view ${idx + 1}`}
                  className={`w-full h-full object-contain ${idx === 1 ? "scale-150" : ""}`}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Column 2: Title, Countdown, Price, Add to Bag, Tags */}
        <div className="space-y-4">
          <h1 className="text-xl sm:text-[22px] font-bold text-slate-900 leading-snug">
            {lang === "bn" ? product.nameBn : product.name}
          </h1>

          {/* Countdown bar when on discount or hot deal */}
          {(discountAmount > 0 || product.isHotDeal || product.isOffer) && (
            <div className="flex items-center flex-wrap gap-2 text-xs">
              <span className="font-semibold text-slate-800">
                {lang === "bn" ? "তাড়াতাড়ি করুন! অফার শেষ হচ্ছে" : "Hurry Up! Sales Ends In"}
              </span>
              <span className="inline-flex items-center gap-1 bg-[#FFD400] text-slate-950 font-mono font-black text-[11px] px-2.5 py-1 rounded-sm tracking-tight">
                {pad2(countdown.d)}:{pad2(countdown.h)}:{pad2(countdown.m)}:{pad2(countdown.s)} Left
              </span>
            </div>
          )}

          {/* Price */}
          <div className="flex items-baseline flex-wrap gap-2.5 pt-1">
            {mrp > price && (
              <span className="text-sm text-slate-400 line-through font-semibold">{formatBDT(mrp)}</span>
            )}
            <span className="text-2xl font-black text-[#EE1C25]">{formatBDT(price)}</span>
            <span className="text-[11px] font-medium text-slate-500">
              {unitLabel.toLowerCase().startsWith("per") ? unitLabel : `Per ${unitLabel}`}
            </span>
          </div>

          {/* Freshness / Batch / Bazar List action */}
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {product.expiryDate && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                Fresh Batch{product.batchNo ? ` (${product.batchNo})` : ""} • Best before {product.expiryDate}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                const target = savedLists[0] || createSavedList(lang === "bn" ? "মাসিক বাজার তালিকা" : "Monthly Bazar List", false);
                addItemToSavedList(target.id, product.id, activeVariant?.id, 1);
              }}
              className="px-2.5 py-1 rounded-full border border-slate-300 bg-white hover:border-[#EE1C25] hover:text-[#EE1C25] text-slate-700 font-bold transition-colors"
            >
              + {lang === "bn" ? "বাজার তালিকায় রাখুন" : "Save to Bazar List"}
            </button>
          </div>

          {/* Variants (if more than 1) */}
          {product.variants.length > 1 && (
            <div className="space-y-1.5 pt-1">
              <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">
                {lang === "bn" ? "সাইজ / প্যাক নির্বাচন করুন" : "Select Pack Size"}
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVariantId(v.id)}
                    className={`px-3 py-1.5 rounded border text-xs font-semibold transition-all ${
                      activeVariant?.id === v.id
                        ? "border-[#EE1C25] bg-red-50 text-[#EE1C25]"
                        : "border-slate-200 hover:border-slate-400 text-slate-700 bg-white"
                    }`}
                  >
                    {lang === "bn" ? v.labelBn : v.label} • {formatBDT(v.price)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Add to Bag Pill Button */}
          <div className="flex items-center flex-wrap gap-3 pt-1">
            <button
              type="button"
              disabled={stock <= 0}
              onClick={() => addToCart(product, activeVariant?.id, 1)}
              className="inline-flex items-center justify-center gap-2 bg-[#EE1C25] hover:bg-[#c8151d] disabled:bg-slate-300 text-white font-bold text-xs sm:text-sm px-9 py-2.5 rounded-full shadow-sm transition-colors"
            >
              <span>+</span>
              <span>
                {stock <= 0
                  ? lang === "bn"
                    ? "স্টক নেই"
                    : "Out of Stock"
                  : lang === "bn"
                  ? "ব্যাগে যোগ করুন"
                  : "Add to Bag"}
              </span>
            </button>
            {cartItem && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                <Check className="w-3.5 h-3.5" />
                {cartItem.qty} {lang === "bn" ? "টি ব্যাগে আছে" : "in bag"}
              </span>
            )}
          </div>

          {/* Product Tags */}
          {tags.length > 0 && (
            <div className="pt-2 space-y-1.5">
              <p className="text-[11px] font-bold text-slate-800">
                {lang === "bn" ? "প্রোডাক্ট ট্যাগ :" : "Product Tags :"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tg) => (
                  <button
                    key={tg}
                    type="button"
                    onClick={() => onSearchTag(tg)}
                    className="bg-[#EEF6FB] hover:bg-[#DCEEF8] text-[#2B6CB0] text-[10.5px] font-semibold px-2.5 py-1 rounded transition-colors"
                  >
                    {tg}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Column 3: SKU / Brand / Wishlist / Delivery / Payments Box */}
        <aside className="bg-white border border-slate-200 rounded-md p-4 space-y-3 text-xs shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <span className="text-[11px] text-slate-600">
              <strong className="text-slate-900">SKU:</strong> {activeVariant?.sku || product.sku}
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-sm ${
                stock > 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
              }`}
            >
              {stock > 0 ? (
                <>
                  <Check className="w-3 h-3" /> In-stock
                </>
              ) : (
                "Out of stock"
              )}
            </span>
          </div>

          <div className="text-[11.5px]">
            <span className="font-bold text-slate-900">Brand: </span>
            <button
              type="button"
              onClick={() => onSearchTag(product.brand)}
              className="text-[#2563EB] hover:underline font-medium"
            >
              {product.brand}
            </button>
          </div>

          <p className="text-[11px] text-slate-600 leading-relaxed">{content.summary}</p>

          {/* Wishlist + Share Row */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-semibold transition-colors ${
                wish
                  ? "border-red-200 bg-red-50 text-[#EE1C25]"
                  : "border-slate-200 bg-white text-slate-700 hover:border-[#EE1C25]/50 hover:text-[#EE1C25]"
              }`}
            >
              <Heart className="w-3.5 h-3.5" fill={wish ? "currentColor" : "none"} />
              <span>{wish ? (lang === "bn" ? "উইশলিস্টে আছে" : "Wishlisted") : lang === "bn" ? "উইশলিস্টে রাখুন" : "Add to Wishlist"}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleShare("Facebook")}
                title="Share on Facebook"
                className="w-6 h-6 rounded-full bg-[#1877F2] text-white flex items-center justify-center hover:opacity-90"
              >
                <span className="text-[11px] font-black leading-none">f</span>
              </button>
              <button
                type="button"
                onClick={() => handleShare("Messenger")}
                title="Share on Messenger"
                className="w-6 h-6 rounded-full bg-[#0084FF] text-white flex items-center justify-center hover:opacity-90"
              >
                <MessageCircle className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleShare("WhatsApp")}
                title="Share on WhatsApp"
                className="w-6 h-6 rounded-full bg-[#25D366] text-white flex items-center justify-center hover:opacity-90"
              >
                <Share2 className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => handleShare("Link")}
                title="Copy link"
                className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 border border-slate-200 flex items-center justify-center hover:text-slate-900"
              >
                <Copy className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Delivery & Location */}
          <div className="space-y-2 pt-2 border-t border-slate-100 text-[11px]">
            <div className="flex items-center gap-2 text-slate-700">
              <Truck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>
                <strong className="text-slate-900">Delivery:</strong> 1-2 hours
              </span>
            </div>

            <div className="flex items-center gap-2 text-slate-700">
              <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="font-bold text-slate-900 shrink-0">Location:</span>
              <select
                value={deliveryLocation}
                onChange={(e) => onLocationChange(e.target.value)}
                aria-label="Select delivery location"
                className="flex-1 min-w-0 bg-transparent text-[#2563EB] font-semibold text-[11px] focus:outline-none cursor-pointer truncate"
              >
                {deliveryAreas.map((area) => (
                  <option key={area} value={area} className="text-slate-900">
                    {area}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Payment Methods */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold text-slate-800">Other Payment Methods</span>
              <div className="flex items-center gap-1 text-[8px] font-black">
                <span className="px-1 py-0.5 rounded bg-orange-50 text-orange-600 border border-orange-200">MC</span>
                <span className="px-1 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">VISA</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold text-slate-700">
              <div className="border border-slate-200 rounded px-2 py-1.5 flex items-center justify-between bg-slate-50/40">
                <span>bKash</span>
                <span className="w-2.5 h-2.5 rounded-full bg-[#E2136E]" />
              </div>
              <div className="border border-slate-200 rounded px-2 py-1.5 flex items-center justify-between bg-slate-50/40">
                <span className="truncate">Cash on...</span>
                <span className="w-3.5 h-2 rounded-sm bg-emerald-500" />
              </div>
              <div className="border border-slate-200 rounded px-2 py-1.5 flex items-center justify-between bg-slate-50/40">
                <span className="truncate">Card Pay...</span>
                <span className="w-3.5 h-2 rounded-sm bg-sky-500" />
              </div>
              <div className="border border-slate-200 rounded px-2 py-1.5 flex items-center justify-between bg-slate-50/40">
                <span className="truncate">City Bank</span>
                <span className="w-2.5 h-2.5 rounded-sm bg-[#EE1C25]" />
              </div>
            </div>
          </div>
        </aside>
      </section>

      {/* Overview / Reviews Tabs + Rich Colored Information Cards */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`px-4 py-1.5 rounded-sm text-xs font-bold transition-colors ${
              activeTab === "overview"
                ? "bg-[#FFD400] text-slate-950 shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {lang === "bn" ? "ওভারভিউ" : "Overview"}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("reviews")}
            className={`px-4 py-1.5 rounded-sm text-xs font-bold transition-colors ${
              activeTab === "reviews"
                ? "bg-[#FFD400] text-slate-950 shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {lang === "bn" ? `রিভিউ (${productReviews.length})` : `Reviews (${productReviews.length})`}
          </button>
        </div>

        {activeTab === "overview" ? (
          <div className="space-y-3.5">
            {/* 1. Mint-Green Intro Box */}
            <div className="rounded-md border border-[#CBEAD5] bg-[#EFFAF2] p-4 space-y-1.5">
              <h2 className="text-[13px] font-bold text-[#14532D]">
                {lang === "bn" ? product.nameBn : product.name}
              </h2>
              <p className="text-[12px] text-slate-700 leading-relaxed">
                {lang === "bn" ? product.descriptionBn : product.description}
              </p>
            </div>

            {/* 2. Soft Blue Specifications Box */}
            <div className="rounded-md border border-[#CBE0F5] bg-[#F2F7FC] p-4 space-y-2">
              <h3 className="text-[13px] font-bold text-[#1E3A8A] flex items-center gap-1.5">
                <span aria-hidden="true">📋</span> Specifications
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-[12px] text-slate-700">
                {content.specs.map((sp) => (
                  <li key={sp.key}>
                    <strong className="text-slate-900">{sp.key}:</strong> {sp.value}
                  </li>
                ))}
              </ul>
            </div>

            {/* 3. Soft Mint Key Benefits Box */}
            <div className="rounded-md border border-[#C5EBD1] bg-[#EDF9F1] p-4 space-y-2">
              <h3 className="text-[13px] font-bold text-[#166534] flex items-center gap-1.5">
                <span aria-hidden="true">✨</span> Key Benefits
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-[12px] text-slate-700">
                {content.benefits.map((b, idx) => (
                  <li key={idx}>{b}</li>
                ))}
              </ul>
            </div>

            {/* 4. Soft Amber Main Ingredients / Highlights Box */}
            <div className="rounded-md border border-[#F3DEB2] bg-[#FEF9ED] p-4 space-y-2">
              <h3 className="text-[13px] font-bold text-[#92400E] flex items-center gap-1.5">
                <span aria-hidden="true">🌿</span> {content.ingredientsTitle}
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-[12px] text-slate-700">
                {content.ingredients.map((ing) => (
                  <li key={ing.label}>
                    <strong className="text-slate-900">{ing.label}:</strong> {ing.desc}
                  </li>
                ))}
              </ul>
            </div>

            {/* 5. Soft Green Why Choose Box */}
            <div className="rounded-md border border-[#CBEACA] bg-[#F0FAF0] p-4 space-y-2">
              <h3 className="text-[13px] font-bold text-[#166534] flex items-center gap-1.5">
                <span aria-hidden="true">💚</span> Why Choose {product.name}?
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-[12px] text-slate-700">
                {content.whyChoose.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>

            {/* 6. Soft Sky-Blue How to Use Box */}
            <div className="rounded-md border border-[#C7E5F3] bg-[#EFF8FC] p-4 space-y-2">
              <h3 className="text-[13px] font-bold text-[#0C4A6E] flex items-center gap-1.5">
                <span aria-hidden="true">💡</span> {content.howToUseTitle}
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-[12px] text-slate-700">
                {content.howToUse.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ul>
            </div>

            {/* 7. Soft Pink Product Details Box */}
            <div className="rounded-md border border-[#F3CDE0] bg-[#FDF2F7] p-4 space-y-1.5">
              <h3 className="text-[13px] font-bold text-[#9D174D] flex items-center gap-1.5">
                <span aria-hidden="true">🛍️</span> Product Details
              </h3>
              <p className="text-[12px] text-slate-700 leading-relaxed">
                {product.name} by <strong>{product.brand}</strong> is carefully stocked across Shwapno outlets and online
                warehouses to bring you authentic everyday quality. Packed in convenient <strong>{unitLabel}</strong> format
                under <strong>{categoryName}</strong>, it delivers dependable value, freshness, and convenience straight to
                your doorstep in 1–2 hours.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
            {/* Existing Reviews */}
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-4 rounded-md bg-slate-50 border border-slate-200">
                <span className="text-3xl font-black text-slate-900">{product.rating.toFixed(1)}</span>
                <div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${s <= Math.round(product.rating) ? "fill-amber-400 text-amber-400" : "text-slate-300"}`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Based on {Math.max(productReviews.length, product.reviewCount)} customer ratings
                  </p>
                </div>
              </div>

              {productReviews.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-md">
                  {lang === "bn"
                    ? "এখনো কোনো রিভিউ নেই — প্রথম রিভিউটি আপনি লিখুন!"
                    : "No reviews yet — be the first to review this product!"}
                </div>
              ) : (
                productReviews.map((rev) => (
                  <div key={rev.id} className="p-4 rounded-md border border-slate-200 bg-white space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900">{rev.authorName}</span>
                        {rev.verifiedPurchase && (
                          <span className="text-[9.5px] font-extrabold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-full">
                            ✓ Verified Buyer
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3 h-3 ${s <= rev.rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}`}
                          />
                        ))}
                      </div>
                    </div>
                    {rev.title && <p className="text-xs font-semibold text-slate-800">{rev.title}</p>}
                    <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
                  </div>
                ))
              )}
            </div>

            {/* Write a Review Form */}
            <form onSubmit={handleReviewSubmit} className="p-4 rounded-md border border-slate-200 bg-slate-50 space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wide text-slate-900">
                {lang === "bn" ? "রিভিউ লিখুন" : "Write a Review"}
              </h3>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} type="button" onClick={() => setReviewRating(s)} aria-label={`Rate ${s} stars`}>
                    <Star className={`w-5 h-5 ${s <= reviewRating ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={reviewName}
                onChange={(e) => setReviewName(e.target.value)}
                placeholder={lang === "bn" ? "আপনার নাম (ঐচ্ছিক)" : "Your name (optional)"}
                className="w-full px-3 py-2 text-xs rounded border border-slate-300 bg-white focus:outline-none focus:border-[#EE1C25]"
              />
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder={lang === "bn" ? "রিভিউ শিরোনাম" : "Review title"}
                className="w-full px-3 py-2 text-xs rounded border border-slate-300 bg-white focus:outline-none focus:border-[#EE1C25]"
              />
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={lang === "bn" ? "পণ্যটি কেমন লেগেছে লিখুন..." : "Share your experience with this product..."}
                className="w-full px-3 py-2 text-xs rounded border border-slate-300 bg-white focus:outline-none focus:border-[#EE1C25]"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-md bg-[#EE1C25] hover:bg-[#c8151d] text-white text-xs font-bold transition-colors"
              >
                {lang === "bn" ? "রিভিউ জমা দিন" : "Submit Review"}
              </button>
            </form>
          </div>
        )}
      </section>

      {/* SIMILAR PRODUCTS */}
      {similarProducts.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-center text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide">
            {lang === "bn" ? "অনুরূপ পণ্যসমূহ" : "SIMILAR PRODUCTS"}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {similarProducts.map((p) => (
              <ProductCard key={p.id} product={p} onSelect={onSelectProduct} />
            ))}
          </div>
        </section>
      )}

      {/* FREQUENTLY BOUGHT TOGETHER (scrollable row with yellow arrows) */}
      {frequentlyBought.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-center text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide">
            {lang === "bn" ? "একসাথে বেশি কেনা হয়" : "FREQUENTLY BOUGHT TOGETHER"}
          </h2>
          <div className="relative">
            <div
              ref={fbtScrollRef}
              className="flex gap-2.5 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1"
            >
              {frequentlyBought.map((p) => (
                <div key={p.id} className="shrink-0 w-[calc((100%-10px)/2)] sm:w-[calc((100%-20px)/3)] lg:w-[calc((100%-50px)/6)]">
                  <ProductCard product={p} onSelect={onSelectProduct} />
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => fbtScrollRef.current?.scrollBy({ left: -320, behavior: "smooth" })}
              aria-label="Scroll left"
              className="hidden lg:flex absolute -left-2 top-1/2 -translate-y-1/2 w-5 h-6 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow z-10"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => fbtScrollRef.current?.scrollBy({ left: 320, behavior: "smooth" })}
              aria-label="Scroll right"
              className="hidden lg:flex absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-6 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow z-10"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* RELATED PRODUCTS */}
      {relatedProducts.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-center text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide">
            {lang === "bn" ? "সম্পর্কিত পণ্যসমূহ" : "RELATED PRODUCTS"}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} onSelect={onSelectProduct} />
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Zoom Overlay */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={imgSrc}
            alt={product.name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] object-contain bg-white p-4 rounded-xl shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
