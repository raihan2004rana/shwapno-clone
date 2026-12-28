import { Language } from "./types";

const dict = {
  brandName: { en: "Shwapno", bn: "স্বপ্ন" },
  tagline: { en: "Always Here for You", bn: "সর্বদা আপনার পাশে" },
  hotline: { en: "Hotline: 16469", bn: "হটলাইন: ১৬৪৬৯" },
  freeDeliveryBanner: {
    en: "Free Delivery on orders over ৳1,000",
    bn: "৳১,০০০+ অর্ডারে ফ্রি ডেলিভারি",
  },
  searchPlaceholder: {
    en: "Search rice, oil, egg, fish, milk, soap...",
    bn: "চাল, তেল, ডিম, মাছ, দুধ, সাবান খুঁজুন...",
  },
  home: { en: "Home", bn: "হোম" },
  categories: { en: "Categories", bn: "ক্যাটাগরি" },
  deals: { en: "Today's Deals", bn: "আজকের ডিল" },
  newArrivals: { en: "New Arrivals", bn: "নতুন পণ্য" },
  offers: { en: "Offers & Coupons", bn: "অফার ও কুপন" },
  branches: { en: "Outlets", bn: "আউটলেট" },
  careers: { en: "Careers", bn: "ক্যারিয়ার" },
  trackOrder: { en: "Track Order", bn: "অর্ডার ট্র্যাক" },
  wishlist: { en: "Wishlist", bn: "পছন্দের তালিকা" },
  cart: { en: "Cart", bn: "কার্ট" },
  checkout: { en: "Checkout", bn: "চেকআউট" },
  addToCart: { en: "Add to Cart", bn: "কার্টে যোগ করুন" },
  added: { en: "Added!", bn: "যোগ হয়েছে!" },
  outOfStock: { en: "Out of Stock", bn: "স্টক শেষ" },
  inStock: { en: "In Stock", bn: "স্টকে আছে" },
  viewAll: { en: "View All", bn: "সব দেখুন" },
  shopNow: { en: "Shop Now", bn: "এখনই কিনুন" },
  endsIn: { en: "Ends in", bn: "শেষ হতে বাকি" },
  applyCoupon: { en: "Apply", bn: "প্রয়োগ" },
  couponPlaceholder: { en: "Enter coupon code", bn: "কুপন কোড লিখুন" },
  subtotal: { en: "Subtotal", bn: "উপ-মোট" },
  discount: { en: "Discount", bn: "ছাড়" },
  deliveryFee: { en: "Delivery Fee", bn: "ডেলিভারি চার্জ" },
  free: { en: "FREE", bn: "ফ্রি" },
  total: { en: "Total", bn: "সর্বমোট" },
  emptyCart: {
    en: "Your basket is empty. Add fresh groceries to get started!",
    bn: "আপনার ঝুড়ি খালি। তাজা বাজার যোগ করে শুরু করুন!",
  },
  emptyWishlist: {
    en: "No saved items yet. Tap the heart icon on any product.",
    bn: "এখনো কোনো পণ্য সংরক্ষিত নেই। পছন্দের পণ্যে হার্ট আইকনে ট্যাপ করুন।",
  },
  freeDeliveryProgress: {
    en: "Add ৳{amount} more for FREE delivery!",
    bn: "ফ্রি ডেলিভারির জন্য আরও ৳{amount} যোগ করুন!",
  },
  freeDeliveryUnlocked: {
    en: "Congratulations! You unlocked FREE delivery.",
    bn: "অভিনন্দন! আপনি ফ্রি ডেলিভারি পেয়েছেন।",
  },
  placeOrder: { en: "Place Order", bn: "অর্ডার কনফার্ম করুন" },
  guestNotice: {
    en: "Guest-Isolated Privacy: Your profile & orders stay private to this browser session.",
    bn: "গেস্ট-আইসোলেটেড প্রাইভেসি: আপনার প্রোফাইল ও অর্ডার শুধুমাত্র আপনার এই সেশনেই সীমাবদ্ধ।",
  },
  chatbotTitle: { en: "Shwapno Help Assistant", bn: "স্বপ্ন সহায়তা সহকারী" },
  chatbotSubtitle: {
    en: "Ask in English, বাংলা, or Banglish",
    bn: "English, বাংলা বা Banglish-এ প্রশ্ন করুন",
  },
  chatbotPlaceholder: {
    en: "Try: under 200, chal er dam, best rated...",
    bn: "লিখুন: under 200, চালের দাম, সেরা পণ্য...",
  },
  reviews: { en: "Customer Reviews", bn: "গ্রাহক রিভিউ" },
  writeReview: { en: "Write a Review", bn: "রিভিউ লিখুন" },
  submitReview: { en: "Submit Review", bn: "রিভিউ জমা দিন" },
  specifications: { en: "Specifications", bn: "বিস্তারিত তথ্য" },
  quantity: { en: "Quantity", bn: "পরিমাণ" },
  save: { en: "Save", bn: "সাশ্রয়" },
  filterBy: { en: "Filters", bn: "ফিল্টার" },
  sortBy: { en: "Sort by", bn: "সাজান" },
  allCategories: { en: "All Categories", bn: "সকল ক্যাটাগরি" },
  copyCode: { en: "Copy Code", bn: "কোড কপি" },
  copied: { en: "Copied!", bn: "কপি হয়েছে!" },
  applyJob: { en: "Apply Now", bn: "আবেদন করুন" },
  myOrders: { en: "My Orders", bn: "আমার অর্ডার" },
  announcements: { en: "Announcements", bn: "ঘোষণাসমূহ" },
  adminPanel: { en: "Admin & POS", bn: "অ্যাডমিন ও POS" },
  storefront: { en: "Storefront", bn: "স্টোরফ্রন্ট" },
} as const;

export type TranslationKey = keyof typeof dict;

export function t(key: TranslationKey, lang: Language, vars?: Record<string, string | number>): string {
  let text: string = dict[key]?.[lang] ?? dict[key]?.en ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(`{${k}}`, String(v));
    }
  }
  return text;
}

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `৳${safe.toLocaleString("en-US")}`;
}
