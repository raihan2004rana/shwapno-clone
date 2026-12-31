/**
 * Real photographic image resolver.
 * - In Next.js: serves real JPEGs directly from /images/real/<key>.jpg
 * - In standalone offline HTML exports: reads base64-embedded real JPEGs from window.__REAL_IMAGES__
 * Zero SVG cartoons or fake placeholders!
 */

export const IMAGE_PRESET_KEYS = [
  "rice_miniket",
  "rice_nazir",
  "oil_soya",
  "oil_mustard",
  "dal_masoor",
  "atta",
  "sugar",
  "mango",
  "tomato",
  "potato",
  "onion",
  "spinach",
  "hilsa",
  "rui",
  "beef",
  "chicken",
  "egg",
  "milk",
  "butter",
  "turmeric",
  "biryani",
  "tea_black",
  "coffee",
  "honey",
  "juice",
  "noodles",
  "biscuit",
  "bread",
  "chips",
  "icecream",
  "soap",
  "detergent",
  "frypan",
  "diaper",
  "eggplant",
  "cauliflower",
  "cucumber",
  "lime",
  "garlic",
  "chili",
  "toothpaste",
  "shampoo",
  "dishwash",
  "deodorant",
  "soft_drink",
  "snacks",
  "tea_cup",
  "nuggets",
  "paratha",
  "meatball",
  "toilet_cleaner",
  "laundry_bar",
  "salt",
  "milk_powder",
  "sesame",
  "dry_chili",
  "cumin",
  "haleem",
  "suji",
  "coriander",
  "french_fries",
  "sausage",
  "green_chili",
  "stevia",
];

const LEGACY_MAP: Record<string, string> = {
  rice: "rice_miniket",
  oil: "oil_soya",
  dal: "dal_masoor",
  veggie: "spinach",
  fish: "hilsa",
  meat: "beef",
  spice: "turmeric",
  tea: "tea_black",
  drink: "soft_drink",
  dairy: "butter",
  bakery: "bread",
  flour: "atta",
  kitchen: "frypan",
  baby: "diaper",
};

function getEmbeddedMap(): Record<string, string> | undefined {
  if (typeof window !== "undefined") {
    return (window as unknown as { __REAL_IMAGES__?: Record<string, string> }).__REAL_IMAGES__;
  }
  return undefined;
}

const EXACT_FILE_MAP: Record<string, string> = {
  shwapno_logo: "shwapno_logo.png",
  "Daily-needs": "Daily-needs.png",
  "best-deals": "best-deals.png",
  "limited-offer": "limited-offer.webp",
  "favourite-brands": "favourite-brands.jpeg",
  "mega-deals": "mega-deals.webp",
  "household-deals": "household-deals.jpeg",
  "winter-hero": "winter-hero.webp",
  "winter-imported": "winter-imported.webp",
  "winter-k-beauty": "winter-k-beauty.webp",
  "unilever-hero": "unilever-hero.png",
  "buy&savemore-hero": "buy&savemore-hero.png",
  "buy&savemore-discover-banner": "buy&savemore-discover-banner.png",
  dano: "dano.jpeg",
  butcher: "butcher.webp",
  square: "square.webp",
  shwapno: "shwapno.webp",
  aci: "aci.webp",
  unilever: "unilever.webp",
  himalaya: "himalaya.webp",
  nestle: "nestle.webp",
  marico: "marico.webp",
  mgi: "mgi.webp",
  harvest: "harvest.jpeg",
  rupchada: "rupchada.webp",
  ispahani: "ispahani.webp",
  remark: "remark.webp",
  rechkitt: "rechkitt.webp",
  pusti: "pusti.webp",
  pran: "pran.webp",
  radhuni: "radhuni.webp",
  kellogs: "kellogs.webp",
  "red-cow": "red-cow.jpeg",
  colgate: "colgate.webp",
  nescafe: "nescafe.webp",
  savlon: "savlon.webp",
  aarong: "aarong.webp",
  dabur: "dabur.webp",
  ruchi: "ruchi.webp",
  polar: "polar.webp",
  haque: "haque.webp",
  dekko: "dekko.webp",
  "womens-hero": "womens-hero.jpeg",
  "womens-exclusive": "womens-exclusive.jpeg",
  freedom: "freedom.webp",
  whisper: "whisper.webp",
  senora: "senora.webp",
  "senora-feather": "senora-feather.webp",
  confidence: "confidence.webp",
  "sofy-sanitary": "sofy-sanitary.webp",
  "freedom-heavy": "freedom-heavy.webp",
  "sofy-sanitary-290mm": "sofy-sanitary-290mm.webp",
  "sofy-sanitary-xl15": "sofy-sanitary-xl15.webp",
  "sofy-sanitary-8pads": "sofy-sanitary-8pads.webp",
  "veet-cream": "veet-cream.webp",
  "main-hero1": "main-hero1.webp",
  "main-hero2": "main-hero2.webp",
  "main-hero3": "main-hero3.webp",
  "main-hero4": "main-hero4.webp",
  "main-hero5": "main-hero5.webp",
  "main-hero6": "main-hero6.webp",
  "main-hero7": "main-hero7.webp",
  "special-savings": "special-savings.webp",
  "special-savings1": "special-savings1.webp",
  "himalaya-megadeals": "himalaya-megadeals.webp",
  "home-best-deals": "home-best-deals.webp",
  "fresh-vegetables": "fresh-vegetables.webp",
  "daily-necessitities": "daily-necessitities.jpeg",
  "fresh-meat": "fresh-meat.jpeg",
  "fresh-fish": "fresh-fish.jpeg",
  "stock-up-on": "stock-up-on.jpeg",
  "affordable-monthly": "affordable-monthly.webp",
  "attamoidasuji-hero": "attamoidasuji-hero.webp",
  "babayfoodcare-hero": "babayfoodcare-hero.png",
  "biscuits-hero": "biscuits-hero.webp",
  "bread-hero": "bread-hero.webp",
  "bsakingneeds-hero": "bsakingneeds-hero.png",
  "butter-hero": "butter-hero.webp",
  "cereals-hero": "cereals-hero.webp",
  "chips&pretzels-hero": "chips&pretzels-hero.png",
  chocolate: "chocolate.png",
  "coffee-hero": "coffee-hero.webp",
  "colddrinks-hero": "colddrinks-hero.png",
  "conditioner-hero": "conditioner-hero.webp",
  "eggs-hero": "eggs-hero.webp",
  "fashionstyle-hero": "fashionstyle-hero.webp",
  "fish-hero": "fish-hero.webp",
  "freshfruits-hero": "freshfruits-hero.png",
  "freshvegetables-hero": "freshvegetables-hero.png",
  "frozen-hero": "frozen-hero.webp",
  "homecleaning-hero": "homecleaning-hero.png",
  "honey-hero": "honey-hero.webp",
  "icecream-hero": "icecream-hero.png",
  "juice-hero": "juice-hero.png",
  "liquiduhtmilk-hero": "liquiduhtmilk-hero.png",
  "meat-hero": "meat-hero.webp",
  "noodles-hero": "noodles-hero.webp",
  "oil-hero": "oil-hero.webp",
  "powdermilk-hero": "powdermilk-hero.png",
  "salt&sugar-hero": "salt&sugar-hero.png",
  "sauces&pickles-hero": "sauces&pickles-hero.png",
  "sauces-hero": "sauces-hero.webp",
  "shampoo-hero": "shampoo-hero.webp",
  "soups-hero": "soups-hero.webp",
  "spices-hero": "spices-hero.webp",
  "tea-hero": "tea-hero.webp",
  "toyssport-hero": "toyssport-hero.png",
  "yogurt-hero": "yogurt-hero.webp",
  popup1: "popup1.webp",
  popup2: "popup2.webp",
  "payment-methods": "payment-methods.png",
  "shwapno-addtocart": "shwapno-addtocart.webp",
  "app-banner": "app-banner.png",
  "logo_circle-login": "logo_circle-login.svg",
};

export function getRealImage(key: string): string {
  const mapped = LEGACY_MAP[key] || key;
  const embedded = getEmbeddedMap();
  if (embedded && embedded[mapped]) {
    return embedded[mapped];
  }
  if (EXACT_FILE_MAP[mapped]) return `/images/real/${EXACT_FILE_MAP[mapped]}`;
  return `/images/real/${mapped}.jpg`;
}

export function getPresetImage(presetKey: string, _titleOverride?: string): string {
  return getRealImage(presetKey || "tomato");
}

export function resolveProductImage(product: { image?: string; imagePreset?: string; name?: string }): string {
  const raw = product.image || product.imagePreset || "tomato";
  if (raw.startsWith("data:image/") || raw.startsWith("http://") || raw.startsWith("https://")) {
    return raw;
  }
  if (raw.startsWith("/images/real/")) {
    const key = raw.replace("/images/real/", "").replace(/\.(jpg|jpeg|png|webp)$/i, "");
    return getRealImage(key);
  }
  if (raw.startsWith("/")) return raw;
  return getRealImage(raw);
}

export function getBannerImage(imageKey: string): string {
  const map: Record<string, string> = {
    hero_fresh: "banner_hero_1",
    hero_deals: "banner_hero_2",
    promo_dairy: "banner_deals",
    promo_pantry: "banner_spices",
    promo_eid: "banner_deals",
    banner_veg: "banner_veg",
    banner_meat: "banner_meat",
    banner_fish: "banner_fish",
    banner_spices: "banner_spices",
    banner_deals: "banner_deals",
    banner_hero_1: "banner_hero_1",
    banner_hero_2: "banner_hero_2",
  };
  const key = map[imageKey] || imageKey;
  return getRealImage(key);
}
