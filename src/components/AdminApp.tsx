"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Bike,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  Edit3,
  Flame,
  FolderKanban,
  KeyRound,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Package,
  PauseCircle,
  PlayCircle,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Star,
  Tag,
  Trash2,
  Upload,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import {
  daysUntilExpiry,
  DEFAULT_RIDERS,
  estimateCostPrice,
  exportCustomersCsv,
  exportOrdersCsv,
  exportProductsCsv,
  printHtmlInvoice,
} from "@/lib/adminUtils";
import { ExpiryBatchTab, RidersDispatchTab, SettingsBackupTab } from "./AdminExtraTabs";
import {
  Announcement,
  Banner,
  Category,
  Coupon,
  JobApplicant,
  JobPosting,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
} from "@/lib/types";
import { formatBDT } from "@/lib/i18n";
import { getRealImage, IMAGE_PRESET_KEYS, resolveProductImage } from "@/lib/imageAssets";
import { useStore } from "./StoreProvider";

interface AdminUser {
  email: string;
  password: string;
  pin: string;
  name: string;
  role: "Super Admin" | "Store Manager";
}

const ADMIN_USERS: AdminUser[] = [
  { email: "admin@shwapno-demo.com", password: "admin123", pin: "2026", name: "Super Admin", role: "Super Admin" },
  { email: "manager@shwapno-demo.com", password: "manager123", pin: "1122", name: "Store Manager", role: "Store Manager" },
];

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 60;
const INACTIVITY_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

type AdminTab =
  | "dashboard"
  | "products"
  | "expiry"
  | "categories"
  | "orders"
  | "riders"
  | "pos"
  | "customers"
  | "marketing"
  | "reviews"
  | "careers"
  | "settings"
  | "audit";

// Offline HTML5 Canvas image compressor -> JPEG base64 (~15–40KB)
async function compressImageToDataUrl(file: File, maxDim = 480, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas unavailable"));
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

interface AdminAppProps {
  mode?: "nextjs" | "standalone";
}

export function AdminApp({ mode = "nextjs" }: AdminAppProps) {
  const {
    db,
    syncStatus,
    refreshSync,
    showToast,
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
    refundOrder,
    settings,
    addAuditLog,
    resetAllDemoData,
  } = useStore();

  // Auth & Security state
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginPin, setLoginPin] = useState("");
  const [loginError, setLoginError] = useState("");
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<number>(0);
  const [lockoutLeft, setLockoutLeft] = useState<number>(0);
  const [unlockPin, setUnlockPin] = useState("");
  const [unlockError, setUnlockError] = useState("");
  const idleTimerRef = useRef<number | null>(null);

  // Navigation
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Product Master CRUD state
  const [prodSearch, setProdSearch] = useState("");
  const [prodCatFilter, setProdCatFilter] = useState("all");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prodFormOpen, setProdFormOpen] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Orders state
  const [orderFilter, setOrderFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [dashRange, setDashRange] = useState<"all" | "today" | "7d" | "30d">("all");
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkCat, setBulkCat] = useState("all");
  const [bulkPricePct, setBulkPricePct] = useState(0);
  const [bulkStockDelta, setBulkStockDelta] = useState(0);

  // POS state
  const [posSearch, setPosSearch] = useState("");
  const [posCat, setPosCat] = useState("all");
  const [posCart, setPosCart] = useState<Array<{ product: Product; qty: number }>>([]);
  const [posHeldBills, setPosHeldBills] = useState<Array<{ id: string; label: string; items: Array<{ product: Product; qty: number }>; phone: string; discount: number }>>([]);
  const [posVatEnabled, setPosVatEnabled] = useState(false);
  const [posDiscount, setPosDiscount] = useState<number>(0);
  const [posPayment, setPosPayment] = useState<PaymentMethod>("cash");
  const [posPhone, setPosPhone] = useState("");
  const [posCashGiven, setPosCashGiven] = useState<string>("");
  const [posReceipt, setPosReceipt] = useState<Order | null>(null);

  // Category / Banner form
  const [newCatName, setNewCatName] = useState("");
  const [newCatNameBn, setNewCatNameBn] = useState("");
  const [newCatIcon, setNewCatIcon] = useState("🛒");
  const [newBanner, setNewBanner] = useState<Partial<Banner>>({ title: "", titleBn: "", subtitle: "", badge: "PROMO", imageKey: "promo_pantry", ctaText: "Shop Now" });

  // Marketing state
  const [newAnn, setNewAnn] = useState<Partial<Announcement>>({ title: "", titleBn: "", message: "", messageBn: "", type: "promo" });
  const [newCoupon, setNewCoupon] = useState<Partial<Coupon>>({ code: "", title: "", titleBn: "", type: "percent", value: 10, minOrder: 500, maxDiscount: 200 });

  // Reviews state
  const [revFilter, setRevFilter] = useState<string>("all");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Careers state
  const [newJob, setNewJob] = useState<Partial<JobPosting>>({ title: "", titleBn: "", department: "Retail", branch: "Dhaka", type: "Full-time", salaryRange: "৳20,000 – ৳28,000", deadline: "2027-03-01", description: "" });

  // Brute-force lockout countdown
  useEffect(() => {
    if (lockoutUntil <= Date.now()) {
      setLockoutLeft(0);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((lockoutUntil - Date.now()) / 1000));
      setLockoutLeft(rem);
      if (rem === 0) setFailedAttempts(0);
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [lockoutUntil]);

  // Inactivity lock
  const resetIdleTimer = useCallback(() => {
    if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    if (!user || isLocked) return;
    idleTimerRef.current = window.setTimeout(() => {
      setIsLocked(true);
      addAuditLog(user.email, "AUTO_LOCK", "Session locked due to inactivity");
    }, INACTIVITY_TIMEOUT_MS);
  }, [user, isLocked, addAuditLog]);

  useEffect(() => {
    if (!user || isLocked) return;
    const events = ["mousedown", "keydown", "scroll", "touchstart"];
    events.forEach((e) => window.addEventListener(e, resetIdleTimer));
    resetIdleTimer();
    return () => {
      events.forEach((e) => window.removeEventListener(e, resetIdleTimer));
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    };
  }, [user, isLocked, resetIdleTimer]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutLeft > 0) return;

    const match = ADMIN_USERS.find(
      (u) =>
        u.email.toLowerCase() === loginEmail.trim().toLowerCase() &&
        u.password === loginPass &&
        u.pin === loginPin.trim()
    );
    if (!match) {
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      if (nextFails >= MAX_FAILED_ATTEMPTS) {
        setLockoutUntil(Date.now() + LOCKOUT_SECONDS * 1000);
        setLoginError(`Too many failed attempts. Locked for ${LOCKOUT_SECONDS}s.`);
      } else {
        setLoginError(`Invalid email, password, or PIN. (${MAX_FAILED_ATTEMPTS - nextFails} attempts left)`);
      }
      return;
    }
    setUser(match);
    setIsLocked(false);
    setFailedAttempts(0);
    setLoginError("");
    addAuditLog(match.email, "LOGIN", `${match.role} signed into Admin & POS`);
    showToast(`Welcome back, ${match.name}!`, "success");
  };

  const quickFill = (u: AdminUser) => {
    setLoginEmail(u.email);
    setLoginPass(u.password);
    setLoginPin(u.pin);
    setLoginError("");
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (unlockPin.trim() === user.pin) {
      setIsLocked(false);
      setUnlockPin("");
      setUnlockError("");
      addAuditLog(user.email, "UNLOCK", "PIN unlock successful");
    } else {
      setUnlockError("Incorrect security PIN");
    }
  };

  // KPI Metrics
  const kpis = useMemo(() => {
    const validOrders = db.orders.filter((o) => o.status !== "cancelled");
    const nowMs = Date.now();
    const rangedOrders = db.orders.filter((o) => {
      if (dashRange === "all") return true;
      const ageDays = (nowMs - new Date(o.createdAt).getTime()) / 86400000;
      if (dashRange === "today") return ageDays < 1;
      if (dashRange === "7d") return ageDays <= 7;
      return ageDays <= 30;
    });
    const validRangeOrders = rangedOrders.filter((o) => o.status !== "cancelled");
    const revenue = validRangeOrders.reduce((s, o) => s + o.total, 0);
    const estCost = validRangeOrders.reduce((sum, o) => {
      return sum + o.items.reduce((is, it) => {
        const prod = db.products.find((p) => p.id === it.productId);
        const c = prod ? estimateCostPrice(prod) : Math.round(it.unitPrice * 0.78);
        return is + c * it.qty;
      }, 0);
    }, 0);
    const netProfit = Math.max(0, revenue - estCost);
    const marginPct = revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0;
    const pendingCount = db.orders.filter((o) => o.status === "pending" || o.status === "confirmed").length;
    const lowStock = db.products.filter((p) => p.stock <= 25);
    const expiringSoon = db.products.filter((p) => {
      const d = daysUntilExpiry(p.expiryDate);
      return d !== null && d <= 7;
    });
    const avgOrder = validRangeOrders.length > 0 ? Math.round(revenue / validRangeOrders.length) : 0;
    return { revenue, netProfit, marginPct, totalOrders: rangedOrders.length, pendingCount, lowStock, expiringSoon, avgOrder };
  }, [db.orders, db.products, dashRange]);

  const categorySales = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of db.orders) {
      if (o.status === "cancelled") continue;
      for (const item of o.items) {
        const prod = db.products.find((p) => p.id === item.productId);
        const cat = prod?.categoryId || "other";
        map.set(cat, (map.get(cat) || 0) + item.lineTotal);
      }
    }
    return db.categories
      .map((c) => ({ ...c, sales: map.get(c.id) || 0 }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 6);
  }, [db.orders, db.products, db.categories]);

  const dailySales = useMemo(() => {
    const labels = ["6d ago", "5d ago", "4d ago", "3d ago", "2d ago", "Yesterday", "Today"];
    const buckets = [0, 0, 0, 0, 0, 0, 0];
    const now = Date.now();
    for (const o of db.orders) {
      if (o.status === "cancelled") continue;
      const diffDays = Math.floor((now - new Date(o.createdAt).getTime()) / 86400000);
      if (diffDays >= 0 && diffDays <= 6) {
        buckets[6 - diffDays] += o.total;
      }
    }
    const maxVal = Math.max(1000, ...buckets);
    return labels.map((label, i) => ({ label, value: buckets[i], pct: Math.round((buckets[i] / maxVal) * 100) }));
  }, [db.orders]);

  // Product CRUD helpers
  const openNewProduct = () => {
    setEditingProduct({
      id: `p-${Date.now()}`,
      sku: `SWP-${Math.floor(100 + Math.random() * 899)}`,
      name: "",
      nameBn: "",
      brand: "Shwapno Fresh",
      categoryId: db.categories[0]?.id || "rice-staples",
      subcategory: db.categories[0]?.subcategories[0]?.name || "General",
      subcategoryBn: db.categories[0]?.subcategories[0]?.nameBn || "সাধারণ",
      price: 100,
      mrp: 120,
      unit: "1 pc",
      unitBn: "১টি",
      stock: 50,
      rating: 4.8,
      reviewCount: 0,
      image: "veggie",
      imagePreset: "veggie",
      description: "",
      descriptionBn: "",
      tags: [],
      isHotDeal: false,
      isNewArrival: true,
      isOffer: false,
      isActive: true,
      variants: [],
      specs: [],
      soldCount: 0,
      updatedAt: new Date().toISOString(),
    });
    setProdFormOpen(true);
  };

  const handleImageUpload = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file || !editingProduct) return;
    setUploadingImg(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, 480, 0.78);
      setEditingProduct({ ...editingProduct, image: dataUrl });
      showToast("Image compressed & embedded offline!", "success");
    } catch {
      showToast("Failed to process image file", "error");
    } finally {
      setUploadingImg(false);
    }
  };

  const saveProductForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editingProduct.name.trim()) return;
    const finalized: Product = {
      ...editingProduct,
      nameBn: editingProduct.nameBn.trim() || editingProduct.name.trim(),
      variants:
        editingProduct.variants.length > 0
          ? editingProduct.variants
          : [
              {
                id: "v1",
                label: editingProduct.unit || "Standard",
                labelBn: editingProduct.unitBn || editingProduct.unit || "স্ট্যান্ডার্ড",
                price: Number(editingProduct.price),
                mrp: Number(editingProduct.mrp),
                stock: Number(editingProduct.stock),
                sku: editingProduct.sku,
              },
            ],
    };
    upsertProduct(finalized, user?.email || "admin");
    setProdFormOpen(false);
    setEditingProduct(null);
  };

  // POS helpers
  const posSubtotal = posCart.reduce((s, i) => s + i.product.price * i.qty, 0);
  const posVatAmount = posVatEnabled && settings.vatRatePct > 0 ? Math.round((Math.max(0, posSubtotal - posDiscount) * settings.vatRatePct) / 100) : 0;
  const posTotal = Math.max(0, posSubtotal - posDiscount + posVatAmount);
  const posChange = Math.max(0, (Number(posCashGiven) || 0) - posTotal);

  const holdCurrentPosBill = () => {
    if (posCart.length === 0) return;
    const heldId = `HOLD-${posHeldBills.length + 1}`;
    setPosHeldBills((prev) => [
      { id: heldId, label: posPhone.trim() || `Bill #${prev.length + 1}`, items: posCart, phone: posPhone, discount: posDiscount },
      ...prev,
    ]);
    setPosCart([]);
    setPosDiscount(0);
    setPosPhone("");
    setPosCashGiven("");
    showToast(`Bill held (${heldId})`, "info");
  };

  const resumeHeldPosBill = (id: string) => {
    const bill = posHeldBills.find((b) => b.id === id);
    if (!bill) return;
    setPosCart(bill.items);
    setPosPhone(bill.phone);
    setPosDiscount(bill.discount);
    setPosHeldBills((prev) => prev.filter((b) => b.id !== id));
    showToast(`Resumed ${bill.label}`, "success");
  };

  const addPosItem = (product: Product) => {
    if (product.stock <= 0) {
      showToast("Out of stock!", "error");
      return;
    }
    setPosCart((prev) => {
      const found = prev.find((i) => i.product.id === product.id);
      if (found) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, qty: Math.min(product.stock, i.qty + 1) } : i
        );
      }
      return [...prev, { product, qty: 1 }];
    });
  };

  const completePOSSale = () => {
    if (posCart.length === 0) return;
    const now = new Date().toISOString();
    const order: Order = {
      id: `POS-${Math.floor(1000 + Math.random() * 8999)}`,
      guestId: `pos-${user?.email || "cashier"}`,
      source: "pos",
      customerName: posPhone.trim() ? `Customer (${posPhone.trim()})` : "Walk-in POS Guest",
      customerPhone: posPhone.trim() || "Walk-in",
      customerAddress: "In-Store POS Counter",
      area: "Store Counter",
      deliverySlot: "Instant Pickup",
      paymentMethod: posPayment,
      paymentStatus: "paid",
      status: "delivered",
      items: posCart.map((i) => ({
        productId: i.product.id,
        name: i.product.name,
        nameBn: i.product.nameBn,
        variantLabel: i.product.unit,
        unitPrice: i.product.price,
        qty: i.qty,
        image: i.product.image,
        lineTotal: i.product.price * i.qty,
      })),
      subtotal: posSubtotal,
      discount: posDiscount,
      vatAmount: posVatAmount,
      deliveryFee: 0,
      total: posTotal,
      cashReceived: posPayment === "cash" ? Number(posCashGiven) || posTotal : posTotal,
      changeDue: posPayment === "cash" ? posChange : 0,
      createdAt: now,
      updatedAt: now,
      timeline: [{ status: "delivered", at: now, note: `Completed via POS by ${user?.name}` }],
    };
    createPOSOrder(order, user?.email || "pos");
    setPosReceipt(order);
    setPosCart([]);
    setPosDiscount(0);
    setPosPhone("");
    setPosCashGiven("");
  };

  // =========================================================================
  // LOGIN GATE — Official Shwapno Executive Branding
  // =========================================================================
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F3F4F6] flex items-center justify-center p-4 py-12 relative overflow-hidden">
        {/* Subtle decorative Shwapno top accent ribbon */}
        <div className="fixed top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#EE1C25] via-[#FFD400] to-[#EE1C25]" />

        <div className="w-full max-w-[440px] bg-white rounded-2xl shadow-[0_20px_50px_rgba(15,23,42,0.12)] border border-slate-200/80 relative mt-6">
          {/* Overlapping Official Circular Shwapno Logo Badge */}
          <div className="absolute left-1/2 -translate-x-1/2 -top-11 w-[88px] h-[88px] rounded-full bg-white shadow-lg border-2 border-[#EE1C25]/20 flex items-center justify-center p-1.5 z-10">
            <img
              src={getRealImage("logo_circle-login")}
              alt="Shwapno"
              className="w-full h-full object-contain rounded-full block"
            />
          </div>

          <div className="bg-[#EE1C25] pt-14 pb-5 px-6 text-white text-center rounded-t-2xl space-y-2">
            <div className="flex items-center justify-center">
              <img
                src={getRealImage("shwapno_logo")}
                alt="Shwapno Logo"
                className="h-9 w-auto object-contain rounded bg-white/95 px-1.5 py-0.5 shadow-sm"
              />
            </div>
            <div className="flex items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFD400] text-slate-950 text-[10px] font-black tracking-wider uppercase">
                <ShieldCheck className="w-3 h-3" /> Admin &amp; POS Console
              </span>
            </div>
          </div>

          <form onSubmit={handleLogin} className="p-6 space-y-4">
            <div className="text-center">
              <h1 className="text-lg font-black text-slate-900">Sign in to Command Center</h1>
              <p className="text-[11.5px] text-slate-500 mt-0.5">PIN verification, auto idle-lock &amp; brute-force defense active.</p>
            </div>

            {lockoutLeft > 0 && (
              <div className="flex items-center gap-2 bg-[#EE1C25] text-white text-xs font-extrabold px-3.5 py-2.5 rounded-xl">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Brute-force lockout active. Retry in {lockoutLeft}s.</span>
              </div>
            )}

            {loginError && lockoutLeft === 0 && (
              <div className="text-xs font-bold text-[#C80000] bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">
                {loginError}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1">Admin Email</label>
              <input
                type="email"
                required
                disabled={lockoutLeft > 0}
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@shwapno-demo.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#EE1C25]/30 focus:border-[#EE1C25]"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1">Password</label>
                <input
                  type="password"
                  required
                  disabled={lockoutLeft > 0}
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#EE1C25]/30 focus:border-[#EE1C25]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1">PIN</label>
                <input
                  type="password"
                  required
                  maxLength={6}
                  disabled={lockoutLeft > 0}
                  value={loginPin}
                  onChange={(e) => setLoginPin(e.target.value)}
                  placeholder="2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono text-center focus:outline-none focus:ring-2 focus:ring-[#EE1C25]/30 focus:border-[#EE1C25]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={lockoutLeft > 0}
              className="w-full py-3 rounded-full bg-[#EE1C25] hover:bg-[#c8151d] disabled:bg-slate-300 text-white font-extrabold text-sm shadow-lg shadow-red-600/20 transition-colors"
            >
              Verify &amp; Enter Dashboard
            </button>

            {/* Demo Credentials Quick-Fill */}
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <p className="text-[10.5px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5 text-[#EE1C25]" /> Demo Credentials (Quick Fill)
              </p>
              <div className="grid grid-cols-2 gap-2">
                {ADMIN_USERS.map((u) => (
                  <button
                    key={u.email}
                    type="button"
                    onClick={() => quickFill(u)}
                    className="text-left p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-[#EE1C25]/60 hover:bg-red-50/40 transition-all"
                  >
                    <p className="text-xs font-extrabold text-slate-900">{u.role}</p>
                    <p className="text-[10px] font-mono text-slate-600 truncate">{u.email}</p>
                    <p className="text-[10px] font-mono text-[#EE1C25] font-bold">
                      {u.password} • PIN {u.pin}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {mode === "nextjs" && (
              <a href="/" className="block text-center text-xs font-bold text-slate-500 hover:text-[#EE1C25] pt-1 transition-colors">
                ← Back to User Storefront
              </a>
            )}
          </form>
        </div>
      </div>
    );
  }

  // =========================================================================
  // INACTIVITY LOCK OVERLAY
  // =========================================================================
  if (isLocked) {
    return (
      <div className="min-h-screen bg-[#111827] flex items-center justify-center p-4">
        <form onSubmit={handleUnlock} className="w-full max-w-sm bg-white rounded-2xl p-7 text-center space-y-4 shadow-2xl relative pt-14">
          <div className="absolute left-1/2 -translate-x-1/2 -top-10 w-[80px] h-[80px] rounded-full bg-white shadow-lg border-2 border-[#EE1C25]/25 p-1 flex items-center justify-center">
            <img src={getRealImage("logo_circle-login")} alt="Shwapno" className="w-full h-full object-contain rounded-full" />
          </div>
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase tracking-wider mx-auto">
            <Lock className="w-3 h-3" /> Session Locked
          </div>
          <p className="text-xs text-slate-500">Enter security PIN for <strong className="text-slate-900">{user.email}</strong> to resume.</p>
          {unlockError && <p className="text-xs font-bold text-[#C80000]">{unlockError}</p>}
          <input
            type="password"
            value={unlockPin}
            onChange={(e) => setUnlockPin(e.target.value)}
            placeholder="Enter PIN"
            className="w-full px-4 py-3 rounded-xl border border-slate-300 text-center font-mono text-lg tracking-widest focus:ring-2 focus:ring-[#EE1C25]/30 focus:border-[#EE1C25] focus:outline-none"
            autoFocus
          />
          <button type="submit" className="w-full py-3 rounded-full bg-[#EE1C25] hover:bg-[#c8151d] text-white font-extrabold text-sm shadow-md">
            Unlock Console
          </button>
          <button
            type="button"
            onClick={() => {
              setUser(null);
              setIsLocked(false);
            }}
            className="text-xs font-bold text-slate-500 hover:text-[#EE1C25]"
          >
            Sign out completely
          </button>
        </form>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "pos", label: "POS Terminal", icon: <CreditCard className="w-4 h-4" /> },
    { id: "orders", label: "Live Orders", icon: <ClipboardList className="w-4 h-4" />, badge: kpis.pendingCount || undefined },
    { id: "riders", label: "Riders & Dispatch", icon: <Bike className="w-4 h-4" /> },
    { id: "products", label: "Product Master", icon: <Package className="w-4 h-4" /> },
    { id: "expiry", label: "Expiry & Batches", icon: <CalendarClock className="w-4 h-4" />, badge: kpis.expiringSoon.length || undefined },
    { id: "categories", label: "Categories & Banners", icon: <FolderKanban className="w-4 h-4" /> },
    { id: "customers", label: "Customers & Loyalty", icon: <Users className="w-4 h-4" /> },
    { id: "marketing", label: "Announcements & Coupons", icon: <Megaphone className="w-4 h-4" /> },
    { id: "reviews", label: "Reviews Moderation", icon: <MessageSquare className="w-4 h-4" /> },
    { id: "careers", label: "Careers & Applicants", icon: <Briefcase className="w-4 h-4" /> },
    { id: "settings", label: "Settings & Backup", icon: <Settings className="w-4 h-4" /> },
    { id: "audit", label: "Security & Sync", icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  const filteredProducts = db.products.filter((p) => {
    const matchCat = prodCatFilter === "all" || p.categoryId === prodCatFilter;
    const matchQ = !prodSearch.trim() || `${p.name} ${p.nameBn} ${p.sku} ${p.brand}`.toLowerCase().includes(prodSearch.toLowerCase());
    return matchCat && matchQ;
  });

  const filteredOrders = db.orders.filter((o) => orderFilter === "all" || o.status === orderFilter);
  const filteredReviews = db.reviews.filter((r) => revFilter === "all" || r.status === revFilter);

  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-900">
      {/* Executive Shwapno Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-[#111827] text-slate-200 flex flex-col transition-transform duration-200 shadow-xl ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Official Shwapno Red Brand Strip */}
        <div className="bg-[#EE1C25] px-4 py-3.5 flex items-center justify-between gap-2 shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={getRealImage("shwapno_logo")}
              alt="Shwapno"
              className="h-9 w-auto object-contain rounded bg-white px-1 py-0.5 shadow-sm shrink-0"
            />
            <div className="min-w-0 leading-tight">
              <span className="block text-[9.5px] font-black tracking-wider uppercase text-[#FFD400]">
                Admin &amp; POS
              </span>
              <span className="block text-[11px] font-bold text-white truncate">
                {user.role}
              </span>
            </div>
          </div>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 text-white/80 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-bold transition-all ${
                tab === item.id
                  ? "bg-[#EE1C25] text-white shadow-md shadow-red-600/25"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                {item.label}
              </span>
              {item.badge && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#FFD400] text-slate-950 text-[10px] font-black">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-1.5">
          <button
            type="button"
            onClick={() => setIsLocked(true)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-amber-300 hover:bg-slate-800"
          >
            <Lock className="w-4 h-4" /> Lock Console (PIN)
          </button>
          <button
            type="button"
            onClick={() => {
              addAuditLog(user.email, "LOGOUT", "Signed out");
              setUser(null);
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
          {mode === "nextjs" && (
            <a href="/" className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-emerald-400 hover:bg-slate-800">
              <ShoppingCart className="w-4 h-4" /> View Storefront
            </a>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-xl border border-slate-200">
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-black text-slate-900 capitalize">
                {navItems.find((n) => n.id === tab)?.label}
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">Signed in as {user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border ${
                syncStatus.isDemo
                  ? "bg-slate-100 text-slate-600 border-slate-200"
                  : syncStatus.state === "synced"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
            >
              {syncStatus.isDemo ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
              {syncStatus.isDemo ? "Offline Demo Mode" : `${syncStatus.mode.toUpperCase()} Live`}
            </span>
            <button
              type="button"
              onClick={() => void refreshSync()}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors"
              title="Refresh Sync"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-200">
              <img
                src={getRealImage("logo_circle-login")}
                alt="Shwapno"
                className="w-8 h-8 rounded-full border border-[#EE1C25]/25 object-contain bg-white p-0.5"
              />
              <div className="leading-tight">
                <p className="text-[11px] font-extrabold text-slate-900">{user.name}</p>
                <p className="text-[9.5px] font-semibold text-[#EE1C25]">{user.role}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Tab Bodies */}
        <main className="flex-1 p-4 sm:p-6 space-y-6 max-w-[1400px] w-full mx-auto">
          {/* ================= DASHBOARD ================= */}
          {tab === "dashboard" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-500">Executive Performance Overview</p>
                <div className="inline-flex bg-white border border-slate-200 rounded-xl p-0.5 text-[11px] font-bold">
                  {(["today", "7d", "30d", "all"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setDashRange(r)}
                      className={`px-3 py-1 rounded-lg uppercase transition-colors ${
                        dashRange === r ? "bg-[#EE1C25] text-white" : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {r === "all" ? "All Time" : r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  { label: "Total Revenue", value: formatBDT(kpis.revenue), sub: `${kpis.totalOrders} orders`, color: "border-t-[#EE1C25]" },
                  { label: "Est. Net Profit", value: formatBDT(kpis.netProfit), sub: `${kpis.marginPct}% avg margin`, color: "border-t-emerald-600" },
                  { label: "Pending Orders", value: String(kpis.pendingCount), sub: "Awaiting fulfillment", color: "border-t-[#FFD400]" },
                  { label: "Expiring ≤ 7d", value: String(kpis.expiringSoon.length), sub: `${kpis.lowStock.length} low stock`, color: "border-t-orange-500" },
                  { label: "Avg Order Value", value: formatBDT(kpis.avgOrder), sub: `${db.customers.length} CRM members`, color: "border-t-blue-600" },
                ].map((card) => (
                  <div key={card.label} className={`bg-white rounded-xl border border-slate-200/90 border-t-4 ${card.color} p-5 shadow-xs hover:shadow-md transition-shadow`}>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{card.label}</p>
                    <p className="text-2xl font-black text-slate-900 mt-1 tabular-nums">{card.value}</p>
                    <p className="text-[11px] font-semibold text-slate-500 mt-1">{card.sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid lg:grid-cols-3 gap-6">
                {/* 7-day Revenue Chart */}
                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-extrabold text-slate-900 flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-[#EE1C25]" /> 7-Day Revenue Analytics
                    </h2>
                    <span className="text-xs font-bold text-slate-500">Online + POS</span>
                  </div>
                  <div className="h-52 flex items-end justify-between gap-2 pt-4">
                    {dailySales.map((d) => (
                      <div key={d.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                        <span className="text-[10px] font-bold text-slate-500">{d.value > 0 ? formatBDT(d.value) : "৳0"}</span>
                        <div
                          className="w-full max-w-[44px] rounded-t-lg bg-gradient-to-t from-[#EE1C25] to-[#FF6B6B] transition-all shadow-xs"
                          style={{ height: `${Math.max(8, d.pct)}%` }}
                        />
                        <span className="text-[10px] font-bold text-slate-600 truncate">{d.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Category Sales Breakdown */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                  <h2 className="font-extrabold text-slate-900">Top Categories</h2>
                  {categorySales.map((c) => {
                    const maxS = Math.max(1, categorySales[0]?.sales || 1);
                    return (
                      <div key={c.id} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="truncate">{c.icon} {c.name}</span>
                          <span>{formatBDT(c.sales)}</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${Math.round((c.sales / maxS) * 100)}%`, backgroundColor: c.color }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                {/* Low Stock Alerts */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <h2 className="font-extrabold text-slate-900 flex items-center gap-2 mb-3">
                    <AlertTriangle className="w-4 h-4 text-amber-500" /> Low Stock Queue ({kpis.lowStock.length})
                  </h2>
                  <div className="divide-y divide-slate-100">
                    {kpis.lowStock.slice(0, 5).map((p) => (
                      <div key={p.id} className="py-2.5 flex items-center justify-between text-sm">
                        <div>
                          <p className="font-bold text-slate-900">{p.name}</p>
                          <p className="text-xs text-slate-500">{p.sku}</p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-xs font-black bg-red-100 text-red-700">
                          {p.stock} left
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Orders */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <h2 className="font-extrabold text-slate-900 mb-3">Recent Orders</h2>
                  <div className="divide-y divide-slate-100">
                    {db.orders.slice(0, 5).map((o) => (
                      <div key={o.id} className="py-2.5 flex items-center justify-between text-sm">
                        <div>
                          <p className="font-bold text-slate-900">
                            {o.id}{" "}
                            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded uppercase ${o.source === "pos" ? "bg-indigo-100 text-indigo-700" : "bg-emerald-100 text-emerald-700"}`}>
                              {o.source}
                            </span>
                          </p>
                          <p className="text-xs text-slate-500">{o.customerName}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-black text-slate-900">{formatBDT(o.total)}</p>
                          <p className="text-[10px] font-bold uppercase text-amber-700">{o.status.replace(/_/g, " ")}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ================= POS TERMINAL ================= */}
          {tab === "pos" && (
            <div className="grid lg:grid-cols-[1fr_380px] gap-6 items-start">
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={posSearch}
                      onChange={(e) => setPosSearch(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && posSearch.trim()) {
                          const q = posSearch.trim().toLowerCase();
                          const exact =
                            db.products.find((p) => p.isActive && (p.sku.toLowerCase() === q || p.id.toLowerCase() === q)) ||
                            db.products.find((p) => p.isActive && p.name.toLowerCase().includes(q));
                          if (exact) {
                            addPosItem(exact);
                            setPosSearch("");
                            showToast(`Scanned: ${exact.name}`, "success");
                          } else {
                            showToast(`No SKU/product match for "${posSearch}"`, "error");
                          }
                        }
                      }}
                      placeholder="Scan Barcode/SKU (press Enter) or search..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <select value={posCat} onChange={(e) => setPosCat(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                    <option value="all">All Categories</option>
                    {db.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {db.products
                    .filter((p) => p.isActive && (posCat === "all" || p.categoryId === posCat) && `${p.name} ${p.sku}`.toLowerCase().includes(posSearch.toLowerCase()))
                    .map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => addPosItem(p)}
                        className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-500 p-3 text-left transition-all active:scale-95 flex flex-col gap-2"
                      >
                        <img src={resolveProductImage(p)} alt={p.name} className="w-full h-24 object-cover bg-slate-50 rounded-xl" />
                        <p className="text-xs font-bold text-slate-900 line-clamp-2 min-h-[2rem]">{p.name}</p>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-black text-[#E31837]">{formatBDT(p.price)}</span>
                          <span className="text-[10px] font-bold text-slate-500">Stock: {p.stock}</span>
                        </div>
                      </button>
                    ))}
                </div>
              </div>

              {/* POS Bill Panel */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-lg space-y-4 lg:sticky lg:top-20">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-black text-slate-900">Active POS Bill</h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={posCart.length === 0}
                      onClick={holdCurrentPosBill}
                      className="text-xs font-bold text-amber-700 disabled:opacity-40 hover:underline flex items-center gap-1"
                    >
                      <PauseCircle className="w-3.5 h-3.5" /> Hold
                    </button>
                    <button type="button" onClick={() => setPosCart([])} className="text-xs font-bold text-red-600 hover:underline">Clear</button>
                  </div>
                </div>
                {posHeldBills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 bg-amber-50 border border-amber-200 rounded-xl p-2">
                    {posHeldBills.map((hb) => (
                      <button
                        key={hb.id}
                        type="button"
                        onClick={() => resumeHeldPosBill(hb.id)}
                        className="px-2 py-1 rounded-lg bg-white border border-amber-300 text-[10px] font-bold text-amber-900 flex items-center gap-1 hover:bg-amber-100"
                      >
                        <PlayCircle className="w-3 h-3" /> {hb.label} ({hb.items.reduce((s, i) => s + i.qty, 0)})
                      </button>
                    ))}
                  </div>
                )}
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border-y border-slate-100">
                  {posCart.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-400 font-semibold">Tap any product to add to bill</p>
                  ) : (
                    posCart.map((item) => (
                      <div key={item.product.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-slate-900 truncate">{item.product.name}</p>
                          <p className="text-slate-500">{formatBDT(item.product.price)} × {item.qty}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => setPosCart((prev) => prev.map((x) => x.product.id === item.product.id ? { ...x, qty: x.qty - 1 } : x).filter((x) => x.qty > 0))} className="w-6 h-6 rounded bg-slate-100 font-black">-</button>
                          <span className="w-5 text-center font-bold">{item.qty}</span>
                          <button type="button" onClick={() => addPosItem(item.product)} className="w-6 h-6 rounded bg-slate-100 font-black">+</button>
                        </div>
                        <span className="font-black w-14 text-right">{formatBDT(item.product.price * item.qty)}</span>
                      </div>
                    ))
                  )}
                </div>

                <input value={posPhone} onChange={(e) => setPosPhone(e.target.value)} placeholder="Customer Phone (Optional)" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Discount (৳)</label>
                    <input type="number" min={0} value={posDiscount} onChange={(e) => setPosDiscount(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Payment</label>
                    <select value={posPayment} onChange={(e) => setPosPayment(e.target.value as PaymentMethod)} className="w-full px-2 py-1.5 rounded-xl border border-slate-300 text-xs font-bold bg-white">
                      <option value="cash">Cash</option>
                      <option value="card">Card</option>
                      <option value="bkash">bKash</option>
                      <option value="nagad">Nagad</option>
                      <option value="rocket">Rocket</option>
                    </select>
                  </div>
                </div>

                {posPayment === "cash" && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <input type="number" placeholder="Cash received" value={posCashGiven} onChange={(e) => setPosCashGiven(e.target.value)} className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold" />
                      <div className="text-xs font-bold text-emerald-700 whitespace-nowrap">Change: {formatBDT(posChange)}</div>
                    </div>
                    <div className="flex gap-1.5">
                      {[posTotal, 500, 1000, 2000].map((amt, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setPosCashGiven(String(amt))}
                          className="flex-1 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700"
                        >
                          {i === 0 ? "Exact" : `৳${amt}`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <label className="flex items-center justify-between text-xs font-bold text-slate-600 cursor-pointer">
                  <span>Apply VAT ({settings.vatRatePct}%)</span>
                  <input type="checkbox" checked={posVatEnabled} onChange={(e) => setPosVatEnabled(e.target.checked)} className="accent-[#EE1C25]" />
                </label>

                <div className="space-y-1 text-sm pt-2 border-t border-slate-200">
                  <div className="flex justify-between text-slate-600"><span>Subtotal</span><span className="font-bold">{formatBDT(posSubtotal)}</span></div>
                  {posVatAmount > 0 && <div className="flex justify-between text-slate-600"><span>VAT</span><span className="font-bold">{formatBDT(posVatAmount)}</span></div>}
                  <div className="flex justify-between font-black text-lg text-slate-900"><span>Total</span><span className="text-[#E31837]">{formatBDT(posTotal)}</span></div>
                </div>

                <button
                  type="button"
                  disabled={posCart.length === 0}
                  onClick={completePOSSale}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white font-extrabold text-sm shadow-md"
                >
                  Complete Sale & Issue Receipt
                </button>
              </div>
            </div>
          )}

          {/* ================= PRODUCT MASTER CRUD ================= */}
          {tab === "products" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <div className="relative min-w-[220px] flex-1 max-w-sm">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input value={prodSearch} onChange={(e) => setProdSearch(e.target.value)} placeholder="Search product, SKU, brand..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm" />
                  </div>
                  <select value={prodCatFilter} onChange={(e) => setProdCatFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                    <option value="all">All Categories</option>
                    {db.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkOpen(true)}
                    className="px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-extrabold flex items-center gap-1.5"
                  >
                    <Layers className="w-4 h-4" /> Bulk Update
                  </button>
                  <button
                    type="button"
                    onClick={() => exportProductsCsv(db.products)}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4" /> Export CSV
                  </button>
                  <button type="button" onClick={openNewProduct} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5">
                    <Plus className="w-4 h-4" /> Add Product
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-black text-slate-600 uppercase">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">SKU</th>
                      <th className="px-4 py-3">Price / MRP</th>
                      <th className="px-4 py-3">Stock</th>
                      <th className="px-4 py-3">Flags</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img src={resolveProductImage(p)} alt={p.name} className="w-11 h-11 rounded-lg bg-slate-50 object-cover border border-slate-100" />
                            <div>
                              <p className="font-bold text-slate-900">{p.name}</p>
                              <p className="text-xs text-slate-500">{p.nameBn} • {p.brand}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">{p.sku}</td>
                        <td className="px-4 py-3">
                          <span className="font-black text-slate-900">{formatBDT(p.price)}</span>
                          {p.mrp > p.price && <span className="text-xs text-slate-400 line-through ml-1.5">{formatBDT(p.mrp)}</span>}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${p.stock <= 20 ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"}`}>
                            {p.stock}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {p.isHotDeal && <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">HOT</span>}
                            {p.isNewArrival && <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">NEW</span>}
                            {p.isOffer && <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-red-100 text-red-700">OFFER</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button type="button" title="Write off 1 damaged unit" onClick={() => recordDamagedStock(p.id, 1, user.email)} className="px-2 py-1 rounded-lg hover:bg-amber-100 text-amber-700 text-[10px] font-bold">-1 Dmg</button>
                          <button type="button" onClick={() => { setEditingProduct(p); setProdFormOpen(true); }} className="p-2 rounded-lg hover:bg-slate-200 text-slate-700"><Edit3 className="w-4 h-4" /></button>
                          <button type="button" onClick={() => deleteProduct(p.id, user.email)} className="p-2 rounded-lg hover:bg-red-100 text-red-600"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= ORDERS MANAGEMENT ================= */}
          {tab === "orders" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  {["all", "pending", "confirmed", "packed", "out_for_delivery", "delivered", "cancelled"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderFilter(st)}
                      className={`px-3 py-1.5 rounded-full text-xs font-extrabold capitalize border ${orderFilter === st ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200"}`}
                    >
                      {st.replace(/_/g, " ")}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => exportOrdersCsv(filteredOrders)}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-black uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Order ID</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Payment</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Rider</th>
                      <th className="px-4 py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((o) => (
                      <tr key={o.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-bold text-xs">{o.id} <span className="ml-1 text-[9px] px-1.5 py-0.5 rounded bg-slate-200 uppercase">{o.source}</span></td>
                        <td className="px-4 py-3"><p className="font-bold">{o.customerName}</p><p className="text-xs text-slate-500">{o.area} • {o.customerPhone}</p></td>
                        <td className="px-4 py-3 font-black">{formatBDT(o.total)}{o.refundAmount ? <span className="block text-[10px] text-red-600">Ref: -{formatBDT(o.refundAmount)}</span> : null}</td>
                        <td className="px-4 py-3 text-xs font-bold uppercase">{o.paymentMethod} ({o.paymentStatus})</td>
                        <td className="px-4 py-3">
                          <select
                            value={o.status}
                            onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus, undefined, user.email)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                          >
                            {["pending", "confirmed", "packed", "out_for_delivery", "delivered", "cancelled"].map((s) => (
                              <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          {o.source === "online" ? (
                            <select
                              value={o.riderId || ""}
                              onChange={(e) => e.target.value && assignRider(o.id, e.target.value, user.email)}
                              className="px-2 py-1 rounded-lg border border-slate-300 text-[11px] font-bold bg-white"
                            >
                              <option value="">Unassigned</option>
                              {(db.riders || DEFAULT_RIDERS).map((r) => (
                                <option key={r.id} value={r.id}>{r.name}</option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-[11px] text-slate-400">Counter</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button type="button" onClick={() => setSelectedOrder(o)} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold">View</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= CATEGORIES & BANNERS ================= */}
          {tab === "categories" && (
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <h2 className="font-black text-slate-900">Categories ({db.categories.length})</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newCatName.trim()) return;
                    const cat: Category = {
                      id: newCatName.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-3),
                      name: newCatName.trim(),
                      nameBn: newCatNameBn.trim() || newCatName.trim(),
                      icon: newCatIcon || "🛒",
                      color: "#059669",
                      bgColor: "#ECFDF5",
                      description: "",
                      descriptionBn: "",
                      subcategories: [],
                      sortOrder: db.categories.length + 1,
                    };
                    upsertCategory(cat, user.email);
                    setNewCatName("");
                    setNewCatNameBn("");
                  }}
                  className="grid grid-cols-4 gap-2"
                >
                  <input value={newCatIcon} onChange={(e) => setNewCatIcon(e.target.value)} className="px-2 py-2 rounded-xl border border-slate-300 text-center text-lg" />
                  <input required placeholder="Category (EN)" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} className="col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  <button type="submit" className="rounded-xl bg-emerald-600 text-white text-xs font-bold">Add</button>
                  <input placeholder="বাংলা নাম (optional)" value={newCatNameBn} onChange={(e) => setNewCatNameBn(e.target.value)} className="col-span-4 px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </form>
                <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                  {db.categories.map((c) => (
                    <div key={c.id} className="py-2.5 flex items-center justify-between text-sm">
                      <span className="font-bold">{c.icon} {c.name} <span className="text-xs text-slate-400">({c.nameBn})</span></span>
                      <button type="button" onClick={() => deleteCategory(c.id, user.email)} className="text-red-500 hover:text-red-700 p-1"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <h2 className="font-black text-slate-900">Hero & Promo Banners ({db.banners.length})</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newBanner.title?.trim()) return;
                    const b: Banner = {
                      id: `b-${Date.now()}`,
                      title: newBanner.title.trim(),
                      titleBn: newBanner.titleBn?.trim() || newBanner.title.trim(),
                      subtitle: newBanner.subtitle || "Fresh supermarket savings live now.",
                      subtitleBn: newBanner.subtitle || "সেরা দামে তাজা বাজার এখন লাইভ।",
                      badge: newBanner.badge || "PROMO",
                      badgeBn: newBanner.badge || "অফার",
                      ctaText: newBanner.ctaText || "Shop Now",
                      ctaTextBn: "এখনই কিনুন",
                      targetTab: "deals",
                      gradient: "from-emerald-800 to-emerald-500",
                      imageKey: (newBanner.imageKey as Banner["imageKey"]) || "promo_pantry",
                      isActive: true,
                      sortOrder: db.banners.length + 1,
                    };
                    upsertBanner(b, user.email);
                    setNewBanner({ title: "", titleBn: "", subtitle: "", badge: "PROMO", imageKey: "promo_pantry", ctaText: "Shop Now" });
                  }}
                  className="space-y-2"
                >
                  <input required placeholder="Banner Headline (EN)" value={newBanner.title || ""} onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  <input placeholder="শিরোনাম (বাংলা)" value={newBanner.titleBn || ""} onChange={(e) => setNewBanner({ ...newBanner, titleBn: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  <div className="flex gap-2">
                    <select value={newBanner.imageKey} onChange={(e) => setNewBanner({ ...newBanner, imageKey: e.target.value as Banner["imageKey"] })} className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                      <option value="hero_fresh">Fresh Basket Theme</option>
                      <option value="hero_deals">Flash Deals Theme</option>
                      <option value="promo_pantry">Amber Pantry Theme</option>
                      <option value="promo_dairy">Emerald Dairy Theme</option>
                    </select>
                    <button type="submit" className="px-4 rounded-xl bg-[#E31837] text-white text-xs font-bold">Add Banner</button>
                  </div>
                </form>
                <div className="space-y-2">
                  {db.banners.map((b) => (
                    <div key={b.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm">{b.title}</p>
                        <p className="text-[11px] text-slate-500">{b.badge} • {b.imageKey}</p>
                      </div>
                      <button type="button" onClick={() => deleteBanner(b.id, user.email)} className="text-red-500 p-1"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= CUSTOMERS & LOYALTY TIERS ================= */}
          {tab === "customers" && (
            <div className="space-y-6">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => exportCustomersCsv(db.customers)}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Export Customers CSV
                </button>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {db.loyaltyTiers.map((tier) => (
                  <div key={tier.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2" style={{ borderTop: `4px solid ${tier.color}` }}>
                    <div className="flex justify-between items-center">
                      <h3 className="font-black text-slate-900">{tier.name}</h3>
                      <span className="text-xs font-black text-emerald-700">{tier.discountPct}% Off</span>
                    </div>
                    <p className="text-xs text-slate-500">Min Spend: {formatBDT(tier.minSpend)} • {tier.pointsPer100} pts/৳100</p>
                    <button
                      type="button"
                      onClick={() => updateLoyaltyTier({ ...tier, discountPct: Math.min(15, tier.discountPct + 1) }, user.email)}
                      className="text-[11px] font-bold text-emerald-700 hover:underline"
                    >
                      +1% Benefit Boost
                    </button>
                  </div>
                ))}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-black uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-3">CRM Member</th>
                      <th className="px-4 py-3">Tier</th>
                      <th className="px-4 py-3">Orders / Spend</th>
                      <th className="px-4 py-3">Points</th>
                      <th className="px-4 py-3 text-right">Reward Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {db.customers.map((c) => (
                      <tr key={c.id}>
                        <td className="px-4 py-3"><p className="font-bold">{c.displayName}</p><p className="text-xs text-slate-500">{c.phoneMasked} • {c.city}</p></td>
                        <td className="px-4 py-3"><span className="text-xs font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">{c.tier}</span></td>
                        <td className="px-4 py-3 font-bold">{c.totalOrders} orders • {formatBDT(c.totalSpend)}</td>
                        <td className="px-4 py-3 font-black text-emerald-700">{c.points} pts</td>
                        <td className="px-4 py-3 text-right">
                          <button type="button" onClick={() => adjustCustomerPoints(c.id, 100, user.email)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold">+100 pts</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= ANNOUNCEMENTS & COUPONS ================= */}
          {tab === "marketing" && (
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <h2 className="font-black text-slate-900 flex items-center gap-2"><Megaphone className="w-4 h-4 text-[#E31837]" /> Broadcast Announcement</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newAnn.title?.trim() || !newAnn.message?.trim()) return;
                    upsertAnnouncement({
                      id: `ann-${Date.now()}`,
                      title: newAnn.title.trim(),
                      titleBn: newAnn.titleBn?.trim() || newAnn.title.trim(),
                      message: newAnn.message.trim(),
                      messageBn: newAnn.messageBn?.trim() || newAnn.message.trim(),
                      type: (newAnn.type as Announcement["type"]) || "promo",
                      isActive: true,
                      pinned: true,
                      createdAt: new Date().toISOString(),
                    }, user.email);
                    setNewAnn({ title: "", titleBn: "", message: "", messageBn: "", type: "promo" });
                  }}
                  className="space-y-2"
                >
                  <input required placeholder="Headline (EN)" value={newAnn.title || ""} onChange={(e) => setNewAnn({ ...newAnn, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  <textarea required rows={2} placeholder="Message body (EN)" value={newAnn.message || ""} onChange={(e) => setNewAnn({ ...newAnn, message: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[#E31837] text-white text-xs font-extrabold">Publish Announcement Live</button>
                </form>
                <div className="space-y-2">
                  {db.announcements.map((a) => (
                    <div key={a.id} className="p-3 rounded-xl border border-slate-200 flex justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm">{a.title}</p>
                        <p className="text-xs text-slate-500">{a.message}</p>
                      </div>
                      <button type="button" onClick={() => deleteAnnouncement(a.id, user.email)} className="text-red-500"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <h2 className="font-black text-slate-900 flex items-center gap-2"><Tag className="w-4 h-4 text-amber-500" /> Coupons Manager</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newCoupon.code?.trim()) return;
                    upsertCoupon({
                      id: `c-${Date.now()}`,
                      code: newCoupon.code.trim().toUpperCase(),
                      title: newCoupon.title?.trim() || `${newCoupon.value}% Off Promo`,
                      titleBn: newCoupon.titleBn?.trim() || newCoupon.title?.trim() || "স্পেশাল ছাড়",
                      description: `Min order ৳${newCoupon.minOrder}`,
                      descriptionBn: `ন্যূনতম অর্ডার ৳${newCoupon.minOrder}`,
                      type: (newCoupon.type as Coupon["type"]) || "percent",
                      value: Number(newCoupon.value) || 10,
                      minOrder: Number(newCoupon.minOrder) || 500,
                      maxDiscount: Number(newCoupon.maxDiscount) || 200,
                      expiresAt: new Date(Date.now() + 14 * 86400000).toISOString(),
                      isActive: true,
                      usageCount: 0,
                    }, user.email);
                    setNewCoupon({ code: "", title: "", titleBn: "", type: "percent", value: 10, minOrder: 500, maxDiscount: 200 });
                  }}
                  className="grid grid-cols-2 gap-2"
                >
                  <input required placeholder="CODE (e.g. SAVE25)" value={newCoupon.code || ""} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold uppercase" />
                  <select value={newCoupon.type} onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value as Coupon["type"] })} className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                    <option value="percent">Percent %</option>
                    <option value="flat">Flat ৳</option>
                    <option value="free_delivery">Free Delivery</option>
                  </select>
                  <input type="number" placeholder="Value" value={newCoupon.value} onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  <input type="number" placeholder="Min Order" value={newCoupon.minOrder} onChange={(e) => setNewCoupon({ ...newCoupon, minOrder: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  <input placeholder="Title" value={newCoupon.title || ""} onChange={(e) => setNewCoupon({ ...newCoupon, title: e.target.value })} className="col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  <button type="submit" className="col-span-2 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold">Create Coupon</button>
                </form>
                <div className="space-y-2">
                  {db.coupons.map((c) => (
                    <div key={c.id} className="p-3 rounded-xl border border-dashed border-amber-400 bg-amber-50/40 flex justify-between items-center">
                      <div>
                        <p className="font-mono font-black text-sm">{c.code}</p>
                        <p className="text-xs text-slate-600">{c.title} • Used {c.usageCount}x</p>
                      </div>
                      <button type="button" onClick={() => deleteCoupon(c.id, user.email)} className="text-red-500"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= REVIEWS MODERATION ================= */}
          {tab === "reviews" && (
            <div className="space-y-4">
              <div className="flex gap-2">
                {["all", "approved", "pending", "hidden", "flagged"].map((s) => (
                  <button key={s} type="button" onClick={() => setRevFilter(s)} className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize border ${revFilter === s ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-200"}`}>{s}</button>
                ))}
              </div>
              <div className="space-y-3">
                {filteredReviews.map((rev) => {
                  const prod = db.products.find((p) => p.id === rev.productId);
                  return (
                    <div key={rev.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-sm">
                      <div className="flex flex-wrap justify-between gap-2">
                        <div>
                          <span className="font-bold text-sm">{rev.authorName}</span>
                          <span className="text-xs text-slate-400 ml-2">on {prod?.name || rev.productId}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="flex items-center text-amber-500 text-xs font-bold"><Star className="w-3.5 h-3.5 fill-amber-400 mr-0.5" /> {rev.rating}</span>
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100">{rev.status}</span>
                        </div>
                      </div>
                      <p className="text-sm font-bold">{rev.title}</p>
                      <p className="text-sm text-slate-600">{rev.comment}</p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <input
                          placeholder="Write official store reply..."
                          value={replyDrafts[rev.id] ?? rev.adminReply ?? ""}
                          onChange={(e) => setReplyDrafts({ ...replyDrafts, [rev.id]: e.target.value })}
                          className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                        />
                        <button type="button" onClick={() => updateReviewStatus(rev.id, "approved", replyDrafts[rev.id] ?? rev.adminReply, user.email)} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">Approve / Reply</button>
                        <button type="button" onClick={() => updateReviewStatus(rev.id, "hidden", undefined, user.email)} className="px-3 py-1.5 rounded-lg bg-amber-100 text-amber-800 text-xs font-bold">Hide</button>
                        <button type="button" onClick={() => deleteReview(rev.id, user.email)} className="px-3 py-1.5 rounded-lg bg-red-100 text-red-700 text-xs font-bold">Delete</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= CAREERS & APPLICANTS ================= */}
          {tab === "careers" && (
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <h2 className="font-black text-slate-900">Job Postings ({db.jobs.length})</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newJob.title?.trim()) return;
                    upsertJob({
                      id: `job-${Date.now()}`,
                      title: newJob.title.trim(),
                      titleBn: newJob.titleBn?.trim() || newJob.title.trim(),
                      department: newJob.department || "Retail",
                      branch: newJob.branch || "Dhaka",
                      type: (newJob.type as JobPosting["type"]) || "Full-time",
                      salaryRange: newJob.salaryRange || "Competitive",
                      deadline: newJob.deadline || "2027-03-01",
                      description: newJob.description || "Join our growing supermarket team.",
                      descriptionBn: newJob.description || "আমাদের টিমে যোগ দিন।",
                      requirements: ["Good communication", "Team player"],
                      isOpen: true,
                      createdAt: new Date().toISOString(),
                    }, user.email);
                    setNewJob({ title: "", titleBn: "", department: "Retail", branch: "Dhaka", type: "Full-time", salaryRange: "৳20,000 – ৳28,000", deadline: "2027-03-01", description: "" });
                  }}
                  className="space-y-2"
                >
                  <input required placeholder="Job Title (EN)" value={newJob.title || ""} onChange={(e) => setNewJob({ ...newJob, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  <div className="grid grid-cols-2 gap-2">
                    <input placeholder="Branch" value={newJob.branch || ""} onChange={(e) => setNewJob({ ...newJob, branch: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                    <input placeholder="Salary Range" value={newJob.salaryRange || ""} onChange={(e) => setNewJob({ ...newJob, salaryRange: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  </div>
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold">Post Open Role</button>
                </form>
                <div className="space-y-2">
                  {db.jobs.map((j) => (
                    <div key={j.id} className="p-3 rounded-xl border border-slate-200 flex justify-between items-center">
                      <div><p className="font-bold text-sm">{j.title}</p><p className="text-xs text-slate-500">{j.branch} • {j.salaryRange}</p></div>
                      <button type="button" onClick={() => deleteJob(j.id, user.email)} className="text-red-500"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <h2 className="font-black text-slate-900">Applicants ({db.applicants.length})</h2>
                <div className="space-y-3">
                  {db.applicants.map((a) => (
                    <div key={a.id} className="p-3.5 rounded-xl border border-slate-200 space-y-1.5">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="font-bold text-sm">{a.fullName}</p>
                          <p className="text-xs text-emerald-700 font-semibold">{a.jobTitle}</p>
                        </div>
                        <select value={a.status} onChange={(e) => updateApplicantStatus(a.id, e.target.value as JobApplicant["status"], undefined, user.email)} className="px-2 py-1 rounded-lg border border-slate-300 text-xs font-bold bg-white">
                          {["new", "shortlisted", "interview", "hired", "rejected"].map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                      <p className="text-xs text-slate-500">{a.phone} • {a.email}</p>
                      <p className="text-xs text-slate-600">{a.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= EXPIRY & BATCHES ================= */}
          {tab === "expiry" && <ExpiryBatchTab actor={user.email} />}

          {/* ================= RIDERS & DISPATCH ================= */}
          {tab === "riders" && <RidersDispatchTab actor={user.email} />}

          {/* ================= SETTINGS & BACKUP ================= */}
          {tab === "settings" && <SettingsBackupTab actor={user.email} />}

          {/* ================= SECURITY AUDIT & FIREBASE SYNC ================= */}
          {tab === "audit" && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-black text-slate-900">Firebase Cloud Sync Status</h2>
                  <p className="text-xs text-slate-600 mt-1">{syncStatus.message}</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => void refreshSync()} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5" /> Sync Now
                  </button>
                  <button type="button" onClick={resetAllDemoData} className="px-4 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-bold flex items-center gap-1.5">
                    <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h3 className="font-black text-slate-900 mb-3">Recent Audit Trail</h3>
                <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto text-xs">
                  {db.auditLogs.map((log) => (
                    <div key={log.id} className="py-2 flex flex-wrap justify-between gap-2">
                      <span><strong className="text-slate-900">{log.action}</strong> — {log.detail}</span>
                      <span className="text-slate-400 font-mono">{log.actor} • {new Date(log.at).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Product Add/Edit Modal */}
      {prodFormOpen && editingProduct && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60" onClick={() => setProdFormOpen(false)} />
          <form onSubmit={saveProductForm} className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl max-h-[92vh] overflow-y-auto p-6 space-y-4 animate-pop-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-black text-slate-900">Save Product</h2>
              <button type="button" onClick={() => setProdFormOpen(false)} className="p-1.5 rounded-full hover:bg-slate-100"><X className="w-5 h-5" /></button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <input required placeholder="Product Name (EN) *" value={editingProduct.name} onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <input placeholder="পণ্যের নাম (বাংলা)" value={editingProduct.nameBn} onChange={(e) => setEditingProduct({ ...editingProduct, nameBn: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <input required placeholder="SKU" value={editingProduct.sku} onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
              <input placeholder="Brand" value={editingProduct.brand} onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <select value={editingProduct.categoryId} onChange={(e) => setEditingProduct({ ...editingProduct, categoryId: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                {db.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input placeholder="Unit (e.g. 1 kg)" value={editingProduct.unit} onChange={(e) => setEditingProduct({ ...editingProduct, unit: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Sale Price (৳)</label>
                <input required type="number" min={1} value={editingProduct.price} onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">MRP (৳)</label>
                <input required type="number" min={1} value={editingProduct.mrp} onChange={(e) => setEditingProduct({ ...editingProduct, mrp: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Stock Qty</label>
                <input required type="number" min={0} value={editingProduct.stock} onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Cost Price (৳)</label>
                <input type="number" min={0} value={editingProduct.costPrice ?? ""} placeholder="Auto" onChange={(e) => setEditingProduct({ ...editingProduct, costPrice: e.target.value ? Number(e.target.value) : undefined })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Batch No</label>
                <input placeholder="e.g. BCH-2601" value={editingProduct.batchNo ?? ""} onChange={(e) => setEditingProduct({ ...editingProduct, batchNo: e.target.value || undefined })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Expiry Date</label>
                <input type="date" value={editingProduct.expiryDate ?? ""} onChange={(e) => setEditingProduct({ ...editingProduct, expiryDate: e.target.value || undefined })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
            </div>

            {/* Flags */}
            <div className="flex flex-wrap gap-4 py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={editingProduct.isHotDeal} onChange={(e) => setEditingProduct({ ...editingProduct, isHotDeal: e.target.checked })} className="accent-[#E31837]" />
                <Flame className="w-3.5 h-3.5 text-[#E31837]" /> Hot Deal
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={editingProduct.isNewArrival} onChange={(e) => setEditingProduct({ ...editingProduct, isNewArrival: e.target.checked })} className="accent-emerald-600" />
                New Arrival
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={editingProduct.isOffer} onChange={(e) => setEditingProduct({ ...editingProduct, isOffer: e.target.checked })} className="accent-amber-500" />
                Offer / Featured
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={editingProduct.isActive} onChange={(e) => setEditingProduct({ ...editingProduct, isActive: e.target.checked })} className="accent-emerald-600" />
                Active
              </label>
            </div>

            {/* Offline Canvas-compressed Image Upload + Preset Picker */}
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
              <div className="flex items-center gap-4">
                <img src={resolveProductImage(editingProduct)} alt="Preview" className="w-20 h-20 rounded-xl bg-white border border-slate-200 object-cover" />
                <div className="space-y-2 flex-1">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer hover:bg-slate-800">
                    <Upload className="w-4 h-4" />
                    {uploadingImg ? "Compressing..." : "Upload Offline Image (Canvas Compressed)"}
                    <input type="file" accept="image/*" onChange={(e) => void handleImageUpload(e)} className="hidden" />
                  </label>
                  <p className="text-[11px] text-slate-500">Or select a built-in studio illustration preset:</p>
                  <select
                    value={IMAGE_PRESET_KEYS.includes(editingProduct.image) ? editingProduct.image : editingProduct.imagePreset || "veggie"}
                    onChange={(e) => setEditingProduct({ ...editingProduct, image: e.target.value, imagePreset: e.target.value })}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    {IMAGE_PRESET_KEYS.map((k) => <option key={k} value={k}>Preset: {k}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <textarea rows={2} placeholder="Product description..." value={editingProduct.description} onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setProdFormOpen(false)} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Cancel</button>
              <button type="submit" className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold">Save Product</button>
            </div>
          </form>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60" onClick={() => setSelectedOrder(null)} />
          <div className="relative w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-lg">{selectedOrder.id}</h3>
              <button type="button" onClick={() => setSelectedOrder(null)} className="p-1 rounded-full hover:bg-slate-100"><X className="w-5 h-5" /></button>
            </div>
            <div className="text-xs space-y-1 text-slate-600">
              <p><strong>Customer:</strong> {selectedOrder.customerName} ({selectedOrder.customerPhone})</p>
              <p><strong>Address:</strong> {selectedOrder.customerAddress}, {selectedOrder.area}</p>
              <p><strong>Slot:</strong> {selectedOrder.deliverySlot}</p>
            </div>
            <div className="border rounded-xl divide-y text-xs">
              {selectedOrder.items.map((it, idx) => (
                <div key={idx} className="px-3 py-2 flex justify-between">
                  <span>{it.name} × {it.qty}</span>
                  <span className="font-bold">{formatBDT(it.lineTotal)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-black text-base">
              <span>Total</span>
              <span className="text-[#E31837]">{formatBDT(selectedOrder.total)}</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const rows = selectedOrder.items
                    .map(
                      (it) =>
                        `<tr><td>${it.name} <small style="color:#6b7280">(${it.variantLabel})</small></td><td class="num">${it.qty}</td><td class="num">৳${it.unitPrice}</td><td class="num">৳${it.lineTotal}</td></tr>`
                    )
                    .join("");
                  printHtmlInvoice(
                    `Invoice ${selectedOrder.id}`,
                    `<div class="brand"><div><h1>${settings.storeName.toUpperCase()}</h1><div style="font-size:12px;color:#6b7280">Hotline: ${settings.hotline}</div></div><div style="text-align:right;font-size:12px"><strong>INVOICE</strong><br/>${selectedOrder.id}</div></div>
                     <p style="font-size:13px"><strong>Customer:</strong> ${selectedOrder.customerName} (${selectedOrder.customerPhone})<br/><strong>Address:</strong> ${selectedOrder.customerAddress}, ${selectedOrder.area}</p>
                     <table><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Price</th><th class="num">Total</th></tr></thead><tbody>${rows}</tbody></table>
                     <div class="totals"><div class="grand"><span>Total</span><span>৳${selectedOrder.total}</span></div></div>`
                  );
                }}
                className="flex-1 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" /> Print Invoice
              </button>
              <button
                type="button"
                onClick={() => {
                  const amtStr = window.prompt(`Refund amount for ${selectedOrder.id} (max ৳${selectedOrder.total}):`, String(selectedOrder.total));
                  if (!amtStr) return;
                  const amt = Math.min(selectedOrder.total, Math.max(0, Number(amtStr) || 0));
                  const reason = window.prompt("Refund reason:", "Customer returned item") || "Refund processed";
                  refundOrder(selectedOrder.id, amt, reason, user.email);
                  setSelectedOrder(null);
                }}
                className="px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold"
              >
                Refund
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Product Update Modal */}
      {bulkOpen && (
        <div className="fixed inset-0 z-[125] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60" onClick={() => setBulkOpen(false)} />
          <div className="relative w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-lg text-slate-900">Bulk Price / Stock Update</h3>
              <button type="button" onClick={() => setBulkOpen(false)} className="p-1 rounded-full hover:bg-slate-100"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-600 block mb-1">Target Category</label>
                <select value={bulkCat} onChange={(e) => setBulkCat(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
                  <option value="all">All Categories ({db.products.length} products)</option>
                  {db.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Price Adjustment (%) — e.g. +5 or -10</label>
                <input type="number" value={bulkPricePct} onChange={(e) => setBulkPricePct(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Stock Delta — e.g. +20 or -5</label>
                <input type="number" value={bulkStockDelta} onChange={(e) => setBulkStockDelta(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button type="button" onClick={() => setBulkOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Cancel</button>
              <button
                type="button"
                onClick={() => {
                  bulkAdjustProducts({ categoryId: bulkCat, pricePctDelta: bulkPricePct, stockDelta: bulkStockDelta }, user.email);
                  setBulkOpen(false);
                  setBulkPricePct(0);
                  setBulkStockDelta(0);
                }}
                className="px-5 py-2 rounded-xl bg-[#EE1C25] hover:bg-[#c81018] text-white text-xs font-extrabold"
              >
                Apply Bulk Update
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POS Receipt Modal */}
      {posReceipt && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60" onClick={() => setPosReceipt(null)} />
          <div className="relative w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-3 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h3 className="font-black text-lg">POS Sale Complete!</h3>
            <div className="font-mono text-xs bg-slate-50 border border-dashed border-slate-300 rounded-xl p-4 text-left space-y-1.5">
              <p className="text-center font-black">SHWAPNO SUPERSTORE</p>
              <p className="text-center text-slate-500">Receipt #{posReceipt.id}</p>
              <hr className="border-slate-300 my-2" />
              {posReceipt.items.map((i, idx) => (
                <div key={idx} className="flex justify-between">
                  <span className="truncate pr-2">{i.name} x{i.qty}</span>
                  <span>{formatBDT(i.lineTotal)}</span>
                </div>
              ))}
              <hr className="border-slate-300 my-2" />
              <div className="flex justify-between font-black text-sm">
                <span>TOTAL</span>
                <span>{formatBDT(posReceipt.total)}</span>
              </div>
              <p>Payment: {posReceipt.paymentMethod.toUpperCase()}</p>
              {posReceipt.changeDue ? <p>Change Due: {formatBDT(posReceipt.changeDue)}</p> : null}
            </div>
            <button type="button" onClick={() => window.print()} className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold">Print Receipt</button>
            <button type="button" onClick={() => setPosReceipt(null)} className="w-full py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Done</button>
          </div>
        </div>
      )}
    </div>
  );
}
