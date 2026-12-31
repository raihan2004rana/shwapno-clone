"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  Announcement,
  AuditLogEntry,
  Banner,
  CartItem,
  Category,
  Coupon,
  CustomerRecord,
  GuestAddress,
  GuestProfile,
  JobApplicant,
  JobPosting,
  Language,
  LoyaltyTier,
  Order,
  OrderStatus,
  Product,
  Review,
  Rider,
  SavedList,
  StoreDatabase,
  StoreSettings,
  SyncStatus,
} from "@/lib/types";
import { DEFAULT_RIDERS, DEFAULT_STORE_SETTINGS } from "@/lib/adminUtils";
import { createSeedDatabase } from "@/lib/seedData";
import {
  getInitialSyncStatus,
  getStorageKey,
  pullOrSeedRemoteDB,
  pushCollectionDoc,
  readLocalDB,
  removeCollectionDoc,
  writeLocalDB,
} from "@/lib/firebaseSync";

const CART_KEY = "shwapno_cart_v1";
const WISHLIST_KEY = "shwapno_wishlist_v1";
const GUEST_KEY = "shwapno_guest_session_v1";
const LANG_KEY = "shwapno_lang_v1";
const SAVED_LISTS_KEY = "shwapno_saved_lists_v1";
const RECENTLY_VIEWED_KEY = "shwapno_recent_views_v1";

export const FREE_DELIVERY_THRESHOLD = 1000;
export const STANDARD_DELIVERY_FEE = 60;

interface ToastItem {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

interface StoreContextValue {
  db: StoreDatabase;
  hydrated: boolean;
  lang: Language;
  setLang: (l: Language) => void;
  syncStatus: SyncStatus;
  refreshSync: () => Promise<void>;
  toasts: ToastItem[];
  showToast: (message: string, type?: ToastItem["type"]) => void;

  // Guest-isolated identity
  guestProfile: GuestProfile;
  updateGuestProfile: (patch: Partial<Omit<GuestProfile, "guestId" | "createdAt">>) => void;
  resetGuestSession: () => void;
  myGuestOrders: Order[];

  // Cart
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  appliedCoupon: Coupon | null;
  couponDiscount: number;
  deliveryFee: number;
  cartTotal: number;
  addToCart: (product: Product, variantId?: string, qty?: number) => void;
  updateCartQty: (key: string, qty: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  applyCouponCode: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;

  // Wishlist (synced dynamically with live catalog)
  wishlistIds: string[];
  wishlistProducts: Product[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;

  // Storefront settings & computed fees
  settings: StoreSettings;
  freeDeliveryThreshold: number;
  standardDeliveryFee: number;
  vatRatePct: number;
  vatAmount: number;
  guestPoints: number;
  savedAddresses: GuestAddress[];
  addSavedAddress: (addr: Omit<GuestAddress, "id">) => void;
  deleteSavedAddress: (id: string) => void;

  // Saved Bazar Lists & Recently Viewed
  savedLists: SavedList[];
  createSavedList: (name: string, fromCart?: boolean) => SavedList;
  deleteSavedList: (id: string) => void;
  addItemToSavedList: (listId: string, productId: string, variantId?: string, qty?: number) => void;
  removeItemFromSavedList: (listId: string, productId: string) => void;
  loadSavedListToCart: (listId: string) => void;
  recentlyViewedIds: string[];
  recentlyViewedProducts: Product[];
  trackProductView: (productId: string) => void;
  reorderOrder: (order: Order) => void;

  // Storefront actions
  placeOrder: (payload: {
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    area: string;
    deliverySlot: string;
    paymentMethod: Order["paymentMethod"];
    notes?: string;
    redeemPoints?: number;
  }) => Order;
  submitReview: (payload: { productId: string; authorName: string; rating: number; title: string; comment: string }) => void;
  submitJobApplication: (payload: {
    jobId: string;
    fullName: string;
    phone: string;
    email: string;
    experience: string;
    message: string;
  }) => void;

  // Admin CRUD actions
  upsertProduct: (product: Product, actor?: string) => void;
  deleteProduct: (id: string, actor?: string) => void;
  upsertCategory: (category: Category, actor?: string) => void;
  deleteCategory: (id: string, actor?: string) => void;
  upsertBanner: (banner: Banner, actor?: string) => void;
  deleteBanner: (id: string, actor?: string) => void;
  upsertCoupon: (coupon: Coupon, actor?: string) => void;
  deleteCoupon: (id: string, actor?: string) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus, note?: string, actor?: string) => void;
  createPOSOrder: (order: Order, actor?: string) => void;
  upsertAnnouncement: (ann: Announcement, actor?: string) => void;
  deleteAnnouncement: (id: string, actor?: string) => void;
  updateReviewStatus: (reviewId: string, status: Review["status"], adminReply?: string, actor?: string) => void;
  deleteReview: (reviewId: string, actor?: string) => void;
  upsertJob: (job: JobPosting, actor?: string) => void;
  deleteJob: (id: string, actor?: string) => void;
  updateApplicantStatus: (id: string, status: JobApplicant["status"], notes?: string, actor?: string) => void;
  updateLoyaltyTier: (tier: LoyaltyTier, actor?: string) => void;
  adjustCustomerPoints: (customerId: string, delta: number, actor?: string) => void;
  bulkAdjustProducts: (opts: { categoryId?: string; pricePctDelta?: number; stockDelta?: number; setHotDeal?: boolean }, actor?: string) => void;
  recordDamagedStock: (productId: string, qty: number, actor?: string) => void;
  assignRider: (orderId: string, riderId: string, actor?: string) => void;
  upsertRider: (rider: Rider, actor?: string) => void;
  deleteRider: (id: string, actor?: string) => void;
  settleRiderCod: (riderId: string, actor?: string) => void;
  refundOrder: (orderId: string, amount: number, reason: string, actor?: string) => void;
  updateSettings: (settings: StoreSettings, actor?: string) => void;
  importFullDatabase: (incoming: StoreDatabase, actor?: string) => void;
  addAuditLog: (actor: string, action: string, detail: string) => void;
  resetAllDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function generateGuestId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `guest-${Date.now().toString(36)}-${rand}`;
}

function createEmptyGuestProfile(guestId?: string): GuestProfile {
  return {
    guestId: guestId || generateGuestId(),
    name: "",
    phone: "",
    email: "",
    address: "",
    area: "Dhanmondi",
    createdAt: new Date().toISOString(),
  };
}

function makeOrderId(source: "online" | "pos"): string {
  const prefix = source === "pos" ? "POS" : "SWP";
  const num = Math.floor(1000 + Math.random() * 8999);
  const tail = String(Date.now()).slice(-2);
  return `${prefix}-${num}${tail}`;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const seedRef = useRef<StoreDatabase>(createSeedDatabase());
  const [db, setDb] = useState<StoreDatabase>(seedRef.current);
  const [hydrated, setHydrated] = useState(false);
  const [lang, setLangState] = useState<Language>("en");
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() => getInitialSyncStatus());
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [guestProfile, setGuestProfile] = useState<GuestProfile>(() => createEmptyGuestProfile("guest-init"));
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [savedLists, setSavedLists] = useState<SavedList[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);

  const settings: StoreSettings = useMemo(
    () => ({ ...DEFAULT_STORE_SETTINGS, ...(db.settings || {}) }),
    [db.settings]
  );
  const freeDeliveryThreshold = settings.freeDeliveryThreshold;
  const standardDeliveryFee = settings.standardDeliveryFee;
  const vatRatePct = settings.vatRatePct;
  const guestPoints = guestProfile.loyaltyPoints ?? 0;
  const savedAddresses = useMemo(() => guestProfile.savedAddresses || [], [guestProfile.savedAddresses]);

  const showToast = useCallback((message: string, type: ToastItem["type"] = "success") => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const persistDB = useCallback((next: StoreDatabase) => {
    const stamped = { ...next, updatedAt: new Date().toISOString() };
    writeLocalDB(stamped);
    return stamped;
  }, []);

  const setLang = useCallback((l: Language) => {
    setLangState(l);
    try {
      window.localStorage.setItem(LANG_KEY, l);
    } catch {}
  }, []);

  const refreshSync = useCallback(async () => {
    const localSeed = readLocalDB() ?? seedRef.current;
    const result = await pullOrSeedRemoteDB(localSeed);
    setDb(result.db);
    setSyncStatus(result.status);
  }, []);

  // Hydrate client state safely
  useEffect(() => {
    const local = readLocalDB();
    if (local) setDb(local);

    try {
      const savedLang = window.localStorage.getItem(LANG_KEY);
      if (savedLang === "bn" || savedLang === "en") setLangState(savedLang);

      const savedCart = window.localStorage.getItem(CART_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }

      const savedWish = window.localStorage.getItem(WISHLIST_KEY);
      if (savedWish) {
        const parsed = JSON.parse(savedWish);
        if (Array.isArray(parsed)) setWishlistIds(parsed);
      }

      const savedListsRaw = window.localStorage.getItem(SAVED_LISTS_KEY);
      if (savedListsRaw) {
        const parsed = JSON.parse(savedListsRaw);
        if (Array.isArray(parsed)) setSavedLists(parsed);
      }

      const savedRecent = window.localStorage.getItem(RECENTLY_VIEWED_KEY);
      if (savedRecent) {
        const parsed = JSON.parse(savedRecent);
        if (Array.isArray(parsed)) setRecentlyViewedIds(parsed);
      }

      const savedGuest = window.localStorage.getItem(GUEST_KEY);
      if (savedGuest) {
        const parsed = JSON.parse(savedGuest) as GuestProfile;
        if (parsed?.guestId) setGuestProfile(parsed);
        else {
          const fresh = createEmptyGuestProfile();
          window.localStorage.setItem(GUEST_KEY, JSON.stringify(fresh));
          setGuestProfile(fresh);
        }
      } else {
        const fresh = createEmptyGuestProfile();
        window.localStorage.setItem(GUEST_KEY, JSON.stringify(fresh));
        setGuestProfile(fresh);
      }
    } catch {
      setGuestProfile(createEmptyGuestProfile());
    }

    setHydrated(true);
    void refreshSync();

    // Live cross-tab sync (when served on same origin)
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === getStorageKey() && ev.newValue) {
        try {
          const parsed = JSON.parse(ev.newValue) as StoreDatabase;
          if (Array.isArray(parsed.products)) setDb(parsed);
        } catch {}
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refreshSync]);

  // Auto-save cart & wishlist
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {}
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {}
  }, [wishlistIds, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(SAVED_LISTS_KEY, JSON.stringify(savedLists));
    } catch {}
  }, [savedLists, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(recentlyViewedIds));
    } catch {}
  }, [recentlyViewedIds, hydrated]);

  // Periodic background poll when real Firebase is connected
  useEffect(() => {
    if (!hydrated || syncStatus.isDemo) return;
    const id = window.setInterval(() => {
      void refreshSync();
    }, 25000);
    return () => window.clearInterval(id);
  }, [hydrated, syncStatus.isDemo, refreshSync]);

  // Guest profile
  const updateGuestProfile = useCallback((patch: Partial<Omit<GuestProfile, "guestId" | "createdAt">>) => {
    setGuestProfile((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(GUEST_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const resetGuestSession = useCallback(() => {
    const fresh = createEmptyGuestProfile();
    setGuestProfile(fresh);
    try {
      window.localStorage.setItem(GUEST_KEY, JSON.stringify(fresh));
    } catch {}
    showToast("Started a fresh isolated guest session", "info");
  }, [showToast]);

  const myGuestOrders = useMemo(
    () => db.orders.filter((o) => o.guestId === guestProfile.guestId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.orders, guestProfile.guestId]
  );

  // Cart computations
  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.qty, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, i) => sum + i.price * i.qty, 0), [cart]);

  const appliedCoupon = useMemo(() => {
    if (!appliedCouponCode) return null;
    const found = db.coupons.find((c) => c.isActive && c.code.toUpperCase() === appliedCouponCode.toUpperCase());
    if (!found || cartSubtotal < found.minOrder) return null;
    return found;
  }, [appliedCouponCode, db.coupons, cartSubtotal]);

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (appliedCoupon.type === "flat") return Math.min(appliedCoupon.value, cartSubtotal);
    if (appliedCoupon.type === "percent") {
      return Math.min(Math.round((cartSubtotal * appliedCoupon.value) / 100), appliedCoupon.maxDiscount);
    }
    return 0;
  }, [appliedCoupon, cartSubtotal]);

  const deliveryFee = useMemo(() => {
    if (cart.length === 0) return 0;
    if (cartSubtotal >= freeDeliveryThreshold) return 0;
    if (appliedCoupon?.type === "free_delivery") return 0;
    return standardDeliveryFee;
  }, [cart.length, cartSubtotal, appliedCoupon, freeDeliveryThreshold, standardDeliveryFee]);

  const vatAmount = useMemo(() => {
    if (cart.length === 0 || vatRatePct <= 0) return 0;
    return Math.round(((cartSubtotal - couponDiscount) * vatRatePct) / 100);
  }, [cart.length, cartSubtotal, couponDiscount, vatRatePct]);

  const cartTotal = useMemo(
    () => Math.max(0, cartSubtotal - couponDiscount + vatAmount + deliveryFee),
    [cartSubtotal, couponDiscount, vatAmount, deliveryFee]
  );

  const addToCart = useCallback(
    (product: Product, variantId?: string, qty = 1) => {
      const variant = product.variants.find((v) => v.id === variantId) || product.variants[0];
      const unitPrice = variant ? variant.price : product.price;
      const unitMrp = variant ? variant.mrp : product.mrp;
      const maxStock = variant ? variant.stock : product.stock;
      if (maxStock <= 0) {
        showToast(lang === "bn" ? "পণ্যটি স্টকে নেই" : "This item is out of stock", "error");
        return;
      }
      const key = `${product.id}::${variant?.id || "default"}`;
      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) =>
            i.key === key ? { ...i, qty: Math.min(i.maxStock, i.qty + qty), price: unitPrice } : i
          );
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            variantId: variant?.id || "default",
            variantLabel: variant ? (lang === "bn" ? variant.labelBn : variant.label) : product.unit,
            name: product.name,
            nameBn: product.nameBn,
            price: unitPrice,
            mrp: unitMrp,
            qty: Math.min(maxStock, qty),
            image: product.image || product.imagePreset || "veggie",
            maxStock,
            unit: product.unit,
          },
        ];
      });
      showToast(lang === "bn" ? `কার্টে যোগ হয়েছে: ${product.nameBn}` : `Added to cart: ${product.name}`, "success");
    },
    [lang, showToast]
  );

  const updateCartQty = useCallback((key: string, qty: number) => {
    setCart((prev) =>
      qty <= 0
        ? prev.filter((i) => i.key !== key)
        : prev.map((i) => (i.key === key ? { ...i, qty: Math.min(i.maxStock, qty) } : i))
    );
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCouponCode(null);
  }, []);

  const applyCouponCode = useCallback(
    (raw: string): { ok: boolean; message: string } => {
      const code = raw.trim().toUpperCase();
      const found = db.coupons.find((c) => c.isActive && c.code.toUpperCase() === code);
      if (!found) {
        return { ok: false, message: lang === "bn" ? "সঠিক কুপন কোড নয়" : "Invalid or inactive coupon code" };
      }
      if (cartSubtotal < found.minOrder) {
        return {
          ok: false,
          message:
            lang === "bn"
              ? `এই কুপনের জন্য ন্যূনতম ৳${found.minOrder} অর্ডার করতে হবে`
              : `Minimum order ৳${found.minOrder} required for ${found.code}`,
        };
      }
      setAppliedCouponCode(found.code);
      return { ok: true, message: lang === "bn" ? `কুপন ${found.code} প্রয়োগ হয়েছে!` : `Coupon ${found.code} applied!` };
    },
    [cartSubtotal, db.coupons, lang]
  );

  const removeCoupon = useCallback(() => setAppliedCouponCode(null), []);

  // Wishlist synced dynamically against live catalog items
  const wishlistProducts = useMemo(() => {
    return wishlistIds
      .map((id) => db.products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p && p.isActive));
  }, [wishlistIds, db.products]);

  const isWishlisted = useCallback((productId: string) => wishlistIds.includes(productId), [wishlistIds]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        if (exists) {
          showToast(lang === "bn" ? "পছন্দের তালিকা থেকে সরানো হয়েছে" : "Removed from wishlist", "info");
          return prev.filter((id) => id !== productId);
        }
        showToast(lang === "bn" ? "পছন্দের তালিকায় যুক্ত হয়েছে" : "Saved to wishlist", "success");
        return [...prev, productId];
      });
    },
    [lang, showToast]
  );

  // Saved addresses (guest-isolated)
  const addSavedAddress = useCallback(
    (addr: Omit<GuestAddress, "id">) => {
      const entry: GuestAddress = { ...addr, id: `addr-${Date.now()}` };
      updateGuestProfile({ savedAddresses: [entry, ...(guestProfile.savedAddresses || []).slice(0, 5)] });
      showToast(lang === "bn" ? "ঠিকানা সংরক্ষিত হয়েছে" : "Address saved", "success");
    },
    [guestProfile.savedAddresses, lang, showToast, updateGuestProfile]
  );

  const deleteSavedAddress = useCallback(
    (id: string) => {
      updateGuestProfile({ savedAddresses: (guestProfile.savedAddresses || []).filter((a) => a.id !== id) });
      showToast(lang === "bn" ? "ঠিকানা মুছে ফেলা হয়েছে" : "Address removed", "info");
    },
    [guestProfile.savedAddresses, lang, showToast, updateGuestProfile]
  );

  // Saved Bazar Lists (Monthly shopping lists)
  const createSavedList = useCallback(
    (name: string, fromCart = false): SavedList => {
      const list: SavedList = {
        id: `list-${Date.now()}`,
        name: name.trim() || (lang === "bn" ? "মাসিক বাজার তালিকা" : "Monthly Bazar List"),
        items: fromCart ? cart.map((c) => ({ productId: c.productId, variantId: c.variantId, qty: c.qty })) : [],
        createdAt: new Date().toISOString(),
      };
      setSavedLists((prev) => [list, ...prev]);
      showToast(
        lang === "bn" ? `তালিকা তৈরি হয়েছে: ${list.name}` : `Saved list created: ${list.name}`,
        "success"
      );
      return list;
    },
    [cart, lang, showToast]
  );

  const deleteSavedList = useCallback(
    (id: string) => {
      setSavedLists((prev) => prev.filter((l) => l.id !== id));
      showToast(lang === "bn" ? "তালিকা মুছে ফেলা হয়েছে" : "List deleted", "info");
    },
    [lang, showToast]
  );

  const addItemToSavedList = useCallback(
    (listId: string, productId: string, variantId?: string, qty = 1) => {
      setSavedLists((prev) =>
        prev.map((l) => {
          if (l.id !== listId) return l;
          const exists = l.items.find((i) => i.productId === productId);
          const items = exists
            ? l.items.map((i) => (i.productId === productId ? { ...i, qty: i.qty + qty } : i))
            : [...l.items, { productId, variantId, qty }];
          return { ...l, items };
        })
      );
      showToast(lang === "bn" ? "বাজার তালিকায় যুক্ত হয়েছে" : "Added to Bazar List", "success");
    },
    [lang, showToast]
  );

  const removeItemFromSavedList = useCallback((listId: string, productId: string) => {
    setSavedLists((prev) =>
      prev.map((l) => (l.id === listId ? { ...l, items: l.items.filter((i) => i.productId !== productId) } : l))
    );
  }, []);

  const loadSavedListToCart = useCallback(
    (listId: string) => {
      const list = savedLists.find((l) => l.id === listId);
      if (!list || list.items.length === 0) {
        showToast(lang === "bn" ? "তালিকাটি খালি" : "This list is empty", "info");
        return;
      }
      let added = 0;
      list.items.forEach((item) => {
        const prod = db.products.find((p) => p.id === item.productId && p.isActive);
        if (prod && prod.stock > 0) {
          addToCart(prod, item.variantId, item.qty);
          added++;
        }
      });
      showToast(
        lang === "bn" ? `${added}টি পণ্য কার্টে যোগ করা হয়েছে!` : `Added ${added} items from "${list.name}" to cart!`,
        "success"
      );
    },
    [addToCart, db.products, lang, savedLists, showToast]
  );

  // Recently Viewed tracking
  const trackProductView = useCallback((productId: string) => {
    setRecentlyViewedIds((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 12));
  }, []);

  const recentlyViewedProducts = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => db.products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p && p.isActive)),
    [db.products, recentlyViewedIds]
  );

  // 1-Click Reorder ("Buy Again")
  const reorderOrder = useCallback(
    (order: Order) => {
      let added = 0;
      order.items.forEach((item) => {
        const prod = db.products.find((p) => p.id === item.productId && p.isActive);
        if (prod && prod.stock > 0) {
          addToCart(prod, undefined, item.qty);
          added++;
        }
      });
      showToast(
        lang === "bn" ? `${added}টি পণ্য আবার কার্টে যোগ হয়েছে` : `Reordered ${added} items into your cart!`,
        "success"
      );
    },
    [addToCart, db.products, lang, showToast]
  );

  // Internal helper for audit log
  const withLog = (current: StoreDatabase, actor: string, action: string, detail: string): StoreDatabase => {
    const entry: AuditLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor,
      action,
      detail,
      at: new Date().toISOString(),
    };
    return {
      ...current,
      auditLogs: [entry, ...current.auditLogs].slice(0, 80),
    };
  };

  // Storefront actions
  const placeOrder = useCallback<StoreContextValue["placeOrder"]>(
    (payload) => {
      const now = new Date().toISOString();
      const maxRedeemable = Math.min(payload.redeemPoints || 0, guestProfile.loyaltyPoints ?? 0);
      const loyaltyDiscount = Math.min(
        Math.round(maxRedeemable * settings.pointValueBdt),
        Math.max(0, cartSubtotal - couponDiscount)
      );
      const finalTotal = Math.max(0, cartSubtotal - couponDiscount - loyaltyDiscount + vatAmount + deliveryFee);
      const pointsEarned = Math.floor(Math.max(0, cartSubtotal - couponDiscount) / 100) * settings.pointsPer100;

      const order: Order = {
        id: makeOrderId("online"),
        guestId: guestProfile.guestId,
        source: "online",
        customerName: payload.customerName.trim(),
        customerPhone: payload.customerPhone.trim(),
        customerAddress: payload.customerAddress.trim(),
        area: payload.area,
        deliverySlot: payload.deliverySlot,
        paymentMethod: payload.paymentMethod,
        paymentStatus: payload.paymentMethod === "cod" ? "unpaid" : "paid",
        status: "pending",
        items: cart.map((i) => ({
          productId: i.productId,
          name: i.name,
          nameBn: i.nameBn,
          variantLabel: i.variantLabel,
          unitPrice: i.price,
          qty: i.qty,
          image: i.image,
          lineTotal: i.price * i.qty,
        })),
        subtotal: cartSubtotal,
        discount: couponDiscount,
        couponCode: appliedCoupon?.code,
        loyaltyPointsUsed: maxRedeemable,
        loyaltyDiscount,
        loyaltyPointsEarned: pointsEarned,
        vatAmount,
        deliveryFee,
        total: finalTotal,
        notes: payload.notes,
        createdAt: now,
        updatedAt: now,
        timeline: [{ status: "pending", at: now, note: "Order received online" }],
      };

      updateGuestProfile({
        name: order.customerName,
        phone: order.customerPhone,
        address: order.customerAddress,
        area: order.area,
        loyaltyPoints: Math.max(0, (guestProfile.loyaltyPoints ?? 0) - maxRedeemable + pointsEarned),
      });

      setDb((prev) => {
        const updatedProducts = prev.products.map((p) => {
          const orderedItems = cart.filter((ci) => ci.productId === p.id);
          if (orderedItems.length === 0) return p;
          const totalQty = orderedItems.reduce((s, ci) => s + ci.qty, 0);
          return {
            ...p,
            stock: Math.max(0, p.stock - totalQty),
            soldCount: p.soldCount + totalQty,
            updatedAt: now,
          };
        });
        const nextCoupons = appliedCoupon
          ? prev.coupons.map((c) => (c.id === appliedCoupon.id ? { ...c, usageCount: c.usageCount + 1 } : c))
          : prev.coupons;

        const next = persistDB(
          withLog(
            { ...prev, products: updatedProducts, coupons: nextCoupons, orders: [order, ...prev.orders] },
            "guest-checkout",
            "ORDER_PLACED",
            `Order ${order.id} (৳${order.total}) placed online`
          )
        );
        void pushCollectionDoc("orders", order as unknown as { id: string } & Record<string, unknown>, next);
        return next;
      });

      clearCart();
      showToast(lang === "bn" ? `অর্ডার সম্পন্ন! আইডি: ${order.id}` : `Order placed! ID: ${order.id}`, "success");
      return order;
    },
    [appliedCoupon, cart, cartSubtotal, clearCart, couponDiscount, deliveryFee, guestProfile.guestId, guestProfile.loyaltyPoints, lang, persistDB, settings.pointValueBdt, settings.pointsPer100, showToast, updateGuestProfile, vatAmount]
  );

  const submitReview = useCallback<StoreContextValue["submitReview"]>(
    (payload) => {
      const review: Review = {
        id: `rev-${Date.now()}`,
        productId: payload.productId,
        guestId: guestProfile.guestId,
        authorName: payload.authorName.trim() || "Guest Shopper",
        rating: Math.max(1, Math.min(5, payload.rating)),
        title: payload.title.trim(),
        comment: payload.comment.trim(),
        status: "approved",
        verifiedPurchase: myGuestOrders.some((o) => o.items.some((i) => i.productId === payload.productId)),
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => {
        const productReviews = [...prev.reviews, review].filter((r) => r.productId === payload.productId && r.status === "approved");
        const avgRating = Number(
          (productReviews.reduce((s, r) => s + r.rating, 0) / Math.max(1, productReviews.length)).toFixed(1)
        );
        const updatedProducts = prev.products.map((p) =>
          p.id === payload.productId ? { ...p, rating: avgRating, reviewCount: Math.max(p.reviewCount + 1, productReviews.length) } : p
        );
        const next = persistDB({ ...prev, reviews: [review, ...prev.reviews], products: updatedProducts });
        void pushCollectionDoc("reviews", review as unknown as { id: string } & Record<string, unknown>, next);
        return next;
      });
      showToast(lang === "bn" ? "আপনার রিভিউয়ের জন্য ধন্যবাদ!" : "Thank you for your review!", "success");
    },
    [guestProfile.guestId, lang, myGuestOrders, persistDB, showToast]
  );

  const submitJobApplication = useCallback<StoreContextValue["submitJobApplication"]>(
    (payload) => {
      const job = db.jobs.find((j) => j.id === payload.jobId);
      const app: JobApplicant = {
        id: `app-${Date.now()}`,
        jobId: payload.jobId,
        jobTitle: job?.title || "Open Role",
        fullName: payload.fullName.trim(),
        phone: payload.phone.trim(),
        email: payload.email.trim(),
        experience: payload.experience.trim(),
        message: payload.message.trim(),
        status: "new",
        appliedAt: new Date().toISOString(),
      };
      setDb((prev) => {
        const next = persistDB(withLog({ ...prev, applicants: [app, ...prev.applicants] }, "careers", "JOB_APPLY", `Application for ${app.jobTitle}`));
        void pushCollectionDoc("applicants", app as unknown as { id: string } & Record<string, unknown>, next);
        return next;
      });
      showToast(lang === "bn" ? "আবেদন সফলভাবে জমা হয়েছে!" : "Application submitted successfully!", "success");
    },
    [db.jobs, lang, persistDB, showToast]
  );

  // Admin CRUD actions
  const upsertProduct = useCallback(
    (product: Product, actor = "admin") => {
      setDb((prev) => {
        const exists = prev.products.some((p) => p.id === product.id);
        const products = exists
          ? prev.products.map((p) => (p.id === product.id ? { ...product, updatedAt: new Date().toISOString() } : p))
          : [{ ...product, updatedAt: new Date().toISOString() }, ...prev.products];
        const next = persistDB(withLog({ ...prev, products }, actor, exists ? "PRODUCT_UPDATE" : "PRODUCT_ADD", product.name));
        void pushCollectionDoc("products", product as unknown as { id: string } & Record<string, unknown>, next);
        return next;
      });
      showToast(lang === "bn" ? "পণ্য সংরক্ষিত হয়েছে" : `Product saved: ${product.name}`, "success");
    },
    [lang, persistDB, showToast]
  );

  const deleteProduct = useCallback(
    (id: string, actor = "admin") => {
      setDb((prev) => {
        const target = prev.products.find((p) => p.id === id);
        const next = persistDB(withLog({ ...prev, products: prev.products.filter((p) => p.id !== id) }, actor, "PRODUCT_DELETE", target?.name || id));
        void removeCollectionDoc("products", id, next);
        return next;
      });
      showToast("Product removed", "info");
    },
    [persistDB, showToast]
  );

  const upsertCategory = useCallback(
    (category: Category, actor = "admin") => {
      setDb((prev) => {
        const exists = prev.categories.some((c) => c.id === category.id);
        const categories = exists ? prev.categories.map((c) => (c.id === category.id ? category : c)) : [...prev.categories, category];
        const next = persistDB(withLog({ ...prev, categories }, actor, "CATEGORY_SAVE", category.name));
        void pushCollectionDoc("categories", category as unknown as { id: string } & Record<string, unknown>, next);
        return next;
      });
      showToast(`Category saved: ${category.name}`, "success");
    },
    [persistDB, showToast]
  );

  const deleteCategory = useCallback(
    (id: string, actor = "admin") => {
      setDb((prev) => {
        const next = persistDB(withLog({ ...prev, categories: prev.categories.filter((c) => c.id !== id) }, actor, "CATEGORY_DELETE", id));
        void removeCollectionDoc("categories", id, next);
        return next;
      });
      showToast("Category deleted", "info");
    },
    [persistDB, showToast]
  );

  const upsertBanner = useCallback(
    (banner: Banner, actor = "admin") => {
      setDb((prev) => {
        const exists = prev.banners.some((b) => b.id === banner.id);
        const banners = exists ? prev.banners.map((b) => (b.id === banner.id ? banner : b)) : [banner, ...prev.banners];
        const next = persistDB(withLog({ ...prev, banners }, actor, "BANNER_SAVE", banner.title));
        void pushCollectionDoc("banners", banner as unknown as { id: string } & Record<string, unknown>, next);
        return next;
      });
      showToast("Banner saved", "success");
    },
    [persistDB, showToast]
  );

  const deleteBanner = useCallback(
    (id: string, actor = "admin") => {
      setDb((prev) => {
        const next = persistDB(withLog({ ...prev, banners: prev.banners.filter((b) => b.id !== id) }, actor, "BANNER_DELETE", id));
        void removeCollectionDoc("banners", id, next);
        return next;
      });
      showToast("Banner deleted", "info");
    },
    [persistDB, showToast]
  );

  const upsertCoupon = useCallback(
    (coupon: Coupon, actor = "admin") => {
      setDb((prev) => {
        const exists = prev.coupons.some((c) => c.id === coupon.id);
        const coupons = exists ? prev.coupons.map((c) => (c.id === coupon.id ? coupon : c)) : [coupon, ...prev.coupons];
        const next = persistDB(withLog({ ...prev, coupons }, actor, "COUPON_SAVE", coupon.code));
        void pushCollectionDoc("coupons", coupon as unknown as { id: string } & Record<string, unknown>, next);
        return next;
      });
      showToast(`Coupon saved: ${coupon.code}`, "success");
    },
    [persistDB, showToast]
  );

  const deleteCoupon = useCallback(
    (id: string, actor = "admin") => {
      setDb((prev) => {
        const next = persistDB(withLog({ ...prev, coupons: prev.coupons.filter((c) => c.id !== id) }, actor, "COUPON_DELETE", id));
        void removeCollectionDoc("coupons", id, next);
        return next;
      });
      showToast("Coupon deleted", "info");
    },
    [persistDB, showToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus, note?: string, actor = "admin") => {
      setDb((prev) => {
        const now = new Date().toISOString();
        let updatedOrder: Order | null = null;
        let deliveredRiderId: string | undefined;
        let deliveredCodAmount = 0;

        const orders = prev.orders.map((o) => {
          if (o.id !== orderId) return o;
          const wasDelivered = o.status === "delivered";
          if (status === "delivered" && !wasDelivered && o.riderId) {
            deliveredRiderId = o.riderId;
            if (o.paymentMethod === "cod") deliveredCodAmount = o.total;
          }
          updatedOrder = {
            ...o,
            status,
            paymentStatus: status === "delivered" ? "paid" : status === "cancelled" && o.paymentStatus === "paid" ? "refunded" : o.paymentStatus,
            updatedAt: now,
            timeline: [...o.timeline, { status, at: now, note: note || `Status updated to ${status.replace(/_/g, " ")}` }],
          };
          return updatedOrder;
        });

        const riders = (prev.riders || DEFAULT_RIDERS).map((r) => {
          if (!deliveredRiderId || r.id !== deliveredRiderId) return r;
          return {
            ...r,
            status: "available" as const,
            deliveredCount: r.deliveredCount + 1,
            codCollected: r.codCollected + deliveredCodAmount,
          };
        });

        const next = persistDB(withLog({ ...prev, orders, riders }, actor, "ORDER_STATUS", `${orderId} -> ${status}`));
        if (updatedOrder) {
          void pushCollectionDoc("orders", updatedOrder as unknown as { id: string } & Record<string, unknown>, next);
        }
        return next;
      });
      showToast(`Order ${orderId} updated to ${status.replace(/_/g, " ")}`, "success");
    },
    [persistDB, showToast]
  );

  const createPOSOrder = useCallback(
    (order: Order, actor = "pos") => {
      setDb((prev) => {
        const now = new Date().toISOString();
        const updatedProducts = prev.products.map((p) => {
          const ordered = order.items.filter((i) => i.productId === p.id);
          if (ordered.length === 0) return p;
          const q = ordered.reduce((s, i) => s + i.qty, 0);
          return { ...p, stock: Math.max(0, p.stock - q), soldCount: p.soldCount + q, updatedAt: now };
        });
        const next = persistDB(
          withLog({ ...prev, products: updatedProducts, orders: [order, ...prev.orders] }, actor, "POS_SALE", `POS ${order.id} (৳${order.total})`)
        );
        void pushCollectionDoc("orders", order as unknown as { id: string } & Record<string, unknown>, next);
        return next;
      });
      showToast(`POS receipt issued: ${order.id}`, "success");
    },
    [persistDB, showToast]
  );

  const upsertAnnouncement = useCallback(
    (ann: Announcement, actor = "admin") => {
      setDb((prev) => {
        const exists = prev.announcements.some((a) => a.id === ann.id);
        const announcements = exists ? prev.announcements.map((a) => (a.id === ann.id ? ann : a)) : [ann, ...prev.announcements];
        const next = persistDB(withLog({ ...prev, announcements }, actor, "ANNOUNCEMENT_SAVE", ann.title));
        void pushCollectionDoc("announcements", ann as unknown as { id: string } & Record<string, unknown>, next);
        return next;
      });
      showToast("Announcement broadcasted", "success");
    },
    [persistDB, showToast]
  );

  const deleteAnnouncement = useCallback(
    (id: string, actor = "admin") => {
      setDb((prev) => {
        const next = persistDB(withLog({ ...prev, announcements: prev.announcements.filter((a) => a.id !== id) }, actor, "ANNOUNCEMENT_DELETE", id));
        void removeCollectionDoc("announcements", id, next);
        return next;
      });
      showToast("Announcement deleted", "info");
    },
    [persistDB, showToast]
  );

  const updateReviewStatus = useCallback(
    (reviewId: string, status: Review["status"], adminReply?: string, actor = "admin") => {
      setDb((prev) => {
        let updated: Review | null = null;
        const reviews = prev.reviews.map((r) => {
          if (r.id !== reviewId) return r;
          updated = { ...r, status, adminReply: adminReply !== undefined ? adminReply : r.adminReply };
          return updated;
        });
        const next = persistDB(withLog({ ...prev, reviews }, actor, "REVIEW_MOD", `${reviewId} -> ${status}`));
        if (updated) {
          void pushCollectionDoc("reviews", updated as unknown as { id: string } & Record<string, unknown>, next);
        }
        return next;
      });
      showToast(`Review marked ${status}`, "success");
    },
    [persistDB, showToast]
  );

  const deleteReview = useCallback(
    (reviewId: string, actor = "admin") => {
      setDb((prev) => {
        const next = persistDB(withLog({ ...prev, reviews: prev.reviews.filter((r) => r.id !== reviewId) }, actor, "REVIEW_DELETE", reviewId));
        void removeCollectionDoc("reviews", reviewId, next);
        return next;
      });
      showToast("Review deleted", "info");
    },
    [persistDB, showToast]
  );

  const upsertJob = useCallback(
    (job: JobPosting, actor = "admin") => {
      setDb((prev) => {
        const exists = prev.jobs.some((j) => j.id === job.id);
        const jobs = exists ? prev.jobs.map((j) => (j.id === job.id ? job : j)) : [job, ...prev.jobs];
        const next = persistDB(withLog({ ...prev, jobs }, actor, "JOB_SAVE", job.title));
        void pushCollectionDoc("jobs", job as unknown as { id: string } & Record<string, unknown>, next);
        return next;
      });
      showToast(`Job saved: ${job.title}`, "success");
    },
    [persistDB, showToast]
  );

  const deleteJob = useCallback(
    (id: string, actor = "admin") => {
      setDb((prev) => {
        const next = persistDB(withLog({ ...prev, jobs: prev.jobs.filter((j) => j.id !== id) }, actor, "JOB_DELETE", id));
        void removeCollectionDoc("jobs", id, next);
        return next;
      });
      showToast("Job deleted", "info");
    },
    [persistDB, showToast]
  );

  const updateApplicantStatus = useCallback(
    (id: string, status: JobApplicant["status"], notes?: string, actor = "admin") => {
      setDb((prev) => {
        let updated: JobApplicant | null = null;
        const applicants = prev.applicants.map((a) => {
          if (a.id !== id) return a;
          updated = { ...a, status, notes: notes !== undefined ? notes : a.notes };
          return updated;
        });
        const next = persistDB(withLog({ ...prev, applicants }, actor, "APPLICANT_STATUS", `${id} -> ${status}`));
        if (updated) {
          void pushCollectionDoc("applicants", updated as unknown as { id: string } & Record<string, unknown>, next);
        }
        return next;
      });
      showToast(`Applicant marked ${status}`, "success");
    },
    [persistDB, showToast]
  );

  const updateLoyaltyTier = useCallback(
    (tier: LoyaltyTier, actor = "admin") => {
      setDb((prev) => {
        const loyaltyTiers = prev.loyaltyTiers.map((t) => (t.id === tier.id ? tier : t));
        const next = persistDB(withLog({ ...prev, loyaltyTiers }, actor, "TIER_UPDATE", tier.name));
        return next;
      });
      showToast(`Updated ${tier.name}`, "success");
    },
    [persistDB, showToast]
  );

  const adjustCustomerPoints = useCallback(
    (customerId: string, delta: number, actor = "admin") => {
      setDb((prev) => {
        const customers: CustomerRecord[] = prev.customers.map((c) =>
          c.id === customerId ? { ...c, points: Math.max(0, c.points + delta) } : c
        );
        const next = persistDB(withLog({ ...prev, customers }, actor, "POINTS_ADJUST", `${customerId}: ${delta >= 0 ? "+" : ""}${delta}`));
        return next;
      });
      showToast(`Adjusted loyalty points (${delta >= 0 ? "+" : ""}${delta})`, "success");
    },
    [persistDB, showToast]
  );

  const bulkAdjustProducts = useCallback<StoreContextValue["bulkAdjustProducts"]>(
    (opts, actor = "admin") => {
      let count = 0;
      setDb((prev) => {
        const now = new Date().toISOString();
        const products = prev.products.map((p) => {
          if (opts.categoryId && opts.categoryId !== "all" && p.categoryId !== opts.categoryId) return p;
          count++;
          const nextPrice = opts.pricePctDelta
            ? Math.max(1, Math.round(p.price * (1 + opts.pricePctDelta / 100)))
            : p.price;
          const nextMrp = opts.pricePctDelta
            ? Math.max(nextPrice, Math.round(p.mrp * (1 + opts.pricePctDelta / 100)))
            : p.mrp;
          const nextStock = opts.stockDelta ? Math.max(0, p.stock + opts.stockDelta) : p.stock;
          return {
            ...p,
            price: nextPrice,
            mrp: nextMrp,
            stock: nextStock,
            isHotDeal: typeof opts.setHotDeal === "boolean" ? opts.setHotDeal : p.isHotDeal,
            updatedAt: now,
          };
        });
        return persistDB(
          withLog(
            { ...prev, products },
            actor,
            "BULK_UPDATE",
            `Updated ${count} products (cat=${opts.categoryId || "all"}, price=${opts.pricePctDelta || 0}%, stock=${opts.stockDelta || 0})`
          )
        );
      });
      showToast(`Bulk updated products (${opts.categoryId || "all categories"})`, "success");
    },
    [persistDB, showToast]
  );

  const recordDamagedStock = useCallback(
    (productId: string, qty: number, actor = "admin") => {
      if (qty <= 0) return;
      setDb((prev) => {
        const target = prev.products.find((p) => p.id === productId);
        const products = prev.products.map((p) =>
          p.id === productId
            ? {
                ...p,
                stock: Math.max(0, p.stock - qty),
                damagedQty: (p.damagedQty ?? 0) + qty,
                updatedAt: new Date().toISOString(),
              }
            : p
        );
        return persistDB(
          withLog({ ...prev, products }, actor, "DAMAGE_WRITEOFF", `${target?.name || productId}: -${qty} units`)
        );
      });
      showToast(`Wrote off ${qty} damaged/expired unit(s)`, "info");
    },
    [persistDB, showToast]
  );

  const assignRider = useCallback(
    (orderId: string, riderId: string, actor = "admin") => {
      setDb((prev) => {
        const ridersList = prev.riders || DEFAULT_RIDERS;
        const rider = ridersList.find((r) => r.id === riderId);
        if (!rider) return prev;
        const now = new Date().toISOString();
        const orders = prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                riderId: rider.id,
                riderName: rider.name,
                status: o.status === "pending" || o.status === "confirmed" || o.status === "packed" ? ("out_for_delivery" as const) : o.status,
                updatedAt: now,
                timeline: [
                  ...o.timeline,
                  { status: "out_for_delivery" as const, at: now, note: `Assigned to rider ${rider.name} (${rider.phone})` },
                ],
              }
            : o
        );
        const riders = ridersList.map((r) => (r.id === riderId ? { ...r, status: "busy" as const } : r));
        return persistDB(withLog({ ...prev, orders, riders }, actor, "RIDER_ASSIGN", `${orderId} -> ${rider.name}`));
      });
      showToast(`Rider assigned to ${orderId}`, "success");
    },
    [persistDB, showToast]
  );

  const upsertRider = useCallback(
    (rider: Rider, actor = "admin") => {
      setDb((prev) => {
        const current = prev.riders || DEFAULT_RIDERS;
        const exists = current.some((r) => r.id === rider.id);
        const riders = exists ? current.map((r) => (r.id === rider.id ? rider : r)) : [rider, ...current];
        return persistDB(withLog({ ...prev, riders }, actor, "RIDER_SAVE", rider.name));
      });
      showToast(`Rider saved: ${rider.name}`, "success");
    },
    [persistDB, showToast]
  );

  const deleteRider = useCallback(
    (id: string, actor = "admin") => {
      setDb((prev) => {
        const current = prev.riders || DEFAULT_RIDERS;
        return persistDB(withLog({ ...prev, riders: current.filter((r) => r.id !== id) }, actor, "RIDER_DELETE", id));
      });
      showToast("Rider removed", "info");
    },
    [persistDB, showToast]
  );

  const settleRiderCod = useCallback(
    (riderId: string, actor = "admin") => {
      setDb((prev) => {
        const current = prev.riders || DEFAULT_RIDERS;
        const target = current.find((r) => r.id === riderId);
        const riders = current.map((r) => (r.id === riderId ? { ...r, codCollected: 0, status: "available" as const } : r));
        return persistDB(
          withLog({ ...prev, riders }, actor, "COD_SETTLED", `${target?.name || riderId}: settled ৳${target?.codCollected || 0}`)
        );
      });
      showToast("Rider COD cash settled!", "success");
    },
    [persistDB, showToast]
  );

  const refundOrder = useCallback(
    (orderId: string, amount: number, reason: string, actor = "admin") => {
      setDb((prev) => {
        const now = new Date().toISOString();
        const orders = prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                refundAmount: Math.min(o.total, Math.max(0, amount)),
                refundReason: reason,
                paymentStatus: "refunded" as const,
                status: amount >= o.total ? ("cancelled" as const) : o.status,
                updatedAt: now,
                timeline: [...o.timeline, { status: o.status, at: now, note: `Refund ৳${amount}: ${reason}` }],
              }
            : o
        );
        return persistDB(withLog({ ...prev, orders }, actor, "ORDER_REFUND", `${orderId}: ৳${amount} (${reason})`));
      });
      showToast(`Refund logged for ${orderId} (৳${amount})`, "info");
    },
    [persistDB, showToast]
  );

  const updateSettings = useCallback(
    (nextSettings: StoreSettings, actor = "admin") => {
      setDb((prev) => persistDB(withLog({ ...prev, settings: nextSettings }, actor, "SETTINGS_UPDATE", `VAT ${nextSettings.vatRatePct}%, Free Del ৳${nextSettings.freeDeliveryThreshold}`)));
      showToast("Store settings saved!", "success");
    },
    [persistDB, showToast]
  );

  const importFullDatabase = useCallback(
    (incoming: StoreDatabase, actor = "admin") => {
      const next = persistDB(withLog(incoming, actor, "DB_RESTORE", `Restored ${incoming.products?.length || 0} products & ${incoming.orders?.length || 0} orders`));
      setDb(next);
      showToast("Database backup restored successfully!", "success");
    },
    [persistDB, showToast]
  );

  const addAuditLog = useCallback(
    (actor: string, action: string, detail: string) => {
      setDb((prev) => persistDB(withLog(prev, actor, action, detail)));
    },
    [persistDB]
  );

  const resetAllDemoData = useCallback(() => {
    const fresh = createSeedDatabase();
    writeLocalDB(fresh);
    setDb(fresh);
    showToast("Demo data reset to factory defaults", "info");
  }, [showToast]);

  const value: StoreContextValue = {
    db,
    hydrated,
    lang,
    setLang,
    syncStatus,
    refreshSync,
    toasts,
    showToast,
    guestProfile,
    updateGuestProfile,
    resetGuestSession,
    myGuestOrders,
    cart,
    cartCount,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    deliveryFee,
    cartTotal,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    applyCouponCode,
    removeCoupon,
    wishlistIds,
    wishlistProducts,
    toggleWishlist,
    isWishlisted,
    settings,
    freeDeliveryThreshold,
    standardDeliveryFee,
    vatRatePct,
    vatAmount,
    guestPoints,
    savedAddresses,
    addSavedAddress,
    deleteSavedAddress,
    savedLists,
    createSavedList,
    deleteSavedList,
    addItemToSavedList,
    removeItemFromSavedList,
    loadSavedListToCart,
    recentlyViewedIds,
    recentlyViewedProducts,
    trackProductView,
    reorderOrder,
    placeOrder,
    submitReview,
    submitJobApplication,
    upsertProduct,
    deleteProduct,
    upsertCategory,
    deleteCategory,
    upsertBanner,
    deleteBanner,
    upsertCoupon,
    deleteCoupon,
    updateOrderStatus,
    createPOSOrder,
    upsertAnnouncement,
    deleteAnnouncement,
    updateReviewStatus,
    deleteReview,
    upsertJob,
    deleteJob,
    updateApplicantStatus,
    updateLoyaltyTier,
    adjustCustomerPoints,
    bulkAdjustProducts,
    recordDamagedStock,
    assignRider,
    upsertRider,
    deleteRider,
    settleRiderCod,
    refundOrder,
    updateSettings,
    importFullDatabase,
    addAuditLog,
    resetAllDemoData,
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
      {/* Global toast stack */}
      <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none max-w-sm">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto animate-pop-in px-4 py-2.5 rounded-xl shadow-lg text-sm font-semibold flex items-center gap-2 border ${
              toast.type === "success"
                ? "bg-emerald-600 text-white border-emerald-500"
                : toast.type === "error"
                ? "bg-red-600 text-white border-red-500"
                : "bg-slate-900 text-white border-slate-700"
            }`}
          >
            <span>{toast.type === "success" ? "✓" : toast.type === "error" ? "!" : "ℹ"}</span>
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}
