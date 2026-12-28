import { Branch, Coupon, Language, Product } from "./types";

export interface ChatResponse {
  text: string;
  products: Product[];
  quickReplies: string[];
}

// Banglish & Bengali keyword synonym dictionary
const SYNONYMS: Array<[string[], string]> = [
  [["chal", "chaal", "chawl", "rice", "miniket", "nazirshail", "bhat", "চাল", "মিনিকেট", "নাজিরশাইল"], "rice"],
  [["tel", "tail", "oil", "soyabean", "mustard", "sorisha", "rupchanda", "তেল", "সয়াবিন", "সরিষা"], "oil"],
  [["dal", "daal", "lentil", "masoor", "mosur", "ডাল", "মসুর"], "dal"],
  [["alu", "aaloo", "potato", "আলু"], "potato"],
  [["peyaj", "piaz", "peaj", "onion", "পেঁয়াজ", "পিঁয়াজ"], "onion"],
  [["tomato", "tometo", "টমেটো"], "tomato"],
  [["aam", "am", "mango", "himsagar", "আম", "হিমসাগর"], "mango"],
  [["shak", "palong", "spinach", "sobji", "vegetable", "veggie", "সবজি", "শাক", "পালং"], "veggie"],
  [["mach", "maach", "fish", "ilish", "hilsa", "rui", "মাছ", "ইলিশ", "রুই"], "fish"],
  [["mangsho", "mangso", "beef", "goru", "meat", "halal", "মাংস", "গরু"], "beef"],
  [["murgi", "morgi", "chicken", "broiler", "মুরগি"], "chicken"],
  [["dim", "deem", "egg", "eggs", "ডিম"], "egg"],
  [["dudh", "doodh", "milk", "aarong", "দুধ"], "milk"],
  [["makhon", "butter", "মাখন"], "butter"],
  [["cha", "tea", "ispahani", "sylhet", "চা"], "tea"],
  [["coffee", "nescafe", "কফি"], "coffee"],
  [["modhu", "honey", "মধু"], "honey"],
  [["chini", "sugar", "চিনি"], "sugar"],
  [["atta", "ata", "flour", "ruti", "আটা"], "atta"],
  [["holud", "turmeric", "spice", "mosla", "biryani", "kacchi", "হলুদ", "মশলা", "বিরিয়ানি"], "spice"],
  [["noodles", "maggi", "নুডুলস"], "noodles"],
  [["biscuit", "biskut", "cookie", "বিস্কুট"], "biscuit"],
  [["bread", "pauruti", "bakery", "পাউরুটি"], "bread"],
  [["chips", "snack", "চিপস"], "chips"],
  [["ice cream", "icecream", "igloo", "আইসক্রিম"], "ice cream"],
  [["soap", "saban", "handwash", "dettol", "সাবান", "হ্যান্ডওয়াশ"], "soap"],
  [["detergent", "surf", "laundry", "ডিটারজেন্ট"], "detergent"],
  [["diaper", "baby", "shishu", "ডায়াপার", "শিশু"], "baby"],
  [["pan", "frypan", "kitchen", "ফ্রাই প্যান"], "pan"],
];

const BN_DIGITS: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

function normalizeDigits(s: string): string {
  return s.replace(/[০-৯]/g, (d) => BN_DIGITS[d] || d);
}

function extractBudgetMax(q: string): number | null {
  const norm = normalizeDigits(q.toLowerCase());
  const patterns = [
    /(?:under|below|less than|max|within|upto|up to|<=|<)\s*(?:tk|taka|bdt|৳)?\s*(\d{2,5})/,
    /(\d{2,5})\s*(?:tk|taka|bdt|৳)?\s*(?:er\s*)?(?:niche|kom|moddhe|under|below|টাকার\s*নিচে|নিচে|মধ্যে|কম)/,
    /(?:niche|নিচে)\s*(\d{2,5})/,
  ];
  for (const re of patterns) {
    const m = norm.match(re);
    if (m && m[1]) return Number(m[1]);
  }
  return null;
}

function extractBudgetMin(q: string): number | null {
  const norm = normalizeDigits(q.toLowerCase());
  const m = norm.match(/(?:above|over|more than|min|উপরে)\s*(?:tk|taka|bdt|৳)?\s*(\d{2,5})/);
  return m && m[1] ? Number(m[1]) : null;
}

export function runChatbotQuery(
  rawQuery: string,
  products: Product[],
  coupons: Coupon[],
  branches: Branch[],
  lang: Language
): ChatResponse {
  const activeProducts = products.filter((p) => p.isActive);
  const q = normalizeDigits(rawQuery.trim().toLowerCase());
  const defaultReplies =
    lang === "bn"
      ? ["২০০ টাকার নিচে পণ্য", "সেরা রেটিং পণ্য", "আজকের সেরা অফার", "চাল ও তেলের দাম", "কুপন কোড", "ডেলিভারি তথ্য"]
      : ["Under 200 taka", "Best rated items", "Best price & deals", "Chal er dam koto?", "Active coupons", "Delivery & outlets"];

  if (!q) {
    return {
      text:
        lang === "bn"
          ? "স্বপ্ন সহায়তায় স্বাগতম! বাংলা, English বা Banglish-এ পণ্যের দাম, বাজেট ফিল্টার (যেমন: '২০০ টাকার নিচে'), সেরা রেটিং বা কুপন জানতে চান।"
          : "Welcome to Shwapno Help! Ask me in English, বাংলা, or Banglish for product prices, budget filters (e.g. 'under 200'), best-rated picks, deals, coupons, or delivery info.",
      products: activeProducts.filter((p) => p.isHotDeal).slice(0, 3),
      quickReplies: defaultReplies,
    };
  }

  // Coupon / Promo query
  if (/(coupon|promo|voucher|code|discount code|কুপন|কোড|ভাউচার|ছাড়ের কোড)/.test(q)) {
    const liveCoupons = coupons.filter((c) => c.isActive);
    const list = liveCoupons.map((c) => `• **${c.code}** — ${lang === "bn" ? c.titleBn : c.title} (min ৳${c.minOrder})`).join("\n");
    return {
      text:
        lang === "bn"
          ? `বর্তমানে সক্রিয় কুপন কোডসমূহ:\n${list}\n\nকার্ট ড্রয়ারে কোডটি বসিয়ে ছাড় উপভোগ করুন!`
          : `Here are the active promo codes you can apply in your Cart:\n${list}`,
      products: [],
      quickReplies: defaultReplies,
    };
  }

  // Delivery / Hotline / Return FAQ
  if (/(delivery|shipping|charge|fee|time|return|refund|hotline|call|ডেলিভারি|চার্জ|সময়|রিটার্ন|হটলাইন)/.test(q)) {
    return {
      text:
        lang === "bn"
          ? "🚚 **ডেলিভারি তথ্য:**\n• ৳১,০০০+ অর্ডারে **ফ্রি ডেলিভারি** (অন্যথায় ৳৬০)\n• ঢাকায় ৬০ মিনিটে এক্সপ্রেস ডেলিভারি\n• বক্যাশ, নগদ, রকেট, কার্ড ও ক্যাশ অন ডেলিভারি\n• হটলাইন: **16469** (সকাল ৮টা – রাত ১১টা)\n• তাজা পণ্যে ২৪ ঘণ্টায় সহজ রিটার্ন!"
          : "🚚 **Delivery & Support Info:**\n• **FREE delivery** on orders over ৳1,000 (otherwise ৳60)\n• 60-minute Express dispatch across major Dhaka zones\n• Pay via COD, bKash, Nagad, Rocket or Card\n• Hotline: **16469** (8 AM – 11 PM)\n• Easy 24-hour freshness guarantee return!",
      products: [],
      quickReplies: defaultReplies,
    };
  }

  // Branch / Outlet lookup
  if (/(branch|outlet|store|location|address|dhanmondi|gulshan|uttara|mirpur|chattogram|sylhet|আউটলেট|ব্রাঞ্চ|ঠিকানা|দোকান)/.test(q)) {
    const matched = branches.filter(
      (b) => q.includes(b.city.toLowerCase()) || q.includes(b.name.toLowerCase().split(" ")[1] || "zzz")
    );
    const list = (matched.length > 0 ? matched : branches.slice(0, 4))
      .map((b) => `• **${lang === "bn" ? b.nameBn : b.name}** — ${b.hours} (${b.phone})`)
      .join("\n");
    return {
      text:
        lang === "bn"
          ? `আমাদের নিকটস্থ আউটলেটসমূহ:\n${list}`
          : `Our popular Shwapno outlets:\n${list}`,
      products: [],
      quickReplies: defaultReplies,
    };
  }

  // Order tracking help
  if (/(track|my order|order status|কোথায় আমার অর্ডার|অর্ডার ট্র্যাক)/.test(q)) {
    return {
      text:
        lang === "bn"
          ? "আপনার অর্ডার ট্র্যাক করতে উপরের **Track Order** বাটনে ক্লিক করুন এবং আপনার অর্ডার আইডি (যেমন: SWP-XXXX) দিন। প্রাইভেসির জন্য শুধুমাত্র আপনার নিজের অর্ডারই দেখতে পাবেন।"
          : "To track an order, click **Track Order** in the top navigation bar and enter your Order ID (e.g. SWP-XXXX). Due to guest-isolated privacy, you'll only see orders placed in your own session.",
      products: [],
      quickReplies: defaultReplies,
    };
  }

  // Greeting
  if (/^(hi|hello|hey|assalam|salam|hlw|হাই|হ্যালো|সালাম)/.test(q)) {
    return {
      text:
        lang === "bn"
          ? "আসসালামু আলাইকুম! আমি আপনার স্বপ্ন শপিং সহকারী। কী খুঁজছেন? পণ্যের নাম, বাজেট (যেমন 'under 200'), অথবা 'সেরা রেটিং' লিখে দেখতে পারেন।"
          : "Hello & Salam! I'm your Shwapno Shopping Assistant. Tell me what you need — e.g. 'under 200', 'best rated', 'chal er dam', 'dim', or 'best deals'!",
      products: activeProducts.filter((p) => p.isHotDeal).slice(0, 3),
      quickReplies: defaultReplies,
    };
  }

  // Detect intents & filters
  const maxPrice = extractBudgetMax(q);
  const minPrice = extractBudgetMin(q);
  const wantsBestRated = /(best rated|top rated|highest rated|best quality|sobcheye bhalo|valo|সেরা রেটিং|সবচেয়ে ভালো|ভালো পণ্য)/.test(q);
  const wantsCheapest = /(cheapest|lowest price|best price|budget|sosta|kom dam|সস্তা|কম দাম|সবচেয়ে কম)/.test(q);
  const wantsDeals = /(deal|offer|discount|sale|hot|off|অফার|ডিল|ছাড়)/.test(q);

  // Expand query via Banglish/Bengali synonyms using word boundaries for ASCII words
  // (prevents false matches like "am" inside "dam" or "cha" inside "chal")
  const queryWords = new Set(q.split(/[\s,?!.।/\\-]+/).filter(Boolean));
  const matchedKeywords = new Set<string>();
  const matchesTerm = (text: string, term: string) => {
    const isAscii = /^[a-z0-9\s]+$/.test(term);
    if (!isAscii || term.includes(" ")) return text.includes(term);
    return new RegExp(`(^|[^a-z0-9])${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`).test(text);
  };

  for (const [words, canonical] of SYNONYMS) {
    if (words.some((w) => matchesTerm(q, w) || queryWords.has(w))) {
      matchedKeywords.add(canonical);
      words.forEach((syn) => matchedKeywords.add(syn));
    }
  }

  const tokens = q
    .split(/[\s,?!.।]+/)
    .filter((t) => t.length >= 2 && !["er", "dam", "koto", "price", "under", "below", "taka", "tk", "bdt", "show", "me", "the", "best", "rated", "find", "need", "want", "please", "ache", "ase", "niche", "kom", "sobcheye", "balo", "bhalo", "items", "products", "and", "with", "for", "এর", "দাম", "কত", "টাকার", "নিচে", "পণ্য", "দেখান"].includes(t));

  let candidates = [...activeProducts];

  if (maxPrice !== null) candidates = candidates.filter((p) => p.price <= maxPrice);
  if (minPrice !== null) candidates = candidates.filter((p) => p.price >= minPrice);

  const scoreProduct = (p: Product): number => {
    const nameHay = `${p.name} ${p.nameBn} ${p.subcategory} ${p.subcategoryBn}`.toLowerCase();
    const tagHay = p.tags.join(" ").toLowerCase();
    const fullHay = `${nameHay} ${p.brand} ${tagHay} ${p.description}`.toLowerCase();
    let score = 0;
    for (const kw of matchedKeywords) {
      if (matchesTerm(tagHay, kw)) score += 6;
      else if (matchesTerm(nameHay, kw)) score += 5;
      else if (matchesTerm(fullHay, kw)) score += 2;
    }
    for (const tk of tokens) {
      if (matchesTerm(nameHay, tk)) score += 4;
      else if (matchesTerm(tagHay, tk)) score += 3;
      else if (matchesTerm(fullHay, tk)) score += 1;
    }
    return score;
  };

  if (matchedKeywords.size > 0 || tokens.length > 0) {
    const scored = candidates
      .map((p) => ({ p, score: scoreProduct(p) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || b.p.soldCount - a.p.soldCount);
    if (scored.length > 0) {
      candidates = scored.map((x) => x.p);
    } else if (maxPrice === null && !wantsBestRated && !wantsCheapest && !wantsDeals) {
      candidates = [];
    }
  }

  if (wantsDeals) {
    const dealPool = candidates.filter((p) => p.isHotDeal || p.isOffer || p.mrp > p.price);
    if (dealPool.length > 0) candidates = dealPool;
    candidates.sort((a, b) => (b.mrp - b.price) / Math.max(1, b.mrp) - (a.mrp - a.price) / Math.max(1, a.mrp));
  } else if (wantsBestRated) {
    candidates.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
  } else if (wantsCheapest || maxPrice !== null) {
    candidates.sort((a, b) => a.price - b.price);
  } else if (matchedKeywords.size === 0 && tokens.length === 0) {
    candidates.sort((a, b) => b.soldCount - a.soldCount);
  }

  if (candidates.length === 0) {
    return {
      text:
        lang === "bn"
          ? `দুঃখিত, "${rawQuery}" দিয়ে সরাসরি কোনো পণ্য পাইনি। নিচে আমাদের জনপ্রিয় ডিলগুলো দেখুন অথবা লিখুন: 'under 200', 'চালের দাম', 'ডিম'।`
          : `Sorry, I couldn't find an exact match for "${rawQuery}". Try asking for 'under 200', 'chal er dam', 'dim', 'best rated', or check our hot deals below:`,
      products: activeProducts.filter((p) => p.isHotDeal).slice(0, 3),
      quickReplies: defaultReplies,
    };
  }

  const top = candidates.slice(0, 4);
  let header = "";
  if (maxPrice !== null) {
    header =
      lang === "bn"
        ? `৳${maxPrice}-এর নিচে সেরা ${candidates.length}টি পণ্য পাওয়া গেছে (সবচেয়ে কম দামেরগুলো আগে):`
        : `Found **${candidates.length} products under ৳${maxPrice}** (lowest prices first):`;
  } else if (wantsBestRated) {
    header =
      lang === "bn"
        ? `গ্রাহকদের দেওয়া সেরা রেটিংয়ের পণ্যসমূহ:`
        : `Here are our **highest-rated customer favorites**:`;
  } else if (wantsCheapest) {
    header =
      lang === "bn"
        ? `সবচেয়ে সাশ্রয়ী ও সেরা দামের পণ্যসমূহ:`
        : `Here are the **best-priced & most affordable** picks right now:`;
  } else if (wantsDeals) {
    header =
      lang === "bn"
        ? `আজকের সর্বোচ্চ ছাড়ের হট ডিলগুলো:`
        : `Top **Hot Deals & Biggest Discounts** live now:`;
  } else {
    header =
      lang === "bn"
        ? `"${rawQuery}"-এর জন্য সেরা ফলাফল:`
        : `Here's what I found for **"${rawQuery}"**:`;
  }

  return {
    text: header,
    products: top,
    quickReplies: defaultReplies,
  };
}
