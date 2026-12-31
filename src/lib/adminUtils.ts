import { CustomerRecord, Order, Product, Rider, StoreDatabase, StoreSettings } from "./types";

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: "Shwapno",
  hotline: "16469",
  freeDeliveryThreshold: 1000,
  standardDeliveryFee: 60,
  vatRatePct: 0,
  pointsPer100: 2,
  pointValueBdt: 1,
  flashSaleEnabled: true,
};

export const DEFAULT_RIDERS: Rider[] = [
  { id: "rdr-1", name: "Tanvir Hossain", phone: "01711-223344", area: "Dhanmondi", vehicle: "Bike", status: "available", codCollected: 2450, deliveredCount: 18 },
  { id: "rdr-2", name: "Rakibul Islam", phone: "01812-334455", area: "Gulshan / Banani", vehicle: "Bike", status: "busy", codCollected: 4120, deliveredCount: 27 },
  { id: "rdr-3", name: "Sajib Mia", phone: "01913-445566", area: "Mirpur", vehicle: "Cycle", status: "available", codCollected: 980, deliveredCount: 12 },
  { id: "rdr-4", name: "Kamrul Hasan", phone: "01614-556677", area: "Uttara", vehicle: "Van", status: "offline", codCollected: 0, deliveredCount: 31 },
];

function csvCell(val: unknown): string {
  const s = val === null || val === undefined ? "" : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function downloadTextFile(filename: string, content: string, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportOrdersCsv(orders: Order[]) {
  const header = [
    "Order ID",
    "Source",
    "Date",
    "Customer",
    "Phone",
    "Area",
    "Status",
    "Payment",
    "Pay Status",
    "Rider",
    "Subtotal",
    "Discount",
    "Loyalty Discount",
    "VAT",
    "Delivery Fee",
    "Total",
    "Refund",
    "Items Count",
  ];
  const rows = orders.map((o) => [
    o.id,
    o.source,
    new Date(o.createdAt).toLocaleString(),
    o.customerName,
    o.customerPhone,
    o.area,
    o.status,
    o.paymentMethod,
    o.paymentStatus,
    o.riderName || "",
    o.subtotal,
    o.discount,
    o.loyaltyDiscount || 0,
    o.vatAmount || 0,
    o.deliveryFee,
    o.total,
    o.refundAmount || 0,
    o.items.reduce((s, i) => s + i.qty, 0),
  ]);
  const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
  downloadTextFile(`shwapno-orders-${new Date().toISOString().slice(0, 10)}.csv`, csv, "text/csv;charset=utf-8");
}

export function exportProductsCsv(products: Product[]) {
  const header = [
    "ID",
    "SKU",
    "Name",
    "Brand",
    "Category",
    "Price",
    "MRP",
    "Cost Price",
    "Stock",
    "Damaged",
    "Sold",
    "Batch No",
    "Expiry Date",
    "Active",
    "Hot Deal",
  ];
  const rows = products.map((p) => [
    p.id,
    p.sku,
    p.name,
    p.brand,
    p.categoryId,
    p.price,
    p.mrp,
    p.costPrice ?? Math.round(p.price * 0.78),
    p.stock,
    p.damagedQty ?? 0,
    p.soldCount,
    p.batchNo || "",
    p.expiryDate || "",
    p.isActive ? "Yes" : "No",
    p.isHotDeal ? "Yes" : "No",
  ]);
  const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
  downloadTextFile(`shwapno-products-${new Date().toISOString().slice(0, 10)}.csv`, csv, "text/csv;charset=utf-8");
}

export function exportCustomersCsv(customers: CustomerRecord[]) {
  const header = ["Code", "Name", "Phone", "City", "Tier", "Points", "Total Orders", "Total Spend", "Joined"];
  const rows = customers.map((c) => [
    c.code,
    c.displayName,
    c.phoneMasked,
    c.city,
    c.tier,
    c.points,
    c.totalOrders,
    c.totalSpend,
    c.joinedAt.slice(0, 10),
  ]);
  const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
  downloadTextFile(`shwapno-customers-${new Date().toISOString().slice(0, 10)}.csv`, csv, "text/csv;charset=utf-8");
}

export function exportDatabaseBackupJson(db: StoreDatabase) {
  downloadTextFile(
    `shwapno-backup-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(db, null, 2),
    "application/json;charset=utf-8"
  );
}

export function daysUntilExpiry(expiryDate?: string): number | null {
  if (!expiryDate) return null;
  const target = new Date(expiryDate + "T23:59:59").getTime();
  if (Number.isNaN(target)) return null;
  return Math.ceil((target - Date.now()) / (24 * 60 * 60 * 1000));
}

export function estimateCostPrice(product: Product): number {
  return typeof product.costPrice === "number" && product.costPrice > 0
    ? product.costPrice
    : Math.round(product.price * 0.78);
}

export function printHtmlInvoice(title: string, htmlBody: string) {
  const win = window.open("", "_blank", "width=760,height=840");
  if (!win) {
    window.print();
    return;
  }
  win.document.write(`<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111827; padding: 28px; max-width: 680px; margin: 0 auto; }
  .brand { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #EE1C25; padding-bottom: 12px; margin-bottom: 18px; }
  .brand h1 { margin: 0; color: #EE1C25; font-size: 24px; letter-spacing: 0.5px; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px; }
  th, td { border-bottom: 1px solid #e5e7eb; padding: 8px 6px; text-align: left; }
  th { background: #f9fafb; font-size: 11px; text-transform: uppercase; color: #6b7280; }
  .num { text-align: right; }
  .totals { width: 260px; margin-left: auto; font-size: 13px; }
  .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
  .grand { border-top: 2px solid #111827; font-size: 16px; font-weight: 800; color: #EE1C25; padding-top: 8px !important; margin-top: 6px; }
  .foot { margin-top: 28px; text-align: center; font-size: 11px; color: #6b7280; border-top: 1px dashed #d1d5db; padding-top: 12px; }
  @media print { button { display: none; } }
</style>
</head>
<body>
  ${htmlBody}
  <div style="text-align:center;margin-top:20px;">
    <button onclick="window.print()" style="background:#EE1C25;color:#fff;border:none;padding:10px 22px;border-radius:8px;font-weight:700;cursor:pointer;">Print / Save PDF</button>
  </div>
</body>
</html>`);
  win.document.close();
}
