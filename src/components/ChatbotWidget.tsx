"use client";

import React, { useEffect, useRef, useState } from "react";
import { Bot, Send, ShoppingCart, Sparkles, Star, X } from "lucide-react";
import { Product } from "@/lib/types";
import { formatBDT, t } from "@/lib/i18n";
import { resolveProductImage } from "@/lib/imageAssets";
import { runChatbotQuery } from "@/lib/chatbotEngine";
import { useStore } from "./StoreProvider";

interface ChatMessage {
  id: string;
  role: "bot" | "user";
  text: string;
  products?: Product[];
  quickReplies?: string[];
}

interface ChatbotWidgetProps {
  onSelectProduct: (p: Product) => void;
}

function renderBoldText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={idx} className="font-extrabold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export function ChatbotWidget({ onSelectProduct }: ChatbotWidgetProps) {
  const { lang, db, addToCart } = useStore();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const initial = runChatbotQuery("", db.products, db.coupons, db.branches, lang);
    return [
      {
        id: "m-welcome",
        role: "bot",
        text: initial.text,
        products: initial.products,
        quickReplies: initial.quickReplies,
      },
    ];
  });
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendQuery = (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", text };
    const reply = runChatbotQuery(text, db.products, db.coupons, db.branches, lang);
    const botMsg: ChatMessage = {
      id: `b-${Date.now() + 1}`,
      role: "bot",
      text: reply.text,
      products: reply.products,
      quickReplies: reply.quickReplies,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput("");
  };

  return (
    <div className="fixed bottom-5 right-5 z-[95] flex flex-col items-end">
      {open && (
        <div className="mb-3 w-[350px] sm:w-[390px] max-w-[calc(100vw-2rem)] h-[520px] max-h-[75vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-pop-in">
          {/* Header */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-[#E31837] via-red-600 to-emerald-600 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div className="leading-tight">
                <p className="font-extrabold text-sm flex items-center gap-1">
                  {t("chatbotTitle", lang)} <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                </p>
                <p className="text-[11px] text-white/85">{t("chatbotSubtitle", lang)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center"
              aria-label="Close chatbot"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-line shadow-sm ${
                    msg.role === "user"
                      ? "bg-slate-900 text-white rounded-br-md"
                      : "bg-white text-slate-800 border border-slate-200 rounded-bl-md"
                  }`}
                >
                  {renderBoldText(msg.text)}
                </div>

                {/* Inline product cards */}
                {msg.products && msg.products.length > 0 && (
                  <div className="mt-2 w-full space-y-2">
                    {msg.products.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-slate-200 shadow-sm hover:border-emerald-400 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectProduct(p)}
                          className="shrink-0"
                        >
                          <img
                            src={resolveProductImage(p)}
                            alt={p.name}
                            className="w-12 h-12 rounded-lg bg-slate-50 object-cover"
                          />
                        </button>
                        <div className="flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => onSelectProduct(p)}
                            className="text-left text-xs font-bold text-slate-900 line-clamp-1 hover:text-[#E31837]"
                          >
                            {lang === "bn" ? p.nameBn : p.name}
                          </button>
                          <div className="flex items-center gap-2 text-[11px] mt-0.5">
                            <span className="font-black text-emerald-700">{formatBDT(p.price)}</span>
                            <span className="flex items-center gap-0.5 text-amber-600 font-bold">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              {p.rating.toFixed(1)}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => addToCart(p)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
                        >
                          <ShoppingCart className="w-3 h-3" /> Add
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Quick replies on last bot message */}
                {msg.role === "bot" && msg.quickReplies && msg.id === messages[messages.length - 1]?.id && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.quickReplies.map((qr) => (
                      <button
                        key={qr}
                        type="button"
                        onClick={() => sendQuery(qr)}
                        className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-50 shadow-sm"
                      >
                        {qr}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuery(input);
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("chatbotPlaceholder", lang)}
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="w-9 h-9 rounded-xl bg-[#E31837] hover:bg-[#B91C1C] text-white flex items-center justify-center shrink-0"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Shwapno Red-Ring Animated Bird Mascot Launcher */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-[64px] h-[64px] rounded-full bg-[#EE1C25] p-[7px] shadow-[0_8px_22px_rgba(238,28,37,0.42)] hover:scale-105 transition-transform flex items-center justify-center focus:outline-none"
        aria-label="Open Help Center Chatbot"
        title={lang === "bn" ? "সহায়তা চ্যাট" : "Help Chat"}
      >
        {open ? (
          <X className="w-7 h-7 text-white stroke-[2.5]" />
        ) : (
          <span className="w-full h-full rounded-full bg-[#FFF5DF] flex items-center justify-center overflow-hidden">
            <svg
              viewBox="0 0 64 64"
              className="w-[46px] h-[46px] animate-bird-bob"
              aria-hidden="true"
            >
              {/* Two cute left tail feathers */}
              <ellipse cx="14" cy="24" rx="7" ry="3.2" transform="rotate(-22 14 24)" fill="#F03842" />
              <ellipse cx="15" cy="31" rx="6.5" ry="2.8" transform="rotate(8 15 31)" fill="#B81D24" />
              {/* Head crest tuft */}
              <path d="M32 15 Q35 6 39 11 Q36 14 35 17 Z" fill="#E31837" />
              {/* Tiny yellow feet */}
              <path d="M27 51 L25 56 M27 51 L27 56.5 M27 51 L29 56" stroke="#FBBF24" strokeWidth="2.1" strokeLinecap="round" fill="none" />
              <path d="M37 51 L35 56 M37 51 L37 56.5 M37 51 L39 56" stroke="#FBBF24" strokeWidth="2.1" strokeLinecap="round" fill="none" />
              {/* Side wings */}
              <ellipse cx="19" cy="39" rx="4.5" ry="7.5" transform="rotate(14 19 39)" fill="#F4666E" />
              <ellipse cx="45" cy="39" rx="4.5" ry="7.5" transform="rotate(-14 45 39)" fill="#F4666E" />
              {/* Chubby red body */}
              <circle cx="32" cy="34" r="16.5" fill="#E61E2A" />
              {/* Soft white belly */}
              <ellipse cx="32" cy="40.5" rx="11.5" ry="9.5" fill="#FFFDF8" />
              {/* Rosy cheeks */}
              <ellipse cx="22.5" cy="34" rx="3" ry="1.8" fill="#FFB3B8" opacity="0.85" />
              <ellipse cx="41.5" cy="34" rx="3" ry="1.8" fill="#FFB3B8" opacity="0.85" />
              {/* Big glossy eyes */}
              <circle cx="26.5" cy="29.5" r="5" fill="#ffffff" />
              <circle cx="37.5" cy="29.5" r="5" fill="#ffffff" />
              <circle cx="27.2" cy="29.8" r="3" fill="#1F2937" />
              <circle cx="36.8" cy="29.8" r="3" fill="#1F2937" />
              <circle cx="28.3" cy="28.4" r="1.1" fill="#ffffff" />
              <circle cx="37.9" cy="28.4" r="1.1" fill="#ffffff" />
              {/* Cute yellow triangular beak */}
              <polygon points="32,31.5 28.5,35.8 35.5,35.8" fill="#FACC15" />
              <polygon points="32,37.8 29.2,35.5 34.8,35.5" fill="#F59E0B" />
            </svg>
          </span>
        )}
      </button>
    </div>
  );
}
