"use client";

import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  Bike,
  CheckCircle2,
  Download,
  Plus,
  RotateCcw,
  Settings,
  Trash2,
  Upload,
} from "lucide-react";
import { Rider, StoreDatabase, StoreSettings } from "@/lib/types";
import {
  daysUntilExpiry,
  DEFAULT_RIDERS,
  exportDatabaseBackupJson,
  exportProductsCsv,
} from "@/lib/adminUtils";
import { formatBDT } from "@/lib/i18n";
import { resolveProductImage } from "@/lib/imageAssets";
import { useStore } from "./StoreProvider";

export function ExpiryBatchTab({ actor }: { actor: string }) {
  const { db, recordDamagedStock, upsertProduct } = useStore();
  const [filter, setFilter] = useState<"all" | "expired" | "week" | "month">("all");

  const tracked = db.products
    .filter((p) => Boolean(p.expiryDate))
    .map((p) => ({ product: p, days: daysUntilExpiry(p.expiryDate) ?? 999 }))
    .sort((a, b) => a.days - b.days);

  const expiredCount = tracked.filter((t) => t.days < 0).length;
  const weekCount = tracked.filter((t) => t.days >= 0 && t.days <= 7).length;
  const monthCount = tracked.filter((t) => t.days > 7 && t.days <= 30).length;
  const damagedUnits = db.products.reduce((s, p) => s + (p.damagedQty ?? 0), 0);

  const rows = tracked.filter((t) => {
    if (filter === "expired") return t.days < 0;
    if (filter === "week") return t.days >= 0 && t.days <= 7;
    if (filter === "month") return t.days > 7 && t.days <= 30;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900">Batch, Expiry & Damaged Stock</h2>
          <p className="text-xs text-slate-500">Monitor expiring perishable batches, apply clearance discounts, or write off damaged units.</p>
        </div>
        <button
          type="button"
          onClick={() => exportProductsCsv(db.products)}
          className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-slate-800"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 border-t-4 border-t-red-600 p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Expired Batches</p>
          <p className="text-2xl font-black text-red-600 mt-1">{expiredCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 border-t-4 border-t-amber-500 p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Expiring ≤ 7 Days</p>
          <p className="text-2xl font-black text-amber-600 mt-1">{weekCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 border-t-4 border-t-blue-500 p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Expiring 8–30 Days</p>
          <p className="text-2xl font-black text-blue-600 mt-1">{monthCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 border-t-4 border-t-slate-700 p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Damaged Write-Offs</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{damagedUnits} pcs</p>
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "all", label: `All Tracked (${tracked.length})` },
          { id: "expired", label: `Expired (${expiredCount})` },
          { id: "week", label: `≤ 7 Days (${weekCount})` },
          { id: "month", label: `8–30 Days (${monthCount})` },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id as typeof filter)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
              filter === f.id
                ? "bg-[#EE1C25] text-white border-[#EE1C25]"
                : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-black">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Batch No</th>
                <th className="px-4 py-3">Expiry</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Damaged</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    <AlertTriangle className="w-6 h-6 text-slate-300 mx-auto mb-1" />
                    No batch-tracked products match this filter. Add Batch/Expiry dates in Products tab.
                  </td>
                </tr>
              ) : (
                rows.map(({ product, days }) => (
                  <tr key={product.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={resolveProductImage(product)}
                          alt={product.name}
                          className="w-9 h-9 rounded-lg object-cover border border-slate-100"
                        />
                        <div>
                          <p className="font-bold text-slate-900">{product.name}</p>
                          <p className="text-[10px] text-slate-500">{formatBDT(product.price)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-700">{product.batchNo || "—"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          days < 0
                            ? "bg-red-100 text-red-700"
                            : days <= 7
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {product.expiryDate} ({days < 0 ? `${Math.abs(days)}d ago` : `${days}d left`})
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">{product.stock}</td>
                    <td className="px-4 py-3 font-bold text-red-600">{product.damagedQty ?? 0}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            upsertProduct(
                              {
                                ...product,
                                price: Math.max(1, Math.round(product.price * 0.85)),
                                isHotDeal: true,
                              },
                              actor
                            )
                          }
                          className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-[10px]"
                        >
                          -15% Clearance
                        </button>
                        <button
                          type="button"
                          onClick={() => recordDamagedStock(product.id, 1, actor)}
                          className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-bold text-[10px]"
                        >
                          Write Off -1
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function RidersDispatchTab({ actor }: { actor: string }) {
  const { db, upsertRider, deleteRider, settleRiderCod, assignRider } = useStore();
  const riders = db.riders || DEFAULT_RIDERS;
  const activeOrders = db.orders.filter((o) => o.source === "online" && o.status !== "delivered" && o.status !== "cancelled");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState("Dhanmondi");
  const [vehicle, setVehicle] = useState<Rider["vehicle"]>("Bike");

  const handleAddRider = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    upsertRider(
      {
        id: `rdr-${Date.now()}`,
        name: name.trim(),
        phone: phone.trim(),
        area: area.trim() || "Dhaka",
        vehicle,
        status: "available",
        codCollected: 0,
        deliveredCount: 0,
      },
      actor
    );
    setName("");
    setPhone("");
  };

  const totalPendingCod = riders.reduce((s, r) => s + r.codCollected, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900">Delivery Riders & COD Settlement</h2>
          <p className="text-xs text-slate-500">Dispatch orders to fleet riders and settle daily Cash-on-Delivery collections.</p>
        </div>
        <div className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-extrabold text-amber-900">
          Pending COD Cash: {formatBDT(totalPendingCod)}
        </div>
      </div>

      {/* Add Rider Form */}
      <form onSubmit={handleAddRider} className="bg-white rounded-2xl border border-slate-200 p-4 grid sm:grid-cols-5 gap-2.5 items-end">
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Rider Name *</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Mehedi Hasan" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Phone *</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="017XX-XXXXXX" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Zone / Area</label>
          <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Mirpur" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Vehicle</label>
          <select value={vehicle} onChange={(e) => setVehicle(e.target.value as Rider["vehicle"])} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
            <option value="Bike">Bike</option>
            <option value="Cycle">Cycle</option>
            <option value="Van">Van</option>
          </select>
        </div>
        <button type="submit" className="py-2 px-4 rounded-xl bg-[#EE1C25] hover:bg-[#c81018] text-white text-xs font-bold flex items-center justify-center gap-1">
          <Plus className="w-3.5 h-3.5" /> Add Rider
        </button>
      </form>

      {/* Riders Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {riders.map((r) => (
          <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-red-50 text-[#EE1C25] flex items-center justify-center">
                  <Bike className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-extrabold text-sm text-slate-900">{r.name}</p>
                  <p className="text-[11px] text-slate-500">{r.phone} • {r.area}</p>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                  r.status === "available"
                    ? "bg-emerald-100 text-emerald-700"
                    : r.status === "busy"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {r.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-xl p-2.5">
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase">Delivered</p>
                <p className="font-black text-slate-900">{r.deliveredCount} orders</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase">COD Hand Cash</p>
                <p className="font-black text-[#EE1C25]">{formatBDT(r.codCollected)}</p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={r.codCollected <= 0}
                onClick={() => settleRiderCod(r.id, actor)}
                className="flex-1 py-2 rounded-xl bg-emerald-600 disabled:opacity-40 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Settle COD
              </button>
              <button
                type="button"
                onClick={() => deleteRider(r.id, actor)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-200"
                aria-label="Delete rider"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Dispatch Queue */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-black text-xs uppercase text-slate-700">
          Pending Dispatch Queue ({activeOrders.length} active online orders)
        </div>
        <div className="divide-y divide-slate-100">
          {activeOrders.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">All online orders are completed!</p>
          ) : (
            activeOrders.map((o) => (
              <div key={o.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-black text-slate-900">{o.id} • {o.area}</p>
                  <p className="text-slate-500">{o.customerName} ({o.paymentMethod.toUpperCase()}) • {formatBDT(o.total)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={o.riderId || ""}
                    onChange={(e) => e.target.value && assignRider(o.id, e.target.value, actor)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white font-bold text-xs"
                  >
                    <option value="">Assign Rider...</option>
                    {riders.map((r) => (
                      <option key={r.id} value={r.id}>{r.name} ({r.area})</option>
                    ))}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function SettingsBackupTab({ actor }: { actor: string }) {
  const { db, settings, updateSettings, importFullDatabase, resetAllDemoData, showToast } = useStore();
  const [form, setForm] = useState<StoreSettings>(settings);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(
      {
        ...form,
        freeDeliveryThreshold: Math.max(0, Number(form.freeDeliveryThreshold) || 0),
        standardDeliveryFee: Math.max(0, Number(form.standardDeliveryFee) || 0),
        vatRatePct: Math.max(0, Math.min(25, Number(form.vatRatePct) || 0)),
        pointsPer100: Math.max(0, Number(form.pointsPer100) || 0),
        pointValueBdt: Math.max(0.1, Number(form.pointValueBdt) || 1),
      },
      actor
    );
  };

  const handleRestoreFile = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as StoreDatabase;
        if (!Array.isArray(parsed.products) || !Array.isArray(parsed.orders)) {
          showToast("Invalid backup JSON file", "error");
          return;
        }
        importFullDatabase(parsed, actor);
      } catch {
        showToast("Could not parse backup JSON", "error");
      }
    };
    reader.readAsText(file);
    ev.target.value = "";
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
          <Settings className="w-5 h-5 text-[#EE1C25]" /> Store Settings & Backup
        </h2>
        <p className="text-xs text-slate-500">Configure checkout fees, VAT, loyalty earn rate, hotline, and manage full JSON backups.</p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Store Brand Name</label>
            <input value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Hotline Number</label>
            <input value={form.hotline} onChange={(e) => setForm({ ...form, hotline: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Free Delivery Minimum (৳)</label>
            <input type="number" value={form.freeDeliveryThreshold} onChange={(e) => setForm({ ...form, freeDeliveryThreshold: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Standard Delivery Fee (৳)</label>
            <input type="number" value={form.standardDeliveryFee} onChange={(e) => setForm({ ...form, standardDeliveryFee: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">VAT Rate (%)</label>
            <input type="number" step="0.5" value={form.vatRatePct} onChange={(e) => setForm({ ...form, vatRatePct: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Loyalty Points per ৳100</label>
            <input type="number" value={form.pointsPer100} onChange={(e) => setForm({ ...form, pointsPer100: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">1 Point Value (৳)</label>
            <input type="number" step="0.5" value={form.pointValueBdt} onChange={(e) => setForm({ ...form, pointValueBdt: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <label className="flex items-center gap-2.5 pt-5 text-sm font-bold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={form.flashSaleEnabled} onChange={(e) => setForm({ ...form, flashSaleEnabled: e.target.checked })} className="w-4 h-4 accent-[#EE1C25]" />
            Enable Flash Sale Countdown Banners
          </label>
        </div>

        <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#EE1C25] hover:bg-[#c81018] text-white text-sm font-extrabold">
          Save Store Settings
        </button>
      </form>

      {/* Backup & Restore */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h3 className="text-sm font-black text-slate-900">Database Backup, Restore & Factory Reset</h3>
        <p className="text-xs text-slate-500">
          Currently tracking <strong>{db.products.length}</strong> products, <strong>{db.orders.length}</strong> orders,{" "}
          <strong>{db.customers.length}</strong> customers, and <strong>{db.auditLogs.length}</strong> audit logs.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={() => exportDatabaseBackupJson(db)}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> Download Full JSON Backup
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2"
          >
            <Upload className="w-4 h-4" /> Restore from JSON File
          </button>
          <input ref={fileInputRef} type="file" accept="application/json" className="hidden" onChange={handleRestoreFile} />
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Reset all demo data back to factory defaults?")) resetAllDemoData();
            }}
            className="px-4 py-2.5 rounded-xl border border-red-300 text-red-700 hover:bg-red-50 text-xs font-bold flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" /> Reset Demo Data
          </button>
        </div>
      </div>
    </div>
  );
}
