"use client";

import React, { useEffect, useRef, useState } from "react";
import { Bot, MessageCircle, Send, ShoppingCart, Sparkles, Star, X } from "lucide-react";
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

      {/* Floating launcher */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="group flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-[#E31837] to-emerald-600 text-white font-extrabold text-sm shadow-xl shadow-red-600/25 hover:scale-105 transition-transform"
        aria-label="Open Help Center Chatbot"
      >
        {open ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
        <span>{lang === "bn" ? "সহায়তা চ্যাট" : "Help Chat"}</span>
      </button>
    </div>
  );
}
