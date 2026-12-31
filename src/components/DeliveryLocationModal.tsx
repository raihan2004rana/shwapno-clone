"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, LocateFixed, MapPin, Minus, Plus, Search, X } from "lucide-react";
import type * as LeafletNS from "leaflet";
import { getRealImage } from "@/lib/imageAssets";

interface DeliveryLocationModalProps {
  open: boolean;
  onClose: () => void;
  currentLocation: string;
  onConfirm: (locationLabel: string, fullAddress: string) => void;
  lang: "en" | "bn";
}

const DEFAULT_CENTER: [number, number] = [23.7925, 90.4078]; // Dhaka center

const QUICK_AREAS = [
  "Dhanmondi",
  "Gulshan",
  "Banani",
  "Uttara",
  "Mirpur",
  "Mohammadpur",
  "Banasree",
  "Chattogram",
  "Sylhet",
];

function makePinHtml(logoUrl: string): string {
  return `<div style="width:44px;height:54px;display:flex;align-items:flex-start;justify-content:center;filter:drop-shadow(0 5px 10px rgba(238,28,37,0.45));cursor:grab;">
    <svg viewBox="0 0 36 46" width="44" height="54" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 45C18 45 2 28.6 2 16.5C2 8.49 9.16 2 18 2C26.84 2 34 8.49 34 16.5C34 28.6 18 45 18 45Z" fill="#EE1C25" stroke="#ffffff" stroke-width="2"/>
      <circle cx="18" cy="16.5" r="10.5" fill="#ffffff"/>
      <image href="${logoUrl}" x="8" y="6.5" width="20" height="20" preserveAspectRatio="xMidYMid meet"/>
    </svg>
  </div>`;
}

export function DeliveryLocationModal({
  open,
  onClose,
  currentLocation,
  onConfirm,
  lang,
}: DeliveryLocationModalProps) {
  const [searchText, setSearchText] = useState(
    currentLocation && currentLocation !== "Select your delivery location" ? currentLocation : ""
  );
  const [coords, setCoords] = useState<[number, number]>(DEFAULT_CENTER);
  const [resolvedAddress, setResolvedAddress] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [manualArea, setManualArea] = useState("");
  const [manualAddress, setManualAddress] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletNS.Map | null>(null);
  const markerRef = useRef<LeafletNS.Marker | null>(null);

  const reverseGeocode = async (lat: number, lng: number) => {
    setBusy(true);
    setStatusMsg("");
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=17&addressdetails=1`
      );
      if (!res.ok) throw new Error("lookup failed");
      const data = await res.json();
      const display: string = data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      const addr = data.address || {};
      const shortArea =
        addr.suburb || addr.neighbourhood || addr.road || addr.town || addr.city_district || addr.city || "Pinned Location";
      setSearchText(display);
      setResolvedAddress(`${shortArea}|||${display}`);
    } catch {
      const fallback = `Pinned (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
      setSearchText(fallback);
      setResolvedAddress(`${fallback}|||${fallback}`);
    } finally {
      setBusy(false);
    }
  };

  // Initialize draggable pin map whenever modal opens (and manualMode is off)
  useEffect(() => {
    if (!open || manualMode || typeof window === "undefined" || !mapElRef.current) return;
    if (mapRef.current) return;

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const L: typeof LeafletNS = require("leaflet");
    const logoUrl = getRealImage("logo_circle-login");

    const map = L.map(mapElRef.current, {
      center: coords,
      zoom: 14,
      minZoom: 6,
      maxZoom: 19,
      zoomControl: false,
      attributionControl: true,
    });

    // Official OpenStreetMap public tiles — 100% FREE, NO API key required!
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: "shwapno-delivery-pin",
      html: makePinHtml(logoUrl),
      iconSize: [44, 54],
      iconAnchor: [22, 52],
    });

    const marker = L.marker(coords, {
      icon: pinIcon,
      draggable: true,
      title: "Drag to pin your delivery location",
    }).addTo(map);

    // Drag pin -> update coordinates & reverse geocode
    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      setCoords([pos.lat, pos.lng]);
      void reverseGeocode(pos.lat, pos.lng);
    });

    // Click anywhere on map -> move pin right there!
    map.on("click", (ev: LeafletNS.LeafletMouseEvent) => {
      marker.setLatLng(ev.latlng);
      setCoords([ev.latlng.lat, ev.latlng.lng]);
      void reverseGeocode(ev.latlng.lat, ev.latlng.lng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    const timer = window.setTimeout(() => map.invalidateSize(), 180);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, manualMode]);

  useEffect(() => {
    if (!open) {
      setStatusMsg("");
      setManualMode(false);
    }
  }, [open]);

  if (!open) return null;

  const handleSearchGo = async () => {
    const q = searchText.trim();
    if (!q) return;
    setBusy(true);
    setStatusMsg("");
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=bd&q=${encodeURIComponent(q)}`
      );
      if (!res.ok) throw new Error("search failed");
      const rows: Array<{ lat: string; lon: string; display_name: string }> = await res.json();
      if (!rows || rows.length === 0) {
        setStatusMsg(lang === "bn" ? "এই ঠিকানা পাওয়া যায়নি — ম্যাপে ক্লিক করে পিন করুন।" : "Location not found — click the map to drop a pin.");
        return;
      }
      const lat = parseFloat(rows[0].lat);
      const lng = parseFloat(rows[0].lon);
      setCoords([lat, lng]);
      const shortArea = q.split(",")[0].trim() || "Pinned Location";
      setSearchText(rows[0].display_name);
      setResolvedAddress(`${shortArea}|||${rows[0].display_name}`);
      if (mapRef.current && markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
        mapRef.current.flyTo([lat, lng], 16, { duration: 0.7 });
      }
    } catch {
      setStatusMsg(lang === "bn" ? "অনলাইন সার্চ করা যাচ্ছে না — ম্যানুয়াল ইনপুট ব্যবহার করুন।" : "Offline — please use Manual Input or click the map.");
    } finally {
      setBusy(false);
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setStatusMsg("Geolocation is not supported in this browser.");
      return;
    }
    setBusy(true);
    setStatusMsg("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCoords([lat, lng]);
        if (mapRef.current && markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
          mapRef.current.flyTo([lat, lng], 16, { duration: 0.7 });
        }
        void reverseGeocode(lat, lng);
      },
      () => {
        setBusy(false);
        setStatusMsg(
          lang === "bn"
            ? "লোকেশন পারমিশন পাওয়া যায়নি — ম্যাপে ক্লিক করে পিন করুন।"
            : "Location permission denied — drag/click the map to drop your pin."
        );
      },
      { timeout: 8000 }
    );
  };

  const handleConfirm = () => {
    if (manualMode) {
      const area = manualArea.trim();
      const addr = manualAddress.trim();
      if (!area) {
        setStatusMsg(lang === "bn" ? "অনুগ্রহ করে আপনার এলাকার নাম লিখুন।" : "Please enter or choose your area name.");
        return;
      }
      onConfirm(area, addr ? `${addr}, ${area}` : area);
      onClose();
      return;
    }

    if (resolvedAddress.includes("|||")) {
      const [shortArea, full] = resolvedAddress.split("|||");
      onConfirm(shortArea.trim(), full.trim());
    } else if (searchText.trim()) {
      const shortArea = searchText.split(",")[0].trim();
      onConfirm(shortArea, searchText.trim());
    } else {
      onConfirm("Dhaka", `Dhaka (${coords[0].toFixed(4)}, ${coords[1].toFixed(4)})`);
    }
    onClose();
  };

  return (
    <>
      {/* Soft backdrop — click anywhere outside to close */}
      <div
        className="fixed inset-0 z-[130] bg-black/45 animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      {/* Anchored Popover Directly Beneath the Delivery Location Header Button */}
      <div
        className="fixed lg:absolute left-4 right-4 lg:left-0 lg:right-auto top-[70px] lg:top-full lg:mt-2 z-[140] w-auto lg:w-[445px] bg-white rounded-2xl shadow-2xl overflow-hidden text-slate-900 animate-pop-in"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Delivery Location"
      >
        {/* Top Header */}
        <div className="relative flex items-center justify-center gap-2 py-4 px-5 border-b border-slate-100">
          <MapPin className="w-5 h-5 text-slate-700" />
          <h2 className="text-[17px] font-bold text-slate-900">
            {lang === "bn" ? "ডেলিভারি লোকেশন" : "Delivery Location"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close delivery location"
            className="absolute right-3.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-slate-100 text-slate-500 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {manualMode ? (
          <div className="p-5 space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">
                {lang === "bn" ? "দ্রুত এলাকা নির্বাচন করুন" : "Quick Select Area"}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_AREAS.map((area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => setManualArea(area)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                      manualArea === area
                        ? "bg-[#EE1C25] border-[#EE1C25] text-white"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:border-[#EE1C25]"
                    }`}
                  >
                    {area}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                {lang === "bn" ? "এলাকা / থানা *" : "Area / Thana *"}
              </label>
              <input
                type="text"
                value={manualArea}
                onChange={(e) => {
                  setManualArea(e.target.value);
                  if (statusMsg) setStatusMsg("");
                }}
                placeholder={lang === "bn" ? "যেমন: ধানমন্ডি, গুলশান, উত্তরা..." : "e.g. Amlapara, Dhanmondi, Mirpur..."}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#EE1C25]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                {lang === "bn" ? "বাসা / রোড / ব্লক (ঐচ্ছিক)" : "House / Road / Block (Optional)"}
              </label>
              <input
                type="text"
                value={manualAddress}
                onChange={(e) => setManualAddress(e.target.value)}
                placeholder={lang === "bn" ? "যেমন: বাসা ১২, রোড ৪/এ" : "e.g. House 12, Road 4/A"}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#EE1C25]"
              />
            </div>

            {statusMsg && <p className="text-[11px] font-semibold text-[#C80000]">{statusMsg}</p>}
          </div>
        ) : (
          /* Interactive Pin-Drop Map Container */
          <div className="relative h-[360px] w-full bg-[#ECEEF2]">
            <div ref={mapElRef} className="w-full h-full z-0" />

            {/* Floating Search Bar at Top of Map (Exact Screenshot!) */}
            <div className="absolute top-3 left-3 right-3 z-[500] flex items-stretch gap-1.5">
              <div className="flex-1 flex items-center bg-white rounded-md shadow-lg border border-slate-200/80 h-[40px] px-2.5 min-w-0">
                <Search className="w-4 h-4 text-slate-500 shrink-0 mr-2" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleSearchGo();
                    }
                  }}
                  placeholder={lang === "bn" ? "এলাকা বা রোড খুঁজুন..." : "Search area, road or city..."}
                  className="flex-1 min-w-0 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none bg-transparent"
                />
                {searchText && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchText("");
                      setResolvedAddress("");
                    }}
                    aria-label="Clear search"
                    className="p-1 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Bright Red GPS Target Button */}
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={busy}
                title="Use my current location"
                aria-label="Use my current location"
                className="w-[40px] h-[40px] rounded-md bg-[#E31837] hover:bg-[#c8151d] disabled:opacity-70 text-white shadow-lg flex items-center justify-center shrink-0 transition-colors"
              >
                <LocateFixed className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} />
              </button>

              {/* Bright Yellow GO Button */}
              <button
                type="button"
                onClick={() => void handleSearchGo()}
                disabled={busy}
                className="h-[40px] px-3.5 rounded-md bg-[#FFD400] hover:bg-amber-400 disabled:opacity-70 text-slate-950 font-black text-xs shadow-lg shrink-0 transition-colors"
              >
                GO
              </button>
            </div>

            {/* Helpful hint badge */}
            <div className="absolute bottom-3 left-3 z-[450] bg-white/95 border border-slate-200 rounded px-2.5 py-1 text-[10px] font-semibold text-slate-600 shadow pointer-events-none">
              {busy
                ? lang === "bn"
                  ? "লোকেশন খোঁজা হচ্ছে..."
                  : "Finding address..."
                : lang === "bn"
                ? "ম্যাপে ক্লিক বা পিন টেনে লোকেশন দিন"
                : "Click map or drag pin to mark your spot"}
            </div>

            {statusMsg && (
              <div className="absolute top-[58px] left-3 right-3 z-[500] bg-red-50 border border-red-200 text-[#C80000] text-[10.5px] font-semibold px-3 py-1.5 rounded shadow">
                {statusMsg}
              </div>
            )}

            {/* Bottom-Right Zoom Controls */}
            <div className="absolute bottom-3 right-3 z-[450] flex flex-col bg-white rounded-md border border-slate-200 shadow-md overflow-hidden">
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => mapRef.current?.zoomIn()}
                className="w-7 h-7 flex items-center justify-center hover:bg-slate-100 text-slate-800 border-b border-slate-200"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => mapRef.current?.zoomOut()}
                className="w-7 h-7 flex items-center justify-center hover:bg-slate-100 text-slate-800"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Toggle manual area"
                onClick={() => setManualMode(true)}
                className="w-7 h-7 flex items-center justify-center hover:bg-slate-100 text-slate-600 border-t border-slate-200"
                title="Manual Input"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Bottom Action Buttons: Red "Manual Input" + Yellow "Confirm Location" */}
        <div className="p-4 bg-white border-t border-slate-100 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setStatusMsg("");
              setManualMode((v) => !v);
            }}
            className="flex-1 max-w-[190px] py-2.5 rounded-full bg-[#C80000] hover:bg-[#A60000] text-white font-bold text-xs sm:text-[13px] shadow-md transition-colors"
          >
            {manualMode
              ? lang === "bn"
                ? "ম্যাপে ফিরুন"
                : "Back to Map"
              : lang === "bn"
              ? "ম্যানুয়াল ইনপুট"
              : "Manual Input"}
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 max-w-[190px] py-2.5 rounded-full bg-[#FFD400] hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-[13px] shadow-md transition-colors"
          >
            {lang === "bn" ? "লোকেশন নিশ্চিত করুন" : "Confirm Location"}
          </button>
        </div>
      </div>
    </>
  );
}
