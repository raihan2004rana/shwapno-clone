"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Copy,
  CreditCard,
  Flame,
  Headphones,
  Heart,
  HelpCircle,
  Menu,
  Mic,
  MicOff,
  Phone,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  User,
  X,
} from "lucide-react";
import { JobPosting, Product } from "@/lib/types";
import { formatBDT, t } from "@/lib/i18n";
import { getBannerImage, getRealImage, resolveProductImage } from "@/lib/imageAssets";
import { BrandLogo } from "./BrandLogo";
import { ProductCard } from "./ProductCard";
import { CartDrawer } from "./CartDrawer";
import { WishlistDrawer } from "./WishlistDrawer";
import { BazarListDrawer } from "./BazarListDrawer";
import { CheckoutModal } from "./CheckoutModal";
import { OrderTrackingModal } from "./OrderTrackingModal";
import { ProductDetailView } from "./ProductDetailView";
import { QuickCategoryView, QuickCollectionConfig } from "./QuickCategoryView";
import { OutletsPageView } from "./OutletsPageView";
import { DeliveryLocationModal } from "./DeliveryLocationModal";
import { CampaignDetailsView } from "./CampaignDetailsView";
import { ChatbotWidget } from "./ChatbotWidget";
import { FREE_DELIVERY_THRESHOLD, useStore } from "./StoreProvider";

export type StorefrontTab = "home" | "categories" | "deals" | "winter" | "unilever" | "buy_save" | "brands" | "womens" | "new" | "offers" | "campaign" | "branches" | "careers";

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

// Crisp monochrome outline icons matching the exact 11 Shwapno category icons
const icoProps = {
  className: "w-[20px] h-[20px] shrink-0",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.4,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true as const,
};

const CAT_ICONS = {
  food: (
    <svg {...icoProps}>
      <path d="M5 10.5h14l-1 10.5H6L5 10.5z" />
      <path d="M5 10.5L7 8h10l2 2.5" />
      <path d="M8.5 10.5V6.2c0-1.2.8-2 2-2s2 .8 2 2" />
      <path d="M12.5 10.5V5.2c0-1 .7-1.7 1.6-1.7" />
      <path d="M15.5 10.5l1.6-4.2" />
      <path d="M8 10.5L6.5 6.8" />
      <path d="M9 14.5h6M12 10.5v10.5" strokeOpacity={0.35} />
    </svg>
  ),
  babyCare: (
    <svg {...icoProps}>
      <rect x="13" y="9" width="5.5" height="11" rx="1.5" />
      <path d="M14.2 9V7.2h3.1V9" />
      <path d="M15 7.2c0-1.2.3-2 .75-2s.75.8.75 2" />
      <path d="M13 13h2.2M13 15.8h2.2" />
      <path d="M6.2 15.2a3.8 3.8 0 0 1 6.2-5.1" />
      <circle cx="8.2" cy="17.8" r="2.2" />
      <path d="M7.1 17.8a1.1 1.1 0 1 0 2.2 0" />
      <path d="M8.8 11.2c.6-2.5 1.8-5 3.6-5.2" />
      <circle cx="11.2" cy="7.2" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  ),
  diapers: (
    <svg {...icoProps}>
      <path d="M4.5 6.5h15v4.2c0 4.6-2.9 8.3-7.5 8.8-4.6-.5-7.5-4.2-7.5-8.8V6.5z" />
      <path d="M4.5 9.8h15" />
      <path d="M4.5 9.8c2.6.5 4.4 2.8 4.4 6.2v2.4" />
      <path d="M19.5 9.8c-2.6.5-4.4 2.8-4.4 6.2v2.4" />
      <path d="M4.5 7.2h2.4v2.6H4.5zM17.1 7.2h2.4v2.6h-2.4z" />
      <path d="M12 14.9s-1.8-1.1-1.8-2.3a1 1 0 0 1 1.8-.6 1 1 0 0 1 1.8.6c0 1.2-1.8 2.3-1.8 2.3z" />
    </svg>
  ),
  cleaning: (
    <svg {...icoProps}>
      <path d="M4.5 10.5h6.5l-1 9.5h-4.5l-1-9.5z" />
      <path d="M4.5 10.5c0-1.6 1.5-2.6 3.25-2.6s3.25 1 3.25 2.6" />
      <path d="M5.5 14h4.5" strokeOpacity={0.5} />
      <path d="M16 4v10" />
      <path d="M14 14h4l2 6h-8l2-6z" />
      <path d="M14.5 17v3M16 16.5V20M17.5 17v3" />
    </svg>
  ),
  pet: (
    <svg {...icoProps}>
      <path d="M3.5 18.5h17l-2.4-7.5C17.2 8.2 14.8 6.5 12 6.5s-5.2 1.7-6.1 4.5l-2.4 7.5z" />
      <path d="M3 18.5h18v1.8H3z" />
      <circle cx="12" cy="14.6" r="1.4" />
      <circle cx="10.2" cy="12.2" r="0.7" fill="currentColor" stroke="none" />
      <circle cx="12" cy="11.4" r="0.7" fill="currentColor" stroke="none" />
      <circle cx="13.8" cy="12.2" r="0.7" fill="currentColor" stroke="none" />
    </svg>
  ),
  beauty: (
    <svg {...icoProps}>
      <circle cx="10.8" cy="15.8" r="4.2" />
      <circle cx="10.8" cy="15.8" r="2.7" />
      <path d="M5 19.8v-8.8" />
      <path d="M3.7 7.8h2.6l-.5 3.2H4.2L3.7 7.8z" />
      <path d="M3.7 7.8V4.8c0-.5.6-.8 1.3-.8s1.3.3 1.3.8v3" />
      <rect x="16.5" y="12.5" width="3.8" height="7.5" rx="0.5" />
      <path d="M17.1 12.5v-4l2.6-2v6" />
    </svg>
  ),
  fashion: (
    <svg {...icoProps}>
      <path d="M9 4.5l1.3 2.5h3.4L15 4.5" />
      <path d="M9 4.5L6.5 7.5l2 3.2" />
      <path d="M15 4.5l2.5 3-2 3.2" />
      <path d="M8.5 10.7h7L19 19.8H5l3.5-9.1z" />
      <path d="M8.5 12.5h7" />
      <path d="M10.5 12.5L9 19.6M13.5 12.5l1.5 7.1" strokeOpacity={0.45} />
    </svg>
  ),
  kitchen: (
    <svg {...icoProps}>
      <path d="M5.5 12h13v5.8a2.2 2.2 0 0 1-2.2 2.2H7.7a2.2 2.2 0 0 1-2.2-2.2V12z" />
      <path d="M4.5 12h15" />
      <path d="M6.2 12C6.2 8.2 8.8 6.5 12 6.5s5.8 1.7 5.8 5.5" />
      <path d="M10.2 6.5V5h3.6v1.5" />
      <path d="M3.5 14h2M18.5 14h2" />
      <rect x="9.5" y="14.5" width="5" height="3.2" rx="0.7" />
      <circle cx="12" cy="16.1" r="0.6" fill="currentColor" stroke="none" />
      <path d="M15.8 5.2c.5-.8.2-1.6-.2-2.2" />
    </svg>
  ),
  stationeries: (
    <svg {...icoProps}>
      <path d="M7.5 10h11v9.5a1.5 1.5 0 0 1-1.5 1.5H9a1.5 1.5 0 0 1-1.5-1.5V10z" />
      <path d="M7.5 13H5.2a1.2 1.2 0 0 0-1.2 1.2v2.6a1.2 1.2 0 0 0 1.2 1.2h2.3" />
      <path d="M9.5 10V5.2l1.2-2 1.2 2V10" />
      <path d="M13.2 10V4h2.6v6" />
      <path d="M14.3 5.8h1.5M14.3 7.8h1.5" />
    </svg>
  ),
  toys: (
    <svg {...icoProps}>
      <circle cx="7.4" cy="6.4" r="1.9" />
      <circle cx="13.6" cy="6.4" r="1.9" />
      <circle cx="10.5" cy="9.2" r="3.4" />
      <circle cx="9.4" cy="8.5" r="0.45" fill="currentColor" stroke="none" />
      <circle cx="11.6" cy="8.5" r="0.45" fill="currentColor" stroke="none" />
      <path d="M10 10.2h1" />
      <path d="M6.8 14.5c0-1.9 1.6-2.9 3.7-2.9s3.7 1 3.7 2.9v1.8a3.7 3.7 0 0 1-7.4 0v-1.8z" />
      <circle cx="6.2" cy="18.2" r="1.6" />
      <circle cx="14.2" cy="18.2" r="1.6" />
      <rect x="16.2" y="14.8" width="4.4" height="4.4" rx="0.6" />
      <path d="M18.4 16v2" />
    </svg>
  ),
  gadget: (
    <svg {...icoProps}>
      <rect x="10.5" y="4" width="9" height="16" rx="1.6" />
      <path d="M10.5 7.2h9M10.5 16.8h9" />
      <circle cx="15" cy="18.4" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="5.2" cy="9.2" r="1.3" />
      <circle cx="7.9" cy="11" r="1.1" />
      <path d="M5.2 10.5v8.5M7.9 12.1v6.9" />
    </svg>
  ),
};

// 3-Level Cascading Category Mega Menu (exact shwapno.com structure)
type MegaLeaf = { label: string; labelBn?: string; catId: string; tabId?: StorefrontTab };
type MegaSub = { label: string; labelBn?: string; catId: string; tabId?: StorefrontTab; children?: MegaLeaf[] };
type MegaCat = {
  label: string;
  labelBn: string;
  icon: React.ReactNode;
  catId: string;
  children: MegaSub[];
};

const SIDEBAR_ITEMS: MegaCat[] = [
  {
    label: "Food",
    labelBn: "খাদ্যপণ্য",
    icon: CAT_ICONS.food,
    catId: "rice-staples",
    children: [
      {
        label: "Fruits & Vegetables",
        catId: "fresh-produce",
        children: [
          { label: "Fresh Fruits", catId: "fresh-produce" },
          { label: "Fresh Vegetables", catId: "fresh-produce" },
          { label: "Dry Fruits", catId: "fresh-produce" },
          { label: "Dry Vegetables", catId: "fresh-produce" },
        ],
      },
      {
        label: "Meat & Fish",
        catId: "meat-fish",
        children: [
          { label: "Beef & Mutton", catId: "meat-fish" },
          { label: "Chicken & Poultry", catId: "meat-fish" },
          { label: "Fresh Fish", catId: "meat-fish" },
          { label: "Frozen Fish", catId: "meat-fish" },
        ],
      },
      { label: "Eggs", catId: "dairy-eggs" },
      {
        label: "Baking Needs",
        catId: "spices-sauces",
        children: [
          { label: "Flour & Atta", catId: "rice-staples" },
          { label: "Baking Powder & Yeast", catId: "spices-sauces" },
          { label: "Sugar & Sweeteners", catId: "rice-staples" },
          { label: "Cake & Dessert Mixes", catId: "snacks-bakery" },
        ],
      },
      {
        label: "Drinks",
        catId: "beverages",
        children: [
          { label: "Soft Drinks", catId: "beverages" },
          { label: "Juices", catId: "beverages" },
          { label: "Tea & Coffee", catId: "beverages" },
          { label: "Mineral Water", catId: "beverages" },
        ],
      },
      {
        label: "Snacks",
        catId: "snacks-bakery",
        children: [
          { label: "Biscuits & Cookies", catId: "snacks-bakery" },
          { label: "Chips & Chanachur", catId: "snacks-bakery" },
          { label: "Nuts & Seeds", catId: "snacks-bakery" },
          { label: "Bakery & Bread", catId: "snacks-bakery" },
        ],
      },
      {
        label: "Frozen",
        catId: "snacks-bakery",
        children: [
          { label: "Chicken Nuggets", catId: "snacks-bakery" },
          { label: "Paratha & Roti", catId: "snacks-bakery" },
          { label: "Samosa & Singara", catId: "snacks-bakery" },
          { label: "French Fries", catId: "snacks-bakery" },
        ],
      },
      {
        label: "Canned Food",
        catId: "spices-sauces",
        children: [
          { label: "Canned Vegetables", catId: "spices-sauces" },
          { label: "Canned Fruits", catId: "spices-sauces" },
          { label: "Sardines & Tuna", catId: "meat-fish" },
        ],
      },
      { label: "Ice Cream", catId: "dairy-eggs" },
      { label: "Candy & Chocolate", catId: "snacks-bakery" },
      {
        label: "Dairy",
        catId: "dairy-eggs",
        children: [
          { label: "Liquid Milk", catId: "dairy-eggs" },
          { label: "Powder Milk", catId: "dairy-eggs" },
          { label: "Yogurt & Curd", catId: "dairy-eggs" },
          { label: "Butter & Cheese", catId: "dairy-eggs" },
        ],
      },
      {
        label: "Breakfast",
        catId: "snacks-bakery",
        children: [
          { label: "Cereals & Oats", catId: "snacks-bakery" },
          { label: "Bread & Jam", catId: "snacks-bakery" },
          { label: "Honey & Spreads", catId: "spices-sauces" },
          { label: "Noodles & Pasta", catId: "snacks-bakery" },
        ],
      },
      {
        label: "Sauces & Pickles",
        catId: "spices-sauces",
        children: [
          { label: "Tomato Sauce", catId: "spices-sauces" },
          { label: "Soy & Chili Sauce", catId: "spices-sauces" },
          { label: "Pickles (Achar)", catId: "spices-sauces" },
          { label: "Mayonnaise & Dressings", catId: "spices-sauces" },
        ],
      },
      {
        label: "Cooking",
        catId: "rice-staples",
        children: [
          { label: "Rice (Chal)", catId: "rice-staples" },
          { label: "Oil & Ghee", catId: "rice-staples" },
          { label: "Lentils (Dal)", catId: "rice-staples" },
          { label: "Spices & Masala", catId: "spices-sauces" },
          { label: "Salt & Sugar", catId: "rice-staples" },
        ],
      },
    ],
  },
  {
    label: "Baby Food & Care",
    labelBn: "বেবি ফুড ও কেয়ার",
    icon: CAT_ICONS.babyCare,
    catId: "baby-care",
    children: [
      {
        label: "Baby Food",
        catId: "baby-care",
        children: [
          { label: "Infant Formula", catId: "baby-care" },
          { label: "Baby Cereal", catId: "baby-care" },
          { label: "Purees & Snacks", catId: "baby-care" },
        ],
      },
      {
        label: "Baby Bath & Skincare",
        catId: "baby-care",
        children: [
          { label: "Baby Lotion & Cream", catId: "baby-care" },
          { label: "Baby Shampoo & Wash", catId: "baby-care" },
          { label: "Baby Oil & Powder", catId: "baby-care" },
        ],
      },
      { label: "Baby Wipes & Tissue", catId: "baby-care" },
      {
        label: "Feeding Essentials",
        catId: "baby-care",
        children: [
          { label: "Feeding Bottles", catId: "baby-care" },
          { label: "Pacifiers & Teethers", catId: "baby-care" },
        ],
      },
    ],
  },
  {
    label: "Diapers",
    labelBn: "ডায়াপার",
    icon: CAT_ICONS.diapers,
    catId: "baby-care",
    children: [
      {
        label: "Tape Diapers",
        catId: "baby-care",
        children: [
          { label: "Newborn", catId: "baby-care" },
          { label: "Small / Medium", catId: "baby-care" },
          { label: "Large / XL", catId: "baby-care" },
        ],
      },
      {
        label: "Pant Diapers",
        catId: "baby-care",
        children: [
          { label: "Small / Medium", catId: "baby-care" },
          { label: "Large / XL / XXL", catId: "baby-care" },
        ],
      },
      { label: "Adult Diapers", catId: "personal-care" },
    ],
  },
  {
    label: "Home Cleaning",
    labelBn: "হোম ক্লিনিং",
    icon: CAT_ICONS.cleaning,
    catId: "household",
    children: [
      {
        label: "Laundry",
        catId: "household",
        children: [
          { label: "Detergent Powder", catId: "household" },
          { label: "Liquid Detergent", catId: "household" },
          { label: "Fabric Softener", catId: "household" },
        ],
      },
      {
        label: "Dishwashing",
        catId: "household",
        children: [
          { label: "Dishwash Liquid", catId: "household" },
          { label: "Dishwash Bar", catId: "household" },
          { label: "Scrubbers & Sponges", catId: "household" },
        ],
      },
      {
        label: "Surface & Floor Cleaners",
        catId: "household",
        children: [
          { label: "Floor Cleaner", catId: "household" },
          { label: "Glass Cleaner", catId: "household" },
          { label: "Disinfectants", catId: "household" },
        ],
      },
      { label: "Toilet Cleaners", catId: "household" },
      { label: "Air Fresheners", catId: "household" },
    ],
  },
  {
    label: "Pet Essentials",
    labelBn: "পেট এসেনশিয়ালস",
    icon: CAT_ICONS.pet,
    catId: "all",
    children: [
      {
        label: "Cat Food & Care",
        catId: "all",
        children: [
          { label: "Dry Cat Food", catId: "all" },
          { label: "Wet Cat Food", catId: "all" },
          { label: "Cat Litter", catId: "all" },
        ],
      },
      {
        label: "Dog Food & Care",
        catId: "all",
        children: [
          { label: "Dry Dog Food", catId: "all" },
          { label: "Dog Treats", catId: "all" },
        ],
      },
      { label: "Pet Accessories", catId: "all" },
    ],
  },
  {
    label: "Beauty & Health",
    labelBn: "বিউটি ও হেলথ",
    icon: CAT_ICONS.beauty,
    catId: "personal-care",
    children: [
      {
        label: "Skincare",
        catId: "personal-care",
        tabId: "winter",
        children: [
          { label: "Face Wash", catId: "personal-care", tabId: "winter" },
          { label: "Moisturizers & Lotions", catId: "personal-care", tabId: "winter" },
          { label: "Serums & Creams", catId: "personal-care", tabId: "winter" },
          { label: "Sunscreen", catId: "personal-care" },
        ],
      },
      {
        label: "Hair Care",
        catId: "personal-care",
        children: [
          { label: "Shampoo", catId: "personal-care" },
          { label: "Conditioner", catId: "personal-care" },
          { label: "Hair Oil", catId: "personal-care" },
        ],
      },
      {
        label: "Oral Care",
        catId: "personal-care",
        children: [
          { label: "Toothpaste", catId: "personal-care" },
          { label: "Toothbrush", catId: "personal-care" },
          { label: "Mouthwash", catId: "personal-care" },
        ],
      },
      {
        label: "Bath & Body",
        catId: "personal-care",
        children: [
          { label: "Soaps", catId: "personal-care" },
          { label: "Body Wash", catId: "personal-care" },
          { label: "Deodorant & Perfume", catId: "personal-care" },
        ],
      },
      {
        label: "Women's Care",
        catId: "personal-care",
        tabId: "womens",
        children: [
          { label: "Sanitary Napkins", catId: "personal-care", tabId: "womens" },
          { label: "Hair Removal Cream", catId: "personal-care", tabId: "womens" },
        ],
      },
      {
        label: "Men's Grooming",
        catId: "personal-care",
        children: [
          { label: "Shaving Cream & Gel", catId: "personal-care" },
          { label: "Razors & Blades", catId: "personal-care" },
        ],
      },
    ],
  },
  {
    label: "Fashion & Lifestyle",
    labelBn: "ফ্যাশন ও লাইফস্টাইল",
    icon: CAT_ICONS.fashion,
    catId: "personal-care",
    children: [
      {
        label: "Men's Apparel",
        catId: "all",
        children: [
          { label: "T-Shirts & Polos", catId: "all" },
          { label: "Casual Shirts", catId: "all" },
        ],
      },
      {
        label: "Women's Apparel",
        catId: "all",
        tabId: "womens",
        children: [
          { label: "Tops & Kurtis", catId: "all", tabId: "womens" },
          { label: "Scarves & Accessories", catId: "all", tabId: "womens" },
        ],
      },
      { label: "Footwear", catId: "all" },
      { label: "Watches & Accessories", catId: "all" },
    ],
  },
  {
    label: "Home & Kitchen",
    labelBn: "হোম ও কিচেন",
    icon: CAT_ICONS.kitchen,
    catId: "household",
    children: [
      {
        label: "Cookware",
        catId: "household",
        children: [
          { label: "Frying Pans", catId: "household" },
          { label: "Pressure Cookers", catId: "household" },
          { label: "Pots & Sets", catId: "household" },
        ],
      },
      {
        label: "Kitchen Storage",
        catId: "household",
        children: [
          { label: "Containers & Jars", catId: "household" },
          { label: "Water Bottles", catId: "household" },
          { label: "Lunch Boxes", catId: "household" },
        ],
      },
      {
        label: "Tableware & Dining",
        catId: "household",
        children: [
          { label: "Plates & Bowls", catId: "household" },
          { label: "Glasses & Mugs", catId: "household" },
        ],
      },
      { label: "Home Decor & Linens", catId: "household" },
    ],
  },
  {
    label: "Stationeries",
    labelBn: "স্টেশনারিজ",
    icon: CAT_ICONS.stationeries,
    catId: "all",
    children: [
      {
        label: "Pens & Pencils",
        catId: "all",
        children: [
          { label: "Ballpoint Pens", catId: "all" },
          { label: "Gel Pens", catId: "all" },
          { label: "Markers & Highlighters", catId: "all" },
        ],
      },
      {
        label: "Notebooks & Paper",
        catId: "all",
        children: [
          { label: "Exercise Books", catId: "all" },
          { label: "Sticky Notes", catId: "all" },
          { label: "Printing Paper", catId: "all" },
        ],
      },
      {
        label: "Office Supplies",
        catId: "all",
        children: [
          { label: "Files & Folders", catId: "all" },
          { label: "Tape & Glue", catId: "all" },
          { label: "Scissors & Staplers", catId: "all" },
        ],
      },
    ],
  },
  {
    label: "Toys & Sports",
    labelBn: "টয়স ও স্পোর্টস",
    icon: CAT_ICONS.toys,
    catId: "all",
    children: [
      {
        label: "Kids Toys",
        catId: "all",
        children: [
          { label: "Soft Toys", catId: "all" },
          { label: "Educational Toys", catId: "all" },
          { label: "Action Figures", catId: "all" },
        ],
      },
      {
        label: "Sports & Fitness",
        catId: "all",
        children: [
          { label: "Cricket & Football", catId: "all" },
          { label: "Badminton", catId: "all" },
          { label: "Yoga & Gym Gear", catId: "all" },
        ],
      },
      { label: "Board Games", catId: "all" },
    ],
  },
  {
    label: "Gadget",
    labelBn: "গ্যাজেট",
    icon: CAT_ICONS.gadget,
    catId: "all",
    children: [
      { label: "Mobile Accessories", catId: "all" },
      { label: "Chargers & Cables", catId: "all" },
      { label: "Headphones & Earbuds", catId: "all" },
      { label: "Smart Watches & Power", catId: "all" },
    ],
  },
];

function CategoryMegaMenu({
  lang,
  onSelect,
  className = "",
}: {
  lang: "en" | "bn";
  onSelect: (catId: string, tabId?: StorefrontTab) => void;
  className?: string;
}) {
  const [hoverCat, setHoverCat] = useState<number | null>(null);
  const [hoverSub, setHoverSub] = useState<number | null>(null);

  const activeCat = hoverCat !== null ? SIDEBAR_ITEMS[hoverCat] : null;
  const activeSub = activeCat && hoverSub !== null ? activeCat.children[hoverSub] : null;

  return (
    <div
      className={`relative flex items-stretch ${className}`}
      onMouseLeave={() => {
        setHoverCat(null);
        setHoverSub(null);
      }}
    >
      {/* Column 1: Main Categories */}
      <ul
        role="menu"
        className="w-full bg-white py-1.5"
      >
        {SIDEBAR_ITEMS.map((item, cIdx) => {
          const isActive = hoverCat === cIdx;
          return (
            <li
              key={item.label}
              onMouseEnter={() => {
                setHoverCat(cIdx);
                setHoverSub(null);
              }}
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => onSelect(item.catId)}
                className={`w-full px-3.5 py-2 flex items-center justify-between text-[12.5px] font-medium transition-colors text-left ${
                  isActive ? "text-[#EE1C25] bg-slate-50/70" : "text-slate-800 hover:text-[#EE1C25]"
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <span className={isActive ? "text-[#EE1C25]" : "text-slate-600"}>{item.icon}</span>
                  <span className="truncate">{lang === "bn" ? item.labelBn : item.label}</span>
                </span>
                {item.children.length > 0 && (
                  <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-[#EE1C25]" : "text-slate-400"}`} />
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Column 2: Subcategories Flyout */}
      {activeCat && activeCat.children.length > 0 && (
        <ul
          role="menu"
          className="hidden md:block absolute left-full top-0 w-[245px] min-h-full bg-white border border-slate-200/90 shadow-[0_8px_24px_rgba(15,23,42,0.12)] py-1.5 z-[70]"
        >
          {activeCat.children.map((sub, sIdx) => {
            const isSubActive = hoverSub === sIdx;
            const hasChildren = Boolean(sub.children && sub.children.length > 0);
            return (
              <li
                key={sub.label}
                onMouseEnter={() => setHoverSub(sIdx)}
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => onSelect(sub.catId, sub.tabId)}
                  className={`w-full px-3.5 py-2 flex items-center justify-between text-[12.5px] font-medium transition-colors text-left ${
                    isSubActive
                      ? "bg-[#EE1C25] text-white"
                      : "text-slate-800 hover:bg-[#EE1C25] hover:text-white"
                  }`}
                >
                  <span className="truncate">{sub.label}</span>
                  {hasChildren && (
                    <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${isSubActive ? "text-white" : "text-slate-400"}`} />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* Column 3: Sub-subcategories Flyout */}
      {activeSub && activeSub.children && activeSub.children.length > 0 && (
        <ul
          role="menu"
          className="hidden md:block absolute left-[calc(100%+245px)] top-0 w-[245px] min-h-full bg-white border border-slate-200/90 shadow-[0_8px_24px_rgba(15,23,42,0.12)] py-1.5 z-[80]"
        >
          {activeSub.children.map((leaf) => (
            <li key={leaf.label}>
              <button
                type="button"
                role="menuitem"
                onClick={() => onSelect(leaf.catId, leaf.tabId)}
                className="w-full px-3.5 py-2 flex items-center justify-between text-[12.5px] font-medium text-slate-800 hover:text-[#EE1C25] hover:bg-red-50/60 transition-colors text-left"
              >
                <span className="truncate">{leaf.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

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
    cartCount,
    cartTotal,
    wishlistProducts,
    savedLists,
    recentlyViewedProducts,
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

  // Hero slider (7 official full-artwork Shwapno banners)
  const heroSlides = useMemo(
    (): Array<{ key: string; alt: string; targetTab: StorefrontTab }> => [
      { key: "main-hero1", alt: "Super Saver Monthly Grocery - SAVE8 / SAVE10", targetTab: "campaign" },
      { key: "main-hero2", alt: "LUX GlutaCation", targetTab: "womens" },
      { key: "main-hero3", alt: "Winter Mania Up to 45% Off - UBL100", targetTab: "unilever" },
      { key: "main-hero4", alt: "Savings on BBQing @ Shwapno Online - Up to 50% Discount", targetTab: "deals" },
      { key: "main-hero5", alt: "4 Ways to Save on Every Cart", targetTab: "campaign" },
      { key: "main-hero6", alt: "Himalaya Big Saving. Beautiful Skin. Up to 50% Off", targetTab: "winter" },
      { key: "main-hero7", alt: "EcoFlow Up to 11% Off", targetTab: "deals" },
    ],
    []
  );
  const [bannerIdx, setBannerIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);

  // Horizontal scrollable 37 quick-category tiles below Hero
  const quickScrollRef = useRef<HTMLDivElement>(null);
  const [quickCanPrev, setQuickCanPrev] = useState(false);
  const [quickCanNext, setQuickCanNext] = useState(true);

  const updateQuickArrows = () => {
    const el = quickScrollRef.current;
    if (!el) return;
    setQuickCanPrev(el.scrollLeft > 4);
    setQuickCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  const scrollQuickTiles = (dir: -1 | 1) => {
    const el = quickScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth, behavior: "smooth" });
  };

  // Drawers & modals
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [bazarListOpen, setBazarListOpen] = useState(false);
  const [bazarListTab, setBazarListTab] = useState<"lists" | "orders" | "profile">("lists");
  const [voiceListening, setVoiceListening] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);

  const handleVoiceSearch = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Rec) {
      showToast(lang === "bn" ? "আপনার ব্রাউজারে ভয়েস সার্চ সাপোর্ট করে না" : "Voice search is not supported in this browser", "info");
      return;
    }
    try {
      const rec = new Rec();
      rec.lang = lang === "bn" ? "bn-BD" : "en-US";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setVoiceListening(true);
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setSearchQuery(transcript);
          setSearchOpen(true);
          showToast(lang === "bn" ? `শোনা গেছে: "${transcript}"` : `Heard: "${transcript}"`, "success");
        }
      };
      rec.onerror = () => setVoiceListening(false);
      rec.onend = () => setVoiceListening(false);
      rec.start();
    } catch {
      setVoiceListening(false);
    }
  };
  const [trackOrderId, setTrackOrderId] = useState<string | undefined>(undefined);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [activeCollection, setActiveCollection] = useState<QuickCollectionConfig | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const catDropdownRef = useRef<HTMLDivElement>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Startup Promo Popup (popup1.webp & popup2.webp)
  const promoSlides = useMemo(
    (): Array<{ key: string; alt: string; targetTab: StorefrontTab }> => [
      { key: "popup1", alt: "Super Saver Monthly Grocery - SAVE8 / SAVE10", targetTab: "campaign" },
      { key: "popup2", alt: "Himalaya 2027 New Year Sale - Up to 50% Off", targetTab: "winter" },
    ],
    []
  );
  const [promoOpen, setPromoOpen] = useState<boolean>(initialTab === "home" && !initialProductId);
  const [promoIdx, setPromoIdx] = useState(0);
  const [promoPaused, setPromoPaused] = useState(false);

  // Exact Shwapno Sign in / Sign up Modal state (guest-isolated session)
  const [authOpen, setAuthOpen] = useState(false);
  const [authPhone, setAuthPhone] = useState("");
  const [authError, setAuthError] = useState("");
  const [guestUserLabel, setGuestUserLabel] = useState<string | null>(null);
  const [locationModalOpen, setLocationModalOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("shwapno_auth_label_v1");
      if (saved && !saved.trim().startsWith("{")) setGuestUserLabel(saved);
      const savedLoc = window.localStorage.getItem("shwapno_delivery_location_v1");
      if (savedLoc) setDeliveryLocation(savedLoc);
    } catch {}
  }, []);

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
    if (heroSlides.length <= 1 || heroPaused) return;
    const id = window.setInterval(() => {
      setBannerIdx((i) => (i + 1) % heroSlides.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [heroSlides.length, heroPaused]);

  useEffect(() => {
    if (!promoOpen || promoPaused || promoSlides.length <= 1) return;
    const id = window.setInterval(() => {
      setPromoIdx((i) => (i + 1) % promoSlides.length);
    }, 5000);
    return () => window.clearInterval(id);
  }, [promoOpen, promoPaused, promoSlides.length]);

  useEffect(() => {
    updateQuickArrows();
    window.addEventListener("resize", updateQuickArrows);
    return () => window.removeEventListener("resize", updateQuickArrows);
  }, [tab]);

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
      if (ev.key === "Escape") {
        setCatDropdownOpen(false);
        setPromoOpen(false);
        setAuthOpen(false);
        setLocationModalOpen(false);
      }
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

  const currentCatObj = db.categories.find((c) => c.id === selectedCat);

  useEffect(() => {
    if (activeProduct) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [activeProduct?.id]);

  const openCategory = (catId: string) => {
    setActiveProduct(null);
    setActiveCollection(null);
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

  // Full scrollable quick-category photo tiles (exact Shwapno homepage carousel order + official hero banners!)
  const quickTiles: QuickCollectionConfig[] = [
    { slug: "eggs", label: "Eggs", labelBn: "ডিম", img: getRealImage("egg"), heroBanner: getRealImage("eggs-hero"), catId: "dairy-eggs", gradient: "bg-gradient-to-r from-[#D97706] via-[#F59E0B] to-[#FBBF24]", keywords: ["egg"] },
    { slug: "tea", label: "Tea", labelBn: "চা", img: getRealImage("tea_black"), heroBanner: getRealImage("tea-hero"), catId: "beverages", gradient: "bg-gradient-to-r from-[#065F46] via-[#047857] to-[#10B981]", keywords: ["tea", "ispahani", "taaza", "cha"] },
    { slug: "soft-drinks", label: "Soft Drinks", labelBn: "কোমল পানীয়", img: getRealImage("soft_drink"), heroBanner: getRealImage("colddrinks-hero"), catId: "beverages", gradient: "bg-gradient-to-r from-[#C81010] via-[#EE1C25] to-[#F87171]", keywords: ["cola", "sprite", "pepsi", "7up", "mojo", "soft drink", "drink", "soda", "beverage"] },
    { slug: "frozen", label: "Frozen", labelBn: "ফ্রোজেন", img: getRealImage("nuggets"), heroBanner: getRealImage("frozen-hero"), catId: "snacks-bakery", gradient: "bg-gradient-to-r from-[#0369A1] via-[#0284C7] to-[#38BDF8]", keywords: ["nugget", "paratha", "sausage", "meatball", "fries", "frozen", "chicken"] },
    { slug: "coffee", label: "Coffee", labelBn: "কফি", img: getRealImage("coffee"), heroBanner: getRealImage("coffee-hero"), catId: "beverages", gradient: "bg-gradient-to-r from-[#3B1F0E] via-[#6B3E26] to-[#A16207]", keywords: ["coffee", "nescafe"] },
    { slug: "ice-cream", label: "Ice Cream", labelBn: "আইসক্রিম", img: getRealImage("icecream"), heroBanner: getRealImage("icecream-hero"), catId: "dairy-eggs", gradient: "bg-gradient-to-r from-[#DB2777] via-[#EC4899] to-[#F472B6]", keywords: ["ice cream", "polar", "dairy", "milk"] },
    { slug: "noodles", label: "Noodles", labelBn: "নুডলস", img: getRealImage("noodles"), heroBanner: getRealImage("noodles-hero"), catId: "snacks-bakery", gradient: "bg-gradient-to-r from-[#EA580C] via-[#F97316] to-[#FB923C]", keywords: ["noodle", "maggi", "pasta", "macaroni"] },
    { slug: "biscuits", label: "Biscuits", labelBn: "বিস্কুট", img: getRealImage("biscuit"), heroBanner: getRealImage("biscuits-hero"), catId: "snacks-bakery", gradient: "bg-gradient-to-r from-[#B45309] via-[#D97706] to-[#FBBF24]", keywords: ["biscuit", "cookie", "cracker", "haque"] },
    { slug: "candy-chocolate", label: "Candy & Chocolate", labelBn: "ক্যান্ডি ও চকলেট", img: getRealImage("tile_chocolate"), heroBanner: getRealImage("chocolate"), catId: "snacks-bakery", gradient: "bg-gradient-to-r from-[#4A2511] via-[#78350F] to-[#B45309]", keywords: ["chocolate", "candy", "sweet", "biscuit"] },
    { slug: "juice", label: "Juice", labelBn: "জুস", img: getRealImage("juice"), heroBanner: getRealImage("juice-hero"), catId: "beverages", gradient: "bg-gradient-to-r from-[#EA580C] via-[#F59E0B] to-[#FDE047]", keywords: ["juice", "mango", "pran", "orange", "drink"] },
    { slug: "cereals", label: "Cereals", labelBn: "সিরিয়াল", img: getRealImage("tile_cereal"), heroBanner: getRealImage("cereals-hero"), catId: "snacks-bakery", gradient: "bg-gradient-to-r from-[#0F766E] via-[#14B8A6] to-[#5EEAD4]", keywords: ["cereal", "oat", "corn", "kellogg", "breakfast"] },
    { slug: "chips-pretzels", label: "Chips & Pretzels", labelBn: "চিপস ও প্রিটজেল", img: getRealImage("chips"), heroBanner: getRealImage("chips&pretzels-hero"), catId: "snacks-bakery", gradient: "bg-gradient-to-r from-[#B91C1C] via-[#DC2626] to-[#F97316]", keywords: ["chip", "chanachur", "ruchi", "crack", "snack", "pringles"] },
    { slug: "sauces", label: "Sauces", labelBn: "সস", img: getRealImage("tile_sauces"), heroBanner: getRealImage("sauces-hero"), catId: "spices-sauces", gradient: "bg-gradient-to-r from-[#991B1B] via-[#DC2626] to-[#EF4444]", keywords: ["sauce", "ketchup", "tomato", "chili"] },
    { slug: "powder-milk", label: "Powder Milk", labelBn: "গুঁড়া দুধ", img: getRealImage("milk_powder"), heroBanner: getRealImage("powdermilk-hero"), catId: "dairy-eggs", gradient: "bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#60A5FA]", keywords: ["powder milk", "dano", "red cow", "milk"] },
    { slug: "breads", label: "Breads", labelBn: "পাউরুটি", img: getRealImage("bread"), heroBanner: getRealImage("bread-hero"), catId: "snacks-bakery", gradient: "bg-gradient-to-r from-[#92400E] via-[#B45309] to-[#F59E0B]", keywords: ["bread", "bun", "cake", "bakery"] },
    { slug: "yogurt", label: "Yogurt", labelBn: "দই", img: getRealImage("tile_yogurt"), heroBanner: getRealImage("yogurt-hero"), catId: "dairy-eggs", gradient: "bg-gradient-to-r from-[#0E7490] via-[#06B6D4] to-[#67E8F9]", keywords: ["yogurt", "curd", "doi", "dairy", "milk"] },
    { slug: "baking-needs", label: "Baking Needs", labelBn: "বেকিং সামগ্রী", img: getRealImage("tile_baking"), heroBanner: getRealImage("bsakingneeds-hero"), catId: "spices-sauces", gradient: "bg-gradient-to-r from-[#7C2D12] via-[#C2410C] to-[#FB923C]", keywords: ["atta", "flour", "suji", "sugar", "baking"] },
    { slug: "butter", label: "Butter", labelBn: "মাখন", img: getRealImage("butter"), heroBanner: getRealImage("butter-hero"), catId: "dairy-eggs", gradient: "bg-gradient-to-r from-[#CA8A04] via-[#EAB308] to-[#FDE047]", keywords: ["butter", "ghee", "aarong", "dairy"] },
    { slug: "meat", label: "Meat", labelBn: "মাংস", img: getRealImage("beef"), heroBanner: getRealImage("meat-hero"), catId: "meat-fish", gradient: "bg-gradient-to-r from-[#991B1B] via-[#DC2626] to-[#F59E0B]", keywords: ["beef", "chicken", "mutton", "meat"] },
    { slug: "fish", label: "Fish", labelBn: "মাছ", img: getRealImage("rui"), heroBanner: getRealImage("fish-hero"), catId: "meat-fish", gradient: "bg-gradient-to-r from-[#047857] via-[#10B981] to-[#6EE7B7]", keywords: ["fish", "rui", "hilsa", "ilish"] },
    { slug: "fresh-vegetables", label: "Fresh Vegetables", labelBn: "তাজা সবজি", img: getRealImage("banner_veg"), heroBanner: getRealImage("freshvegetables-hero"), catId: "fresh-produce", gradient: "bg-gradient-to-r from-[#15803D] via-[#16A34A] to-[#4ADE80]", keywords: ["potato", "onion", "tomato", "eggplant", "cauliflower", "spinach", "cucumber", "chili", "garlic", "lime"] },
    { slug: "oil", label: "Oil", labelBn: "তেল", img: getRealImage("oil_soya"), heroBanner: getRealImage("oil-hero"), catId: "rice-staples", gradient: "bg-gradient-to-r from-[#B45309] via-[#EAB308] to-[#FDE047]", keywords: ["oil", "soyabean", "mustard", "rupchanda", "pusti"] },
    { slug: "spices", label: "Spices", labelBn: "মসলা", img: getRealImage("banner_spices"), heroBanner: getRealImage("spices-hero"), catId: "spices-sauces", gradient: "bg-gradient-to-r from-[#9A3412] via-[#DC2626] to-[#F59E0B]", keywords: ["turmeric", "chili", "cumin", "coriander", "sesame", "radhuni", "masala", "spice"] },
    { slug: "fresh-fruits", label: "Fresh Fruits", labelBn: "তাজা ফল", img: getRealImage("mango"), heroBanner: getRealImage("freshfruits-hero"), catId: "fresh-produce", gradient: "bg-gradient-to-r from-[#C2410C] via-[#F97316] to-[#FACC15]", keywords: ["mango", "lime", "fruit", "apple"] },
    { slug: "salt-sugar", label: "Salt & Sugar", labelBn: "লবণ ও চিনি", img: getRealImage("salt"), heroBanner: getRealImage("salt&sugar-hero"), catId: "rice-staples", gradient: "bg-gradient-to-r from-[#0369A1] via-[#0EA5E9] to-[#7DD3FC]", keywords: ["salt", "sugar", "stevia"] },
    { slug: "honey", label: "Honey", labelBn: "মধু", img: getRealImage("honey"), heroBanner: getRealImage("honey-hero"), catId: "spices-sauces", gradient: "bg-gradient-to-r from-[#92400E] via-[#D97706] to-[#FBBF24]", keywords: ["honey", "dabur"] },
    { slug: "liquid-milk", label: "Liquid & UHT Milk", labelBn: "তরল দুধ", img: getRealImage("milk"), heroBanner: getRealImage("liquiduhtmilk-hero"), catId: "dairy-eggs", gradient: "bg-gradient-to-r from-[#1E40AF] via-[#3B82F6] to-[#93C5FD]", keywords: ["milk", "aarong", "dairy"] },
    { slug: "baby-food-care", label: "Baby Food & Care", labelBn: "বেবি ফুড ও কেয়ার", img: getRealImage("diaper"), heroBanner: getRealImage("babayfoodcare-hero"), catId: "baby-care", gradient: "bg-gradient-to-r from-[#0891B2] via-[#22D3EE] to-[#A5F3FC]", keywords: ["baby", "diaper", "twinkle", "savlon"] },
    { slug: "shampoo", label: "Shampoo", labelBn: "শ্যাম্পু", img: getRealImage("shampoo"), heroBanner: getRealImage("shampoo-hero"), catId: "personal-care", gradient: "bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#C084FC]", keywords: ["shampoo", "lafz", "tresemme", "dove"] },
    { slug: "conditioners", label: "Conditioners", labelBn: "কন্ডিশনার", img: getRealImage("tile_conditioner"), heroBanner: getRealImage("conditioner-hero"), catId: "personal-care", gradient: "bg-gradient-to-r from-[#0F766E] via-[#0D9488] to-[#5EEAD4]", keywords: ["conditioner", "lotion", "serum", "cream", "vaseline"] },
    { slug: "home-cleaning", label: "Home Cleaning", labelBn: "হোম ক্লিনিং", img: getRealImage("detergent"), heroBanner: getRealImage("homecleaning-hero"), catId: "household", gradient: "bg-gradient-to-r from-[#1D4ED8] via-[#0EA5E9] to-[#38BDF8]", keywords: ["detergent", "surf", "domex", "toilet", "clean", "vim", "mr. white"] },
    { slug: "toys-sports", label: "Toys & Sports", labelBn: "টয়স ও স্পোর্টস", img: getRealImage("tile_toys"), heroBanner: getRealImage("toyssport-hero"), catId: "all", gradient: "bg-gradient-to-r from-[#CA8A04] via-[#F59E0B] to-[#FDE047]", keywords: ["toy", "sport", "snack"] },
    { slug: "fashion-lifestyle", label: "Fashion & Lifestyle", labelBn: "ফ্যাশন ও লাইফস্টাইল", img: getRealImage("tile_fashion"), heroBanner: getRealImage("fashionstyle-hero"), catId: "personal-care", gradient: "bg-gradient-to-r from-[#BE185D] via-[#EC4899] to-[#F9A8D4]", keywords: ["perfume", "deo", "lotion", "cream", "lux"] },
    { slug: "sauces-pickles", label: "Sauces & Pickles", labelBn: "সস ও আচার", img: getRealImage("tile_pickles"), heroBanner: getRealImage("sauces&pickles-hero"), catId: "spices-sauces", gradient: "bg-gradient-to-r from-[#991B1B] via-[#DC2626] to-[#F59E0B]", keywords: ["sauce", "pickle", "achar", "chili", "biryani", "haleem"] },
    { slug: "atta-maida-suji", label: "Atta Maida & Suji", labelBn: "আটা ময়দা ও সুজি", img: getRealImage("atta"), heroBanner: getRealImage("attamoidasuji-hero"), catId: "rice-staples", gradient: "bg-gradient-to-r from-[#B45309] via-[#EA580C] to-[#FB923C]", keywords: ["atta", "maida", "suji", "rice", "dal"] },
    { slug: "soups", label: "Soups", labelBn: "স্যুপ", img: getRealImage("noodles"), heroBanner: getRealImage("soups-hero"), catId: "snacks-bakery", gradient: "bg-gradient-to-r from-[#A16207] via-[#CA8A04] to-[#EAB308]", keywords: ["soup", "knorr", "thai", "maggi"] },
    { slug: "oral-care", label: "Oral Care", labelBn: "ওরাল কেয়ার", img: getRealImage("toothpaste"), catId: "personal-care", gradient: "bg-gradient-to-r from-[#0284C7] via-[#06B6D4] to-[#22D3EE]", keywords: ["tooth", "pepsodent", "closeup", "colgate", "sensodyne"] },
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
              setActiveProduct(null);
              setActiveCollection(null);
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

          {/* Delivery Location Pin Picker Trigger Pill + Anchored Popover (Exact Screenshot!) */}
          <div className="hidden lg:block relative shrink-0">
            <button
              type="button"
              onClick={() => setLocationModalOpen((v) => !v)}
              aria-label="Select your delivery location"
              aria-expanded={locationModalOpen}
              className="flex items-center gap-2 border border-white/55 hover:border-white hover:bg-white/10 rounded-md px-3 h-[38px] text-left transition-colors max-w-[225px]"
            >
              <Truck className="w-4 h-4 text-white shrink-0" />
              {deliveryLocation && deliveryLocation !== DELIVERY_AREAS[0] ? (
                <span className="min-w-0 leading-tight">
                  <span className="block text-[10px] font-bold text-white whitespace-nowrap">
                    {lang === "bn" ? "আজ: ১২PM - ১PM" : "Today: 12PM - 1PM"}
                  </span>
                  <span className="block text-[10.5px] font-medium text-white/95 truncate">
                    {deliveryLocation} ⌄
                  </span>
                </span>
              ) : (
                <span className="text-[11px] font-medium text-white whitespace-nowrap">
                  {lang === "bn" ? "ডেলিভারি লোকেশন দিন" : "Select your delivery location"}
                </span>
              )}
            </button>

            <DeliveryLocationModal
              open={locationModalOpen}
              onClose={() => setLocationModalOpen(false)}
              currentLocation={deliveryLocation}
              lang={lang}
              onConfirm={(shortArea, fullAddress) => {
                setDeliveryLocation(shortArea);
                try {
                  window.localStorage.setItem("shwapno_delivery_location_v1", shortArea);
                } catch {}
                showToast(
                  lang === "bn"
                    ? `ডেলিভারি লোকেশন সেট হয়েছে: ${shortArea}`
                    : `Delivery location set: ${fullAddress}`,
                  "success"
                );
              }}
            />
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
                    setActiveProduct(null);
                    setActiveCollection(null);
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
                onClick={handleVoiceSearch}
                title={lang === "bn" ? "ভয়েস সার্চ (বাংলা / EN)" : "Voice Search (EN / BN)"}
                aria-label="Voice Search"
                className={`px-2.5 flex items-center justify-center transition-colors ${
                  voiceListening ? "text-[#EE1C25] animate-pulse" : "text-slate-400 hover:text-[#EE1C25]"
                }`}
              >
                {voiceListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (searchQuery.trim()) {
                    setActiveProduct(null);
                    setActiveCollection(null);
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

          {/* Real "Download App Now" Banner Image Button (exact original unclipped shape) */}
          <button
            type="button"
            onClick={() => showToast("Shwapno Mobile App available on Google Play & App Store!", "info")}
            aria-label="Download App Now"
            className="hidden xl:flex items-center hover:brightness-105 transition-all shrink-0 p-0 bg-transparent focus:outline-none"
          >
            <img
              src={getRealImage("app-banner")}
              alt="Download App Now"
              className="h-[38px] w-auto block object-contain"
            />
          </button>

          {/* Right Controls: বাংলা | Sign in / Sign up | Wishlist */}
          <div className="flex items-center gap-2 ml-auto shrink-0">
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "bn" : "en")}
              className="h-[38px] px-3.5 rounded-md border border-white/60 hover:bg-white/15 text-[12px] font-bold transition-colors flex items-center"
            >
              {lang === "en" ? "বাংলা" : "EN"}
            </button>

            <button
              type="button"
              onClick={() => {
                setBazarListTab("lists");
                setBazarListOpen(true);
              }}
              className="relative p-1.5 rounded-md hover:bg-white/15 transition-colors"
              aria-label="My Bazar Lists & Rewards"
              title="Bazar Lists & Rewards"
            >
              <ClipboardList className="w-4 h-4" />
              {savedLists.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#FFD400] text-slate-950 text-[9px] font-black min-w-[15px] h-[15px] px-0.5 rounded-full flex items-center justify-center">
                  {savedLists.length}
                </span>
              )}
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
                if (guestUserLabel || myGuestOrders.length > 0) {
                  setTrackOrderId(undefined);
                  setTrackOpen(true);
                } else {
                  setAuthError("");
                  setAuthOpen(true);
                }
              }}
              className="hidden sm:inline-flex items-center gap-1.5 h-[38px] px-3.5 rounded-md border border-white/60 hover:bg-white/15 text-[12px] font-bold transition-colors"
            >
              <User className="w-4 h-4 fill-white" />
              <span>
                {guestUserLabel
                  ? guestUserLabel
                  : myGuestOrders.length > 0
                  ? `${t("trackOrder", lang)} (${myGuestOrders.length})`
                  : lang === "bn"
                  ? "সাইন ইন / সাইন আপ"
                  : "Sign in / Sign up"}
              </span>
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
                <div className="absolute left-0 top-full mt-0 w-[235px] bg-white border border-slate-200 rounded-b-md shadow-2xl z-[60] animate-pop-in">
                  <CategoryMegaMenu
                    lang={lang}
                    onSelect={(catId, targetTab) => {
                      setCatDropdownOpen(false);
                      setMobileMenuOpen(false);
                      setSearchQuery("");
                      setActiveProduct(null);
                      setActiveCollection(null);
                      if (targetTab) {
                        setTab(targetTab);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      } else {
                        openCategory(catId);
                      }
                    }}
                  />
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
                    setActiveProduct(null);
                    setActiveCollection(null);
                    lnk.action();
                    setMobileMenuOpen(false);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className={`transition-colors whitespace-nowrap ${
                    !activeProduct && !activeCollection && tab === lnk.tabId ? "text-[#EE1C25] underline underline-offset-4 decoration-2" : "hover:text-[#EE1C25]"
                  }`}
                >
                  {lnk.label}
                </button>
              ))}
            </div>

            {/* Far Right Utility Links (Exact shwapno.com — Our outlets & Help line only) */}
            <div className="hidden lg:flex items-center gap-5 ml-auto text-[11.5px] font-medium text-slate-600 shrink-0">
              <button type="button" onClick={() => { setActiveProduct(null); setActiveCollection(null); setTab("branches"); }} className="flex items-center gap-1.5 hover:text-[#EE1C25] transition-colors">
                <Store className="w-3.5 h-3.5" /> {lang === "bn" ? "আমাদের আউটলেট" : "Our outlets"}
              </button>
              <button type="button" onClick={() => { setActiveProduct(null); setActiveCollection(null); setTab("careers"); }} className="flex items-center gap-1.5 hover:text-[#EE1C25] transition-colors">
                <HelpCircle className="w-3.5 h-3.5" /> {lang === "bn" ? "হেল্প লাইন" : "Help line"}
              </button>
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
        {activeProduct ? (
          <ProductDetailView
            product={activeProduct}
            allProducts={activeProducts}
            countdown={countdown}
            deliveryLocation={deliveryLocation}
            deliveryAreas={DELIVERY_AREAS}
            onLocationChange={setDeliveryLocation}
            onGoHome={() => {
              setActiveProduct(null);
              setActiveCollection(null);
              setTab("home");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onOpenCategory={(catId) => {
              setActiveProduct(null);
              openCategory(catId);
            }}
            onSearchTag={(tag) => {
              setActiveProduct(null);
              setSearchQuery(tag);
              setSelectedCat("all");
              setTab("categories");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onSelectProduct={(p) => setActiveProduct(p)}
          />
        ) : activeCollection ? (
          <QuickCategoryView
            collection={activeCollection}
            allProducts={activeProducts}
            onGoHome={() => {
              setActiveCollection(null);
              setTab("home");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onSelectProduct={(p) => setActiveProduct(p)}
          />
        ) : (
          <>
        {tab === "home" && (
          <>
            {/* ------------------------------------------------------------
                SCREENSHOT 1: TWO-COLUMN HERO (Left Sidebar + Right Banner & 5 Tiles)
               ------------------------------------------------------------ */}
            <section className="grid lg:grid-cols-[230px_1fr] gap-4 items-start">
              {/* Left Vertical Category Sidebar (with 3-level hover flyout!) */}
              <aside className="hidden lg:block relative z-30 bg-white border border-slate-100 rounded-md shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                <CategoryMegaMenu
                  lang={lang}
                  onSelect={(catId, targetTab) => {
                    setSearchQuery("");
                    if (targetTab) {
                      setTab(targetTab);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    } else {
                      openCategory(catId);
                    }
                  }}
                />
              </aside>

              {/* Right Column: Hero Slider + 5 Quick Photo Tiles */}
              <div className="flex flex-col gap-3.5 min-w-0">
                {/* Main Hero Slider (7 pure full-artwork banners) */}
                <div
                  className="relative rounded-md overflow-hidden bg-slate-100 shadow-sm aspect-[4/1]"
                  onMouseEnter={() => setHeroPaused(true)}
                  onMouseLeave={() => setHeroPaused(false)}
                >
                  <div
                    className="flex h-full transition-transform duration-500 ease-out"
                    style={{ transform: `translateX(-${(bannerIdx % heroSlides.length) * 100}%)` }}
                  >
                    {heroSlides.map((slide) => (
                      <button
                        key={slide.key}
                        type="button"
                        onClick={() => {
                          setTab(slide.targetTab);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        aria-label={slide.alt}
                        className="min-w-full w-full h-full block shrink-0 focus:outline-none cursor-pointer"
                      >
                        <img
                          src={getBannerImage(slide.key)}
                          alt={slide.alt}
                          className="w-full h-full block object-cover"
                        />
                      </button>
                    ))}
                  </div>

                  {/* Yellow Edge Prev/Next Buttons */}
                  <button
                    type="button"
                    onClick={() => setBannerIdx((i) => (i - 1 + heroSlides.length) % heroSlides.length)}
                    aria-label="Previous banner"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-6 h-7 sm:w-7 sm:h-8 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded-r flex items-center justify-center shadow z-10"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setBannerIdx((i) => (i + 1) % heroSlides.length)}
                    aria-label="Next banner"
                    className="absolute right-0 top-1/2 -translate-y-1/2 w-6 h-7 sm:w-7 sm:h-8 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded-l flex items-center justify-center shadow z-10"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  {/* Bottom Pagination Dots (Active RED!) */}
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
                    {heroSlides.map((slide, i) => (
                      <button
                        key={slide.key}
                        type="button"
                        onClick={() => setBannerIdx(i)}
                        aria-label={`Banner slide ${i + 1}: ${slide.alt}`}
                        aria-current={i === bannerIdx % heroSlides.length ? "true" : undefined}
                        className={`w-2 h-2 rounded-full transition-all shadow-sm ${
                          i === bannerIdx % heroSlides.length ? "bg-[#EE1C25] scale-125" : "bg-white/80 hover:bg-white"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* 37 Scrollable Real-Photo Quick Tiles with Floating Rounded Yellow Pills */}
                <div className="relative">
                  <div
                    ref={quickScrollRef}
                    onScroll={updateQuickArrows}
                    className="flex gap-3 overflow-x-auto scroll-smooth snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1"
                  >
                    {quickTiles.map((tile) => (
                      <button
                        key={tile.slug}
                        type="button"
                        onClick={() => {
                          setActiveProduct(null);
                          setActiveCollection(tile);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="group relative pb-3 focus:outline-none shrink-0 snap-start w-[calc((100%-24px)/3)] sm:w-[calc((100%-48px)/5)]"
                      >
                        <div className="w-full aspect-square rounded-lg overflow-hidden border border-slate-100 shadow-sm bg-white">
                          <img
                            src={tile.img}
                            alt={lang === "bn" ? tile.labelBn : tile.label}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        {/* Floating rounded yellow pill overlapping bottom edge */}
                        <span className="absolute bottom-0 left-2 right-2 bg-[#FFD400] group-hover:bg-amber-400 text-slate-900 text-[11px] font-bold py-1.5 px-1 rounded-full text-center shadow-sm transition-colors truncate">
                          {lang === "bn" ? tile.labelBn : tile.label}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Yellow Left Scroll Button */}
                  {quickCanPrev && (
                    <button
                      type="button"
                      onClick={() => scrollQuickTiles(-1)}
                      aria-label="Previous quick categories"
                      className="flex absolute -left-2 top-[43%] -translate-y-1/2 w-6 h-7 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow-md z-10"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  )}

                  {/* Yellow Right Scroll Button */}
                  {quickCanNext && (
                    <button
                      type="button"
                      onClick={() => scrollQuickTiles(1)}
                      aria-label="Next quick categories"
                      className="flex absolute -right-2 top-[43%] -translate-y-1/2 w-6 h-7 bg-[#FFD400] hover:bg-amber-400 text-slate-900 rounded items-center justify-center shadow-md z-10"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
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

              {/* Right Tall "Special Savings! BIG SALE" Card (Pure image) */}
              <button
                type="button"
                onClick={() => setTab("deals")}
                aria-label="Special Savings Big Sale"
                className="relative rounded-md overflow-hidden border border-slate-200 bg-white block min-h-[260px] group shadow-sm p-0"
              >
                <img
                  src={getRealImage("special-savings")}
                  alt="Special Savings"
                  className="w-full h-full object-cover scale-[1.03] group-hover:scale-[1.06] transition-transform duration-300"
                />
              </button>
            </section>

            {/* ------------------------------------------------------------
                SCREENSHOT 2: MEGA DEALS LIGHT STUDIO BANNER + REFRESH ROW
               ------------------------------------------------------------ */}
            <section className="space-y-4">
              <button
                type="button"
                onClick={() => openCategory("personal-care")}
                aria-label="Himalaya Mega Deals"
                className="w-full block rounded-md overflow-hidden border border-slate-200/70 bg-white group"
              >
                <img
                  src={getRealImage("himalaya-megadeals")}
                  alt="Himalaya Mega Deals"
                  className="w-full h-auto block group-hover:scale-[1.01] transition-transform duration-300"
                />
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
              {/* Bright Sky-Blue BEST DEALS! Banner (Pure image) */}
              <button
                type="button"
                onClick={() => openCategory("household")}
                aria-label="Best Deals"
                className="w-full block rounded-md overflow-hidden border border-sky-200/60 bg-white group"
              >
                <img
                  src={getRealImage("home-best-deals")}
                  alt="Best Deals"
                  className="w-full h-auto block group-hover:scale-[1.01] transition-transform duration-300"
                />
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
                {/* Left Tall "Special Savings! BIG SALE" Card (Pure image) */}
                <button
                  type="button"
                  onClick={() => setTab("deals")}
                  aria-label="Happy Hour Special Savings"
                  className="relative rounded-md overflow-hidden border border-slate-200 bg-white block min-h-[260px] group shadow-sm p-0"
                >
                  <img
                    src={getRealImage("special-savings1")}
                    alt="Special Savings"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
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
              {/* Rounded Bright Green "Fresh Vegetables" Banner (Pure image) + 6 Real Produce Cards */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => openCategory("fresh-produce")}
                  aria-label="Fresh Vegetables"
                  className="w-full block overflow-hidden bg-transparent group p-0"
                >
                  <img
                    src={getRealImage("fresh-vegetables")}
                    alt="Fresh Vegetables"
                    className="w-full h-auto block group-hover:scale-[1.01] transition-transform duration-300"
                  />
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

              {/* DAILY NECESSITIES Split Showcase (Pure image LEFT + Right Tabbed 5-Card Panel) */}
              <div className="grid lg:grid-cols-[235px_1fr] gap-3 items-stretch">
                <button
                  type="button"
                  onClick={() => openCategory("snacks-bakery")}
                  aria-label="Daily Necessities"
                  className="relative rounded-md overflow-hidden border border-slate-200 bg-white block min-h-[260px] group shadow-sm p-0"
                >
                  <img
                    src={getRealImage("daily-necessitities")}
                    alt="Daily Necessities"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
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
              {/* 1. Asymmetric 2-Column Collage: Stacked Fresh Meat/Fish + Stock Up On Essentials (Pure images) */}
              <div className="grid lg:grid-cols-[37fr_63fr] gap-3.5 items-stretch">
                {/* Left stacked banners */}
                <div className="flex flex-col gap-3.5 justify-between">
                  <button
                    type="button"
                    onClick={() => openCategory("meat-fish")}
                    aria-label="Fresh Meat"
                    className="relative rounded-lg overflow-hidden block shadow-sm group p-0 bg-white flex-1"
                  >
                    <img
                      src={getRealImage("fresh-meat")}
                      alt="Fresh Meat"
                      className="w-full h-full object-cover block group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => openCategory("meat-fish")}
                    aria-label="Fresh Fish"
                    className="relative rounded-lg overflow-hidden block shadow-sm group p-0 bg-white flex-1"
                  >
                    <img
                      src={getRealImage("fresh-fish")}
                      alt="Fresh Fish"
                      className="w-full h-full object-cover block group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </button>
                </div>

                {/* Right Tall "STOCK UP ON ESSENTIALS" Card */}
                <button
                  type="button"
                  onClick={() => openCategory("rice-staples")}
                  aria-label="Stock Up On Essentials"
                  className="relative rounded-lg overflow-hidden block bg-white border border-slate-200 shadow-sm group p-0"
                >
                  <img
                    src={getRealImage("stock-up-on")}
                    alt="Stock Up On Essentials"
                    className="w-full h-full object-cover block group-hover:scale-[1.02] transition-transform duration-300"
                  />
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
                {/* Left Monthly Deals Banner (Pure image) */}
                <button
                  type="button"
                  onClick={() => setTab("offers")}
                  aria-label="Affordable Monthly Grocery Deals"
                  className="relative rounded-lg overflow-hidden border border-slate-200 bg-white block group p-0"
                >
                  <img
                    src={getRealImage("affordable-monthly")}
                    alt="Affordable Monthly Grocery Deals"
                    className="w-full h-full object-cover block group-hover:scale-[1.01] transition-transform duration-300"
                  />
                </button>

                {/* Right Shwapno Coverage Area Card (click to open Our Outlets live map!) */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setActiveProduct(null);
                    setActiveCollection(null);
                    setTab("branches");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      setActiveProduct(null);
                      setActiveCollection(null);
                      setTab("branches");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                  className="rounded-lg border border-slate-200 hover:border-[#EE1C25]/50 bg-white overflow-hidden flex flex-col justify-between shadow-sm cursor-pointer transition-all"
                >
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
                  {/* Official Shwapno Coverage Map Image */}
                  <div className="border-t border-slate-100 bg-[#F4F5F7] overflow-hidden">
                    <img
                      src={getRealImage("shwapno-map")}
                      alt="Shwapno Coverage area map"
                      className="w-full h-auto block object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Recently Viewed Products */}
              {recentlyViewedProducts.length > 0 && (
                <section className="pt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm sm:text-base font-black text-slate-900 uppercase tracking-wide">
                      {lang === "bn" ? "সম্প্রতি দেখা পণ্য" : "Recently Viewed Products"}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setBazarListTab("orders");
                        setBazarListOpen(true);
                      }}
                      className="text-xs font-bold text-[#EE1C25] hover:underline"
                    >
                      {lang === "bn" ? "আমার অর্ডার হিস্ট্রি →" : "My Orders & Reorder →"}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {recentlyViewedProducts.slice(0, 6).map((rp) => (
                      <ProductCard key={rp.id} product={rp} onSelect={setActiveProduct} />
                    ))}
                  </div>
                </section>
              )}
            </section>
          </>
        )}

        {/* ==================== CATEGORIES & FILTER TAB (Exact Shwapno Sticky Filter Sidebar!) ==================== */}
        {tab === "categories" && (() => {
          const catGradients: Record<string, string> = {
            "fresh-produce": "bg-gradient-to-r from-[#15803D] via-[#16A34A] to-[#4ADE80]",
            "rice-staples": "bg-gradient-to-r from-[#B45309] via-[#D97706] to-[#FBBF24]",
            "meat-fish": "bg-gradient-to-r from-[#991B1B] via-[#DC2626] to-[#F59E0B]",
            "dairy-eggs": "bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#60A5FA]",
            "spices-sauces": "bg-gradient-to-r from-[#9A3412] via-[#DC2626] to-[#F59E0B]",
            beverages: "bg-gradient-to-r from-[#C81010] via-[#EE1C25] to-[#F87171]",
            "snacks-bakery": "bg-gradient-to-r from-[#EA580C] via-[#F97316] to-[#FB923C]",
            "personal-care": "bg-gradient-to-r from-[#BE185D] via-[#EC4899] to-[#F472B6]",
            household: "bg-gradient-to-r from-[#0369A1] via-[#0284C7] to-[#38BDF8]",
            "baby-care": "bg-gradient-to-r from-[#0891B2] via-[#06B6D4] to-[#67E8F9]",
          };
          const catImages: Record<string, string> = {
            "fresh-produce": getRealImage("banner_veg"),
            "rice-staples": getRealImage("rice_miniket"),
            "meat-fish": getRealImage("beef"),
            "dairy-eggs": getRealImage("milk"),
            "spices-sauces": getRealImage("banner_spices"),
            beverages: getRealImage("soft_drink"),
            "snacks-bakery": getRealImage("biscuit"),
            "personal-care": getRealImage("shampoo"),
            household: getRealImage("detergent"),
            "baby-care": getRealImage("diaper"),
          };
          const catMatches = activeProducts.filter((p) => {
            if (selectedCat !== "all" && p.categoryId !== selectedCat) return false;
            if (searchQuery.trim()) {
              const q = searchQuery.trim().toLowerCase();
              return `${p.name} ${p.nameBn} ${p.brand} ${p.subcategory} ${p.tags.join(" ")}`.toLowerCase().includes(q);
            }
            return true;
          });
          const label = searchQuery.trim()
            ? `Search: "${searchQuery.trim()}"`
            : currentCatObj
            ? currentCatObj.name
            : "All Categories";
          const labelBn = searchQuery.trim()
            ? `খোঁজা হয়েছে: "${searchQuery.trim()}"`
            : currentCatObj
            ? currentCatObj.nameBn
            : "সকল ক্যাটাগরি";
          const catHeroBanners: Record<string, string> = {
            "fresh-produce": getRealImage("freshvegetables-hero"),
            "rice-staples": getRealImage("oil-hero"),
            "meat-fish": getRealImage("meat-hero"),
            "dairy-eggs": getRealImage("liquiduhtmilk-hero"),
            "spices-sauces": getRealImage("spices-hero"),
            beverages: getRealImage("colddrinks-hero"),
            "snacks-bakery": getRealImage("biscuits-hero"),
            "personal-care": getRealImage("shampoo-hero"),
            household: getRealImage("homecleaning-hero"),
            "baby-care": getRealImage("babayfoodcare-hero"),
          };
          return (
            <QuickCategoryView
              collection={{
                slug: `cat-${selectedCat}-${searchQuery.trim()}`,
                label,
                labelBn,
                img: catImages[selectedCat] || getRealImage("banner_deals"),
                heroBanner: catHeroBanners[selectedCat],
                catId: selectedCat,
                gradient: catGradients[selectedCat] || "bg-gradient-to-r from-[#C81010] via-[#EE1C25] to-[#F59E0B]",
                keywords: [],
              }}
              allProducts={activeProducts}
              overrideProducts={catMatches}
              subcategories={currentCatObj?.subcategories}
              hideBanner={Boolean(searchQuery.trim())}
              onGoHome={() => {
                setActiveProduct(null);
                setActiveCollection(null);
                setSearchQuery("");
                setTab("home");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onSelectProduct={(p) => setActiveProduct(p)}
            />
          );
        })()}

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

        {/* ==================== CAMPAIGN DETAILS PAGE (Super Saver Monthly Bazar + Shop More Feel The Boom!) ==================== */}
        {tab === "campaign" && (
          <CampaignDetailsView
            onGoHome={() => {
              setActiveProduct(null);
              setActiveCollection(null);
              setTab("home");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}

        {/* ==================== OUR OUTLETS (LIVE INTERACTIVE MAP + 1068 OUTLETS!) ==================== */}
        {tab === "branches" && (
          <OutletsPageView
            onGoHome={() => {
              setActiveProduct(null);
              setActiveCollection(null);
              setTab("home");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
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
          </>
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
              <img
                src={getRealImage("payment-methods")}
                alt="Payment methods: MasterCard, Visa, Discover, Amex, bKash, Nagad"
                className="w-full max-w-[260px] h-auto block"
              />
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
      <BazarListDrawer
        open={bazarListOpen}
        initialTab={bazarListTab}
        onClose={() => setBazarListOpen(false)}
        onTrackOrder={(orderId) => { setTrackOrderId(orderId); setTrackOpen(true); }}
      />
      <CheckoutModal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} onOrderPlaced={(order) => { setTrackOrderId(order.id); setTrackOpen(true); }} />
      <OrderTrackingModal open={trackOpen} onClose={() => setTrackOpen(false)} initialOrderId={trackOrderId} />
      <ChatbotWidget onSelectProduct={setActiveProduct} />

      {/* Exact Shwapno Sign in / Sign up Popup Modal */}
      {authOpen && (
        <div
          className="fixed inset-0 z-[135] bg-black/55 flex items-center justify-center p-4 pt-12 animate-fade-in"
          onClick={() => setAuthOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Sign in"
        >
          <div
            className="relative w-full max-w-[440px] bg-white rounded-xl shadow-2xl pt-14 pb-8 px-6 sm:px-8"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Overlapping Circular Shwapno Logo Badge */}
            <div className="absolute left-1/2 -translate-x-1/2 -top-[42px] w-[84px] h-[84px] rounded-full bg-white shadow-md flex items-center justify-center p-1 border border-red-100">
              <img
                src={getRealImage("logo_circle-login")}
                alt="Shwapno"
                className="w-full h-full object-contain rounded-full block"
              />
            </div>

            {/* Thin Red Close Button */}
            <button
              type="button"
              onClick={() => setAuthOpen(false)}
              aria-label="Close sign in dialog"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full hover:bg-red-50 text-[#C8102E] flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5 stroke-[1.75]" />
            </button>

            <h2 className="text-center text-[17px] sm:text-[18px] font-bold text-slate-900 mb-5">
              {lang === "bn" ? "সাইন ইন করে সেরা অভিজ্ঞতা নিন" : "Sign in to get best online experience"}
            </h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cleaned = authPhone.replace(/\D/g, "").replace(/^880/, "").replace(/^0/, "");
                if (!/^1\d{9}$/.test(cleaned)) {
                  setAuthError(
                    lang === "bn"
                      ? "সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 17XXXXXXXX)"
                      : "Please enter a valid 10-digit BD mobile number (e.g. 17XXXXXXXX)."
                  );
                  return;
                }
                const label = `+880 ${cleaned}`;
                setAuthError("");
                setGuestUserLabel(label);
                try {
                  window.localStorage.setItem("shwapno_auth_label_v1", label);
                } catch {}
                setAuthPhone("");
                setAuthOpen(false);
                showToast(lang === "bn" ? `সাইন ইন সম্পন্ন: ${label}` : `Signed in as ${label}`, "success");
              }}
              className="space-y-4"
            >
              <div>
                <div className="flex items-center border border-slate-300 rounded-md h-[46px] overflow-hidden focus-within:border-[#C80000] transition-colors bg-white">
                  {/* BD Flag Selector */}
                  <div className="h-full px-3 border-r border-slate-200 flex items-center gap-1.5 shrink-0 bg-white">
                    <svg viewBox="0 0 28 18" className="w-6 h-4 rounded-[2px] shadow-xs" aria-label="Bangladesh flag">
                      <rect width="28" height="18" fill="#006A4E" />
                      <circle cx="12.5" cy="9" r="5" fill="#F42A41" />
                    </svg>
                    <svg viewBox="0 0 10 6" className="w-2.5 h-1.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M1 1l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  {/* +880 Prefix + Input */}
                  <span className="pl-3 pr-1.5 text-sm font-medium text-slate-800 select-none">+880</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={authPhone}
                    onChange={(e) => {
                      setAuthPhone(e.target.value);
                      if (authError) setAuthError("");
                    }}
                    placeholder="1XXXXXXXXXX"
                    className="flex-1 h-full pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                  />
                </div>
                {authError && (
                  <p className="mt-1.5 text-[11px] font-medium text-[#C80000]">{authError}</p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-full bg-[#C80000] hover:bg-[#A60000] text-white font-bold text-sm shadow-sm transition-colors"
              >
                {lang === "bn" ? "লগইন" : "Login"}
              </button>
            </form>

            <div className="mt-4 text-center space-y-3">
              <p className="text-[12.5px] font-medium text-slate-700">
                {lang === "bn" ? "অথবা সাইন ইন করুন" : "or, sign in with"}
              </p>
              <button
                type="button"
                onClick={() => {
                  const label = lang === "bn" ? "গুগল গেস্ট" : "Google Guest";
                  setGuestUserLabel(label);
                  try {
                    window.localStorage.setItem("shwapno_auth_label_v1", label);
                  } catch {}
                  setAuthOpen(false);
                  showToast(lang === "bn" ? "গুগল গেস্ট হিসেবে সাইন ইন হয়েছে!" : "Signed in with Google (Demo Guest)", "success");
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-[13px] font-medium text-slate-700 transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                <span>{lang === "bn" ? "সাইন ইন" : "Sign in"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Startup Promo Popup (popup1.webp & popup2.webp) */}
      {promoOpen && (
        <div
          className="fixed inset-0 z-[130] bg-black/55 flex flex-col items-center justify-center p-4 sm:p-6 animate-fade-in"
          onClick={() => setPromoOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Promotional Offers"
        >
          <div
            className="relative w-full max-w-[920px]"
            onClick={(e) => e.stopPropagation()}
            onMouseEnter={() => setPromoPaused(true)}
            onMouseLeave={() => setPromoPaused(false)}
          >
            {/* Rounded Pure-Artwork Banner Carousel */}
            <div className="relative rounded-2xl overflow-hidden shadow-2xl bg-white">
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${promoIdx * 100}%)` }}
              >
                {promoSlides.map((slide) => (
                  <button
                    key={slide.key}
                    type="button"
                    onClick={() => {
                      setPromoOpen(false);
                      setActiveProduct(null);
                      setActiveCollection(null);
                      setTab(slide.targetTab);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    aria-label={slide.alt}
                    className="min-w-full w-full block shrink-0 focus:outline-none cursor-pointer p-0"
                  >
                    <img
                      src={getRealImage(slide.key)}
                      alt={slide.alt}
                      className="w-full h-auto block max-h-[80vh] object-contain bg-white"
                    />
                  </button>
                ))}
              </div>

              {/* Translucent Top-Right Close Button */}
              <button
                type="button"
                onClick={() => setPromoOpen(false)}
                aria-label="Close popup"
                className="absolute top-3 right-3 sm:top-4 sm:right-4 w-8 h-8 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition-colors z-10 backdrop-blur-[2px]"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>

              {/* Translucent Left Arrow */}
              {promoIdx > 0 && (
                <button
                  type="button"
                  onClick={() => setPromoIdx((i) => (i - 1 + promoSlides.length) % promoSlides.length)}
                  aria-label="Previous offer"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/25 hover:bg-black/45 text-white flex items-center justify-center transition-colors z-10 backdrop-blur-[2px]"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              {/* Translucent Right Arrow */}
              {promoIdx < promoSlides.length - 1 && (
                <button
                  type="button"
                  onClick={() => setPromoIdx((i) => (i + 1) % promoSlides.length)}
                  aria-label="Next offer"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/25 hover:bg-black/45 text-white flex items-center justify-center transition-colors z-10 backdrop-blur-[2px]"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* 2 Centered White Dots Just Below the Popup Card (Exact Screenshot!) */}
            <div className="flex items-center justify-center gap-2 mt-3">
              {promoSlides.map((slide, i) => (
                <button
                  key={slide.key}
                  type="button"
                  onClick={() => setPromoIdx(i)}
                  aria-label={`Promo slide ${i + 1}`}
                  className={`w-2.5 h-2.5 rounded-full transition-all ${
                    i === promoIdx ? "bg-white scale-110 shadow" : "bg-white/45 hover:bg-white/75"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
