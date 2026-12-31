"use client";

import React, { useState } from "react";
import { Check, ChevronRight, Copy, PhoneCall, ShieldAlert, Sparkles } from "lucide-react";
import { useStore } from "./StoreProvider";

interface CampaignDetailsViewProps {
  onGoHome: () => void;
}

export function CampaignDetailsView({ onGoHome }: CampaignDetailsViewProps) {
  const { showToast, lang } = useStore();
  const [copied, setCopied] = useState<string | null>(null);

  const copyCode = (code: string) => {
    try {
      void navigator.clipboard?.writeText(code);
    } catch {}
    setCopied(code);
    showToast(
      lang === "bn" ? `কুপন কোড ${code} কপি হয়েছে!` : `Copied coupon code: ${code}`,
      "success"
    );
    window.setTimeout(() => setCopied((c) => (c === code ? null : c)), 2000);
  };

  return (
    <div className="max-w-[900px] mx-auto space-y-6 pb-10 animate-fade-in">
      {/* Breadcrumb + Centered Heading */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 pt-1">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11.5px] text-slate-500">
          <button type="button" onClick={onGoHome} className="hover:text-[#EE1C25] transition-colors">
            {lang === "bn" ? "হোম" : "Home"}
          </button>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <span className="font-semibold text-slate-900">
            {lang === "bn" ? "ক্যাম্পেইন বিস্তারিত" : "Campaign Details"}
          </span>
        </nav>

        <h1 className="w-full sm:w-auto sm:absolute sm:left-1/2 sm:-translate-x-1/2 text-center text-base sm:text-lg font-extrabold text-slate-900">
          {lang === "bn" ? "ক্যাম্পেইন বিস্তারিত" : "Campaign Details"}
        </h1>
        <div className="hidden sm:block w-24" />
      </div>

      {/* ================================================================
          PART 1: SUPER SAVER MONTHLY BAZAR (GREEN THEME)
         ================================================================ */}
      <section className="space-y-5">
        {/* Green Hero Card */}
        <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#065F35] via-[#0B7440] to-[#044726] text-white text-center px-6 py-10 sm:py-12 shadow-lg">
          <div className="pointer-events-none absolute -top-12 -left-10 w-44 h-44 rounded-full bg-emerald-400/15 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-12 -right-10 w-52 h-52 rounded-full bg-amber-300/15 blur-2xl" />
          <div className="relative z-10 space-y-3 max-w-xl mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/15 border border-white/25 text-[10px] font-black tracking-widest uppercase">
              <Sparkles className="w-3 h-3 text-[#FFD400]" />
              Shwapno Online Exclusive
            </span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.08]">
              Super Saver
              <br />
              Monthly Bazar
            </h2>
            <p className="text-xs sm:text-sm text-emerald-50/95 leading-relaxed">
              Make your monthly grocery shopping more rewarding. Enjoy exclusive savings on eligible products when you shop online at Shwapno.
            </p>
            <div className="pt-1">
              <span className="inline-block px-4 py-1.5 rounded-full bg-black/25 border border-white/20 text-[11px] font-bold">
                24 December 2026 – 5 January 2027
              </span>
            </div>
          </div>
        </div>

        {/* Your Savings Journey Starts Here */}
        <div className="rounded-xl border border-emerald-100 bg-[#F4FBF6] p-5 text-center space-y-4">
          <div>
            <h3 className="text-sm font-black text-[#065F35]">Your Savings Journey Starts Here</h3>
            <p className="text-[11px] text-slate-600">Unlock your discount by reaching the eligible shopping basket amount</p>
          </div>
          <div className="relative flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-16 max-w-lg mx-auto">
            <div className="hidden sm:block absolute top-4 left-[26%] right-[26%] h-[2px] bg-gradient-to-r from-emerald-500 to-amber-500" />
            <div className="relative z-10 flex flex-col items-center gap-1">
              <span className="w-8 h-8 rounded-full bg-[#065F35] text-white text-xs font-black flex items-center justify-center shadow">
                01
              </span>
              <span className="text-xs font-black text-slate-900">৳1,500 Basket</span>
              <span className="text-[10.5px] text-emerald-700 font-semibold">Unlock 8% OFF with SAVE8</span>
            </div>
            <div className="relative z-10 flex flex-col items-center gap-1">
              <span className="w-8 h-8 rounded-full bg-[#D97706] text-white text-xs font-black flex items-center justify-center shadow">
                02
              </span>
              <span className="text-xs font-black text-slate-900">৳2,000 Basket</span>
              <span className="text-[10.5px] text-amber-700 font-semibold">Unlock 10% OFF with SAVE10</span>
            </div>
          </div>
        </div>

        {/* Your Monthly Bazar Savings — 2 Voucher Cards */}
        <div className="space-y-3">
          <div className="text-center">
            <h3 className="text-lg font-black text-slate-900">Your Monthly Bazar Savings</h3>
            <p className="text-[11px] text-slate-500">Pick your voucher and enjoy extra savings on eligible products</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {/* SAVE8 */}
            <div className="rounded-xl border border-emerald-200 bg-gradient-to-b from-[#EDF9F1] to-white p-5 text-center space-y-3 shadow-sm">
              <span className="inline-block text-[10px] font-black tracking-wider uppercase text-[#065F35]">
                Super Saver Voucher 01
              </span>
              <p className="text-4xl font-black text-[#065F35]">
                8<span className="text-2xl">% OFF</span>
              </p>
              <button
                type="button"
                onClick={() => copyCode("SAVE8")}
                className="w-full py-2.5 px-4 rounded-lg border-2 border-dashed border-emerald-400 bg-white hover:bg-emerald-50 flex items-center justify-center gap-2 transition-colors"
              >
                <span className="text-lg font-black tracking-wider text-slate-900">SAVE8</span>
                {copied === "SAVE8" ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4 text-emerald-600" />
                )}
              </button>
              <div className="text-[11px] text-slate-700 space-y-0.5 leading-relaxed">
                <p><strong>Minimum eligible basket:</strong> BDT 1,500</p>
                <p><strong>Maximum discount:</strong> BDT 200</p>
                <p><strong>Usage limit:</strong> Up to 2 times per customer</p>
              </div>
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-[#065F35] text-[10.5px] font-black">
                Save up to ৳200
              </span>
            </div>

            {/* SAVE10 */}
            <div className="rounded-xl border border-amber-200 bg-gradient-to-b from-[#FEF8E8] to-white p-5 text-center space-y-3 shadow-sm">
              <span className="inline-block text-[10px] font-black tracking-wider uppercase text-[#B45309]">
                Super Saver Voucher 02
              </span>
              <p className="text-4xl font-black text-[#B45309]">
                10<span className="text-2xl">% OFF</span>
              </p>
              <button
                type="button"
                onClick={() => copyCode("SAVE10")}
                className="w-full py-2.5 px-4 rounded-lg border-2 border-dashed border-amber-400 bg-white hover:bg-amber-50 flex items-center justify-center gap-2 transition-colors"
              >
                <span className="text-lg font-black tracking-wider text-slate-900">SAVE10</span>
                {copied === "SAVE10" ? (
                  <Check className="w-4 h-4 text-amber-600" />
                ) : (
                  <Copy className="w-4 h-4 text-amber-600" />
                )}
              </button>
              <div className="text-[11px] text-slate-700 space-y-0.5 leading-relaxed">
                <p><strong>Minimum eligible basket:</strong> BDT 2,000</p>
                <p><strong>Maximum discount:</strong> BDT 250</p>
                <p><strong>Usage limit:</strong> 1 time per customer</p>
              </div>
              <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-[#92400E] text-[10.5px] font-black">
                Save up to ৳250
              </span>
            </div>
          </div>

          <div className="text-center pt-1">
            <span className="inline-block rounded-full border border-emerald-200 bg-[#F4FBF6] px-5 py-2 text-xs font-black text-[#065F35]">
              CAMPAIGN VALIDITY: 24 December 2026 – 5 January 2027
            </span>
          </div>
        </div>

        {/* Bilingual Terms & Conditions Box */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 shadow-sm">
          <h3 className="text-center text-sm sm:text-base font-black text-[#065F35] pb-2 border-b border-slate-100">
            শর্তাবলি ও নিয়মাবলি | Terms &amp; Conditions
          </h3>

          <div className="space-y-2 text-[12px] text-slate-700">
            <h4 className="font-bold text-slate-900">শর্তাবলি ও নিয়মাবলি</h4>
            <ul className="list-disc pl-5 space-y-1">
              <li>এই ক্যাম্পেইনটি ২৪ ডিসেম্বর ২০২৬ থেকে ৫ জানুয়ারি ২০২৭ পর্যন্ত প্রযোজ্য।</li>
              <li>শুধুমাত্র স্বপ্ন অনলাইন (shwapno.com / Shwapno App) থেকে অর্ডার করলে ভাউচার কোড ব্যবহার করা যাবে।</li>
              <li><strong>SAVE8</strong> কোডটি ব্যবহার করে ন্যূনতম ১,৫০০ টাকার অর্ডারে ৮% ছাড় (সর্বোচ্চ ২০০ টাকা) — একজন গ্রাহক সর্বোচ্চ ২ বার ব্যবহার করতে পারবেন।</li>
              <li><strong>SAVE10</strong> কোডটি ব্যবহার করে ন্যূনতম ২,০০০ টাকার অর্ডারে ১০% ছাড় (সর্বোচ্চ ২৫০ টাকা) — একজন গ্রাহক ১ বার ব্যবহার করতে পারবেন।</li>
              <li>প্রতি অর্ডারে কেবল একটি প্রোমো কোড ব্যবহার করা যাবে।</li>
            </ul>
          </div>

          <div className="rounded-lg border border-amber-200 bg-[#FEF9EC] p-4 space-y-2 text-[11.5px] text-slate-700">
            <p className="font-bold text-[#92400E] flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              গুরুত্বপূর্ণ: কোন পণ্য ছাড় পাবেন, কোন পণ্য পাবেন না
            </p>
            <ul className="list-disc pl-5 space-y-0.5">
              <li>ভোজ্যতেল (Edible Oil)</li>
              <li>বেবি ফুড ও পাউডার দুধ (Baby Food &amp; Powdered Milk)</li>
              <li>খোলা / আনপ্যাকেজড পণ্য (Loose Items)</li>
              <li>নির্বাচিত নিত্যপ্রয়োজনীয় পণ্য (Selected Daily Necessities)</li>
              <li>নির্বাচিত মাছ ও মাংস (Selected Fish &amp; Meat)</li>
            </ul>
            <p className="text-[11px] font-semibold text-[#92400E] pt-1">
              কোনো পণ্য নিয়ে সন্দেহ থাকলে অর্ডার করার আগে ১৬৪৬৯ নম্বরে কল করে নিশ্চিত হোন (সকাল ৮:০০ – রাত ১০:০০)।
            </p>
          </div>

          <div className="space-y-2 text-[12px] text-slate-700 pt-1">
            <h4 className="font-bold text-slate-900">Terms &amp; Conditions</h4>
            <ul className="list-disc pl-5 space-y-1">
              <li>The campaign is valid from 24 December 2026 to 5 January 2027, inclusive.</li>
              <li>Vouchers are applicable only on eligible products purchased through Shwapno online.</li>
              <li><strong>SAVE8</strong> provides an 8% discount on an eligible basket of at least BDT 1,500, up to BDT 200 (2 times per customer).</li>
              <li><strong>SAVE10</strong> provides a 10% discount on an eligible basket of at least BDT 2,000, up to BDT 250 (1 time per customer).</li>
              <li>Only one voucher may be applied per order, subject to checkout validation.</li>
              <li>Shwapno reserves the right to modify, suspend, or cancel the campaign at any time.</li>
            </ul>
          </div>
        </div>

        {/* Green Helpline Card */}
        <div className="rounded-xl border border-emerald-200 bg-[#EDF9F1] p-4 text-center space-y-1">
          <p className="text-xs font-bold text-[#065F35]">Need Help With Voucher Eligibility?</p>
          <p className="text-[10.5px] text-slate-600">Contact Shwapno Customer Support</p>
          <p className="text-2xl font-black text-[#065F35] flex items-center justify-center gap-2">
            <PhoneCall className="w-5 h-5" /> 16469
          </p>
          <p className="text-[10px] text-slate-500">Available daily, 8:00 AM – 10:00 PM</p>
        </div>
      </section>

      {/* ================================================================
          PART 2: SHOP MORE. SAVE MORE. FEEL THE BOOM! (RED/ORANGE THEME)
         ================================================================ */}
      <section className="space-y-5 pt-4">
        {/* Vibrant Red-Orange Hero */}
        <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#C81010] via-[#EE1C25] to-[#F97316] text-white p-7 sm:p-10 shadow-lg">
          <div className="space-y-2.5 max-w-lg">
            <span className="inline-block px-3 py-1 rounded bg-[#FFD400] text-slate-950 text-[10px] font-black uppercase tracking-wider">
              The Shwapno Celebration
            </span>
            <h2 className="text-3xl sm:text-5xl font-black uppercase leading-[1.03] tracking-tight">
              SHOP MORE.
              <br />
              SAVE MORE.
              <br />
              FEEL THE BOOM!
            </h2>
            <p className="text-xs sm:text-sm text-white/95 pt-1">
              Four vouchers. Four savings milestones. Unlock your deal with every eligible cart!
            </p>
          </div>
          <span className="hidden sm:inline-block absolute bottom-6 right-7 px-4 py-1.5 rounded-full bg-[#FFD400] text-slate-950 font-black text-xs shadow">
            Up to ৳100 OFF
          </span>
        </div>

        {/* One Cart. Bigger Rewards. */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 text-center shadow-sm">
          <div>
            <h3 className="text-lg font-black text-slate-900">One Cart. Bigger Rewards.</h3>
            <p className="text-[11px] text-slate-500">Move up the shopping milestones and unlock extra savings</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {[
              { step: "01", min: "৳500", off: "৳25 OFF", cls: "bg-[#2563EB]" },
              { step: "02", min: "৳1,000", off: "৳50 OFF", cls: "bg-[#16A34A]" },
              { step: "03", min: "৳1,500", off: "৳75 OFF", cls: "bg-[#F59E0B]" },
              { step: "04", min: "৳2,000", off: "৳100 OFF", cls: "bg-[#E11D48]" },
            ].map((m) => (
              <div key={m.step} className="p-3 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
                <span className={`inline-flex w-7 h-7 rounded-full text-white text-[11px] font-black items-center justify-center ${m.cls}`}>
                  {m.step}
                </span>
                <p className="text-sm font-black text-slate-900">{m.min}</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase">Min Cart</p>
                <p className="text-[11px] font-extrabold text-[#EE1C25]">{m.off}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Choose Your Voucher! 2x2 Grid */}
        <div className="space-y-3">
          <div className="text-center">
            <h3 className="text-lg font-black text-slate-900">Choose Your Voucher!</h3>
            <p className="text-[11px] text-slate-500">Click any code below to copy and apply at checkout</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3.5">
            {[
              { level: "LEVEL 01 • SPARK", off: "৳25 OFF", min: "MINIMUM ELIGIBLE CART ৳500", code: "HYPER25", bg: "bg-[#EBF4FF] border-[#BFDBFE] text-[#1E3A8A]" },
              { level: "LEVEL 02 • RUSH", off: "৳50 OFF", min: "MINIMUM ELIGIBLE CART ৳1,000", code: "VIBE50", bg: "bg-[#ECFDF3] border-[#BBF7D0] text-[#14532D]" },
              { level: "LEVEL 03 • BLAST", off: "৳75 OFF", min: "MINIMUM ELIGIBLE CART ৳1,500", code: "BLAST75", bg: "bg-[#FFF7ED] border-[#FED7AA] text-[#9A3412]" },
              { level: "LEVEL 04 • BOOM", off: "৳100 OFF", min: "MINIMUM ELIGIBLE CART ৳2,000", code: "BOOM100", bg: "bg-[#FFF1F2] border-[#FECDD3] text-[#9F1239]" },
            ].map((v) => (
              <div key={v.code} className={`rounded-xl border p-4 space-y-2.5 ${v.bg}`}>
                <p className="text-[9.5px] font-black tracking-wider uppercase opacity-75">{v.level}</p>
                <p className="text-3xl font-black leading-none">{v.off}</p>
                <p className="text-[10px] font-bold opacity-80">{v.min}</p>
                <button
                  type="button"
                  onClick={() => copyCode(v.code)}
                  className="w-full py-2 px-3 rounded-md bg-white border border-black/10 hover:bg-white/80 flex items-center justify-between text-xs font-black text-slate-900 shadow-xs transition-colors"
                >
                  <span>{v.code}</span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#EE1C25]">
                    {copied === v.code ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Tap to Copy
                      </>
                    )}
                  </span>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Dark Header Terms & Conditions Card */}
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
          <div className="bg-[#1F2937] text-white px-5 py-3 flex items-center justify-between">
            <h3 className="text-xs sm:text-sm font-black">Terms &amp; Conditions</h3>
            <span className="text-[9.5px] font-black text-[#FFD400] tracking-widest uppercase">Please Read</span>
          </div>
          <div className="p-5 space-y-4 text-[11.5px] text-slate-700">
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>HYPER25:</strong> Get ৳25 OFF on an eligible basket of at least ৳500.</li>
              <li><strong>VIBE50:</strong> Get ৳50 OFF on an eligible basket of at least ৳1,000.</li>
              <li><strong>BLAST75:</strong> Get ৳75 OFF on an eligible basket of at least ৳1,500.</li>
              <li><strong>BOOM100:</strong> Get ৳100 OFF on an eligible basket of at least ৳2,000.</li>
              <li>Only one voucher may be applied per order, subject to checkout validation.</li>
            </ul>

            <div className="flex flex-wrap gap-1.5">
              {[
                "Edible Oil",
                "Baby Food & Powdered Milk",
                "Loose / Unpackaged Items",
                "Selected Daily Necessities",
                "Selected Fish & Meat Products",
              ].map((ex) => (
                <span key={ex} className="px-2.5 py-1 rounded bg-red-50 border border-red-100 text-[#9F1239] text-[10.5px] font-semibold">
                  • {ex}
                </span>
              ))}
            </div>

            <div className="rounded-lg bg-[#1F2937] text-white px-4 py-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-lg font-black leading-none">16469</p>
                <p className="text-[10px] text-slate-300 mt-0.5">Available daily, 8:00 AM – 10:00 PM</p>
              </div>
              <span className="text-[10px] font-black text-[#FFD400] uppercase tracking-wider">Customer Support</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
