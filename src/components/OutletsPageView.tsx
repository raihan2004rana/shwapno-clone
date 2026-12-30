"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  ExternalLink,
  LocateFixed,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Store,
} from "lucide-react";
import { SHWAPNO_OUTLETS, ShwapnoOutlet } from "@/lib/outletsData";
import { useStore } from "./StoreProvider";

interface OutletsPageViewProps {
  onGoHome: () => void;
}

const BD_BOUNDS = {
  minLng: 87.9,
  maxLng: 92.8,
  minLat: 20.55,
  maxLat: 26.75,
};

function projectToMap(lat: number, lng: number, w = 760, h = 640): [number, number] {
  const x = ((lng - BD_BOUNDS.minLng) / (BD_BOUNDS.maxLng - BD_BOUNDS.minLng)) * (w * 0.72) + w * 0.14;
  const y = ((BD_BOUNDS.maxLat - lat) / (BD_BOUNDS.maxLat - BD_BOUNDS.minLat)) * (h * 0.84) + h * 0.08;
  return [x, y];
}

const BD_POLYGON_LATLNG: Array<[number, number]> = [
  [26.62, 88.45], [26.42, 88.95], [26.25, 89.25], [26.22, 89.65], [25.88, 89.92],
  [25.45, 89.86], [25.22, 89.98], [25.24, 90.65], [25.18, 91.32], [25.16, 92.05],
  [24.92, 92.48], [24.48, 92.22], [24.28, 91.85], [24.08, 91.28], [23.82, 91.18],
  [23.42, 91.32], [23.02, 91.62], [22.88, 92.18], [22.25, 92.45], [21.62, 92.55],
  [20.78, 92.34], [21.18, 92.02], [21.75, 91.88], [22.15, 91.78], [22.42, 91.52],
  [22.65, 91.18], [22.52, 90.75], [22.05, 90.52], [21.82, 90.15], [21.72, 89.65],
  [21.68, 89.12], [22.15, 88.95], [22.85, 88.88], [23.58, 88.62], [24.22, 88.42],
  [24.68, 88.08], [25.08, 88.48], [25.68, 88.55], [26.18, 88.18],
];

const INITIAL_RENDER_LIMIT = 80;

export function OutletsPageView({ onGoHome }: OutletsPageViewProps) {
  const { lang } = useStore();
  const [district, setDistrict] = useState<string>("all");
  const [thana, setThana] = useState<string>("all");
  const [selected, setSelected] = useState<ShwapnoOutlet | null>(null);
  const [hovered, setHovered] = useState<ShwapnoOutlet | null>(null);
  const [visibleLimit, setVisibleLimit] = useState<number>(INITIAL_RENDER_LIMIT);
  const [zoom, setZoom] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  const districts = useMemo(
    () => Array.from(new Set(SHWAPNO_OUTLETS.map((o) => o.district))).sort(),
    []
  );

  const thanas = useMemo(() => {
    const pool =
      district === "all"
        ? SHWAPNO_OUTLETS
        : SHWAPNO_OUTLETS.filter((o) => o.district === district);
    return Array.from(new Set(pool.map((o) => o.thana))).sort();
  }, [district]);

  const filtered = useMemo(() => {
    return SHWAPNO_OUTLETS.filter((o) => {
      if (district !== "all" && o.district !== district) return false;
      if (thana !== "all" && o.thana !== thana) return false;
      return true;
    });
  }, [district, thana]);

  const displayedList = useMemo(
    () => filtered.slice(0, visibleLimit),
    [filtered, visibleLimit]
  );

  const overviewPins = useMemo(() => {
    if (filtered.length <= 360) return filtered;
    const step = Math.ceil(filtered.length / 360);
    return filtered.filter((_, idx) => idx % step === 0);
  }, [filtered]);

  // Smooth zoom origin centered on filtered district pins
  const zoomOrigin = useMemo(() => {
    if (district === "all" || filtered.length === 0) return "50% 50%";
    const avgLat = filtered.reduce((s, o) => s + o.lat, 0) / filtered.length;
    const avgLng = filtered.reduce((s, o) => s + o.lng, 0) / filtered.length;
    const [x, y] = projectToMap(avgLat, avgLng);
    return `${((x / 760) * 100).toFixed(1)}% ${((y / 640) * 100).toFixed(1)}%`;
  }, [district, filtered]);

  const bdPath = useMemo(() => {
    return (
      BD_POLYGON_LATLNG.map(([lat, lng], idx) => {
        const [x, y] = projectToMap(lat, lng);
        return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(" ") + " Z"
    );
  }, []);

  const handleToggleFullscreen = () => {
    const el = mapContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Zero-API-key Google Maps search query zoomed straight to selected outlet
  const mapQuery = selected
    ? encodeURIComponent(
        `Shwapno ${selected.name.replace(/\[.*?\]/g, "").trim()}, ${selected.district}, Bangladesh`
      )
    : "";

  const googleMapsOpenUrl = selected
    ? `https://www.google.com/maps/search/?api=1&query=${mapQuery}`
    : "https://www.google.com/maps/search/Shwapno+Bangladesh";

  // Tight street-level zoom (z=17) straight on the selected outlet!
  const embedUrl = selected
    ? `https://maps.google.com/maps?q=${mapQuery}&t=&z=17&ie=UTF8&iwloc=&output=embed`
    : "";

  return (
    <section className="space-y-4 pb-8 animate-fade-in">
      {/* Top Breadcrumb + Centered Title */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 pt-1">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11.5px] text-slate-500">
          <button type="button" onClick={onGoHome} className="hover:text-[#EE1C25] transition-colors">
            {lang === "bn" ? "হোম" : "Home"}
          </button>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <span className="font-semibold text-slate-900">
            {lang === "bn" ? "আমাদের আউটলেট" : "Our Outlets"}
          </span>
        </nav>

        <h1 className="w-full sm:w-auto sm:absolute sm:left-1/2 sm:-translate-x-1/2 text-center text-base sm:text-lg font-extrabold text-slate-900">
          {lang === "bn" ? "আমাদের আউটলেট" : "Our Outlets"}
        </h1>
        <div className="hidden sm:block text-[11px] font-semibold text-slate-500">
          {filtered.length} {lang === "bn" ? "টি আউটলেট" : "outlets"}
        </div>
      </div>

      {/* Main 2-Column Split Layout */}
      <div className="grid lg:grid-cols-[380px_1fr] gap-4 items-stretch">
        {/* Left Panel: Dropdowns + Scrollable Outlet Cards */}
        <div className="flex flex-col h-[560px] lg:h-[640px] bg-white rounded-md border border-slate-200/80 p-3 space-y-3 shadow-[0_1px_6px_rgba(15,23,42,0.03)]">
          <div className="grid grid-cols-2 gap-2.5 shrink-0">
            <select
              aria-label="Select District"
              value={district}
              onChange={(e) => {
                const val = e.target.value;
                setDistrict(val);
                setThana("all");
                setSelected(null);
                setVisibleLimit(INITIAL_RENDER_LIMIT);
                setZoom(val === "all" ? 1 : 2.1);
              }}
              className="w-full px-3 py-2 rounded border border-slate-200 bg-white text-xs text-slate-700 font-medium focus:outline-none focus:border-[#EE1C25]"
            >
              <option value="all">{lang === "bn" ? "জেলা নির্বাচন করুন" : "Select District"}</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              aria-label="Select Thana"
              value={thana}
              onChange={(e) => {
                setThana(e.target.value);
                setSelected(null);
                setVisibleLimit(INITIAL_RENDER_LIMIT);
              }}
              className="w-full px-3 py-2 rounded border border-slate-200 bg-white text-xs text-slate-700 font-medium focus:outline-none focus:border-[#EE1C25]"
            >
              <option value="all">{lang === "bn" ? "থানা নির্বাচন করুন" : "Select Thana"}</option>
              {thanas.map((th) => (
                <option key={th} value={th}>
                  {th}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 overflow-y-auto pr-1 space-y-2.5 [scrollbar-width:thin]">
            {displayedList.map((outlet) => {
              const isSelected = selected?.code === outlet.code;
              return (
                <button
                  key={outlet.code}
                  type="button"
                  onClick={() => setSelected(outlet)}
                  className={`w-full text-left rounded-md p-3 border flex items-center gap-3 transition-all ${
                    isSelected
                      ? "bg-[#EE1C25] border-[#EE1C25] text-white shadow-md"
                      : "bg-white border-slate-200/80 hover:border-[#EE1C25]/50 hover:shadow-sm text-slate-800"
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center ${
                      isSelected ? "bg-white text-[#EE1C25]" : "bg-[#FEECEC] text-[#EE1C25]"
                    }`}
                  >
                    <Store className="w-5 h-5" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span
                      className={`block text-[12.5px] font-bold leading-snug ${
                        isSelected ? "text-white" : "text-slate-900"
                      }`}
                    >
                      {outlet.name}
                    </span>
                    <span
                      className={`block text-[10.5px] leading-snug mt-0.5 line-clamp-2 ${
                        isSelected ? "text-white/90" : "text-slate-600"
                      }`}
                    >
                      {outlet.address}
                    </span>
                  </span>
                  <ChevronRight
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? "text-white" : "text-slate-400"
                    }`}
                  />
                </button>
              );
            })}

            {filtered.length > displayedList.length && (
              <button
                type="button"
                onClick={() => setVisibleLimit((v) => v + 120)}
                className="w-full py-2.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#EE1C25] transition-colors"
              >
                Show more outlets ({filtered.length - displayedList.length} remaining)
              </button>
            )}

            {filtered.length === 0 && (
              <div className="py-12 text-center text-xs text-slate-500">
                No outlets found for this filter.
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Overview Bangladesh Map OR Tight Zoomed Outlet Map (No API Key!) */}
        <div
          ref={mapContainerRef}
          className="relative h-[500px] lg:h-[640px] rounded-md overflow-hidden border border-slate-200 bg-[#EFEFF1]"
        >
          {selected ? (
            <>
              {/* Zoomed Live Street Map directly on the selected outlet (zero API key!) */}
              <iframe
                key={selected.code}
                title={`Map for ${selected.name}`}
                src={embedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full border-0"
                allowFullScreen
              />

              {/* Back to All Outlets Bangladesh Map */}
              <button
                type="button"
                onClick={() => {
                  setSelected(null);
                  setZoom(district === "all" ? 1 : 2.1);
                }}
                className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 bg-white/95 hover:bg-white text-slate-900 text-xs font-bold px-3 py-1.5 rounded-md shadow-md border border-slate-200"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {lang === "bn" ? "সকল আউটলেট ম্যাপ" : "All Outlets Map"}
              </button>

              {/* Floating Bottom White Info Card (Exact Screenshot #2!) */}
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 w-[calc(100%-32px)] max-w-[440px] bg-white rounded-lg shadow-2xl border border-slate-100 p-4 flex items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-[13.5px] font-bold text-[#EE1C25] leading-snug truncate">
                    {selected.name}
                  </p>
                  <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">
                    {selected.address}
                  </p>
                </div>
                <a
                  href={googleMapsOpenUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 inline-flex items-center gap-1.5 bg-[#EE1C25] hover:bg-[#c8151d] text-white text-[11px] font-bold px-4 py-2 rounded-full shadow-sm transition-colors whitespace-nowrap"
                >
                  <span>Open in Map</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </>
          ) : (
            <>
              {/* Bangladesh Overview Map with smooth district zoom + Red Pin Clusters */}
              <div className="w-full h-full flex items-center justify-center overflow-hidden bg-[#EDEDEF]">
                <svg
                  viewBox="0 0 760 640"
                  className="w-full h-full transition-transform duration-500 ease-out"
                  style={{ transform: `scale(${zoom})`, transformOrigin: zoomOrigin }}
                >
                  <path
                    d="M0,455 Q190,425 320,465 T540,490 Q650,510 760,485 L760,640 L0,640 Z"
                    fill="#95B9F5"
                    opacity={0.78}
                  />
                  <path d="M295,120 Q340,260 365,445" fill="none" stroke="#B7D0F7" strokeWidth="5" opacity={0.8} />
                  <path d="M180,250 Q285,305 360,360" fill="none" stroke="#B7D0F7" strokeWidth="4" opacity={0.7} />
                  <path d="M510,205 Q435,285 375,405" fill="none" stroke="#B7D0F7" strokeWidth="4" opacity={0.7} />

                  <path
                    d={bdPath}
                    fill="#F9FAFB"
                    stroke="#CBD5E1"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />

                  <text x="330" y="305" fontSize="11" fill="#94A3B8" fontWeight="700" textAnchor="middle">DHAKA</text>
                  <text x="485" y="218" fontSize="10" fill="#94A3B8" fontWeight="700" textAnchor="middle">SYLHET</text>
                  <text x="235" y="165" fontSize="10" fill="#94A3B8" fontWeight="700" textAnchor="middle">RANGPUR</text>
                  <text x="215" y="295" fontSize="10" fill="#94A3B8" fontWeight="700" textAnchor="middle">RAJSHAHI</text>
                  <text x="255" y="425" fontSize="10" fill="#94A3B8" fontWeight="700" textAnchor="middle">KHULNA</text>
                  <text x="355" y="438" fontSize="10" fill="#94A3B8" fontWeight="700" textAnchor="middle">BARISHAL</text>
                  <text x="515" y="415" fontSize="10" fill="#94A3B8" fontWeight="700" textAnchor="middle">CHATTOGRAM</text>

                  {overviewPins.map((outlet) => {
                    const [x, y] = projectToMap(outlet.lat, outlet.lng);
                    const isHov = hovered?.code === outlet.code;
                    return (
                      <g
                        key={outlet.code}
                        transform={`translate(${x}, ${y}) scale(${isHov ? 1.25 : 1})`}
                        onClick={() => setSelected(outlet)}
                        onMouseEnter={() => setHovered(outlet)}
                        onMouseLeave={() => setHovered(null)}
                        className="cursor-pointer"
                      >
                        <path
                          d="M0,0 C-7,-9 -11,-14 -11,-20 A11,11 0 1,1 11,-20 C11,-14 7,-9 0,0 Z"
                          fill={isHov ? "#B91C1C" : "#EE1C25"}
                          stroke="#ffffff"
                          strokeWidth="1.2"
                        />
                        <circle cx="0" cy="-20" r="6" fill="none" stroke="#ffffff" strokeWidth="1" />
                        <text
                          x="0"
                          y="-17.5"
                          fontSize="6.5"
                          fill="#ffffff"
                          fontWeight="900"
                          textAnchor="middle"
                        >
                          S
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {hovered && (
                <div className="absolute top-3 left-3 z-20 bg-white/95 border border-slate-200 rounded-md px-3 py-2 shadow-lg max-w-[260px] pointer-events-none">
                  <p className="text-[11.5px] font-bold text-[#EE1C25]">{hovered.name}</p>
                  <p className="text-[10px] text-slate-600 line-clamp-2">{hovered.address}</p>
                </div>
              )}

              <div className="absolute bottom-4 right-3 z-20 flex flex-col bg-white rounded-md border border-slate-200 shadow-md overflow-hidden">
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => setZoom((z) => Math.min(3, Number((z + 0.4).toFixed(1))))}
                  className="w-8 h-8 flex items-center justify-center hover:bg-slate-100 text-slate-800 border-b border-slate-200"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => setZoom((z) => Math.max(1, Number((z - 0.4).toFixed(1))))}
                  className="w-8 h-8 flex items-center justify-center hover:bg-slate-100 text-slate-800 border-b border-slate-200"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Reset map view"
                  onClick={() => setZoom(1)}
                  className="w-8 h-8 flex items-center justify-center hover:bg-slate-100 text-slate-800"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          )}

          {/* Top-Right Fullscreen Button */}
          <button
            type="button"
            aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen map"}
            onClick={handleToggleFullscreen}
            className="absolute top-3 right-3 z-20 w-8 h-8 rounded bg-white/95 hover:bg-white border border-slate-200 shadow-md flex items-center justify-center text-slate-800"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </section>
  );
}
