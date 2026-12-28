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
  GuestProfile,
  JobApplicant,
  JobPosting,
  Language,
  LoyaltyTier,
  Order,
  OrderStatus,
  Product,
  Review,
  StoreDatabase,
  SyncStatus,
} from "@/lib/types";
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

  // Storefront actions
  placeOrder: (payload: {
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    area: string;
    deliverySlot: string;
    paymentMethod: Order["paymentMethod"];
    notes?: string;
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
    if (cartSubtotal >= FREE_DELIVERY_THRESHOLD) return 0;
    if (appliedCoupon?.type === "free_delivery") return 0;
    return STANDARD_DELIVERY_FEE;
  }, [cart.length, cartSubtotal, appliedCoupon]);

  const cartTotal = useMemo(
    () => Math.max(0, cartSubtotal - couponDiscount + deliveryFee),
    [cartSubtotal, couponDiscount, deliveryFee]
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
        deliveryFee,
        total: cartTotal,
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
    [appliedCoupon, cart, cartSubtotal, cartTotal, clearCart, couponDiscount, deliveryFee, guestProfile.guestId, lang, persistDB, showToast, updateGuestProfile]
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
        const orders = prev.orders.map((o) => {
          if (o.id !== orderId) return o;
          updatedOrder = {
            ...o,
            status,
            paymentStatus: status === "delivered" ? "paid" : status === "cancelled" && o.paymentStatus === "paid" ? "refunded" : o.paymentStatus,
            updatedAt: now,
            timeline: [...o.timeline, { status, at: now, note: note || `Status updated to ${status.replace(/_/g, " ")}` }],
          };
          return updatedOrder;
        });
        const next = persistDB(withLog({ ...prev, orders }, actor, "ORDER_STATUS", `${orderId} -> ${status}`));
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
