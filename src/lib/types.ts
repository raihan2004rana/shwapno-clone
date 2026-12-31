export type Language = "en" | "bn";

export interface ProductVariant {
  id: string;
  label: string;
  labelBn: string;
  price: number;
  mrp: number;
  stock: number;
  sku: string;
}

export interface ProductSpec {
  key: string;
  keyBn: string;
  value: string;
  valueBn: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  nameBn: string;
  brand: string;
  categoryId: string;
  subcategory: string;
  subcategoryBn: string;
  price: number;
  mrp: number;
  unit: string;
  unitBn: string;
  stock: number;
  rating: number;
  reviewCount: number;
  image: string; // data URI or preset key resolved via getProductImage()
  imagePreset?: string;
  description: string;
  descriptionBn: string;
  tags: string[];
  isHotDeal: boolean;
  isNewArrival: boolean;
  isOffer: boolean;
  isActive: boolean;
  variants: ProductVariant[];
  specs: ProductSpec[];
  soldCount: number;
  costPrice?: number;
  batchNo?: string;
  expiryDate?: string; // ISO YYYY-MM-DD
  damagedQty?: number;
  updatedAt: string;
}

export interface Subcategory {
  id: string;
  name: string;
  nameBn: string;
}

export interface Category {
  id: string;
  name: string;
  nameBn: string;
  icon: string;
  color: string;
  bgColor: string;
  description: string;
  descriptionBn: string;
  subcategories: Subcategory[];
  sortOrder: number;
}

export interface Banner {
  id: string;
  title: string;
  titleBn: string;
  subtitle: string;
  subtitleBn: string;
  badge: string;
  badgeBn: string;
  ctaText: string;
  ctaTextBn: string;
  targetCategoryId?: string;
  targetTab?: "home" | "deals" | "categories" | "offers" | "new";
  gradient: string;
  imageKey: "hero_fresh" | "hero_deals" | "promo_dairy" | "promo_pantry" | "promo_eid";
  isActive: boolean;
  sortOrder: number;
}

export interface Coupon {
  id: string;
  code: string;
  title: string;
  titleBn: string;
  description: string;
  descriptionBn: string;
  type: "percent" | "flat" | "free_delivery";
  value: number;
  minOrder: number;
  maxDiscount: number;
  expiresAt: string;
  isActive: boolean;
  usageCount: number;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "packed"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "cod" | "bkash" | "nagad" | "rocket" | "card" | "cash";

export interface OrderItem {
  productId: string;
  name: string;
  nameBn: string;
  variantLabel: string;
  unitPrice: number;
  qty: number;
  image: string;
  lineTotal: number;
}

export interface OrderTimelineEntry {
  status: OrderStatus;
  at: string;
  note: string;
}

export interface Order {
  id: string;
  guestId: string; // strict guest isolation identifier
  source: "online" | "pos";
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  area: string;
  deliverySlot: string;
  paymentMethod: PaymentMethod;
  paymentStatus: "unpaid" | "paid" | "refunded";
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  deliveryFee: number;
  total: number;
  notes?: string;
  cashReceived?: number;
  changeDue?: number;
  riderId?: string;
  riderName?: string;
  loyaltyPointsUsed?: number;
  loyaltyDiscount?: number;
  loyaltyPointsEarned?: number;
  vatAmount?: number;
  refundAmount?: number;
  refundReason?: string;
  createdAt: string;
  updatedAt: string;
  timeline: OrderTimelineEntry[];
}

export interface Branch {
  id: string;
  name: string;
  nameBn: string;
  city: string;
  cityBn: string;
  address: string;
  addressBn: string;
  phone: string;
  hours: string;
  isOpen24h: boolean;
  hasPickup: boolean;
  hasPharmacy: boolean;
  lat: number;
  lng: number;
}

export interface Review {
  id: string;
  productId: string;
  guestId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  status: "pending" | "approved" | "hidden" | "flagged";
  verifiedPurchase: boolean;
  adminReply?: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  titleBn: string;
  message: string;
  messageBn: string;
  type: "info" | "promo" | "alert";
  isActive: boolean;
  pinned: boolean;
  createdAt: string;
}

export interface JobPosting {
  id: string;
  title: string;
  titleBn: string;
  department: string;
  branch: string;
  type: "Full-time" | "Part-time" | "Shift" | "Internship";
  salaryRange: string;
  deadline: string;
  description: string;
  descriptionBn: string;
  requirements: string[];
  isOpen: boolean;
  createdAt: string;
}

export interface JobApplicant {
  id: string;
  jobId: string;
  jobTitle: string;
  fullName: string;
  phone: string;
  email: string;
  experience: string;
  message: string;
  status: "new" | "shortlisted" | "interview" | "hired" | "rejected";
  notes?: string;
  appliedAt: string;
}

export interface LoyaltyTier {
  id: "bronze" | "silver" | "gold" | "platinum";
  name: string;
  nameBn: string;
  minSpend: number;
  pointsPer100: number;
  discountPct: number;
  color: string;
  perks: string[];
}

export interface CustomerRecord {
  id: string;
  code: string;
  displayName: string;
  phoneMasked: string;
  city: string;
  tier: LoyaltyTier["id"];
  points: number;
  totalOrders: number;
  totalSpend: number;
  lastOrderAt: string;
  joinedAt: string;
}

export interface GuestAddress {
  id: string;
  label: string;
  area: string;
  address: string;
}

export interface GuestProfile {
  guestId: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  area: string;
  loyaltyPoints?: number;
  savedAddresses?: GuestAddress[];
  createdAt: string;
}

export interface SavedListItem {
  productId: string;
  variantId?: string;
  qty: number;
}

export interface SavedList {
  id: string;
  name: string;
  items: SavedListItem[];
  createdAt: string;
}

export interface Rider {
  id: string;
  name: string;
  phone: string;
  area: string;
  vehicle: "Bike" | "Cycle" | "Van";
  status: "available" | "busy" | "offline";
  codCollected: number;
  deliveredCount: number;
}

export interface StoreSettings {
  storeName: string;
  hotline: string;
  freeDeliveryThreshold: number;
  standardDeliveryFee: number;
  vatRatePct: number;
  pointsPer100: number;
  pointValueBdt: number;
  flashSaleEnabled: boolean;
}

export interface CartItem {
  key: string; // productId::variantId
  productId: string;
  variantId: string;
  variantLabel: string;
  name: string;
  nameBn: string;
  price: number;
  mrp: number;
  qty: number;
  image: string;
  maxStock: number;
  unit: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  detail: string;
  at: string;
}

export interface FirebaseConfig {
  enabled: boolean;
  mode: "firestore" | "rtdb";
  apiKey: string;
  authDomain?: string;
  databaseURL?: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  collectionPrefix?: string;
}

export interface StoreDatabase {
  products: Product[];
  categories: Category[];
  banners: Banner[];
  coupons: Coupon[];
  orders: Order[];
  branches: Branch[];
  reviews: Review[];
  announcements: Announcement[];
  jobs: JobPosting[];
  applicants: JobApplicant[];
  customers: CustomerRecord[];
  loyaltyTiers: LoyaltyTier[];
  auditLogs: AuditLogEntry[];
  riders?: Rider[];
  settings?: StoreSettings;
  dealEndsAt: string;
  updatedAt: string;
}

export interface SyncStatus {
  mode: "offline-demo" | "firestore" | "rtdb";
  isDemo: boolean;
  state: "local" | "syncing" | "synced" | "error";
  lastSyncedAt: string | null;
  message: string;
}
