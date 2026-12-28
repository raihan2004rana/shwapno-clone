"use client";

import React from "react";
import { Language } from "@/lib/types";
import { getRealImage } from "@/lib/imageAssets";

interface BrandLogoProps {
  lang?: Language;
  variant?: "light" | "dark";
  subtitle?: string;
  compact?: boolean;
}

export function BrandLogo({ lang = "en", variant = "dark", subtitle, compact = false }: BrandLogoProps) {
  const isLight = variant === "light";
  const logoSrc = getRealImage("shwapno_logo");
  return (
    <div className="flex items-center gap-2.5 select-none">
      <img
        src={logoSrc}
        alt="Shwapno Logo"
        className={`${compact ? "h-9" : "h-11"} w-auto rounded shadow-sm bg-white border ${
          isLight ? "border-white/30" : "border-slate-200"
        } object-contain`}
      />
      {subtitle && (
        <div className="leading-tight">
          <p className={`text-xs font-extrabold ${isLight ? "text-white" : "text-slate-900"}`}>
            {lang === "bn" ? "স্বপ্ন" : "Shwapno"}
          </p>
          <p className={`text-[10.5px] font-medium ${isLight ? "text-white/80" : "text-slate-500"}`}>
            {subtitle}
          </p>
        </div>
      )}
    </div>
  );
}
