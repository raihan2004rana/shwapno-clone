"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Baby,
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Dog,
  Flame,
  Gamepad2,
  Headphones,
  Heart,
  HelpCircle,
  Home,
  MapPin,
  Menu,
  Pencil,
  Phone,
  Search,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  Truck,
  User,
  UtensilsCrossed,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { JobPosting, Product } from "@/lib/types";
import { formatBDT, t } from "@/lib/i18n";
import { getBannerImage, getRealImage, resolveProductImage } from "@/lib/imageAssets";
import { BrandLogo } from "./BrandLogo";
import { ProductCard } from "./ProductCard";
import { CartDrawer } from "./CartDrawer";
import { WishlistDrawer } from "./WishlistDrawer";
import { CheckoutModal } from "./CheckoutModal";
import { OrderTrackingModal } from "./OrderTrackingModal";
import { ProductDetailModal } from "./ProductDetailModal";
import { ChatbotWidget } from "./ChatbotWidget";
import { FREE_DELIVERY_THRESHOLD, useStore } from "./StoreProvider";

export type StorefrontTab = "home" | "categories" | "deals" | "winter" | "unilever" | "buy_save" | "brands" | "womens" | "new" | "offers" | "branches" | "careers";

interface StorefrontAppProps {
  initialTab?: StorefrontTab;
  initialCategoryId?: string;
  initialProductId?: string;
  mode?: "nextjs" | "standalone";
}

function useCountdown(targetIso: string) {
  const [left, setLeft] = useState({ d: 0, h: 0, m: 0, s: 0 });
  useEffect(() => {
    const tick = () => {
      const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setLeft({ d, h, m, s });
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);
  return left;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

const DELIVERY_AREAS = [
  "Select your delivery location",
  "Dhaka - Dhanmondi",
  "Dhaka - Gulshan",
  "Dhaka - Banani",
  "Dhaka - Uttara",
  "Dhaka - Mirpur",
  "Chattogram",
  "Sylhet",
];

// Exact 11 vertical sidebar items from Screenshot 1
const SIDEBAR_ITEMS: Array<{ label: string; labelBn: string; icon: React.ReactNode; catId: string }> = [
  { label: "Food", labelBn: "খাদ্যপণ্য", icon: <UtensilsCrossed className="w-4 h-4 text-slate-600" />, catId: "rice-staples" },
  { label: "Baby Food & Care", labelBn: "বেবি ফুড ও কেয়ার", icon: <Baby className="w-4 h-4 text-slate-600" />, catId: "baby-care" },
  { label: "Diapers", labelBn: "ডায়াপার", icon: <Baby className="w-4 h-4 text-slate-600" />, catId: "baby-care" },
  { label: "Home Cleaning", labelBn: "হোম ক্লিনিং", icon: <Sparkles className="w-4 h-4 text-slate-600" />, catId: "household" },
  { label: "Pet Essentials", labelBn: "পেট এসেনশিয়ালস", icon: <Dog className="w-4 h-4 text-slate-600" />, catId: "all" },
  { label: "Beauty & Health", labelBn: "বিউটি ও হেলথ", icon: <Heart className="w-4 h-4 text-slate-600" />, catId: "personal-care" },
  { label: "Fashion & Lifestyle", labelBn: "ফ্যাশন ও লাইফস্টাইল", icon: <Shirt className="w-4 h-4 text-slate-600" />, catId: "personal-care" },
  { label: "Home & Kitchen", labelBn: "হোম ও কিচেন", icon: <Home className="w-4 h-4 text-slate-600" />, catId: "household" },
  { label: "Stationeries", labelBn: "স্টেশনারিজ", icon: <Pencil className="w-4 h-4 text-slate-600" />, catId: "all" },
  { label: "Toys & Sports", labelBn: "টয়স ও স্পোর্টস", icon: <Gamepad2 className="w-4 h-4 text-slate-600" />, catId: "all" },
  { label: "Gadget", labelBn: "গ্যাজেট", icon: <Smartphone className="w-4 h-4 text-slate-600" />, catId: "all" },
];

export function StorefrontApp({
  initialTab = "home",
  initialCategoryId = "all",
  initialProductId,
  mode = "nextjs",
}: StorefrontAppProps) {
  const {
    db,
    lang,
    setLang,
    syncStatus,
    cartCount,
    cartTotal,
    wishlistProducts,
    myGuestOrders,
    addToCart,
    showToast,
    submitJobApplication,
  } = useStore();

  const [tab, setTab] = useState<StorefrontTab>(initialTab);
  const [selectedCat, setSelectedCat] = useState<string>(initialCategoryId);
  const [selectedSubcat, setSelectedSubcat] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc" | "rating">("featured");
  const [maxPriceFilter, setMaxPriceFilter] = useState<number>(2000);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [deliveryLocation, setDeliveryLocation] = useState(DELIVERY_AREAS[0]);
  const [weekdayDealFilter, setWeekdayDealFilter] = useState<string>("all");
  const [happyHourFilter, setHappyHourFilter] = useState<string>("atta");
  const [dailyFilter, setDailyFilter] = useState<string>("frozen");
  const [unileverSort, setUnileverSort] = useState<"default" | "best_sale" | "price_asc" | "price_desc" | "newest">("default");

  // Header search + autocomplete
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  // Hero slider
  const activeBanners = useMemo(
    () => db.banners.filter((b) => b.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    [db.banners]
  );
  const [bannerIdx, setBannerIdx] = useState(0);

  // Drawers & modals
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);
  const [trackOrderId, setTrackOrderId] = useState<string | undefined>(undefined);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const catDropdownRef = useRef<HTMLDivElement>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Careers apply modal
  const [applyingJob, setApplyingJob] = useState<JobPosting | null>(null);
  const [appForm, setAppForm] = useState({ fullName: "", phone: "", email: "", experience: "", message: "" });

  const countdown = useCountdown(db.dealEndsAt);

  useEffect(() => {
    if (initialProductId) {
      const found = db.products.find((p) => p.id === initialProductId);
      if (found) setActiveProduct(found);
    }
  }, [initialProductId, db.products]);

  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const id = window.setInterval(() => {
      setBannerIdx((i) => (i + 1) % activeBanners.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, [activeBanners.length]);

  useEffect(() => {
    const onClickOutside = (ev: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(ev.target as Node)) {
        setSearchOpen(false);
      }
      if (catDropdownRef.current && !catDropdownRef.current.contains(ev.target as Node)) {
        setCatDropdownOpen(false);
      }
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setCatDropdownOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const activeProducts = useMemo(() => db.products.filter((p) => p.isActive), [db.products]);
  const hotDeals = useMemo(() => activeProducts.filter((p) => p.isHotDeal), [activeProducts]);
  const newArrivals = useMemo(() => activeProducts.filter((p) => p.isNewArrival), [activeProducts]);
  const offerProducts = useMemo(() => activeProducts.filter((p) => p.isOffer || p.mrp > p.price), [activeProducts]);

  // Exact Screenshot 2 product slices
  const recommendedProducts = useMemo(() => {
    const priorityIds = ["p-eggs-12pcs", "p-masoor-dal-1kg", "p-sugar-1kg", "p-miniket-5kg", "p-lime-4pcs", "p-tomato-500g"];
    const picked = priorityIds
      .map((id) => activeProducts.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
    if (picked.length < 6) {
      const extra = activeProducts.filter((p) => !picked.some((x) => x.id === p.id)).slice(0, 6 - picked.length);
      return [...picked, ...extra];
    }
    return picked;
  }, [activeProducts]);

  const weekdayDeals = useMemo(() => {
    if (weekdayDealFilter === "all") {
      const pool = activeProducts.filter((p) =>
        ["p-tea-sylhet-400g", "p-noodles-8pk", "p-icecream-1l", "p-biscuit-pack", "p-juice-1l", "p-honey-250g"].includes(p.id)
      );
      return (pool.length >= 5 ? pool : hotDeals).slice(0, 5);
    }
    return activeProducts.filter((p) => p.categoryId === weekdayDealFilter).slice(0, 5);
  }, [weekdayDealFilter, hotDeals, activeProducts]);

  const personalCareRow = useMemo(() => {
    const pool = activeProducts.filter((p) =>
      p.categoryId === "personal-care" || p.categoryId === "baby-care" || p.categoryId === "household"
    );
    return pool.slice(0, 6);
  }, [activeProducts]);

  const trendingRow = useMemo(() => {
    const priorityIds = ["p-milk-aarong-1l", "p-coffee-100g", "p-tea-sylhet-400g", "p-butter-200g", "p-soyabean-oil-5l", "p-hilsa-fish"];
    const picked = priorityIds
      .map((id) => activeProducts.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
    return picked.length >= 6 ? picked : [...activeProducts].sort((a, b) => b.soldCount - a.soldCount).slice(0, 6);
  }, [activeProducts]);

  // Exact new screenshot slices: UNILEVER WEEK, EVERYDAY CLEANING ESSENTIALS, SNACKS NOODLES & MORE
  const pickIds = (ids: string[]) =>
    ids.map((id) => activeProducts.find((p) => p.id === id)).filter((p): p is Product => Boolean(p));

  const unileverWeekRow = useMemo(
    () =>
      pickIds([
        "p-lifebuoy-handwash-1l",
        "p-domex-750ml",
        "p-pepsodent-200g",
        "p-shampoo-180ml",
        "p-toothpaste-150g",
        "p-detergent-1kg",
      ]),
    [activeProducts]
  );

  const everydayCleaningRow = useMemo(
    () =>
      pickIds([
        "p-wheel-soap-125g",
        "p-detergent-1kg",
        "p-rin-1kg",
        "p-mrwhite-2kg",
        "p-surf-500g",
        "p-wheel-2in1-2kg",
      ]),
    [activeProducts]
  );

  const snacksNoodlesRow = useMemo(
    () =>
      pickIds([
        "p-chicken-nuggets",
        "p-paratha-family",
        "p-noodles-8pk",
        "p-chicken-meatball",
        "p-mr-noodles-12pk",
        "p-olympic-noodles-b2g1",
      ]),
    [activeProducts]
  );

  // Latest screenshot slices: TRENDING THIS WEEK, TODAY'S FEATURED FINDS (dark), SPICE UP YOUR COOKING GAME
  const trendingWeekRow = useMemo(
    () =>
      pickIds([
        "p-butter-200g",
        "p-sugar-1kg",
        "p-fortune-oil-2l",
        "p-lifebuoy-handwash-1l",
        "p-masoor-dal-1kg",
        "p-fresh-salt-1kg",
      ]),
    [activeProducts]
  );

  const featuredFindsRow = useMemo(
    () =>
      pickIds([
        "p-tea-sylhet-400g",
        "p-davidoff-coffee-90g",
        "p-dano-milk-500g",
        "p-honey-250g",
        "p-wheel-2in1-2kg",
        "p-vim-bar-275g",
      ]),
    [activeProducts]
  );

  const spiceCookingRow = useMemo(
    () =>
      pickIds([
        "p-meat-curry-masala",
        "p-turmeric-200g",
        "p-white-sesame-200g",
        "p-dry-chili-100g",
        "p-haleem-mix-200g",
        "p-cumin-powder-50g",
      ]),
    [activeProducts]
  );

  // Latest screenshot slices: BODY SPRAY & PERFUME (3 cards), HAPPY HOUR!!! (flipped), Aqua Spice Row
  const bodySprayRow = useMemo(
    () => pickIds(["p-enchanteur-spray", "p-realman-spirit", "p-realman-mood"]),
    [activeProducts]
  );

  const happyHourFiltered = useMemo(() => {
    if (happyHourFilter === "atta") {
      return pickIds([
        "p-akij-maida-2kg",
        "p-akij-suji-500g",
        "p-fresh-suji-500g",
        "p-sunshine-brown-atta",
        "p-pusti-atta-1kg",
      ]);
    }
    if (happyHourFilter === "rice") return activeProducts.filter((p) => p.subcategory === "Rice" || p.subcategory === "Lentils (Dal)").slice(0, 5);
    if (happyHourFilter === "oil") return activeProducts.filter((p) => p.subcategory === "Cooking Oil").slice(0, 5);
    return hotDeals.slice(0, 5);
  }, [happyHourFilter, activeProducts, hotDeals]);

  const aquaSpiceRow = useMemo(
    () =>
      pickIds([
        "p-aci-coriander-200g",
        "p-turmeric-200g",
        "p-aci-cumin-200g",
        "p-red-chili-200g",
        "p-aci-biryani-40g",
        "p-fresh-chili-200g",
      ]),
    [activeProducts]
  );

  // Latest screenshot slices: Fresh Vegetables (exact 6), Daily Necessities (tabbed 5), Diabetic Corner (6)
  const freshVegSix = useMemo(
    () =>
      pickIds([
        "p-eggplant-500g",
        "p-tomato-500g",
        "p-green-chili-250g",
        "p-lime-4pcs",
        "p-cauliflower-1pc",
        "p-cucumber-500g",
      ]),
    [activeProducts]
  );

  const dailyNecessitiesRow = useMemo(() => {
    if (dailyFilter === "frozen") {
      return pickIds([
        "p-kazi-fries-500g",
        "p-kazi-nuggets-250g",
        "p-kazi-kabab-200g",
        "p-chicken-nuggets",
        "p-kazi-sausage-340g",
      ]);
    }
    if (dailyFilter === "juices") return activeProducts.filter((p) => p.subcategory === "Juices & Soft Drinks").slice(0, 5);
    if (dailyFilter === "noodles") return activeProducts.filter((p) => p.subcategory === "Noodles & Pasta").slice(0, 5);
    return activeProducts.filter((p) => p.subcategory === "Tea & Coffee").slice(0, 5);
  }, [dailyFilter, activeProducts]);

  const diabeticCornerRow = useMemo(
    () =>
      pickIds([
        "p-zerocal-75pk",
        "p-kishwan-sf-biscuit",
        "p-marks-diabetic-400g",
        "p-zerocal-30pk",
        "p-tipco-orange-1l",
        "p-sugarfree-gold-300",
      ]),
    [activeProducts]
  );

  // Live autocomplete matches
  const autocompleteResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return activeProducts
      .filter((p) =>
        `${p.name} ${p.nameBn} ${p.brand} ${p.subcategory} ${p.tags.join(" ")}`.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [activeProducts, searchQuery]);

  // Category & Filter view products
  const filteredCatalog = useMemo(() => {
    let list = [...activeProducts];
    if (selectedCat !== "all") list = list.filter((p) => p.categoryId === selectedCat);
    if (selectedSubcat !== "all") list = list.filter((p) => p.subcategory === selectedSubcat);
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter((p) =>
        `${p.name} ${p.nameBn} ${p.brand} ${p.subcategory} ${p.tags.join(" ")}`.toLowerCase().includes(q)
      );
    }
    list = list.filter((p) => p.price <= maxPriceFilter);
    if (onlyInStock) list = list.filter((p) => p.stock > 0);

    if (sortBy === "price_asc") list.sort((a, b) => a.price - b.price);
    else if (sortBy === "price_desc") list.sort((a, b) => b.price - a.price);
    else if (sortBy === "rating") list.sort((a, b) => b.rating - a.rating);
    else list.sort((a, b) => b.soldCount - a.soldCount);
    return list;
  }, [activeProducts, selectedCat, selectedSubcat, searchQuery, maxPriceFilter, onlyInStock, sortBy]);

  const currentBanner = activeBanners[bannerIdx % Math.max(1, activeBanners.length)];
  const currentCatObj = db.categories.find((c) => c.id === selectedCat);

  const openCategory = (catId: string) => {
    setSelectedCat(catId);
    setSelectedSubcat("all");
    setTab("categories");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCopyCoupon = (code: string) => {
    try {
      void navigator.clipboard?.writeText(code);
    } catch {}
    setCopiedCode(code);
    showToast(lang === "bn" ? `কুপন ${code} কপি হয়েছে!` : `Copied coupon code: ${code}`, "success");
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleJobSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingJob || !appForm.fullName.trim() || !appForm.phone.trim()) return;
    submitJobApplication({ jobId: applyingJob.id, ...appForm });
    setAppForm({ fullName: "", phone: "", email: "", experience: "", message: "" });
    setApplyingJob(null);
  };

  // Exact 5 quick photo tiles from Screenshot 1: Eggs, Tea, Soft Drinks, Frozen, Coffee
  const quickTiles = [
    { label: lang === "bn" ? "ডিম" : "Eggs", img: getRealImage("egg"), catId: "dairy-eggs" },
    { label: lang === "bn" ? "চা" : "Tea", img: getRealImage("tea_cup"), catId: "beverages" },
    { label: lang === "bn" ? "কোমল পানীয়" : "Soft Drinks", img: getRealImage("soft_drink"), catId: "beverages" },
    { label: lang === "bn" ? "ফ্রোজেন" : "Frozen", img: getRealImage("chicken"), catId: "meat-fish" },
    { label: lang === "bn" ? "কফি" : "Coffee", img: getRealImage("coffee"), catId: "beverages" },
  ];

  // Exact Screenshot 1 sub-nav links
  const subNavLinks: Array<{ label: string; tabId: StorefrontTab; action: () => void }> = [
    { label: lang === "bn" ? "দারুণ ডিল" : "GREAT DEALS", tabId: "deals", action: () => setTab("deals") },
    { label: lang === "bn" ? "উইন্টার এসেনশিয়ালস" : "WINTER ESSENTIALS", tabId: "winter", action: () => setTab("winter") },
    { label: lang === "bn" ? "ইউনিলিভার সেভ" : "UNILEVER-STOCK & SAVE", tabId: "unilever", action: () => setTab("unilever") },
    { label: lang === "bn" ? "বেশি কিনুন বাঁচান" : "BUY & SAVE MORE", tabId: "buy_save", action: () => setTab("buy_save") },
    { label: lang === "bn" ? "আমাদের ব্র্যান্ড" : "OUR BRANDS", tabId: "brands", action: () => setTab("brands") },
    { label: lang === "bn" ? "উইমেন্স কর্নার" : "WOMEN'S CORNER", tabId: "womens", action: () => setTab("womens") },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* ================================================================
          EXACT SCREENSHOT 1 TOP RED HEADER (#EE1C25)
         ================================================================ */}
      <header className="sticky top-0 z-50 bg-[#EE1C25] text-white shadow-sm">
        <div className="max-w-[1360px] mx-auto px-3 sm:px-5 h-[62px] flex items-center gap-3 sm:gap-4">
          {/* Shwapno Official Logo */}
          <button
            type="button"
            onClick={() => {
              setTab("home");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="shrink-0 flex items-center rounded overflow-hidden shadow-sm border border-white/25 bg-white hover:opacity-95 transition-opacity"
            aria-label="Shwapno Home"
          >
            <img
              src={getRealImage("shwapno_logo")}
              alt="Shwapno Logo"
              className="h-[42px] w-auto object-contain block"
            />
          </button>

          {/* Delivery Location Selector Pill */}
          <div className="hidden lg:flex items-center gap-1.5 border border-white/55 hover:border-white rounded-md px-3 py-1.5 text-[11px] font-medium shrink-0 transition-colors">
            <Truck className="w-3.5 h-3.5 text-white shrink-0" />
            <select
              aria-label="Select your delivery location"
              value={deliveryLocation}
              onChange={(e) => setDeliveryLocation(e.target.value)}
              className="bg-transparent text-white text-[11px] font-medium focus:outline-none cursor-pointer pr-1"
            >
              {DELIVERY_AREAS.map((area) => (
                <option key={area} value={area} className="text-slate-900">
                  {area}
                </option>
              ))}
            </select>
          </div>

          {/* White Search Bar + Bright Yellow Search Button */}
          <div ref={searchBoxRef} className="flex-1 relative max-w-[560px]">
            <div className="flex items-stretch bg-white rounded-md overflow-hidden h-[38px] shadow-sm">
              <input
                id="header-search-input"
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && searchQuery.trim()) {
                    setSelectedCat("all");
                    setTab("categories");
                    setSearchOpen(false);
                  }
                }}
                placeholder={lang === "bn" ? "আপনার পণ্য খুঁজুন" : "Search your products"}
                className="flex-1 px-3.5 text-xs sm:text-[13px] text-slate-800 placeholder-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="px-2 text-slate-400 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (searchQuery.trim()) {
                    setSelectedCat("all");
                    setTab("categories");
                    setSearchOpen(false);
                  }
                }}
                className="bg-[#FFD400] hover:bg-amber-400 text-slate-900 px-4 flex items-center justify-center transition-colors"
                aria-label="Search"
              >
                <Search className="w-4 h-4 stroke-[2.2]" />
              </button>
            </div>

            {/* Live Autocomplete Dropdown */}
            {searchOpen && searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 bg-white text-slate-900 rounded-lg border border-slate-200 shadow-2xl overflow-hidden z-50">
                {autocompleteResults.length === 0 ? (
                  <div className="p-4 text-xs text-slate-500 text-center">
                    {lang === "bn" ? "কোনো পণ্য পাওয়া যায়নি" : `No matches for "${searchQuery}"`}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {autocompleteResults.map((p) => (
                      <div key={p.id} className="flex items-center gap-3 px-3 py-2 hover:bg-red-50/40">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveProduct(p);
                            setSearchOpen(false);
                          }}
                          className="flex items-center gap-3 flex-1 min-w-0 text-left"
                        >
                          <img src={resolveProductImage(p)} alt={p.name} className="w-10 h-10 rounded object-cover border border-slate-100" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{lang === "bn" ? p.nameBn : p.name}</p>
                            <p className="text-[10px] text-slate-500">{p.brand} • {lang === "bn" ? p.unitBn : p.unit}</p>
                          </div>
                        </button>
                        <span className="font-black text-xs text-[#E31837] shrink-0">{formatBDT(p.price)}</span>
                        <button
                          type="button"
                          onClick={() => addToCart(p)}
                          className="px-2.5 py-1 rounded-full bg-[#E31837] text-white text-[10px] font-bold hover:bg-[#B91C1C] shrink-0"
                        >
                          + Bag
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Yellow Gradient "Download App Now" Pill */}
          <button
            type="button"
            onClick={() => showToast("Shwapno Mobile App available on Google Play & App Store!", "info")}
            className="hidden xl:flex items-center gap-2 bg-gradient-to-r from-[#FFE259] to-[#FFA751] text-slate-950 font-black text-[11px] px-3.5 py-2 rounded-md shadow-sm hover:brightness-105 shrink-0"
          >
            <Smartphone className="w-4 h-4 text-[#E31837]" />
            <span>{lang === "bn" ? "অ্যাপ ডাউনলোড" : "Download App Now"}</span>
          </button>

          {/* Right Controls: বাংলা | Sign in / Sign up | Wishlist */}
          <div className="flex items-center gap-2 ml-auto shrink-0">
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "bn" : "en")}
              className="px-3 py-1.5 rounded-md border border-white/60 hover:bg-white/15 text-[11px] font-bold transition-colors"
            >
              {lang === "en" ? "বাংলা" : "EN"}
            </button>

            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              className="relative p-1.5 rounded-md hover:bg-white/15 transition-colors"
              aria-label="Wishlist"
              title="Wishlist"
            >
              <Heart className="w-4 h-4" />
              {wishlistProducts.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#FFD400] text-slate-950 text-[9px] font-black min-w-[15px] h-[15px] px-0.5 rounded-full flex items-center justify-center">
                  {wishlistProducts.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setTrackOrderId(undefined);
                setTrackOpen(true);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/60 hover:bg-white/15 text-[11px] font-bold transition-colors"
            >
              <User className="w-3.5 h-3.5" />
              <span>{myGuestOrders.length > 0 ? `${t("trackOrder", lang)} (${myGuestOrders.length})` : lang === "bn" ? "সাইন ইন / সাইন আপ" : "Sign in / Sign up"}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-1.5 rounded-md hover:bg-white/15"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Clean White Sub-Navigation Bar (Exact match to Screenshot 1) */}
        <nav className={`${mobileMenuOpen ? "block" : "hidden"} md:block bg-white text-slate-900 border-b border-slate-200/80`}>
          <div className="max-w-[1360px] mx-auto px-3 sm:px-5 h-auto md:h-[40px] py-2 md:py-0 flex flex-col md:flex-row md:items-center gap-2 md:gap-0">
            {/* Left aligned over 230px Sidebar — Hamburger Dropdown Overlay (Exact shwapno.com!) */}
            <div ref={catDropdownRef} className="relative md:w-[230px] shrink-0">
              <button
                type="button"
                aria-expanded={catDropdownOpen}
                aria-haspopup="menu"
                onClick={() => setCatDropdownOpen((v) => !v)}
                className={`w-full flex items-center gap-2 text-xs font-black tracking-wide uppercase py-2 transition-colors ${
                  catDropdownOpen ? "text-[#EE1C25]" : "text-slate-900 hover:text-[#EE1C25]"
                }`}
              >
                <Menu className="w-4 h-4" />
                <span>{lang === "bn" ? "ক্যাটাগরি অনুযায়ী" : "SHOP BY CATEGORY"}</span>
              </button>

              {catDropdownOpen && (
                <div
                  role="menu"
                  className="absolute left-0 top-full mt-0 w-[245px] bg-white border border-slate-200 rounded-b-md shadow-2xl z-[60] py-1 animate-pop-in"
                >
                  {SIDEBAR_ITEMS.map((item) => (
                    <button
                      key={item.label}
                      role="menuitem"
                      type="button"
                      onClick={() => {
                        setCatDropdownOpen(false);
                        setMobileMenuOpen(false);
                        openCategory(item.catId);
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between text-[12.5px] font-medium text-slate-800 hover:bg-red-50/70 hover:text-[#EE1C25] border-b border-slate-100 last:border-b-0 transition-colors text-left"
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        {item.icon}
                        <span className="truncate">{lang === "bn" ? item.labelBn : item.label}</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Center Horizontal Campaign Links */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] font-bold text-slate-800 md:pl-4">
              {subNavLinks.map((lnk) => (
                <button
                  key={lnk.label}
                  type="button"
                  onClick={() => {
                    lnk.action();
                    setMobileMenuOpen(false);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className={`transition-colors whitespace-nowrap ${
                    tab === lnk.tabId ? "text-[#EE1C25] underline underline-offset-4 decoration-2" : "hover:text-[#EE1C25]"
                  }`}
                >
                  {lnk.label}
                </button>
              ))}
            </div>

            {/* Far Right Utility Links */}
            <div className="hidden lg:flex items-center gap-4 ml-auto text-[11px] font-medium text-slate-600 shrink-0">
              <button type="button" onClick={() => setTab("branches")} className="flex items-center gap-1 hover:text-[#EE1C25]">
                <Store className="w-3.5 h-3.5" /> {lang === "bn" ? "আমাদের আউটলেট" : "Our outlets"}
              </button>
              <button type="button" onClick={() => setTab("careers")} className="flex items-center gap-1 hover:text-[#EE1C25]">
                <HelpCircle className="w-3.5 h-3.5" /> {lang === "bn" ? "হেল্প লাইন" : "Help line"}
              </button>
              {mode === "nextjs" && (
                <a href="/admin" className="text-[#EE1C25] font-extrabold hover:underline">
                  Admin
                </a>
              )}
              <span
                title={syncStatus.message}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                  syncStatus.isDemo ? "bg-slate-100 text-slate-500" : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {syncStatus.isDemo ? <WifiOff className="w-2.5 h-2.5" /> : <Wifi className="w-2.5 h-2.5" />}
                {syncStatus.isDemo ? "Offline" : "Live"}
              </span>
            </div>
          </div>
        </nav>
      </header>

      {/* ================================================================
          FLOATING RIGHT-EDGE COMPACT CART WIDGET (Exact Screenshot 1 Match)
         ================================================================ */}
      <button
        type="button"
        onClick={() => setCartOpen(true)}
        className="fixed right-3 top-[53%] -translate-y-1/2 z-40 w-[64px] rounded-md overflow-hidden shadow-xl border border-slate-200/80 hover:scale-105 transition-transform"
        aria-label="Open shopping bag"
      >
        <div className="bg-[#FFD400] flex justify-center py-0.5">
          <ShoppingBag className="w-4 h-4 text-[#EE1C25]" />
        </div>
        <div className="bg-[#EE1C25] text-white text-[10px] font-bold py-1.5 text-center leading-tight">
          {cartCount} {cartCount === 1 ? "item" : "items"}
        </div>
        <div className="bg-[#1F1F1F] text-white text-[10px] font-black py-1 text-center">
          {formatBDT(cartTotal)}
        </div>
      </button>

      {/* ================================================================
          MAIN CONTENT — PURE WHITE AIRY PAGE BACKGROUND
         ================================================================ */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-3 sm:px-5 pt-3 pb-10 space-y-8 bg-white">
        {tab === "home" && (
          <>
            {/* ------------------------------------------------------------
                SCREENSHOT 1: TWO-COLUMN HERO (Left Sidebar + Right Banner & 5 Tiles)
               ------------------------------------------------------------ */}
            <section className="grid lg:grid-cols-[230px_1fr] gap-4 items-start">
              {/* Left Vertical Category Sidebar */}
              <aside className="hidden lg:block bg-white border border-slate-100 rounded-md shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden">
                <ul className="py-1">
                  {SIDEBAR_ITEMS.map((item) => (
                    <li key={item.label}>
                      <button
                        type="button"
                        onClick={() => openCategory(item.catId)}
                        className="w-full px-3 py-2 flex items-center justify-between text-[12px] font-medium text-slate-700 hover:bg-red-50/70 hover:text-[#EE1C25] transition-colors"
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          {item.icon}
                          <span className="truncate">{lang === "bn" ? item.labelBn : item.label}</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </button>
                    </li>
                  ))}
                </ul>
              </aside>

              {/* Right Column: Hero Slider + 5 Quick Photo Tiles */}
              <div className="flex flex-col gap-3.5 min-w-0">
                {/* Main Hero Slider */}
                {currentBanner && (
                  <div className="relative rounded-md overflow-hidden h-[205px] sm:h-[250px] bg-slate-900 shadow-sm">
                    <img
                      src={getBannerImage(currentBanner.imageKey)}
                      alt={currentBanner.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#0B2545]/85 via-[#0B2545]/45 to-transparent flex items-center">
                      <div className="pl-10 pr-6 sm:pl-14 max-w-lg text-white space-y-2">
                        <span className="inline-block text-[10px] font-black uppercase tracking-wider text-[#FFD400]">
                          {lang === "bn" ? currentBanner.badgeBn : currentBanner.badge}
                        </span>
                        <h1 className="text-2xl sm:text-4xl font-black leading-[1.08] drop-shadow">
                          {lang === "bn" ? currentBanner.titleBn : currentBanner.title}
                        </h1>
                        <p className="text-xs text-white/90 line-clamp-2 max-w-sm">
                          {lang === "bn" ? currentBanner.subtitleBn : currentBanner.subtitle}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            if (currentBanner.targetCategoryId) openCategory(currentBanner.targetCategoryId);
                            else setTab(currentBanner.targetTab || "deals");
                          }}
                          className="mt-1 px-5 py-1.5 rounded-full bg-[#39D353] hover:bg-emerald-500 text-slate-950 font-black text-xs uppercase shadow-md transition-colors"
                        >
                          {lang === "bn" ? currentBanner.ctaTextBn : currentBanner.ctaText}
                        </button>
                      </div>
                    </div>

                    {/* Yellow Edge Prev/Next Buttons (Exact Screenshot 1!) */}
                    <button
                      type="button"
                      onClick={() => setBannerIdx((i) => (i - 1 + activeBanners.length) % activeBanners.length)}
                      aria-label="Previous banner"
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-6 h-7 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded-r flex items-center justify-center shadow"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setBannerIdx((i) => (i + 1) % activeBanners.length)}
                      aria-label="Next banner"
                      className="absolute right-0 top-1/2 -translate-y-1/2 w-6 h-7 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded-l flex items-center justify-center shadow"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    {/* Bottom Dots (Active RED!) */}
                    <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex gap-1.5">
                      {activeBanners.map((b, i) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setBannerIdx(i)}
                          aria-label={`Banner slide ${i + 1}`}
                          className={`w-2 h-2 rounded-full transition-colors ${
                            i === bannerIdx % activeBanners.length ? "bg-[#EE1C25] scale-125" : "bg-white/55"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* 5 Real-Photo Quick Tiles with Floating Rounded Yellow Pills */}
                <div className="relative">
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                    {quickTiles.map((tile) => (
                      <button
                        key={tile.label}
                        type="button"
                        onClick={() => openCategory(tile.catId)}
                        className="group relative pb-2.5 focus:outline-none"
                      >
                        <div className="w-full aspect-square rounded-lg overflow-hidden border border-slate-100 shadow-sm bg-white">
                          <img
                            src={tile.img}
                            alt={tile.label}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        {/* Floating rounded yellow pill overlapping bottom edge */}
                        <span className="absolute bottom-0 left-2 right-2 bg-[#FFD400] group-hover:bg-amber-400 text-slate-900 text-[11px] font-bold py-1 rounded-full text-center shadow-sm transition-colors">
                          {tile.label}
                        </span>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => openCategory("all")}
                    aria-label="More categories"
                    className="hidden sm:flex absolute -right-1 top-[44%] -translate-y-1/2 w-5 h-6 bg-[#FFD400] text-slate-900 rounded items-center justify-center shadow"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </section>

            {/* ------------------------------------------------------------
                SCREENSHOT 1: 4 SEPARATE SERVICE TRUST CARDS
               ------------------------------------------------------------ */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2">
              {[
                {
                  icon: <Truck className="w-5 h-5 text-[#EE1C25]" />,
                  title: lang === "bn" ? "৬০ মিনিটে ডেলিভারি" : "60 Mins Delivery",
                  sub: lang === "bn" ? "৳১,০০০+ অর্ডারে ফ্রি ডেলিভারি" : "Free shipping over 1000Tk",
                },
                {
                  icon: <ShieldCheck className="w-5 h-5 text-[#EE1C25]" />,
                  title: lang === "bn" ? "অথরাইজড প্রোডাক্টস" : "Authorized Products",
                  sub: lang === "bn" ? "৩০ দিনের মধ্যে সহজ এক্সচেঞ্জ" : "within 30 days for an exchange",
                },
                {
                  icon: <Headphones className="w-5 h-5 text-[#EE1C25]" />,
                  title: lang === "bn" ? "কাস্টমার সার্ভিস সাপোর্ট" : "Customer Service Support",
                  sub: "8am to 10pm",
                },
                {
                  icon: <CreditCard className="w-5 h-5 text-[#EE1C25]" />,
                  title: lang === "bn" ? "ফ্লেক্সিবল পেমেন্ট" : "Flexible Payments",
                  sub: "Pay with multiple credit cards",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="bg-white rounded-lg border border-slate-200/90 px-4 py-3.5 flex items-center gap-3.5 shadow-[0_1px_4px_rgba(15,23,42,0.03)]"
                >
                  <div className="w-10 h-10 rounded-full border border-[#EE1C25]/55 flex items-center justify-center shrink-0">
                    {item.icon}
                  </div>
                  <div className="min-w-0 leading-snug">
                    <p className="text-[12px] font-bold text-slate-900 truncate">{item.title}</p>
                    <p className="text-[10.5px] text-slate-500 truncate">{item.sub}</p>
                  </div>
                </div>
              ))}
            </section>

            {/* ------------------------------------------------------------
                SCREENSHOT 2: RECOMMENDED FOR YOU (6-Col Row)
               ------------------------------------------------------------ */}
            <section className="space-y-3 pt-2">
              <h2 className="text-center text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide">
                {lang === "bn" ? "আপনার জন্য বাছাইকৃত" : "RECOMMENDED FOR YOU"}
              </h2>
              <div className="relative">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {recommendedProducts.map((p) => (
                    <ProductCard key={p.id} product={p} onSelect={setActiveProduct} />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => openCategory("all")}
                  aria-label="View more recommended"
                  className="hidden lg:flex absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-6 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>

            {/* ------------------------------------------------------------
                SCREENSHOT 2: WEEKDAY DEALS!!! (Slate-blue Framed 5 Cards + Tall Promo Card)
               ------------------------------------------------------------ */}
            <section className="grid lg:grid-cols-[1fr_235px] gap-3 items-stretch">
              {/* Left Slate-Blue Framed Deal Panel */}
              <div className="bg-[#BCC8D6] p-2.5 rounded-md space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm font-black text-slate-900 uppercase tracking-tight">
                      {lang === "bn" ? "উইকডে ডিল!!!" : "WEEKDAY DEALS!!!"}
                    </h2>
                    <div className="flex items-center gap-1 font-mono font-black text-[11px]">
                      <span className="bg-[#E31837] text-white px-1.5 py-0.5 rounded-sm">{pad2(countdown.d)}</span>
                      <span className="bg-[#E31837] text-white px-1.5 py-0.5 rounded-sm">{pad2(countdown.h)}</span>
                      <span className="bg-[#E31837] text-white px-1.5 py-0.5 rounded-sm">{pad2(countdown.m)}</span>
                      <span className="bg-[#E31837] text-white px-1.5 py-0.5 rounded-sm">{pad2(countdown.s)}</span>
                      <span className="text-[10px] font-bold text-slate-800 ml-0.5">Left</span>
                    </div>
                  </div>

                  {/* Filter Pills (Active Bright Yellow) */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[
                      { id: "all", label: "All Deals" },
                      { id: "snacks-bakery", label: "Snacks" },
                      { id: "beverages", label: "Tea & Drinks" },
                      { id: "rice-staples", label: "Staples" },
                      { id: "dairy-eggs", label: "Dairy" },
                      { id: "fresh-produce", label: "Produce" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setWeekdayDealFilter(f.id)}
                        className={`px-2.5 py-1 rounded text-[10px] font-bold transition-colors ${
                          weekdayDealFilter === f.id
                            ? "bg-[#FFD400] text-slate-950 shadow-sm"
                            : "bg-white text-slate-700 hover:bg-amber-50"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                  {weekdayDeals.map((p) => (
                    <ProductCard key={p.id} product={p} onSelect={setActiveProduct} />
                  ))}
                </div>
              </div>

              {/* Right Tall "Special Savings! BIG SALE" Card */}
              <button
                type="button"
                onClick={() => setTab("deals")}
                className="relative rounded-md overflow-hidden border border-slate-200 bg-gradient-to-b from-[#FFFFFF] via-[#F8FAFC] to-[#E2F5EE] p-4 flex flex-col items-center justify-between text-center min-h-[260px] group shadow-sm"
              >
                <div className="w-24 h-24 rounded-full bg-[#EE1C25] text-white flex flex-col items-center justify-center shadow-md -mt-1">
                  <span className="text-[11px] font-black italic leading-none">Special</span>
                  <span className="text-base font-black italic leading-tight">Savings!</span>
                </div>

                <div className="relative w-full h-32 rounded-lg overflow-hidden my-2">
                  <img
                    src={getBannerImage("banner_veg")}
                    alt="Special Savings fresh bag"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                <div className="w-16 h-16 rounded-full bg-white border-2 border-slate-900 text-slate-900 flex flex-col items-center justify-center font-black leading-none shadow-sm">
                  <span className="text-xs">BIG</span>
                  <span className="text-[11px] text-[#EE1C25]">SALE</span>
                </div>
              </button>
            </section>

            {/* ------------------------------------------------------------
                SCREENSHOT 2: MEGA DEALS LIGHT STUDIO BANNER + REFRESH ROW
               ------------------------------------------------------------ */}
            <section className="space-y-4">
              <button
                type="button"
                onClick={() => openCategory("personal-care")}
                className="w-full relative rounded-md overflow-hidden h-[110px] sm:h-[135px] bg-gradient-to-r from-[#D9E2E0] via-[#EEF2F1] to-[#DCE4E2] flex items-center justify-between px-6 sm:px-14 text-left border border-slate-200/70 group"
              >
                <div className="flex items-center gap-6 sm:gap-10 z-10">
                  <div className="hidden sm:block">
                    <p className="text-xl sm:text-2xl font-black text-[#0F6C5D] tracking-tight leading-none">Shwapno</p>
                    <p className="text-[9px] font-bold text-[#0F6C5D]/80 tracking-[0.25em] mt-1">SINCE 2008</p>
                  </div>
                  <div className="leading-[0.92]">
                    <p className="text-3xl sm:text-5xl font-black text-[#F58220] tracking-tight">MEGA</p>
                    <p className="text-2xl sm:text-4xl font-black text-[#0F6C5D] tracking-tight">DEALS</p>
                  </div>
                </div>
                <div className="h-full w-44 sm:w-72 relative overflow-hidden rounded-l-full">
                  <img
                    src={getRealImage("shampoo")}
                    alt="Mega Deals personal care"
                    className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform"
                  />
                </div>
              </button>

              <div className="space-y-3">
                <h2 className="text-center text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide">
                  {lang === "bn" ? "ফ্রেশ ও পার্সোনাল কেয়ার ডিল" : "REFRESH WITH PERSONAL CARE"}
                </h2>
                <div className="relative">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {personalCareRow.map((p) => (
                      <ProductCard key={p.id} product={p} onSelect={setActiveProduct} />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => openCategory("personal-care")}
                    aria-label="More personal care"
                    className="hidden lg:flex absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-6 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </section>

            {/* ------------------------------------------------------------
                SCREENSHOT 2: HOT & TRENDING RIGHT NOW 🔥
               ------------------------------------------------------------ */}
            <section className="space-y-3">
              <h2 className="text-center text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide flex items-center justify-center gap-1.5">
                {lang === "bn" ? "এখন সবচেয়ে জনপ্রিয়" : "HOT & TRENDING RIGHT NOW"}
                <Flame className="w-4 h-4 text-[#EE1C25] fill-amber-400" />
              </h2>
              <div className="relative">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {trendingRow.map((p) => (
                    <ProductCard key={p.id} product={p} onSelect={setActiveProduct} badgeLabel="Top Seller" />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => openCategory("all")}
                  aria-label="More trending"
                  className="hidden lg:flex absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-6 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>

            {/* ------------------------------------------------------------
                NEW SCREENSHOT: BEST DEALS! WIDE LIGHT-BLUE BANNER + 3 ROWS
               ------------------------------------------------------------ */}
            <section className="space-y-5">
              {/* Bright Sky-Blue BEST DEALS! Banner */}
              <button
                type="button"
                onClick={() => openCategory("household")}
                className="w-full relative rounded-md overflow-hidden h-[112px] sm:h-[132px] bg-gradient-to-r from-[#CFEFFB] via-[#F2FBFF] to-[#CFEFFB] border border-sky-200/70 flex items-center justify-between px-4 sm:px-8 group"
              >
                {/* Left fanned real product photos */}
                <div className="hidden md:flex items-end gap-2 h-full py-2.5 shrink-0">
                  <img src={getRealImage("toilet_cleaner")} alt="" className="h-[88px] w-[72px] object-cover rounded-lg border-2 border-white shadow-md -rotate-6" />
                  <img src={getRealImage("detergent")} alt="" className="h-[96px] w-[78px] object-cover rounded-lg border-2 border-white shadow-md rotate-3" />
                  <img src={getRealImage("dishwash")} alt="" className="h-[82px] w-[68px] object-cover rounded-lg border-2 border-white shadow-md -rotate-3" />
                </div>

                {/* Center Bold BEST DEALS! Typography */}
                <div className="flex-1 flex flex-col items-center justify-center text-center px-3">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#F58220] text-white font-black text-base shadow-sm -rotate-12">%</span>
                    <span className="text-3xl sm:text-5xl font-black tracking-tight text-[#0891B2] drop-shadow-[0_2px_0_rgba(255,255,255,0.9)]">
                      BEST DEALS!
                    </span>
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#F58220] text-white font-black text-base shadow-sm rotate-12">%</span>
                  </div>
                  <span className="text-[11px] font-bold text-slate-600 mt-0.5">
                    {lang === "bn" ? "ইউনিলিভার ও পরিষ্কারক পণ্যে সেরা ছাড়" : "Save big on Unilever, Cleaning & Household Essentials"}
                  </span>
                </div>

                {/* Right fanned real product photos */}
                <div className="hidden md:flex items-end gap-2 h-full py-2.5 shrink-0">
                  <img src={getRealImage("soap")} alt="" className="h-[82px] w-[68px] object-cover rounded-lg border-2 border-white shadow-md rotate-6" />
                  <img src={getRealImage("tea_black")} alt="" className="h-[96px] w-[78px] object-cover rounded-lg border-2 border-white shadow-md -rotate-3" />
                  <img src={getRealImage("shampoo")} alt="" className="h-[88px] w-[72px] object-cover rounded-lg border-2 border-white shadow-md rotate-6" />
                </div>
              </button>

              {/* UNILEVER WEEK */}
              <div className="space-y-3">
                <h2 className="text-center text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide">
                  {lang === "bn" ? "ইউনিলিভার সপ্তাহ" : "UNILEVER WEEK"}
                </h2>
                <div className="relative">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {unileverWeekRow.map((p) => (
                      <ProductCard key={p.id} product={p} onSelect={setActiveProduct} badgeLabel="Most Picked" />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => openCategory("personal-care")}
                    aria-label="More Unilever Week items"
                    className="hidden lg:flex absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-6 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* EVERYDAY CLEANING ESSENTIALS */}
              <div className="space-y-3">
                <h2 className="text-center text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide">
                  {lang === "bn" ? "দৈনন্দিন পরিষ্কারক সামগ্রী" : "EVERYDAY CLEANING ESSENTIALS"}
                </h2>
                <div className="relative">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {everydayCleaningRow.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        onSelect={setActiveProduct}
                        badgeLabel={p.id === "p-mrwhite-2kg" ? "Buy & Save" : "Most Picked"}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => openCategory("household")}
                    aria-label="More Cleaning Essentials"
                    className="hidden lg:flex absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-6 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* SNACKS, NOODLES & MORE */}
              <div className="space-y-3">
                <h2 className="text-center text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide">
                  {lang === "bn" ? "স্ন্যাকস, নুডুলস ও আরও অনেক কিছু" : "SNACKS, NOODLES & MORE"}
                </h2>
                <div className="relative">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {snacksNoodlesRow.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        onSelect={setActiveProduct}
                        badgeLabel={
                          p.id === "p-olympic-noodles-b2g1"
                            ? "B2G1"
                            : p.id === "p-paratha-family" || p.id === "p-chicken-meatball"
                            ? "Top Seller"
                            : "Most Picked"
                        }
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => openCategory("snacks-bakery")}
                    aria-label="More Snacks & Noodles"
                    className="hidden lg:flex absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-6 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </section>

            {/* ------------------------------------------------------------
                NEW SCREENSHOT: TRENDING THIS WEEK + DARK FEATURED FINDS + SPICE UP
               ------------------------------------------------------------ */}
            <section className="space-y-6">
              {/* TRENDING THIS WEEK 🚀 */}
              <div className="space-y-3">
                <h2 className="text-center text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide flex items-center justify-center gap-1.5">
                  {lang === "bn" ? "এই সপ্তাহের ট্রেন্ডিং" : "TRENDING THIS WEEK"}
                  <span aria-hidden="true">🚀</span>
                </h2>
                <div className="relative">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {trendingWeekRow.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        onSelect={setActiveProduct}
                        badgeLabel={p.id === "p-butter-200g" ? "Top Seller" : "Most Picked"}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => openCategory("all")}
                    aria-label="More Trending This Week"
                    className="hidden lg:flex absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-6 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* DARK TEXTURED "TODAY'S FEATURED FINDS" */}
              <div className="relative -mx-3 sm:-mx-5 px-4 sm:px-6 py-7 bg-[radial-gradient(circle_at_15%_25%,rgba(148,163,184,0.18),transparent_40%),radial-gradient(circle_at_85%_75%,rgba(100,116,139,0.22),transparent_45%),linear-gradient(135deg,#18222F_0%,#253140_50%,#141D28_100%)] overflow-hidden">
                <div className="max-w-[1360px] mx-auto space-y-4">
                  <h2 className="text-center text-sm sm:text-base font-black text-white uppercase tracking-wider">
                    {lang === "bn" ? "আজকের বিশেষ বাছাই" : "TODAY'S FEATURED FINDS"}
                  </h2>
                  <div className="relative">
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                      {featuredFindsRow.map((p) => (
                        <ProductCard
                          key={p.id}
                          product={p}
                          onSelect={setActiveProduct}
                          badgeLabel="Most Picked"
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab("new")}
                      aria-label="More Featured Finds"
                      className="hidden lg:flex absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-6 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* ✨ SPICE UP YOUR COOKING GAME */}
              <div className="space-y-3">
                <h2 className="text-center text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide flex items-center justify-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  {lang === "bn" ? "রান্নায় আনুন খাঁটি স্বাদ" : "SPICE UP YOUR COOKING GAME"}
                </h2>
                <div className="relative">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {spiceCookingRow.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        onSelect={setActiveProduct}
                        badgeLabel="Most Picked"
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => openCategory("spices-cooking")}
                    aria-label="More Spices"
                    className="hidden lg:flex absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-6 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </section>

            {/* ------------------------------------------------------------
                NEW SCREENSHOT: BODY SPRAY & PERFUME + HAPPY HOUR!!! + AQUA SPICE ROW
               ------------------------------------------------------------ */}
            <section className="space-y-6">
              {/* BODY SPRAY & PERFUME (3 crisp left-aligned cards in 6-col grid) */}
              <div className="space-y-3">
                <h2 className="text-center text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide">
                  {lang === "bn" ? "বডি স্প্রে ও পারফিউম" : "BODY SPRAY & PERFUME"}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {bodySprayRow.map((p) => (
                    <ProductCard key={p.id} product={p} onSelect={setActiveProduct} />
                  ))}
                </div>
              </div>

              {/* HAPPY HOUR!!! (Flipped: Tall Promo LEFT + Slate-blue 5-Card Deal Panel RIGHT) */}
              <div className="grid lg:grid-cols-[235px_1fr] gap-3 items-stretch">
                {/* Left Tall "Special Savings! BIG SALE" Card */}
                <button
                  type="button"
                  onClick={() => setTab("deals")}
                  className="relative rounded-md overflow-hidden border border-slate-200 bg-gradient-to-b from-[#FFFFFF] via-[#F8FAFC] to-[#E2F5EE] p-4 flex flex-col items-center justify-between text-center min-h-[260px] group shadow-sm"
                >
                  <div className="w-24 h-24 rounded-full bg-[#EE1C25] text-white flex flex-col items-center justify-center shadow-md -mt-1">
                    <span className="text-[11px] font-black italic leading-none">Special</span>
                    <span className="text-base font-black italic leading-tight">Savings!</span>
                  </div>
                  <div className="relative w-full h-32 rounded-lg overflow-hidden my-2">
                    <img
                      src={getBannerImage("banner_spices")}
                      alt="Happy Hour Savings"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="w-16 h-16 rounded-full bg-white border-2 border-slate-900 text-slate-900 flex flex-col items-center justify-center font-black leading-none shadow-sm">
                    <span className="text-xs">BIG</span>
                    <span className="text-[11px] text-[#EE1C25]">SALE</span>
                  </div>
                </button>

                {/* Right Slate-Blue Framed Deal Panel */}
                <div className="bg-[#BCC8D6] p-2.5 rounded-md space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-black text-slate-900 uppercase tracking-tight">
                        {lang === "bn" ? "হ্যাপি আওয়ার!!!" : "HAPPY HOUR!!!"}
                      </h2>
                      <div className="flex items-center gap-1 font-mono font-black text-[11px]">
                        <span className="bg-[#E31837] text-white px-1.5 py-0.5 rounded-sm">{pad2(countdown.d)}</span>
                        <span className="bg-[#E31837] text-white px-1.5 py-0.5 rounded-sm">{pad2(countdown.h)}</span>
                        <span className="bg-[#E31837] text-white px-1.5 py-0.5 rounded-sm">{pad2(countdown.m)}</span>
                        <span className="bg-[#E31837] text-white px-1.5 py-0.5 rounded-sm">{pad2(countdown.s)}</span>
                        <span className="text-[10px] font-bold text-slate-800 ml-0.5">Left</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[
                        { id: "atta", label: "Atta Maida & Suji" },
                        { id: "rice", label: "Rice & Dal" },
                        { id: "oil", label: "Mustard Oil" },
                        { id: "deals", label: "All Deals" },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setHappyHourFilter(f.id)}
                          className={`px-2.5 py-1 rounded text-[10px] font-bold transition-colors ${
                            happyHourFilter === f.id
                              ? "bg-[#FFD400] text-slate-950 shadow-sm"
                              : "bg-white text-slate-700 hover:bg-amber-50"
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                    {happyHourFiltered.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        onSelect={setActiveProduct}
                        badgeLabel={p.id === "p-sunshine-brown-atta" ? "Most Picked" : undefined}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* FULL-BLEED AQUA / TEAL GRADIENT SPICE ROW */}
              <div className="relative -mx-3 sm:-mx-5 px-4 sm:px-6 py-6 bg-gradient-to-r from-[#8FE3EB] via-[#CCF4F8] to-[#8FE3EB]">
                <div className="max-w-[1360px] mx-auto relative">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {aquaSpiceRow.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        onSelect={setActiveProduct}
                        badgeLabel="Most Picked"
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => openCategory("spices-cooking")}
                    aria-label="More spice deals"
                    className="hidden lg:flex absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-6 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </section>

            {/* ------------------------------------------------------------
                NEW SCREENSHOT: FRESH VEGETABLES + DAILY NECESSITIES + DIABETIC CORNER
               ------------------------------------------------------------ */}
            <section className="space-y-6">
              {/* Rounded Bright Green "Fresh Vegetables" Banner + 6 Real Produce Cards */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => openCategory("fresh-produce")}
                  className="w-full relative rounded-2xl overflow-hidden h-[112px] sm:h-[132px] bg-gradient-to-r from-[#12892F] via-[#19A34A] to-[#0E7A29] flex items-center justify-between px-6 sm:px-12 shadow-md group text-left"
                >
                  <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight drop-shadow-sm z-10">
                    {lang === "bn" ? "তাজা শাকসবজি" : "Fresh Vegetables"}
                  </h2>
                  <div className="h-full w-48 sm:w-96 relative overflow-hidden rounded-l-full">
                    <img
                      src={getBannerImage("banner_veg")}
                      alt="Fresh Vegetables"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                </button>

                <div className="relative">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {freshVegSix.map((p) => (
                      <ProductCard key={p.id} product={p} onSelect={setActiveProduct} />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => openCategory("fresh-produce")}
                    aria-label="More Fresh Vegetables"
                    className="hidden lg:flex absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-6 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* DAILY NECESSITIES Split Showcase (Left Photo Card + Right Tabbed 5-Card Panel) */}
              <div className="grid lg:grid-cols-[235px_1fr] gap-3 items-stretch">
                <button
                  type="button"
                  onClick={() => openCategory("snacks-bakery")}
                  className="relative rounded-md overflow-hidden border border-slate-200 bg-slate-100 min-h-[260px] flex flex-col justify-end p-3 group shadow-sm"
                >
                  <img
                    src={getRealImage("nuggets")}
                    alt="Daily Necessities"
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <span className="relative z-10 w-full bg-[#FFD400] text-slate-950 font-black text-[11px] uppercase py-1.5 rounded-full text-center shadow">
                    {lang === "bn" ? "দৈনন্দিন প্রয়োজনীয়" : "DAILY NECESSITIES"}
                  </span>
                </button>

                <div className="border border-slate-200/80 rounded-md p-2.5 space-y-2.5 bg-white">
                  <div className="flex flex-wrap items-center gap-1.5 px-1">
                    {[
                      { id: "frozen", label: "Frozen Snacks" },
                      { id: "juices", label: "Premium Juices" },
                      { id: "noodles", label: "Noodles Pasta & Macaroni" },
                      { id: "tea", label: "Tea" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setDailyFilter(f.id)}
                        className={`px-3 py-1 rounded text-[11px] font-bold transition-colors border ${
                          dailyFilter === f.id
                            ? "bg-[#FFD400] border-[#FFD400] text-slate-950 shadow-sm"
                            : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-amber-50"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative">
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                      {dailyNecessitiesRow.map((p) => (
                        <ProductCard key={p.id} product={p} onSelect={setActiveProduct} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* DIABETIC CORNER */}
              <div className="space-y-3">
                <h2 className="text-center text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide">
                  {lang === "bn" ? "ডায়াবেটিক কর্নার" : "DIABETIC CORNER"}
                </h2>
                <div className="relative">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {diabeticCornerRow.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        onSelect={setActiveProduct}
                        badgeLabel={p.id === "p-tipco-orange-1l" ? "New" : undefined}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => openCategory("beverages")}
                    aria-label="More Diabetic Corner items"
                    className="hidden lg:flex absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-6 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </section>

            {/* ------------------------------------------------------------
                FINAL SCREENSHOT: MEAT/FISH/ESSENTIALS + BRANDS + MONTHLY DEALS & COVERAGE
               ------------------------------------------------------------ */}
            <section className="space-y-6 pt-1">
              {/* 1. Asymmetric 2-Column Collage: Stacked Fresh Meat/Fish + Stock Up On Essentials */}
              <div className="grid lg:grid-cols-[380px_1fr] gap-3.5 items-stretch">
                {/* Left stacked banners */}
                <div className="flex flex-col gap-3.5">
                  <button
                    type="button"
                    onClick={() => openCategory("meat-fish")}
                    className="relative rounded-lg overflow-hidden h-[132px] bg-gradient-to-r from-[#FFCE00] via-[#FFD833] to-[#F5B700] flex items-center justify-between px-5 text-left shadow-sm group"
                  >
                    <div className="z-10 space-y-2">
                      <h3 className="text-2xl font-black italic text-[#E31837] leading-none drop-shadow-[0_1px_0_#fff]">
                        Fresh<br />Meat
                      </h3>
                      <span className="inline-block bg-[#E31837] text-white text-[10px] font-black px-3 py-1 rounded uppercase shadow">
                        {t("shopNow", lang)}
                      </span>
                    </div>
                    <img
                      src={getRealImage("beef")}
                      alt="Fresh Meat"
                      className="w-44 h-full object-cover rounded-l-full border-l-4 border-white/60 group-hover:scale-105 transition-transform duration-300"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => openCategory("meat-fish")}
                    className="relative rounded-lg overflow-hidden h-[132px] bg-gradient-to-r from-[#5BE59F] via-[#7CF0B5] to-[#4ADE80] flex items-center justify-between px-5 text-right shadow-sm group"
                  >
                    <img
                      src={getRealImage("rui")}
                      alt="Fresh Fish"
                      className="w-44 h-full object-cover rounded-r-full border-r-4 border-white/60 group-hover:scale-105 transition-transform duration-300 -ml-5"
                    />
                    <div className="z-10 space-y-2">
                      <h3 className="text-2xl font-black italic text-[#065F46] leading-none drop-shadow-[0_1px_0_#fff]">
                        Fresh<br />Fish
                      </h3>
                      <span className="inline-block bg-[#065F46] text-white text-[10px] font-black px-3 py-1 rounded uppercase shadow">
                        {t("shopNow", lang)}
                      </span>
                    </div>
                  </button>
                </div>

                {/* Right Tall "STOCK UP ON ESSENTIALS" Card */}
                <button
                  type="button"
                  onClick={() => openCategory("rice-staples")}
                  className="relative rounded-lg overflow-hidden min-h-[278px] bg-white border border-slate-200 flex flex-col sm:flex-row items-stretch text-left shadow-sm group"
                >
                  <div className="sm:w-[42%] bg-gradient-to-br from-[#1B7A2B] to-[#0E5E1D] p-7 flex flex-col justify-center items-start gap-4 text-white z-10">
                    <h3 className="text-2xl sm:text-3xl font-black leading-tight uppercase">
                      {lang === "bn" ? "নিত্যপণ্য স্টক করুন" : "STOCK UP ON ESSENTIALS"}
                    </h3>
                    <span className="inline-block bg-[#EE1C25] hover:bg-[#B91C1C] text-white text-xs font-black px-6 py-2 rounded uppercase shadow-md">
                      {t("shopNow", lang)}
                    </span>
                  </div>
                  <div className="flex-1 bg-gradient-to-br from-slate-50 via-white to-amber-50/50 p-5 flex items-end justify-center gap-3">
                    <img src={getRealImage("chili")} alt="Spices" className="h-32 w-24 object-cover rounded-lg shadow-md border-2 border-white -rotate-3 group-hover:scale-105 transition-transform" />
                    <img src={getRealImage("dal_masoor")} alt="Dal" className="h-44 w-32 object-cover rounded-lg shadow-lg border-2 border-white z-10 group-hover:scale-105 transition-transform" />
                    <img src={getRealImage("rice_nazir")} alt="Rice" className="h-36 w-28 object-cover rounded-lg shadow-md border-2 border-white rotate-3 group-hover:scale-105 transition-transform" />
                    <img src={getRealImage("oil_soya")} alt="Oil" className="hidden xl:block h-32 w-24 object-cover rounded-lg shadow-md border-2 border-white -rotate-2 group-hover:scale-105 transition-transform" />
                  </div>
                </button>
              </div>

              {/* 2. 7-Brand Logo Carousel Strip (Real Brand Logos!) */}
              <div className="relative">
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                  {[
                    { name: "Shwapno", key: "shwapno", query: "" },
                    { name: "ACI", key: "aci", query: "ACI" },
                    { name: "Unilever", key: "unilever", query: "Unilever" },
                    { name: "Himalaya", key: "himalaya", query: "Himalaya" },
                    { name: "Nestle", key: "nestle", query: "Nescafe" },
                    { name: "Marico", key: "marico", query: "Marico" },
                    { name: "Square Toiletries Ltd", key: "square", query: "Radhuni" },
                  ].map((brand) => (
                    <button
                      key={brand.name}
                      type="button"
                      onClick={() => {
                        setSearchQuery(brand.query);
                        setSelectedCat("all");
                        setTab("categories");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="rounded-md border border-slate-200 bg-white overflow-hidden hover:border-[#EE1C25]/60 hover:shadow-md transition-all flex flex-col"
                    >
                      <div className="h-20 flex items-center justify-center p-2.5 bg-white">
                        <img
                          src={getRealImage(brand.key)}
                          alt={brand.name}
                          className="max-h-14 max-w-full w-auto object-contain"
                        />
                      </div>
                      <span className="bg-slate-100 text-slate-700 text-[10px] font-bold py-1.5 px-2 text-center truncate">
                        {brand.name}
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTab("brands");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  aria-label="View all brands"
                  className="hidden lg:flex absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-6 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* 3. Affordable Monthly Grocery Deals! + Shwapno Coverage area */}
              <div className="grid lg:grid-cols-[1fr_360px] gap-3.5 items-stretch">
                {/* Left Monthly Deals Banner */}
                <button
                  type="button"
                  onClick={() => setTab("offers")}
                  className="relative rounded-lg overflow-hidden bg-gradient-to-r from-[#DCE8EE] via-[#F2F7F9] to-[#E8F1F5] border border-slate-200 min-h-[195px] p-6 sm:p-8 flex items-center justify-between text-left group"
                >
                  <div className="z-10 max-w-sm space-y-2">
                    <h3 className="text-2xl sm:text-3xl font-black text-[#0F354D] leading-tight">
                      {lang === "bn" ? "সাশ্রয়ী মাসিক বাজার অফার!" : "Affordable Monthly Grocery Deals!"}
                    </h3>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="bg-[#E31837] text-white text-[10px] font-black px-2 py-0.5 rounded uppercase -rotate-3">DEALS</span>
                      <span className="bg-purple-600 text-white text-[10px] font-black px-2 py-0.5 rounded uppercase rotate-2">OFFERS</span>
                      <span className="bg-[#FFD400] text-slate-950 text-[10px] font-black px-2 py-0.5 rounded uppercase -rotate-2">SAVINGS</span>
                    </div>
                  </div>
                  <div className="hidden sm:flex items-center gap-2 relative">
                    <img src={getRealImage("tomato")} alt="Produce" className="w-24 h-24 object-cover rounded-full border-4 border-white shadow-md" />
                    <img src={getRealImage("mango")} alt="Fruit" className="w-28 h-28 object-cover rounded-full border-4 border-white shadow-lg -ml-6 group-hover:scale-105 transition-transform" />
                    <img src={getRealImage("egg")} alt="Eggs" className="w-20 h-20 object-cover rounded-full border-4 border-white shadow-md -ml-5" />
                  </div>
                </button>

                {/* Right Shwapno Coverage Area Card */}
                <div className="rounded-lg border border-slate-200 bg-white overflow-hidden flex flex-col justify-between shadow-sm">
                  <div className="p-4 space-y-2.5">
                    <h3 className="text-xs font-black text-slate-900 text-center uppercase tracking-wide">
                      Shwapno Coverage area
                    </h3>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10.5px]">
                      {[
                        ["Dhaka", "337 outlets"],
                        ["Sylhet", "30 outlets"],
                        ["Chattogram", "27 outlets"],
                        ["Khulna", "21 outlets"],
                        ["Cumilla", "39 outlets"],
                        ["Gazipur", "78 outlets"],
                        ["Manikganj", "14 outlets"],
                        ["Barishal", "38 outlets"],
                      ].map(([city, cnt]) => (
                        <div key={city} className="flex justify-between border-b border-dotted border-slate-200 pb-0.5">
                          <span className="font-bold text-slate-800">{city}</span>
                          <span className="font-bold text-[#EE1C25]">{cnt}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Clean subtle dotted coverage visual strip */}
                  <div className="h-16 bg-[radial-gradient(#cbd5e1_1.2px,transparent_1.2px)] [background-size:8px_8px] bg-slate-50 border-t border-slate-100 flex items-center justify-around px-6">
                    <MapPin className="w-5 h-5 text-[#EE1C25] drop-shadow-sm" />
                    <MapPin className="w-6 h-6 text-[#059669] drop-shadow-sm -mt-3" />
                    <MapPin className="w-5 h-5 text-purple-600 drop-shadow-sm" />
                    <MapPin className="w-5 h-5 text-[#EE1C25] drop-shadow-sm -mt-2" />
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {/* ==================== CATEGORIES & FILTER TAB ==================== */}
        {tab === "categories" && (
          <section className="grid lg:grid-cols-[235px_1fr] gap-5 items-start">
            <aside className="bg-white rounded-md border border-slate-200 p-4 space-y-4 lg:sticky lg:top-28">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2.5">{t("categories", lang)}</h3>
                <div className="space-y-1 max-h-80 overflow-y-auto pr-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCat("all");
                      setSelectedSubcat("all");
                    }}
                    className={`w-full text-left px-3 py-2 rounded text-xs font-bold flex items-center justify-between ${
                      selectedCat === "all" ? "bg-[#EE1C25] text-white" : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span>🛒 {t("allCategories", lang)}</span>
                    <span>{activeProducts.length}</span>
                  </button>
                  {db.categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCat(cat.id);
                        setSelectedSubcat("all");
                      }}
                      className={`w-full text-left px-3 py-2 rounded text-xs font-bold flex items-center justify-between ${
                        selectedCat === cat.id ? "bg-[#EE1C25] text-white" : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span className="truncate">{cat.icon} {lang === "bn" ? cat.nameBn : cat.name}</span>
                      <span>{activeProducts.filter((p) => p.categoryId === cat.id).length}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="border-t border-slate-100 pt-3">
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span>{lang === "bn" ? "সর্বোচ্চ মূল্য" : "Max Price"}</span>
                  <span className="text-[#EE1C25]">{formatBDT(maxPriceFilter)}</span>
                </div>
                <input type="range" min={50} max={2500} step={50} value={maxPriceFilter} onChange={(e) => setMaxPriceFilter(Number(e.target.value))} className="w-full accent-[#EE1C25]" />
              </div>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={onlyInStock} onChange={(e) => setOnlyInStock(e.target.checked)} className="accent-[#EE1C25]" />
                {lang === "bn" ? "শুধুমাত্র স্টকে থাকা পণ্য" : "In Stock Only"}
              </label>
            </aside>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-md border border-slate-200">
                <div>
                  <h2 className="text-base font-black text-slate-900">
                    {currentCatObj ? (lang === "bn" ? currentCatObj.nameBn : currentCatObj.name) : t("allCategories", lang)}
                  </h2>
                  <p className="text-xs text-slate-500">{filteredCatalog.length} {lang === "bn" ? "টি পণ্য" : "products found"}</p>
                </div>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="px-3 py-1.5 rounded border border-slate-300 text-xs font-bold bg-white">
                  <option value="featured">Sort: Bestselling</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                </select>
              </div>
              {currentCatObj && currentCatObj.subcategories.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setSelectedSubcat("all")} className={`px-3 py-1 rounded-full text-xs font-bold border ${selectedSubcat === "all" ? "bg-[#EE1C25] text-white border-[#EE1C25]" : "bg-white border-slate-200"}`}>All</button>
                  {currentCatObj.subcategories.map((sub) => (
                    <button key={sub.id} type="button" onClick={() => setSelectedSubcat(sub.name)} className={`px-3 py-1 rounded-full text-xs font-bold border ${selectedSubcat === sub.name ? "bg-[#EE1C25] text-white border-[#EE1C25]" : "bg-white border-slate-200"}`}>
                      {lang === "bn" ? sub.nameBn : sub.name}
                    </button>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {filteredCatalog.map((p) => <ProductCard key={p.id} product={p} onSelect={setActiveProduct} />)}
              </div>
            </div>
          </section>
        )}

        {/* ==================== TODAY'S DEALS / GREAT DEALS PAGE (Full Banner Images Only) ==================== */}
        {tab === "deals" && (
          <section className="space-y-6 pb-4 w-full mx-auto">
            {/* Breadcrumb + Centered "Deals" Heading */}
            <div className="relative flex items-center justify-center py-1">
              <div className="absolute left-0 flex items-center gap-1.5 text-xs text-slate-500">
                <button type="button" onClick={() => setTab("home")} className="hover:text-[#EE1C25] font-medium">
                  {t("home", lang)}
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-bold text-slate-900">{lang === "bn" ? "ডিলস" : "Deals"}</span>
              </div>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
                {lang === "bn" ? "ডিলস" : "Deals"}
              </h1>
            </div>

            {/* 3x2 Full-Content Clickable Banner Images (No Extra Text Overlays) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {[
                { key: "Daily-needs", alt: "Your Daily Needs", action: () => openCategory("rice-staples") },
                { key: "best-deals", alt: "Best Online Deals", action: () => setTab("offers") },
                { key: "limited-offer", alt: "Limited Time Offer", action: () => setTab("new") },
                { key: "favourite-brands", alt: "Your Favorite Brands", action: () => openCategory("personal-care") },
                { key: "mega-deals", alt: "Mega Deals", action: () => openCategory("personal-care") },
                { key: "household-deals", alt: "Deals on Household Items", action: () => openCategory("household") },
              ].map((card) => (
                <button
                  key={card.key}
                  type="button"
                  onClick={card.action}
                  aria-label={card.alt}
                  className="block w-full rounded-md overflow-hidden border border-slate-200/70 bg-white shadow-sm hover:shadow-lg transition-all group focus:outline-none focus:ring-2 focus:ring-[#EE1C25]/40"
                >
                  <img
                    src={getRealImage(card.key)}
                    alt={card.alt}
                    className="w-full h-auto aspect-[16/9] object-cover block group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ==================== WINTER ESSENTIALS PAGE (Exact Screenshot + User WebP Banners) ==================== */}
        {tab === "winter" && (
          <section className="space-y-6 pb-4 w-full mx-auto">
            {/* Breadcrumb + Centered Title */}
            <div className="relative flex items-center justify-center py-1">
              <div className="absolute left-0 flex items-center gap-1.5 text-xs text-slate-500">
                <button type="button" onClick={() => setTab("home")} className="hover:text-[#EE1C25] font-medium">
                  {t("home", lang)}
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-bold text-slate-900">
                  {lang === "bn" ? "উইন্টার এসেনশিয়ালস" : "Winter Essentials"}
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
                {lang === "bn" ? "উইন্টার এসেনশিয়ালস" : "Winter Essentials"}
              </h1>
            </div>

            {/* 1. Full-width Winter Hero Banner (Pure Image, Zero Extra Text) */}
            <div className="w-full rounded-md overflow-hidden border border-slate-100 shadow-sm">
              <img
                src={getRealImage("winter-hero")}
                alt="Winter K-Beauty Skincare Hero"
                className="w-full h-auto block object-cover"
              />
            </div>

            {/* 2. Winter Skincare Heading + Imported Banner */}
            <div className="space-y-3">
              <h2 className="text-center text-sm sm:text-base font-extrabold text-slate-900">
                Winter Skincare for Healthy, Glowing Skin
              </h2>
              <div className="w-full rounded-md overflow-hidden">
                <img
                  src={getRealImage("winter-imported")}
                  alt="Imported Winter Skincare"
                  className="w-full h-auto block object-cover"
                />
              </div>
            </div>

            {/* 3. Imported Winter Skincare Products Row (3 left-aligned crisp white cards) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {pickIds([
                "p-winter-rice-facewash",
                "p-ordinary-salicylic",
                "p-ordinary-niacinamide",
              ]).map((p) => (
                <ProductCard key={p.id} product={p} onSelect={setActiveProduct} />
              ))}
            </div>

            {/* 4. K-BEAUTY Heading + Banner */}
            <div className="space-y-3 pt-2">
              <h2 className="text-center text-sm sm:text-base font-extrabold text-slate-900 uppercase tracking-wide">
                K-BEAUTY, YOUR GLOW YOUR WAY
              </h2>
              <button
                type="button"
                onClick={() => openCategory("personal-care")}
                className="block w-full rounded-md overflow-hidden hover:opacity-95 transition-opacity"
                aria-label="Shop K-Beauty"
              >
                <img
                  src={getRealImage("winter-k-beauty")}
                  alt="K-Beauty Your Glow Your Way"
                  className="w-full h-auto block object-cover"
                />
              </button>
            </div>
          </section>
        )}

        {/* ==================== DEALS ON UNILEVER PAGE (Exact Screenshot + User PNG Banner) ==================== */}
        {tab === "unilever" && (() => {
          const unileverBrands = ["unilever", "surf excel", "lifebuoy", "domex", "pepsodent", "closeup", "sunsilk", "vim", "rin", "wheel", "axe"];
          const list = activeProducts.filter((p) => {
            const brandLow = p.brand.toLowerCase();
            const nameLow = p.name.toLowerCase();
            return unileverBrands.some((b) =>
              b === "rin"
                ? /\brin\b/.test(nameLow) || brandLow === "rin"
                : brandLow.includes(b) || nameLow.includes(b)
            );
          });
          const sorted = [...list];
          if (unileverSort === "best_sale") sorted.sort((a, b) => b.soldCount - a.soldCount);
          else if (unileverSort === "price_asc") sorted.sort((a, b) => a.price - b.price);
          else if (unileverSort === "price_desc") sorted.sort((a, b) => b.price - a.price);
          else if (unileverSort === "newest") sorted.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));

          return (
            <section className="space-y-5 pb-4 w-full mx-auto">
              {/* Breadcrumb + Centered Title */}
              <div className="relative flex items-center justify-center py-1">
                <div className="absolute left-0 flex items-center gap-1.5 text-xs text-slate-500">
                  <button type="button" onClick={() => setTab("home")} className="hover:text-[#EE1C25] font-medium">
                    {t("home", lang)}
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-bold text-slate-900">Deals On Unilever</span>
                </div>
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  Deals On Unilever
                </h1>
              </div>

              {/* Full-width Pure Unilever Hero Banner (Zero Extra Text Overlay) */}
              <div className="w-full rounded-md overflow-hidden">
                <img
                  src={getRealImage("unilever-hero")}
                  alt="Deals On Unilever"
                  className="w-full h-auto block object-cover"
                />
              </div>

              {/* Sort By Pills + Blue Countdown Timer Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 py-1 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-bold text-slate-800 mr-1">Sort By :</span>
                  {[
                    { id: "default", label: "Default" },
                    { id: "best_sale", label: "Best sale" },
                    { id: "price_asc", label: "Price asc" },
                    { id: "price_desc", label: "Price desc" },
                    { id: "newest", label: "Newest" },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setUnileverSort(s.id as typeof unileverSort)}
                      className={`px-3 py-1 rounded text-[11px] font-bold border transition-colors ${
                        unileverSort === s.id
                          ? "bg-[#FFD400] border-[#FFD400] text-slate-950 shadow-sm"
                          : "bg-white border-slate-200 text-slate-700 hover:border-slate-400"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                {/* Right Blue Countdown Boxes (Exact Screenshot Match!) */}
                <div className="flex items-center gap-1.5">
                  <div className="text-right leading-tight mr-1">
                    <p className="text-[10px] font-bold text-slate-800">Hurry Up!</p>
                    <p className="text-[9px] font-semibold text-slate-500">Sales Ends In</p>
                  </div>
                  {[
                    { v: pad2(countdown.d), lbl: "DAYS" },
                    { v: pad2(countdown.h), lbl: "HOURS" },
                    { v: pad2(countdown.m), lbl: "MINUTES" },
                    { v: pad2(countdown.s), lbl: "SECONDS" },
                  ].map((box) => (
                    <div key={box.lbl} className="bg-[#1D72C8] text-white rounded px-2 py-1 text-center min-w-[34px] leading-none shadow-sm">
                      <div className="font-mono font-black text-xs">{box.v}</div>
                      <div className="text-[6.5px] font-bold opacity-85 mt-0.5">{box.lbl}</div>
                    </div>
                  ))}
                  <span className="border border-[#1D72C8] text-[#1D72C8] rounded px-2 py-1.5 text-[10px] font-extrabold leading-none">
                    Left
                  </span>
                </div>
              </div>

              {/* 6-Column Unilever Products Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {sorted.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    onSelect={setActiveProduct}
                    badgeLabel={p.isNewArrival ? "New" : "Most Picked"}
                  />
                ))}
              </div>
            </section>
          );
        })()}

        {/* ==================== BUY & SAVE MORE PAGE (Exact Screenshot + User PNG Banners) ==================== */}
        {tab === "buy_save" && (() => {
          const bundleBadgeMap: Record<string, "Buy & Save" | "B1G1" | "B2G1" | "B3G1"> = {
            "p-odofresh-combo": "Buy & Save",
            "p-himalaya-fw-b1g1": "B1G1",
            "p-mrwhite-2kg": "Buy & Save",
            "p-lafz-shampoo-b1g1": "B1G1",
            "p-kumarika-soap-b3g1": "B3G1",
            "p-safehands-b2g1": "B2G1",
            "p-sensodyne-brush-b2g1": "B2G1",
            "p-godrej-jasmine-b3g1": "B3G1",
            "p-vaseline-combo": "Buy & Save",
            "p-olympic-noodles-b2g1": "B2G1",
          };
          const bundleIds = Object.keys(bundleBadgeMap);
          const list = [
            ...pickIds(bundleIds),
            ...activeProducts.filter(
              (p) => !bundleIds.includes(p.id) && (p.name.toLowerCase().includes("buy") || p.name.toLowerCase().includes("combo") || p.tags.includes("bogo"))
            ),
          ];

          return (
            <section className="space-y-5 pb-4 w-full mx-auto">
              {/* Breadcrumb + Centered Title */}
              <div className="relative flex items-center justify-center py-1">
                <div className="absolute left-0 flex items-center gap-1.5 text-xs text-slate-500">
                  <button type="button" onClick={() => setTab("home")} className="hover:text-[#EE1C25] font-medium">
                    {t("home", lang)}
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-bold text-slate-900">Buy &amp; Save More</span>
                </div>
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  Buy &amp; Save More
                </h1>
              </div>

              {/* 1. Full-width Pure Hero Banner */}
              <div className="w-full rounded-md overflow-hidden">
                <img
                  src={getRealImage("buy&savemore-hero")}
                  alt="Buy More, Save More"
                  className="w-full h-auto block object-cover"
                />
              </div>

              {/* 2. Section Heading + Discover Banner */}
              <div className="space-y-3">
                <h2 className="text-center text-sm sm:text-base font-extrabold text-slate-900">
                  Buy &amp; Save More Deals
                </h2>
                <div className="w-full rounded-md overflow-hidden">
                  <img
                    src={getRealImage("buy&savemore-discover-banner")}
                    alt="Discover Shwapno Grocery, Experience Excellence"
                    className="w-full h-auto block object-cover"
                  />
                </div>
              </div>

              {/* 3. 6-Column Value-Bundle Grid with Buy & Save / B1G1 / B2G1 / B3G1 Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {list.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    onSelect={setActiveProduct}
                    badgeLabel={bundleBadgeMap[p.id] || "Buy & Save"}
                  />
                ))}
              </div>
            </section>
          );
        })()}

        {/* ==================== ALL BRANDS PAGE (Exact Screenshot + 29 Real Logos) ==================== */}
        {tab === "brands" && (() => {
          const allBrands = [
            { name: "Arla Dano", key: "dano", query: "Dano" },
            { name: "German Butcher", key: "butcher", query: "Beef" },
            { name: "Square Toiletries Ltd", key: "square", query: "Radhuni" },
            { name: "Shwapno", key: "shwapno", query: "Shwapno" },
            { name: "ACI", key: "aci", query: "ACI" },
            { name: "Unilever", key: "unilever", query: "Unilever" },
            { name: "Himalaya", key: "himalaya", query: "Himalaya" },
            { name: "Nestle", key: "nestle", query: "Nescafe" },
            { name: "Marico", key: "marico", query: "" },
            { name: "MGI", key: "mgi", query: "Fresh" },
            { name: "Golden Harvest", key: "harvest", query: "Golden Harvest" },
            { name: "Rupchanda", key: "rupchada", query: "Rupchanda" },
            { name: "Ispahani", key: "ispahani", query: "Ispahani" },
            { name: "Remark HB", key: "remark", query: "" },
            { name: "Reckitt", key: "rechkitt", query: "Dettol" },
            { name: "Pusti", key: "pusti", query: "Pusti" },
            { name: "Pran", key: "pran", query: "Pran" },
            { name: "Radhuni", key: "radhuni", query: "Radhuni" },
            { name: "Kelloggs", key: "kellogs", query: "" },
            { name: "Red Cow", key: "red-cow", query: "Milk" },
            { name: "Colgate", key: "colgate", query: "Toothpaste" },
            { name: "Nescafe", key: "nescafe", query: "Nescafe" },
            { name: "Savlon", key: "savlon", query: "Savlon" },
            { name: "Aarong", key: "aarong", query: "Aarong" },
            { name: "Dabur", key: "dabur", query: "Honey" },
            { name: "Ruchi", key: "ruchi", query: "Ruchi" },
            { name: "Polar", key: "polar", query: "Ice Cream" },
            { name: "Haque", key: "haque", query: "Biscuit" },
            { name: "Dekko", key: "dekko", query: "Chips" },
          ];

          return (
            <section className="space-y-5 pb-4 w-full mx-auto">
              {/* Breadcrumb + Centered Title */}
              <div className="relative flex items-center justify-center py-1">
                <div className="absolute left-0 flex items-center gap-1.5 text-xs text-slate-500">
                  <button type="button" onClick={() => setTab("home")} className="hover:text-[#EE1C25] font-medium">
                    {t("home", lang)}
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-bold text-slate-900">All Brands</span>
                </div>
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  All Brands
                </h1>
              </div>

              {/* 6-Column Real Brand Logos Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
                {allBrands.map((b) => (
                  <button
                    key={b.name}
                    type="button"
                    onClick={() => {
                      setSearchQuery(b.query);
                      setSelectedCat("all");
                      setSelectedSubcat("all");
                      setTab("categories");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="group rounded-md border border-slate-200 bg-white overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-[#EE1C25]/60 hover:shadow-md transition-all flex flex-col"
                  >
                    <div className="h-[118px] sm:h-[130px] flex items-center justify-center p-3 bg-white">
                      <img
                        src={getRealImage(b.key)}
                        alt={b.name}
                        className="max-h-full max-w-full w-auto h-auto object-contain group-hover:scale-105 transition-transform duration-200"
                      />
                    </div>
                    <span className="bg-[#EEF0F3] text-slate-800 text-[11px] font-bold py-1.5 px-2 text-center truncate w-full">
                      {b.name}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          );
        })()}

        {/* ==================== WOMEN'S CORNER PAGE (Exact Screenshot + User JPEG Banners) ==================== */}
        {tab === "womens" && (() => {
          const womensIds = [
            "p-wm-freedom-8",
            "p-wm-whisper-xl",
            "p-wm-senora-10",
            "p-wm-senora-feather",
            "p-wm-senora-conf",
            "p-wm-sofy-15",
            "p-wm-freedom-combo",
            "p-wm-sofy-290",
            "p-wm-sofy-cool-xl",
            "p-wm-sofy-8",
            "p-wm-veet-100g",
            "p-wm-veet-sensitive",
          ];
          const list = pickIds(womensIds);

          return (
            <section className="space-y-5 pb-4 w-full mx-auto">
              {/* Breadcrumb + Centered Title */}
              <div className="relative flex items-center justify-center py-1">
                <div className="absolute left-0 flex items-center gap-1.5 text-xs text-slate-500">
                  <button type="button" onClick={() => setTab("home")} className="hover:text-[#EE1C25] font-medium">
                    {t("home", lang)}
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-bold text-slate-900">Women&apos;s Care Collection</span>
                </div>
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  Women&apos;s Care Collection
                </h1>
              </div>

              {/* 1. Full-width Pure Women's Corner Hero Banner */}
              <div className="w-full rounded-md overflow-hidden">
                <img
                  src={getRealImage("womens-hero")}
                  alt="Women's Corner"
                  className="w-full h-auto block object-cover"
                />
              </div>

              {/* 2. Section Heading + Exclusive Banner */}
              <div className="space-y-3">
                <h2 className="text-center text-sm sm:text-base font-extrabold text-slate-900">
                  Ladies&apos; Care Essentials
                </h2>
                <div className="w-full rounded-md overflow-hidden">
                  <img
                    src={getRealImage("womens-exclusive")}
                    alt="Exclusively Yours, Always"
                    className="w-full h-auto block object-cover"
                  />
                </div>
              </div>

              {/* 3. 6-Column Women's Care Products Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {list.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    onSelect={setActiveProduct}
                    badgeLabel={p.id === "p-wm-freedom-combo" ? "Buy & Save" : "Most Picked"}
                  />
                ))}
              </div>
            </section>
          );
        })()}

        {/* ==================== NEW ARRIVALS TAB ==================== */}
        {tab === "new" && (
          <section className="space-y-4">
            <div className="bg-emerald-700 rounded-md p-6 text-white">
              <h1 className="text-2xl font-black">{t("newArrivals", lang)}</h1>
              <p className="text-xs text-emerald-100">Freshly stocked products across all categories.</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {newArrivals.map((p) => <ProductCard key={p.id} product={p} onSelect={setActiveProduct} />)}
            </div>
          </section>
        )}

        {/* ==================== OFFERS & COUPONS TAB ==================== */}
        {tab === "offers" && (
          <section className="space-y-6">
            <div className="grid md:grid-cols-2 gap-3">
              {db.coupons.filter((c) => c.isActive).map((c) => (
                <div key={c.id} className="bg-white rounded-md border-2 border-dashed border-[#EE1C25]/50 p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-black text-slate-900">{lang === "bn" ? c.titleBn : c.title}</p>
                    <p className="text-xs text-slate-600">{lang === "bn" ? c.descriptionBn : c.description}</p>
                  </div>
                  <button type="button" onClick={() => handleCopyCoupon(c.code)} className="px-3.5 py-2 rounded bg-slate-900 text-[#FFD400] font-mono font-black text-xs flex items-center gap-1.5 shrink-0">
                    {c.code} {copiedCode === c.code ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {offerProducts.map((p) => <ProductCard key={p.id} product={p} onSelect={setActiveProduct} />)}
            </div>
          </section>
        )}

        {/* ==================== BRANCHES TAB ==================== */}
        {tab === "branches" && (
          <section className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {db.branches.map((b) => (
              <div key={b.id} className="bg-white rounded-md border border-slate-200 p-4 space-y-2 shadow-sm">
                <div className="flex justify-between gap-2">
                  <h3 className="font-extrabold text-sm text-slate-900">{lang === "bn" ? b.nameBn : b.name}</h3>
                  {b.isOpen24h && <span className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-100 text-emerald-700">24H</span>}
                </div>
                <p className="text-xs text-slate-600 flex items-start gap-1.5"><MapPin className="w-4 h-4 text-[#EE1C25] shrink-0" /> {lang === "bn" ? b.addressBn : b.address}</p>
                <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5"><Clock className="w-4 h-4 text-emerald-600" /> {b.hours}</p>
                <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5"><Phone className="w-4 h-4 text-amber-600" /> {b.phone}</p>
              </div>
            ))}
          </section>
        )}

        {/* ==================== CAREERS TAB ==================== */}
        {tab === "careers" && (
          <section className="space-y-4">
            <div className="bg-slate-50 rounded-md border border-slate-200 p-4 flex items-center justify-between">
              <h1 className="text-lg font-black flex items-center gap-2"><Briefcase className="w-5 h-5 text-[#EE1C25]" /> {t("careers", lang)}</h1>
              <span className="text-xs font-bold bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full">{db.jobs.filter((j) => j.isOpen).length} Open Positions</span>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {db.jobs.filter((j) => j.isOpen).map((job) => (
                <div key={job.id} className="bg-white rounded-md border border-slate-200 p-5 flex flex-col justify-between gap-3 shadow-sm">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-bold">
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">{job.type}</span>
                      <span className="text-[#EE1C25]">{job.salaryRange}</span>
                    </div>
                    <h3 className="font-black text-slate-900">{lang === "bn" ? job.titleBn : job.title}</h3>
                    <p className="text-xs text-slate-500">{job.department} • {job.branch}</p>
                    <p className="text-xs text-slate-600">{lang === "bn" ? job.descriptionBn : job.description}</p>
                  </div>
                  <button type="button" onClick={() => setApplyingJob(job)} className="w-full py-2 rounded-full bg-[#EE1C25] hover:bg-[#B91C1C] text-white text-xs font-bold">
                    {t("applyJob", lang)}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Exact Shwapno Light-Gray Footer */}
      <footer className="bg-[#F3F4F6] border-t border-slate-200 text-slate-700 mt-4">
        <div className="max-w-[1360px] mx-auto px-4 py-8 grid sm:grid-cols-2 lg:grid-cols-5 gap-6 text-[11px]">
          <div className="space-y-2">
            <img
              src={getRealImage("shwapno_logo")}
              alt="Shwapno Logo"
              className="h-11 w-auto rounded shadow-sm border border-slate-300 bg-white object-contain"
            />
            <p className="font-bold text-slate-900 pt-1">Always Here for You</p>
            <p className="text-slate-600">Call Us: 16469 (8am-10pm, Everyday)</p>
            <p className="text-slate-600">Email Us: queries@acilogistics.net</p>
            <p className="font-extrabold text-[10px] text-slate-800 pt-0.5">ACI SHWAPNO E-COMMERCE LIMITED</p>
          </div>

          <div>
            <h4 className="font-bold text-slate-900 mb-2">Information</h4>
            <ul className="space-y-1.5 text-slate-600">
              <li><button type="button" onClick={() => setTab("branches")} className="hover:text-[#EE1C25]">Office Address</button></li>
              <li><button type="button" onClick={() => setTab("offers")} className="hover:text-[#EE1C25]">Shipping &amp; returns</button></li>
              <li><button type="button" onClick={() => setTab("careers")} className="hover:text-[#EE1C25]">About us</button></li>
              <li><button type="button" onClick={() => setTab("branches")} className="hover:text-[#EE1C25]">Terms &amp; Condition</button></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-slate-900 mb-2">Customer Service</h4>
            <ul className="space-y-1.5 text-slate-600">
              <li><button type="button" onClick={() => setTab("branches")} className="hover:text-[#EE1C25]">Contact Us</button></li>
              <li><button type="button" onClick={() => setTrackOpen(true)} className="hover:text-[#EE1C25]">Track Order</button></li>
              <li><button type="button" onClick={() => setTab("careers")} className="hover:text-[#EE1C25]">Careers</button></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-slate-900 mb-2">My Account</h4>
            <ul className="space-y-1.5 text-slate-600">
              <li><button type="button" onClick={() => setTrackOpen(true)} className="hover:text-[#EE1C25]">My Orders</button></li>
              <li><button type="button" onClick={() => setWishlistOpen(true)} className="hover:text-[#EE1C25]">Wishlist</button></li>
              <li><button type="button" onClick={() => setTab("deals")} className="hover:text-[#EE1C25]">Weekday Deals</button></li>
            </ul>
          </div>

          <div className="space-y-3">
            <div>
              <h4 className="font-bold text-slate-900 mb-2">Pay With</h4>
              <div className="flex flex-wrap gap-1">
                {["MasterCard", "VISA", "AMEX", "bKash", "Nagad", "Rocket"].map((pm) => (
                  <span key={pm} className="px-1.5 py-0.5 rounded border border-slate-200 bg-white font-bold text-[9px] text-slate-800">
                    {pm}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 mb-1.5">Follow Us</h4>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded bg-[#1877F2] text-white font-black text-xs flex items-center justify-center">f</span>
                <span className="w-6 h-6 rounded bg-[#FF0000] text-white font-black text-[10px] flex items-center justify-center">▶</span>
              </div>
            </div>
          </div>
        </div>
        <div className="bg-white border-t border-slate-200 py-2.5 text-center text-[11px] font-medium text-slate-600">
          Copyright © 2026
        </div>
      </footer>

      {/* Job Apply Modal */}
      {applyingJob && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60" onClick={() => setApplyingJob(null)} />
          <form onSubmit={handleJobSubmit} className="relative w-full max-w-md bg-white rounded-xl p-6 shadow-2xl space-y-3 animate-pop-in">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-lg text-slate-900">Apply: {applyingJob.title}</h3>
              <button type="button" onClick={() => setApplyingJob(null)} className="p-1 rounded-full hover:bg-slate-100"><X className="w-5 h-5" /></button>
            </div>
            <input required placeholder="Full Name *" value={appForm.fullName} onChange={(e) => setAppForm({ ...appForm, fullName: e.target.value })} className="w-full px-3 py-2 rounded border border-slate-300 text-sm" />
            <input required placeholder="Phone Number *" value={appForm.phone} onChange={(e) => setAppForm({ ...appForm, phone: e.target.value })} className="w-full px-3 py-2 rounded border border-slate-300 text-sm" />
            <input type="email" placeholder="Email Address" value={appForm.email} onChange={(e) => setAppForm({ ...appForm, email: e.target.value })} className="w-full px-3 py-2 rounded border border-slate-300 text-sm" />
            <input placeholder="Experience" value={appForm.experience} onChange={(e) => setAppForm({ ...appForm, experience: e.target.value })} className="w-full px-3 py-2 rounded border border-slate-300 text-sm" />
            <textarea rows={2} placeholder="Short note" value={appForm.message} onChange={(e) => setAppForm({ ...appForm, message: e.target.value })} className="w-full px-3 py-2 rounded border border-slate-300 text-sm" />
            <button type="submit" className="w-full py-2.5 rounded-full bg-[#EE1C25] hover:bg-[#B91C1C] text-white font-extrabold text-sm">Submit Application</button>
          </form>
        </div>
      )}

      {/* Drawers & Modals */}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} onCheckout={() => { setCartOpen(false); setCheckoutOpen(true); }} />
      <WishlistDrawer open={wishlistOpen} onClose={() => setWishlistOpen(false)} onSelectProduct={setActiveProduct} />
      <CheckoutModal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} onOrderPlaced={(order) => { setTrackOrderId(order.id); setTrackOpen(true); }} />
      <OrderTrackingModal open={trackOpen} onClose={() => setTrackOpen(false)} initialOrderId={trackOrderId} />
      <ProductDetailModal product={activeProduct} onClose={() => setActiveProduct(null)} />
      <ChatbotWidget onSelectProduct={setActiveProduct} />
    </div>
  );
}
